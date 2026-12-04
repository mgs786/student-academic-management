import { ProgramChangeRequest } from "../../models/programChangeRequestModel.js";
import { AdmissionRequirements } from "../../models/admissionRequirementsModel.js";
import { Student } from "../../models/userModel.js";
import { StatusCodes } from "http-status-codes";
import Joi from "joi";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { buildClasses } from "../degreeRequirements/services/buildClasses.js";
import { evaluateAdmissionRequirementsStatus } from "../degreeRequirements/services/evaluateAdmissionRequirementsStatus.js";
import { getProgramName } from "../../memoryStore/subjectToProgramNameMap.js";
import { logger } from "../../config/logger.js";
import ClassModel from "../../models/classModel.js";

const reqParamsSchema = Joi.object({
  requestId: Joi.string().required(),
});

export async function getAdmissionRequirementsStatus(req, res) {
  try {
    // Validate shape of request's body
    const { error, value } = reqParamsSchema.validate(req.params);
    if (error) {
      logger.error(error);
      return Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
    }

    // Verify the specified program change request exists
    const request = await ProgramChangeRequest.findById(value.requestId).lean();
    if (!request) {
      logger.error(`Program change request (_id: ${value.requestId}) not found.`);
      return Result.failure(res, StatusCodes.NOT_FOUND, "Program change request not found.");
    }

    const { requestType, evaluatedBy, requestedProgram, requestingStudent } = request;

    // Verify the request is an "add" request
    if (requestType === "drop") {
      const errMsg = "There is no admission requirements status associated with a drop request.";
      return Result.failure(res, StatusCodes.UNAUTHORIZED, errMsg);
    }

    // Verify the request has not been evaluated
    if (evaluatedBy !== null) {
      const errMsg =
        "You cannot view the admission requirements status of an already evaluated request.";
      return Result.failure(res, StatusCodes.UNAUTHORIZED, errMsg);
    }

    // Determine whether the requested program is a major or a minor
    let filter;
    if (requestedProgram.type === "major") {
      filter = {
        "major.majorName": requestedProgram.programName,
        "major.degree": requestedProgram.degree,
      };
    } else {
      filter = { "minor.minorName": requestedProgram.programName };
    }

    // Query for the latest version of the program's admission requirements
    const admissionReq = await AdmissionRequirements.findOne(filter)
      .sort({ "version.year": -1, "version.semesterOrder": -1 })
      .lean();

    // Return successful response if the program has no admission requirements
    if (!admissionReq) {
      return Result.success(
        res,
        StatusCodes.OK,
        ShareMessages.SUCCESS,
        requestedProgram.type === "major"
          ? {
              admissionReq: {
                _id: `unknownMajorAdmissionRequirements ${requestedProgram.programName} ${requestedProgram.degree}`,
                type: "unknownMajorAdmissionRequirements",
                major: {
                  label: `${
                    getProgramName(requestedProgram.programName) ?? requestedProgram.programName
                  } (${requestedProgram.degree})`,
                },
              },
            }
          : {
              admissionReq: {
                _id: `unknownMinorAdmissionRequirements ${requestedProgram.programName}`,
                type: "unknownMinorAdmissionRequirements",
                minor: {
                  label:
                    getProgramName(requestedProgram.programName) ?? requestedProgram.programName,
                },
              },
            }
      );
    }

    /* --- Compile the student's known classes, unknown classes, and transfer courses.  --- */

    const student = await Student.findById(requestingStudent.studentRef)
      .select("cumGpa unknownClasses transferCourses")
      .lean();

    // Ensure student with the specified _id exists
    if (!student) {
      logger.error(`Student (_id: ${requestingStudent.studentRef}) not found.`);
      return Result.failure(res, StatusCodes.NOT_FOUND, "Student not found.");
    }

    const { cumGpa, unknownClasses, transferCourses } = student;

    const knownClasses = await ClassModel.find(
      { "enrolledStudents.student": requestingStudent.studentRef },
      {
        "course.subject": 1,
        "course.courseNum": 1,
        "term.semester": 1,
        "term.year": 1,
        // Include only one matching subdocument, not the whole array
        enrolledStudents: { $elemMatch: { student: requestingStudent.studentRef } },
      }
    ).lean();

    const classes = await buildClasses(knownClasses, unknownClasses, transferCourses, []);

    // Evaluate the student's admission requirements status for the specified program
    evaluateAdmissionRequirementsStatus(admissionReq, classes, cumGpa);

    // Include full name of program if available
    if (admissionReq.type === "majorAdmissionRequirements") {
      admissionReq.major.label = `${
        getProgramName(admissionReq.major.majorName) ?? admissionReq.major.majorName
      } (${admissionReq.major.degree})`;
    } else {
      admissionReq.minor.label =
        getProgramName(admissionReq.minor.minorName) ?? admissionReq.minor.minorName;
    }

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, {
      admissionReq,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to retrieve student's admission requirements status."
    );
  }
}
