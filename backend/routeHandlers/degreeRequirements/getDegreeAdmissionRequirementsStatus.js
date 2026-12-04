import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";
import { evaluateUniversityGraduationRequirementsStatus } from "./services/evaluateUniversityGraduationRequirementsStatus.js";
import { evaluateProgramRequirementsStatus } from "./services/evaluateProgramRequirementsStatus.js";
import { getProgramName } from "../../memoryStore/subjectToProgramNameMap.js";
import { getCollegeName } from "../../memoryStore/collegeAcronymToNameMap.js";
import { Student } from "../../models/userModel.js";
import { DegreeRequirementWaiver } from "../../models/degreeRequirementWaiverModel.js";
import ClassModel from "../../models/classModel.js";
import {
  MajorDegreeRequirements,
  MinorDegreeRequirements,
} from "../../models/degreeRequirementsModel.js";
import {
  MajorAdmissionRequirements,
  MinorAdmissionRequirements,
} from "../../models/admissionRequirementsModel.js";
import Program from "../../models/programModel.js";
import { evaluateAdmissionRequirementsStatus } from "./services/evaluateAdmissionRequirementsStatus.js";
import { buildClasses } from "./services/buildClasses.js";
import { evaluateOverallRequirements } from "./services/evaluateOverallRequirements.js";

