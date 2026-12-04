import { StatusCodes } from "http-status-codes";
import { AcademicAdvisor, Instructor, Registrar, Student } from "../../models/userModel.js";
import { logger } from "../../config/logger.js";
import { calculateCumGpa } from "../../services/calculateCumGpa.js";
import { calculateCumCredits } from "../../services/calculateCumCredits.js";
import { calculateClassStanding } from "../../services/calculateClassStanding.js";
import ClassModel from "../../models/classModel.js";
import mongoose from "mongoose";
import Joi from "joi";
import Result from "../../models/result.js";
import { UserImportLog } from "../../models/importLogModel.js";

const transferCourseSchema = Joi.object({
  class: Joi.string().required(),
  university: Joi.string().required(),
  credits: Joi.number().integer().required(),
  department: Joi.string().allow(null),
  course_num: Joi.number().integer().allow(null),
  grade: Joi.string().allow(null),
});

export async function importUsers(req, res) {
  const fileName = req.file.originalname;

  // Reports on users failed to be imported
  const userImportErrors = [];

  // Reports on inconsistencies between imported students' class schedules and those in SAM
  const classScheduleErrors = [];

  // Reports on data validation errors on transfer courses
  const transferCourseErrors = [];

  // Indicator statuses of the user import
  let errorStatus = 0;
  let warningStatus = 0;

  try {
    const { registrars, academic_advisors, instructors, students } = req.parsedYaml;

    const importPromises = [];

    if (registrars) {
      importPromises.push(importRegistrars(registrars, userImportErrors));
    }

    if (instructors) {
      importPromises.push(importInstructors(instructors, userImportErrors));
    }

    if (academic_advisors) {
      importPromises.push(importAcademicAdvisors(academic_advisors, userImportErrors));
    }

    if (students) {
      importPromises.push(
        importStudents(students, userImportErrors, classScheduleErrors, transferCourseErrors)
      );
    }

    // Wait for all insertions to finish (errorFlag of 0 indicates success, 1 indicates some failure)
    const errorFlags = await Promise.allSettled(importPromises);

    if (
      userImportErrors.length > 0 ||
      classScheduleErrors.length > 0 ||
      transferCourseErrors.length > 0
    ) {
      warningStatus = 1;
    }

    // Check if some unknown error occurred while importing users
    if (userImportErrors.length === 0 && errorFlags.includes(1)) {
      errorStatus = 1;
      throw new Error("Unknown import error. No logged userImportErrors, but errorFlag was set.");
    }

    Result.success(res, StatusCodes.OK, "Success", {
      userImportErrors,
      classScheduleErrors,
      transferCourseErrors,
    });
  } catch (error) {
    logger.error(error);

    errorStatus = 1;
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Unexpected unknown failure in importing users."
    );
  } finally {
    try {
      let importLogStatus;
      if (errorStatus) {
        importLogStatus = "failure";
      } else if (warningStatus) {
        importLogStatus = "warning";
      } else {
        importLogStatus = "success";
      }

      await UserImportLog.create({
        registrar: req.authUser._id,
        status: importLogStatus,
        logType: "user",
        fileName,
        userImportErrors,
        classScheduleErrors,
        transferCourseErrors,
      });
    } catch (error) {
      logger.error(error);
    }
  }
}

async function importRegistrars(registrars, userImportErrors) {
  try {
    const registrarDocs = registrars.map((registrar) => {
      const { SBU_ID, first_name, last_name, email } = registrar;
      return {
        sbuId: SBU_ID,
        name: {
          first: first_name,
          last: last_name,
        },
        email,
      };
    });

    await Registrar.insertMany(registrarDocs, { ordered: false });
    return 0;
  } catch (error) {
    handleInsertManyError(error, userImportErrors, "registrar");
    return 1;
  }
}

async function importInstructors(instructors, userImportErrors) {
  try {
    const instructorDocs = instructors.map((instructor) => {
      const { SBU_ID, first_name, last_name, email } = instructor;
      return {
        sbuId: SBU_ID,
        name: {
          first: first_name,
          last: last_name,
        },
        email,
      };
    });

    await Instructor.insertMany(instructorDocs, { ordered: false });
    return 0;
  } catch (error) {
    handleInsertManyError(error, userImportErrors, "instructor");
    return 1;
  }
}

