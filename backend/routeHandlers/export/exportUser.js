import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import { User } from "../../models/userModel.js";
import yaml from "js-yaml";
import { logger } from "../../config/logger.js";
import ClassModel from "../../models/classModel.js";
import ShareMessages from "../../models/shareMessages.js";

export async function exportUser(req, res) {
  const { userId } = req.params;

  try {
    const user = await User.findById(userId).lean();

    let yamlStr;
    switch (user.role) {
      case "student":
        yamlStr = await createStudentYamlString(user);
        break;
      case "academic_advisor":
        yamlStr = createAdvisorYamlString(user);
        break;
      case "instructor":
        yamlStr = createRegistrarOrInstructorYamlString(user, "instructor");
        break;
      case "registrar":
        yamlStr = createRegistrarOrInstructorYamlString(user, "registrar");
        break;
      default:
        throw new Error(`Invalid user role: ${user.role}`);
    }

    // Set headers for download
    res.setHeader("Content-Type", "application/x-yaml");
    res.setHeader("Content-Disposition", "attachment; filename=user.yaml");

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, { yamlStr });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "There was an error in exporting the user."
    );
  }
}

async function createStudentYamlString(student) {
  const {
    _id,
    sbuId,
    name,
    email,
    universityEntry,
    directAdmit,
    aoi,
    collegeAcronym,
    majors,
    plannedMajors,
    minors,
    plannedMinors,
    actualGraduationTerm,
    transferCourses,
    unknownClasses,
    plannedSchedule,
  } = student;

  // Query for actual classes the student is enrolled in
  const knownClasses = await ClassModel.find(
    { "enrolledStudents.student": _id },
    {
      classNum: 1,
      course: 1,
      section: 1,
      "term.semester": 1,
      "term.year": 1,
      // Include only one matching subdocument, not the whole array
      enrolledStudents: { $elemMatch: { student: _id } },
    }
  ).lean();

  // Merge unknown and known classes
  const classes = unknownClasses
    .map((cls) => ({
      class_id: cls.classNum,
      department: cls.course.subject,
      course_num: cls.course.courseNum,
      section: cls.section,
      semester: cls.term.semester,
      year: cls.term.year,
      credits: cls.credits,
      GPNC: cls.gpnc,
      grade: cls.grade,
    }))
    .concat(
      knownClasses.map((cls) => ({
        class_id: cls.classNum,
        department: cls.course.subject,
        course_num: cls.course.courseNum,
        section: cls.section,
        semester: cls.term.semester,
        year: cls.term.year,
        credits: cls.enrolledStudents[0].credits,
        GPNC: cls.enrolledStudents[0].gpnc,
        grade: cls.enrolledStudents[0].grade,
      }))
    );

  return yaml.dump({
    students: [
      {
        SBU_ID: sbuId,
        first_name: name.first,
        last_name: name.last,
        email,
        university_entry: {
          semester: universityEntry.semester,
          year: universityEntry.year,
        },
        direct_admit: directAdmit,
        AOI: aoi,
        college: collegeAcronym,
        majors: majors.map((major) => major.majorName),
        degrees: majors.map((major) => major.degree),
        major_requirement_versions: majors.map((major) => ({
          semester: major.degreeRequirementsVersion.semester,
          year: major.degreeRequirementsVersion.year,
        })),
        minors: minors.map((minor) => minor.minorName),
        minor_requirement_versions: minors.map((minor) => ({
          semester: minor.degreeRequirementsVersion.semester,
          year: minor.degreeRequirementsVersion.year,
        })),
        planned_majors: plannedMajors.map((major) => major.majorName),
        planned_major_requirement_versions: plannedMajors.map((major) => ({
          semester: major.degreeRequirementsVersion.semester,
          year: major.degreeRequirementsVersion.year,
        })),
        planned_degrees: plannedMajors.map((major) => major.degree),
        planned_minors: plannedMinors.map((minor) => minor.minorName),
        planned_minor_requirement_versions: plannedMinors.map((minor) => ({
          semester: minor.degreeRequirementsVersion.semester,
          year: minor.degreeRequirementsVersion.year,
        })),
        graduation: actualGraduationTerm
          ? {
              semester: actualGraduationTerm.semester,
              year: actualGraduationTerm.year,
            }
          : null,
        transfer_courses: transferCourses.map((transferCourse) => ({
          class: transferCourse.class,
          university: transferCourse.university,
          credits: transferCourse.credits,
          department: transferCourse.equivalentCourse?.subject ?? null,
          course_num: transferCourse.equivalentCourse?.courseNum ?? null,
          grade: transferCourse.grade,
        })),
        classes,
        course_plan: plannedSchedule.plannedTerms.flatMap((plannedTerm) =>
          plannedTerm.plannedCourses.map((course) => ({
            department: course.subject,
            course_num: course.courseNum,
            semester: plannedTerm.term.semester,
            year: plannedTerm.term.year,
            credits: course.credits,
          }))
        ),
      },
    ],
  });
}

function createAdvisorYamlString(advisor) {
  const { sbuId, name, email, level } = advisor;

  const baseAdvisorObj = {
    SBU_ID: sbuId,
    first_name: name.first,
    last_name: name.last,
    email,
    level,
  };

  // Set academic_unit field based on advisor level
  switch (level) {
    case "college":
      baseAdvisorObj.academic_unit = advisor.collegeAcronyms;
      break;
    case "department":
      baseAdvisorObj.academic_unit = advisor.subjects;
      break;
    default:
      baseAdvisorObj.academic_unit = "SBU";
  }

  return yaml.dump({
    academic_advisors: [baseAdvisorObj],
  });
}

function createRegistrarOrInstructorYamlString(user, role) {
  const { sbuId, name, email } = user;

  return yaml.dump({
    [role === "registrar" ? "registrars" : "instructors"]: [
      {
        SBU_ID: sbuId,
        first_name: name.first,
        last_name: name.last,
        email,
      },
    ],
  });
}