export async function getDegreeAdmissionRequirementsStatus(req, res) {
  try {
    const studentId = req.params.studentId; // ObjectId of student

    const student = await Student.findById(studentId)
      .select(
        "collegeAcronym cumGpa cumCredits majors plannedMajors minors plannedMinors unknownClasses transferCourses"
      )
      .lean();
    const { majors, plannedMajors, minors, plannedMinors, unknownClasses, transferCourses } =
      student;

    /* istanbul ignore next */
    // Ensure student with the specified _id exists
    if (!student) {
      return Result.failure(res, StatusCodes.NOT_FOUND, "Student not found.");
    }

    // Create query object for student's known classes
    const knownClassesQuery = ClassModel.find(
      { "enrolledStudents.student": studentId },
      {
        "course.subject": 1,
        "course.courseNum": 1,
        "term.semester": 1,
        "term.year": 1,
        // Include only one matching subdocument, not the whole array
        enrolledStudents: { $elemMatch: { student: studentId } },
      }
    ).lean();

    // Create query object for student's degree requirement waivers
    const degreeRequirementWaiversQuery = DegreeRequirementWaiver.find({ student: studentId })
      .select("_id waivedCourse term")
      .lean();

    const allMajors = [...majors, ...plannedMajors];
    const allMinors = [...minors, ...plannedMinors];

    // Create filters for major degree/admission requirements
    const majorRequirementsFilters = allMajors.map((major) => ({
      "major.majorName": major.majorName,
      "major.degree": major.degree,
      "version.semester": major.degreeRequirementsVersion.semester,
      "version.year": major.degreeRequirementsVersion.year,
    }));

    // Create filters for minor degree/admission requirements
    const minorRequirementsFilters = allMinors.map((minor) => ({
      "minor.minorName": minor.minorName,
      "version.semester": minor.degreeRequirementsVersion.semester,
      "version.year": minor.degreeRequirementsVersion.year,
    }));

    // Create query objects for major/minor degree requirements
    const majorDegreeRequirementsQuery =
      majorRequirementsFilters.length > 0
        ? MajorDegreeRequirements.find({
            $or: majorRequirementsFilters,
          }).lean()
        : Promise.resolve([]);
    const minorDegreeRequirementsQuery =
      minorRequirementsFilters.length > 0
        ? MinorDegreeRequirements.find({
            $or: minorRequirementsFilters,
          }).lean()
        : Promise.resolve([]);

    // Execute queries
    const [
      knownClasses,
      degreeRequirementWaivers,
      majorDegreeRequirements,
      minorDegreeRequirements,
    ] = await Promise.all([
      knownClassesQuery,
      degreeRequirementWaiversQuery,
      majorDegreeRequirementsQuery,
      minorDegreeRequirementsQuery,
    ]);

    // Acquire the latest admission requirements for each major and minor
    const majorAdmissionRequirements = [];
    const minorAdmissionRequirements = [];
    for (const major of allMajors) {
      const majorAdmissionReq = await MajorAdmissionRequirements.findOne({
        "major.majorName": major.majorName,
        "major.degree": major.degree,
      })
        .sort({ "version.year": -1, "version.semesterOrder": -1 })
        .lean();

      if (majorAdmissionReq) {
        majorAdmissionRequirements.push(majorAdmissionReq);
      }
    }
    for (const minor of allMinors) {
      const minorAdmissionReq = await MinorAdmissionRequirements.findOne({
        "minor.minorName": minor.minorName,
      })
        .sort({ "version.year": -1, "version.semesterOrder": -1 })
        .lean();

      if (minorAdmissionReq) {
        minorAdmissionRequirements.push(minorAdmissionReq);
      }
    }

    // Build list of classes to use for degree/admission requirement evaluation
    const classes = await buildClasses(
      knownClasses,
      unknownClasses,
      transferCourses,
      degreeRequirementWaivers
    );
    const classesWithNoWaivers = classes.filter((cls) => cls.type !== "degreeRequirementWaiver");

    // Evaluate the student's university-level graduation requirements
    const generalRequirements = evaluateUniversityGraduationRequirementsStatus(
      classesWithNoWaivers,
      student.collegeAcronym,
      student.cumGpa,
      student.cumCredits
    );

    // Evaluate the student's minor degree requirements
    for (const degreeRequirements of minorDegreeRequirements) {
      evaluateProgramRequirementsStatus(degreeRequirements.requirements, classes);

      // Evaluate the overall status of the minor degree requirements
      degreeRequirements.status = evaluateOverallRequirements(degreeRequirements.requirements);
    }

    // Evaluate the student's major degree requirements
    for (const degreeRequirements of majorDegreeRequirements) {
      // Evaluate the `requirements` list of the major degree requirements
      evaluateProgramRequirementsStatus(degreeRequirements.requirements, classes);

      /**
       * Add the status of a minor requirement to the `requirements` list if the major requires the
       * completion of a minor in a specific college.
       */
      if (degreeRequirements.minorRequired && degreeRequirements.minorCollege) {
        const minorRequirement = {
          _id: `minorRequirement ${degreeRequirements.minorCollege}`,
          name: `Completion of a Minor in ${
            `${getCollegeName(degreeRequirements.minorCollege)} (${
              degreeRequirements.minorCollege
            })` ?? degreeRequirements.minorCollege
          }`,
          type: "minorRequirement",
          applicableMinor: null,
          status: "unsatisfied",
        };

        // Only declared minors can satisfy minorRequirement
        const declaredMinorDegreeRequirements = minorDegreeRequirements.filter(
          (degreeRequirement) =>
            minors.some((minor) => minor.minorName === degreeRequirement.minor.minorName)
        );

        // Find an evaluated minor degree requirement that satisfies the major's minor requirement
        for (let i = 0; i < declaredMinorDegreeRequirements.length; i++) {
          const minor = await Program.findOne({
            name: declaredMinorDegreeRequirements[i].minor.minorName,
          }).lean();

          // Ensure the minor exists on SAM (the following condition is normally always false)
          if (!minor) {
            continue;
          }

          // Ensure the minor belongs to the specified college
          if (degreeRequirements.minorCollege !== minor.collegeAcronym) {
            continue;
          }

          /* istanbul ignore else */
          /**
           * Test Case Note: The else if block can only ever realistically run if there exists two
           * minors other than BIO in SAM.
           */
          if (minorRequirement.status === "unsatisfied") {
            minorRequirement.applicableMinor = getProgramName(minor.name) ?? minor.name;
            minorRequirement.status = declaredMinorDegreeRequirements[i].status;
          } else if (
            minorRequirement.status === "pending" &&
            declaredMinorDegreeRequirements[i].status === "satisfied"
          ) {
            minorRequirement.applicableMinor = getProgramName(minor.name) ?? minor.name;
            minorRequirement.status = "satisfied";
            break;
          }
        }

        degreeRequirements.requirements.push(minorRequirement);
      }

      // Determine the overall status of the major degree requirements
      degreeRequirements.status = evaluateOverallRequirements(degreeRequirements.requirements);
    }

    // Evaluate each admission requirements
    for (const admissionRequirements of [
      ...majorAdmissionRequirements,
      ...minorAdmissionRequirements,
    ]) {
      /* istanbul ignore next */
      evaluateAdmissionRequirementsStatus(
        admissionRequirements,
        classesWithNoWaivers,
        student.cumGpa
      );
    }

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, {
      collegeAcronym: getCollegeName(student.collegeAcronym) ?? student.collegeAcronym,
      majors: majors.map((major) => ({
        code: major.majorName,
        degree: major.degree,
        label: `${getProgramName(major.majorName) ?? major} (${major.degree})`,
      })),
      plannedMajors: plannedMajors.map((major) => ({
        code: major.majorName,
        degree: major.degree,
        label: `${getProgramName(major.majorName) ?? major} (${major.degree})`,
      })),
      minors: minors.map((minor) => ({
        code: minor.minorName,
        label: getProgramName(minor.minorName) ?? minor,
      })),
      plannedMinors: plannedMinors.map((minor) => ({
        code: minor.minorName,
        label: getProgramName(minor.minorName) ?? minor,
      })),
      declaredPrograms: {
        generalRequirements,
        majorDegreeRequirements: majorsToMajorDegreeRequirements(majors, majorDegreeRequirements),
        minorDegreeRequirements: minorsToMinorDegreeRequirements(minors, minorDegreeRequirements),
        majorAdmissionRequirements: majorsToMajorAdmissionRequirements(
          majors,
          majorAdmissionRequirements
        ),
        minorAdmissionRequirements: minorsToMinorAdmissionRequirements(
          minors,
          minorAdmissionRequirements
        ),
      },
      plannedPrograms: {
        majorDegreeRequirements: majorsToMajorDegreeRequirements(
          plannedMajors,
          majorDegreeRequirements
        ),
        minorDegreeRequirements: minorsToMinorDegreeRequirements(
          plannedMinors,
          minorDegreeRequirements
        ),
        majorAdmissionRequirements: majorsToMajorAdmissionRequirements(
          plannedMajors,
          majorAdmissionRequirements
        ),
        minorAdmissionRequirements: minorsToMinorAdmissionRequirements(
          plannedMinors,
          minorAdmissionRequirements
        ),
      },
    });
  } catch (error) {
    /* istanbul ignore next */
    logger.error(error);
    /* istanbul ignore next */
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to retrieve student's degree and admission requirements status."
    );
  }
}