async function importAcademicAdvisors(advisors, userImportErrors) {
  try {
    const advisorDocs = advisors.map((advisor) => {
      const { SBU_ID, first_name, last_name, email, level, academic_unit } = advisor;
      return {
        sbuId: SBU_ID,
        name: {
          first: first_name,
          last: last_name,
        },
        email,
        level,
        collegeAcronyms: level === "college" ? academic_unit : undefined,
        subjects: level === "department" ? academic_unit : undefined,
      };
    });

    await AcademicAdvisor.insertMany(advisorDocs, { ordered: false });
    return 0;
  } catch (error) {
    handleInsertManyError(error, userImportErrors, "academic_advisor");
    return 1;
  }
}

async function importStudents(
  students,
  userImportErrors,
  classScheduleErrors,
  transferCourseErrors
) {
  // Attempt to import one student at a time
  let errorFlag = 0;
  for (const student of students) {
    const {
      SBU_ID,
      first_name,
      last_name,
      email,
      university_entry,
      direct_admit,
      AOI,
      college,
      majors = [],
      degrees = [],
      major_requirement_versions = [],
      minors = [],
      minor_requirement_versions = [],
      planned_majors = [],
      planned_major_requirement_versions = [],
      planned_degrees = [],
      planned_minors = [],
      planned_minor_requirement_versions = [],
      graduation,
      transfer_courses = [],
      classes = [],
      course_plan = [],
    } = student;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const validTransferCourses = []; // The transfer courses that are valid

      const unknownClasses = []; // The imported student's classes that are not found in the database

      const classFilters = []; // Filters for imported student's classes

      // Map: `${class_id} ${department} ${course_num} ${section} ${semester} ${year}` => Imported student's class
      const studentClassMap = {};

      // Map: `${class_id} ${department} ${course_num} ${section} ${semester} ${year}` => Mongoose Class document
      const classDocMap = {};

      // Take only valid transfer courses and report errors on invalid ones
      const invalidTransferCourseStrObjects = [];
      for (const transferCourse of transfer_courses) {
        const {
          class: className,
          university,
          credits,
          department,
          course_num,
          grade,
        } = transferCourse;

        const { error } = transferCourseSchema.validate(transferCourse);

        if (error) {
          invalidTransferCourseStrObjects.push({
            transferCourseStr: `{ class: ${className}, university: ${university}, credits: ${credits}, department: ${department}, course_num: ${course_num}, grade: ${grade} }`,
          });
        } else {
          validTransferCourses.push(transferCourse);
        }
      }

      // Build Class queries and studentClassMap
      for (const sbuClass of classes) {
        const { class_id, department, course_num, semester, year } = sbuClass;

        // Add a leading zero if section is a single digit number
        const section = Number.isInteger(sbuClass.section)
          ? String(sbuClass.section).padStart(2, "0")
          : sbuClass.section;

        classFilters.push({
          classNum: class_id,
          "course.subject": department,
          "course.courseNum": course_num,
          section,
          "term.semester": semester,
          "term.year": year,
        });

        const key = `${class_id} ${department} ${course_num} ${section} ${semester} ${year}`;
        studentClassMap[key] = sbuClass;
      }

      // Find the Classes in MongoDB associated with the imported student's classes
      const classDocs =
        classFilters.length > 0
          ? await ClassModel.find({ $or: classFilters })
              .select(
                "_id classNum course.subject course.courseNum section term.semester term.year"
              )
              .lean()
          : [];

      // Build classDocMap
      for (const classDoc of classDocs) {
        const { classNum, course, section, term } = classDoc;

        const key = `${classNum} ${course.subject} ${course.courseNum} ${section} ${term.semester} ${term.year}`;
        classDocMap[key] = classDoc;
      }

      // Collect the imported student's classes that are unknown
      const unknownClassStrObjects = []; // String representations of unknown classes
      for (const sbuClass of classes) {
        const { class_id, department, course_num, semester, year } = sbuClass;

        // Add a leading zero if section is a single digit number
        const section = Number.isInteger(sbuClass.section)
          ? String(sbuClass.section).padStart(2, "0")
          : sbuClass.section;

        const key = `${class_id} ${department} ${course_num} ${section} ${semester} ${year}`;
        if (!(key in classDocMap)) {
          unknownClasses.push({ ...sbuClass, section });

          // Log the class inconsistency
          unknownClassStrObjects.push({
            classStr: `{ class_id: ${class_id}, department: ${department}, course_num: ${course_num}, section: ${sbuClass.section}, semester: ${semester}, year: ${year} }`,
          });
        }
      }

      // Build an object map of Term => [PlannedCourses]
      const termToPlannedCoursesMap = {};
      for (const plannedCourse of course_plan) {
        const { semester, year, department, course_num, credits } = plannedCourse;

        const key = `${semester} ${year}`;
        if (!(key in termToPlannedCoursesMap)) {
          termToPlannedCoursesMap[key] = [];
        }
        termToPlannedCoursesMap[key].push({
          subject: department,
          courseNum: course_num,
          credits,
          workload: credits,
        });
      }

      // Create list of PlannedTerms based on termToPlannedCoursesMap
      const plannedTerms = [];
      for (const [term, plannedCourses] of Object.entries(termToPlannedCoursesMap)) {
        const [semester, year] = term.split(" ");

        plannedTerms.push({
          term: {
            semester,
            year,
          },
          plannedCourses,
        });
      }

      // Create appropriate Student document in MongoDB
      const [studentDoc] = await Student.create(
        [
          {
            sbuId: SBU_ID,
            name: {
              first: first_name,
              last: last_name,
            },
            email,
            universityEntry: university_entry,
            directAdmit: direct_admit,
            aoi: AOI,
            collegeAcronym: college,
            majors: majors.map((majorName, i) => ({
              majorName,
              degree: degrees[i],
              degreeRequirementsVersion: major_requirement_versions[i],
            })),
            minors: minors.map((minorName, i) => ({
              minorName,
              degreeRequirementsVersion: minor_requirement_versions[i],
            })),
            plannedMajors: planned_majors.map((majorName, i) => ({
              majorName,
              degree: planned_degrees[i],
              degreeRequirementsVersion: planned_major_requirement_versions[i],
            })),
            plannedMinors: planned_minors.map((minorName, i) => ({
              minorName,
              degreeRequirementsVersion: planned_minor_requirement_versions[i],
            })),
            actualGraduationTerm: graduation,
            transferCourses: validTransferCourses.map((transferCourse) => ({
              class: transferCourse.class,
              university: transferCourse.university,
              credits: transferCourse.credits,
              equivalentCourse:
                transferCourse.department !== null && transferCourse.course_num !== null
                  ? {
                      subject: transferCourse.department,
                      courseNum: transferCourse.course_num,
                    }
                  : null,
              grade: transferCourse.grade,
            })),
            unknownClasses: unknownClasses.map((unknownClass) => ({
              classNum: unknownClass.class_id,
              course: {
                subject: unknownClass.department,
                courseNum: unknownClass.course_num,
              },
              section: unknownClass.section,
              term: {
                semester: unknownClass.semester,
                year: unknownClass.year,
              },
              credits: unknownClass.credits,
              gpnc: unknownClass.GPNC,
              grade: unknownClass.grade,
            })),
            classStanding: calculateClassStanding(
              classes.map((sbuClass) => ({
                course: {
                  subject: sbuClass.department,
                  courseNum: sbuClass.course_num,
                },
                grade: sbuClass.grade,
                credits: sbuClass.credits,
              })),
              validTransferCourses.map((transferCourse) => ({
                equivalentCourse:
                  transferCourse.department !== null && transferCourse.course_num !== null
                    ? {
                        subject: transferCourse.department,
                        courseNum: transferCourse.course_num,
                      }
                    : null,
                grade: transferCourse.grade,
                credits: transferCourse.credits,
              }))
            ),
            cumGpa: calculateCumGpa(
              classes.map((sbuClass) => ({
                course: {
                  subject: sbuClass.department,
                  courseNum: sbuClass.course_num,
                },
                grade: sbuClass.grade,
                credits: sbuClass.credits,
              }))
            ),
            cumCredits: calculateCumCredits(
              classes.map((sbuClass) => ({
                course: {
                  subject: sbuClass.department,
                  courseNum: sbuClass.course_num,
                },
                grade: sbuClass.grade,
                credits: sbuClass.credits,
              })),
              validTransferCourses.map((transferCourse) => ({
                equivalentCourse:
                  transferCourse.department !== null && transferCourse.course_num !== null
                    ? {
                        subject: transferCourse.department,
                        courseNum: transferCourse.course_num,
                      }
                    : null,
                grade: transferCourse.grade,
                credits: transferCourse.credits,
              }))
            ),
            plannedSchedule: {
              plannedGraduationTerm: null,
              plannedTerms,
            },
          },
        ],
        { session }
      );

      // Create update queries to add the imported student to the appropriate Class documents in MongoDB
      const updateQueryObjects = [];
      for (const classDoc of classDocs) {
        const { _id, classNum, course, section, term } = classDoc;

        const key = `${classNum} ${course.subject} ${course.courseNum} ${section} ${term.semester} ${term.year}`;
        const importStudentClass = studentClassMap[key];

        updateQueryObjects.push(
          ClassModel.updateOne(
            { _id },
            {
              $push: {
                enrolledStudents: {
                  student: studentDoc._id,
                  gpnc: importStudentClass.GPNC,
                  grade: importStudentClass.grade,
                  instructorSubmittedGrade: importStudentClass.grade,
                  credits: importStudentClass.credits,
                },
              },
            },
            { session }
          )
        );
      }

      // Wait until all updates are completely processed
      await Promise.all(updateQueryObjects);

      await session.commitTransaction();

      /**
       * Confirm transfer course errors and class schedule inconsistencies after successful Student
       * import.
       */
      if (invalidTransferCourseStrObjects.length > 0) {
        transferCourseErrors.push({
          user: {
            name: {
              first: first_name,
              last: last_name,
            },
            sbuId: SBU_ID,
            email,
            role: "student",
          },
          invalidTransferCourses: invalidTransferCourseStrObjects,
        });
      }
      if (unknownClassStrObjects.length > 0) {
        classScheduleErrors.push({
          user: {
            name: {
              first: first_name,
              last: last_name,
            },
            sbuId: SBU_ID,
            email,
            role: "student",
          },
          unknownClasses: unknownClassStrObjects,
        });
      }
    } catch (error) {
      logger.error(error);
      await session.abortTransaction();
      handleCreateError(error, userImportErrors, {
        first_name,
        last_name,
        SBU_ID,
        email,
        role: "student",
      });
      errorFlag = 1;
    } finally {
      session.endSession();
    }
  }

  return errorFlag;
}

