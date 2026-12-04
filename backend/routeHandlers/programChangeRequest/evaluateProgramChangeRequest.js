import { ProgramAddRequest, ProgramDropRequest } from "../../models/programChangeRequestModel.js";
import { Student, AcademicAdvisor } from "../../models/userModel.js";
import Program from "../../models/programModel.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";
import { getCurrentTerm } from "../../services/termUtils.js";
import { AdmissionRequirements } from "../../models/admissionRequirementsModel.js";
import ClassModel from "../../models/classModel.js";
import { buildClasses } from "../degreeRequirements/services/buildClasses.js";
import { evaluateAdmissionRequirementsStatus } from "../degreeRequirements/services/evaluateAdmissionRequirementsStatus.js";
import { evaluateOverallRequirements } from "../degreeRequirements/services/evaluateOverallRequirements.js";

export async function evaluateProgramChangeRequest(req, res) {
  try {
    const advisorId = req.authUser._id;
    const { requestId } = req.params;
    const { accepted, note } = req.body;

    // Validate request body
    if (typeof accepted !== "boolean") {
      return Result.failure(res, 400, "accepted field must be a boolean");
    }

    // Get advisor
    const advisor = await AcademicAdvisor.findById(advisorId);
    if (!advisor) {
      return Result.failure(res, 404, ShareMessages.NOT_FOUND);
    }

    // Find the request (try both add and drop)
    let request = await ProgramAddRequest.findById(requestId)
      .populate("requestingStudent.studentRef")
      .populate("requestedProgram.programRef");

    if (!request) {
      request = await ProgramDropRequest.findById(requestId)
        .populate("requestingStudent.studentRef")
        .populate("requestedProgram.programRef");
    }

    if (!request) {
      return Result.failure(res, 404, "Request not found");
    }

    // Check if request is already evaluated
    if (request.accepted !== null) {
      return Result.failure(res, 400, "Request has already been evaluated");
    }

    // Verify advisor has permission to evaluate this request
    const program = request.requestedProgram.programRef;
    let hasPermission = false;

    if (advisor.level === "university") {
      hasPermission = true;
    } else if (advisor.level === "college") {
      // CEAS advisors can evaluate CEAS transfer requests
      if (request.requestType === "add" && request.requestToTransferIntoCeas) {
        hasPermission = advisor.collegeAcronyms && advisor.collegeAcronyms.includes("CEAS");
      } else if (program && program.collegeAcronym) {
        hasPermission =
          advisor.collegeAcronyms && advisor.collegeAcronyms.includes(program.collegeAcronym);
      }
    } else if (advisor.level === "department") {
      if (program && program.name) {
        hasPermission = advisor.subjects && advisor.subjects.includes(program.name);
      }
    }

    if (!hasPermission) {
      return Result.failure(res, 403, "You do not have permission to evaluate this request");
    }

    // Update request
    request.accepted = accepted;
    request.evaluatedBy = advisorId;
    await request.save();

    // If accepted, update student's majors/minors
    if (accepted) {
      // Get student ID - handle both populated and non-populated references
      const studentId =
        request.requestingStudent.studentRef?._id || request.requestingStudent.studentRef;
      const student = await Student.findById(studentId);
      if (!student) {
        logger.error(`Student not found with ID: ${studentId}`);
        return Result.failure(res, 404, "Student not found");
      }

      const currentTerm = await getCurrentTerm();
      const programType = request.requestedProgram.type;
      const programName = request.requestedProgram.programName;

      if (request.requestType === "add") {
        if (programType === "major") {
          // Add to majors
          student.majors.push({
            majorName: programName,
            degree: request.requestedProgram.degree,
            degreeRequirementsVersion: currentTerm,
          });

          // Remove from plannedMajors if exists
          student.plannedMajors = student.plannedMajors.filter(
            (m) => !(m.majorName === programName && m.degree === request.requestedProgram.degree)
          );

          // Update collegeAcronym if transferring to CEAS
          if (request.requestToTransferIntoCeas && program.collegeAcronym === "CEAS") {
            student.collegeAcronym = "CEAS";
          }
        } else {
          // Add to minors
          student.minors.push({
            minorName: programName,
            degreeRequirementsVersion: currentTerm,
          });

          // Remove from plannedMinors if exists
          student.plannedMinors = student.plannedMinors.filter((m) => m.minorName !== programName);
        }

        let filter;
        if (programType === "major") {
          filter = {
            "major.majorName": request.requestedProgram.programName,
            "major.degree": request.requestedProgram.degree,
          };
        } else {
          filter = { "minor.minorName": request.requestedProgram.programName };
        }

        // Query for the latest version of the program's admission requirements
        const admissionReq = await AdmissionRequirements.findOne(filter)
          .sort({ "version.year": -1, "version.semesterOrder": -1 })
          .lean();

        if (admissionReq) {
          const { cumGpa, unknownClasses, transferCourses } = student;

          const knownClasses = await ClassModel.find(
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

          const classes = await buildClasses(knownClasses, unknownClasses, transferCourses, []);

          // Evaluate the student's admission requirements status for the specified program
          evaluateAdmissionRequirementsStatus(admissionReq, classes, cumGpa);

          // Add audit log entry if admission requirements were waived
          if (admissionReq.status !== "satisfied") {
            student.auditLogEntries.unshift({
              placedBy: `${req.authUser.name.first} ${req.authUser.name.last}`,
              actionType: "WAIVE ADMISSION REQUIREMENTS",
              actionDescription:
                programType === "major"
                  ? `${request.requestedProgram.programName} (${request.requestedProgram.degree}) Major Admission Requirements Waived`
                  : `${request.requestedProgram.programName} Minor Admission Requirements Waived`,
            });
            logger.debug("Shifting.");
          }
        }

        // Add audit log entry to indicate notify of official major/minor declaration
        student.auditLogEntries.unshift({
          placedBy: `${req.authUser.name.first} ${req.authUser.name.last}`,
          actionType: `DECLARED ${programType.toUpperCase()}`,
          actionDescription:
            programType === "major"
              ? `${request.requestedProgram.programName} (${request.requestedProgram.degree}) Major Declared`
              : `${request.requestedProgram.programName} Minor Declared`,
        });
      } else {
        // Drop request
        if (programType === "major") {
          const originalLength = student.majors.length;

          student.majors = student.majors.filter(
            (m) => !(m.majorName === programName && m.degree === request.requestedProgram.degree)
          );

          // Create audit log entry if a major was actually dropped
          if (originalLength !== student.majors.length) {
            student.auditLogEntries.unshift({
              placedBy: `${req.authUser.name.first} ${req.authUser.name.last}`,
              actionType: `DROPPED MAJOR`,
              actionDescription: `${request.requestedProgram.programName} (${request.requestedProgram.degree}) Major Dropped`,
            });
          }
        } else {
          const originalLength = student.minors.length;

          student.minors = student.minors.filter((m) => m.minorName !== programName);

          // Create audit log entry if a minor was actually dropped
          if (originalLength !== student.minors.length) {
            student.auditLogEntries.unshift({
              placedBy: `${req.authUser.name.first} ${req.authUser.name.last}`,
              actionType: `DROPPED MINOR`,
              actionDescription: `${request.requestedProgram.programName} Minor Dropped`,
            });
          }
        }
      }

      // Sanitize plannedSchedule to ensure all courses have required credits field
      // This fixes validation errors where courses are missing the credits field
      if (student.plannedSchedule && student.plannedSchedule.plannedTerms) {
        for (const term of student.plannedSchedule.plannedTerms) {
          if (term.plannedCourses && Array.isArray(term.plannedCourses)) {
            for (const course of term.plannedCourses) {
              // If credits is missing (undefined/null), set it from workload
              if (course.credits == null) {
                const workloadNum = Number(course.workload);
                if (Number.isFinite(workloadNum) && workloadNum > 0) {
                  course.credits = workloadNum;
                } else {
                  // Default to 0 if workload is also missing or invalid
                  course.credits = 0;
                }
              }
            }
          }
        }
      }

      await student.save();

      // Log the successful update
      const action = request.requestType === "add" ? "added to" : "removed from";
      const programTypeLabel = programType === "major" ? "major" : "minor";
      logger.info(
        `Program change request accepted: ${programTypeLabel} "${programName}" ${action} student ${student.sbuId}'s profile`
      );
    }

    const message = accepted
      ? `Request ${
          request.requestType === "add" ? "accepted" : "processed"
        } successfully. Student profile has been updated.`
      : "Request rejected successfully.";

    return Result.success(res, 200, message, {
      requestId: request._id,
      accepted: accepted,
    });
  } catch (error) {
    logger.error(`Error evaluating program change request: ${error.message}`);
    return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
  }
}