/**
 * Returns a new array populated with the degree requirements of the corresponding majors in
 * `majors`.
 *
 * @param {[*]} majors
 * @param {[*]} majorDegreeRequirements
 */
function majorsToMajorDegreeRequirements(majors, majorDegreeRequirements) {
  return majors.map((major) => {
    const degreeRequirements = majorDegreeRequirements.find(
      (degreeRequirements) =>
        major.majorName === degreeRequirements.major.majorName &&
        major.degree === degreeRequirements.major.degree &&
        major.degreeRequirementsVersion.semester === degreeRequirements.version.semester &&
        major.degreeRequirementsVersion.year === degreeRequirements.version.year
    );

    if (degreeRequirements) {
      degreeRequirements.major.label = `${
        getProgramName(degreeRequirements.major.majorName) ?? degreeRequirements.major.majorName
      } (${degreeRequirements.major.degree})`;
      return degreeRequirements;
    }

    /**
     * Indicate the major degree requirements are unknown if it could not be found for the
     * specified major.
     */
    return {
      _id: `${major.majorName} ${major.degree} (Degree)`,
      type: "unknownMajorDegreeRequirements",
      major: {
        label: `${getProgramName(major.majorName) ?? major.majorName} (${major.degree})`,
      },
      version: major.degreeRequirementsVersion,
    };
  });
}