/**
 * Evaluates the error for functions that call .insertMany() and adds to the userImportErrors,
 * if applicable.
 */
function handleInsertManyError(error, userImportErrors, role) {
  const logs = error.writeErrors?.map((writeError) => {
    // User who was failed to be imported
    const user = {
      name: writeError.err?.op?.name ?? {
        first: "UNKNOWN_FIRST_NAME",
        last: "UNKNOWN_LAST_NAME",
      },
      sbuId: writeError.err?.op?.sbuId ?? "UNKNOWN_SBU_ID",
      email: writeError.err?.op?.email ?? "UNKNOWN_EMAIL",
      role,
    };

    let errorType;

    // Evaluate if there was a unique key violation
    if (writeError.err?.code === 11000) {
      errorType = "duplicate";
    } else {
      errorType = "unknown";
    }

    return { errorType, user };
  });

  if (logs) {
    userImportErrors.push(...logs);
  }
}

/**
 * Evaluates the error for functions that call .create() and adds to the userImportErrors, if
 * applicable.
 */
function handleCreateError(error, userImportErrors, user) {
  // User who was failed to be imported
  const { first_name, last_name, SBU_ID, email, role } = user;

  let errorType;

  // Evaluate if there was a unique key violation
  if (error.code === 11000) {
    errorType = "duplicate";
  } else {
    errorType = "unknown";
  }

  userImportErrors.push({
    errorType,
    user: {
      name: {
        first: first_name,
        last: last_name,
      },
      sbuId: SBU_ID,
      email,
      role,
    },
  });
}
