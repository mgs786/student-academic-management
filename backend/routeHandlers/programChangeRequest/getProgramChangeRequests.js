import { ProgramAddRequest, ProgramDropRequest } from "../../models/programChangeRequestModel.js";
import { AcademicAdvisor } from "../../models/userModel.js";
import Program from "../../models/programModel.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";

export async function getProgramChangeRequests(req, res) {
  try {
    const advisorId = req.authUser._id;
    const { status, requestType } = req.query; // status: 'pending' | 'evaluated', requestType: 'add' | 'drop'

    // Get advisor details
    const advisor = await AcademicAdvisor.findById(advisorId).lean();
    if (!advisor) {
      return Result.failure(res, 404, ShareMessages.NOT_FOUND);
    }

    let query = {};
    let requests = [];

    // Filter by status
    if (status === "pending") {
      query.accepted = null;
    } else if (status === "evaluated") {
      query.accepted = { $ne: null };
    }

    // Filter by request type
    if (requestType === "add") {
      requests = await ProgramAddRequest.find(query)
        .populate("requestingStudent.studentRef", "sbuId name email")
        .populate("requestedProgram.programRef")
        .populate("evaluatedBy", "sbuId name email")
        .sort({ createdAt: -1 })
        .lean();
    } else if (requestType === "drop") {
      requests = await ProgramDropRequest.find(query)
        .populate("requestingStudent.studentRef", "sbuId name email")
        .populate("requestedProgram.programRef")
        .populate("evaluatedBy", "sbuId name email")
        .sort({ createdAt: -1 })
        .lean();
    } else {
      // Get both types
      const addRequests = await ProgramAddRequest.find(query)
        .populate("requestingStudent.studentRef", "sbuId name email")
        .populate("requestedProgram.programRef")
        .populate("evaluatedBy", "sbuId name email")
        .sort({ createdAt: -1 })
        .lean();
      
      const dropRequests = await ProgramDropRequest.find(query)
        .populate("requestingStudent.studentRef", "sbuId name email")
        .populate("requestedProgram.programRef")
        .populate("evaluatedBy", "sbuId name email")
        .sort({ createdAt: -1 })
        .lean();
      
      requests = [...addRequests, ...dropRequests];
    }

    // Filter requests based on advisor level and permissions
    const filteredRequests = requests.filter(request => {
      // University-level advisors can see all requests
      if (advisor.level === "university") {
        return true;
      }

      // College-level advisors (e.g., CEAS advisors)
      if (advisor.level === "college") {
        // CEAS advisors can see CEAS transfer requests (only for add requests)
        if (request.requestToTransferIntoCeas) {
          return advisor.collegeAcronyms && advisor.collegeAcronyms.includes("CEAS");
        }
        
        // College advisors can see requests for programs in their colleges
        const program = request.requestedProgram?.programRef;
        if (program && program.collegeAcronym) {
          return advisor.collegeAcronyms && advisor.collegeAcronyms.includes(program.collegeAcronym);
        }
      }

      // Department-level advisors
      if (advisor.level === "department") {
        // Department advisors can see requests for programs in their departments
        const program = request.requestedProgram?.programRef;
        if (program && program.name) {
          return advisor.subjects && advisor.subjects.includes(program.name);
        }
      }

      return false;
    });

    return Result.success(res, 200, ShareMessages.SUCCESS, {
      requests: filteredRequests,
      count: filteredRequests.length
    });
  } catch (error) {
    logger.error(`Error fetching program change requests: ${error.message}`);
    return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
  }
}