/**
 * Returns a new array populated with the admission requirements of the corresponding majors in
 * `majors`.
 *
 * @param {[*]} majors
 * @param {[*]} majorAdmissionRequirements
 */
/* istanbul ignore next */
function majorsToMajorAdmissionRequirements(majors, majorAdmissionRequirements) {
  return majors.map((major) => {
    const admissionRequirements = majorAdmissionRequirements.find(
      (admissionRequirements) =>
        major.majorName === admissionRequirements.major.majorName &&
        major.degree === admissionRequirements.major.degree
    );

    if (admissionRequirements) {
      admissionRequirements.major.label = `${
        getProgramName(admissionRequirements.major.majorName) ??
        admissionRequirements.major.majorName
      } (${admissionRequirements.major.degree})`;
      return admissionRequirements;
    }

    /**
     * Indicate the major admission requirements are unknown if it could not be found for the
     * specified major.
     */
    return {
      _id: `${major.majorName} ${major.degree} (Admission)`,
      type: "unknownMajorAdmissionRequirements",
      major: {
        label: `${getProgramName(major.majorName) ?? major.majorName} (${major.degree})`,
      },
    };
  });
}

/**
 * Returns a new array populated with the degree requirements of the corresponding minors in
 * `minors`.
 *
 * @param {[*]} minors
 * @param {[*]} minorDegreeRequirements
 */
function minorsToMinorDegreeRequirements(minors, minorDegreeRequirements) {
  return minors.map((minor) => {
    const degreeRequirements = minorDegreeRequirements.find(
      (degreeRequirements) =>
        minor.minorName === degreeRequirements.minor.minorName &&
        minor.degreeRequirementsVersion.semester === degreeRequirements.version.semester &&
        minor.degreeRequirementsVersion.year === degreeRequirements.version.year
    );

    if (degreeRequirements) {
      degreeRequirements.minor.label =
        getProgramName(degreeRequirements.minor.minorName) ?? degreeRequirements.minor.minorName;
      return degreeRequirements;
    }

    // Indicate the minor requirements are unknown if it could not be found for the specified minor.
    return {
      _id: `${minor.minorName} (Degree)`,
      type: "unknownMinorDegreeRequirements",
      minor: {
        label: getProgramName(minor.minorName) ?? minor.minorName,
      },
      version: minor.degreeRequirementsVersion,
    };
  });
}

/**
 * Returns a new array populated with the admission requirements of the corresponding minors in
 * `minors`.
 *
 * @param {[*]} minors
 * @param {[*]} minorAdmissionRequirements
 */
/* istanbul ignore next */
function minorsToMinorAdmissionRequirements(minors, minorAdmissionRequirements) {
  return minors.map((minor) => {
    const admissionRequirements = minorAdmissionRequirements.find(
      (admissionRequirements) => minor.minorName === admissionRequirements.minor.minorName
    );

    if (admissionRequirements) {
      admissionRequirements.minor.label =
        getProgramName(admissionRequirements.minor.minorName) ??
        admissionRequirements.minor.minorName;
      return admissionRequirements;
    }

    /**
     * Indicate the minor admission requirements are unknown if it could not be found for the
     * specified minor.
     */
    return {
      _id: `${minor.minorName} (Admission)`,
      type: "unknownMinorAdmissionRequirements",
      minor: {
        label: getProgramName(minor.minorName) ?? minor.minorName,
      },
    };
  });
}
