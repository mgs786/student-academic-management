import { ProgramAddRequest, ProgramDropRequest } from "../../models/programChangeRequestModel.js";
import { Student } from "../../models/userModel.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";

export async function getStudentProgramChangeRequests(req, res) {
  try {
    const studentId = req.authUser._id;

    // Verify student exists
    const student = await Student.findById(studentId);
    if (!student) {
      return Result.failure(res, 404, ShareMessages.NOT_FOUND);
    }

    // Get all requests for this student
    const addRequests = await ProgramAddRequest.find({
      "requestingStudent.studentRef": studentId
    })
      .populate("requestedProgram.programRef")
      .populate("evaluatedBy", "sbuId name email")
      .sort({ createdAt: -1 })
      .lean();

    const dropRequests = await ProgramDropRequest.find({
      "requestingStudent.studentRef": studentId
    })
      .populate("requestedProgram.programRef")
      .populate("evaluatedBy", "sbuId name email")
      .sort({ createdAt: -1 })
      .lean();

    const allRequests = [...addRequests, ...dropRequests];

    return Result.success(res, 200, ShareMessages.SUCCESS, {
      requests: allRequests,
      count: allRequests.length
    });
  } catch (error) {
    logger.error(`Error fetching student program change requests: ${error.message}`);
    return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
  }
}


