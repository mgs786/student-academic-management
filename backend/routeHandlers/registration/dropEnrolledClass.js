import ClassModel from "../../models/classModel.js";

/**
 * Drop multiple enrolled classes for a student.
 * Request body should contain:
 * {
 *   classIds: ["class_id_1", "class_id_2", ...],
 *   studentId?: "student_id" // optional if authenticated student dropping their own class
 * }
 */
export async function dropEnrolledClass(req, res) {
  try {
    const authStudentId = req.headers["x-test-student-id"] || req.authUser?._id;
    const { classIds, studentId } = req.body || {};

    const targetStudentId = studentId || authStudentId;

    if (!targetStudentId) {
      return res.status(401).json({
        message: "Unauthorized. Student ID not found.",
        data: null,
      });
    }

    if (!Array.isArray(classIds) || classIds.length === 0) {
      return res.status(400).json({
        message: "Invalid request. Please provide classIds (array with at least one entry).",
        data: null,
      });
    }

    const removalResults = [];

    for (const currentClassId of classIds) {
      try {
        if (!currentClassId) {
          removalResults.push({
            classId: null,
            success: false,
            message: "Invalid classId.",
          });
          continue;
        }

        const targetClass = await ClassModel.findById(currentClassId);

        if (!targetClass) {
          removalResults.push({
            classId: currentClassId.toString(),
            success: false,
            message: "Class not found.",
          });
          continue;
        }

        const initialEnrollmentCount = targetClass.enrolledStudents.length;
        const initialWaitlistLength = targetClass.waitlist.length;

        const enrolledIndex = targetClass.enrolledStudents.findIndex(
          (enrolledEntry) => enrolledEntry.student.toString() === targetStudentId.toString()
        );

        if (enrolledIndex !== -1) {
          targetClass.enrolledStudents.splice(enrolledIndex, 1);
          await targetClass.save();

          removalResults.push({
            classId: currentClassId.toString(),
            success: true,
            message: "Successfully dropped class.",
            removedFrom: "enrolled",
            enrollmentSizeChange: initialEnrollmentCount - targetClass.enrolledStudents.length,
          });
          continue;
        }

        const waitlistIndex = targetClass.waitlist.findIndex(
          (waitlistedId) => waitlistedId.toString() === targetStudentId.toString()
        );

        if (waitlistIndex !== -1) {
          targetClass.waitlist.splice(waitlistIndex, 1);
          await targetClass.save();

          removalResults.push({
            classId: currentClassId.toString(),
            success: true,
            message: "Successfully removed from waitlist.",
            removedFrom: "waitlist",
            waitlistSizeChange: initialWaitlistLength - targetClass.waitlist.length,
          });
          continue;
        }

        removalResults.push({
          classId: currentClassId.toString(),
          success: false,
          message: "Student is neither enrolled nor waitlisted for this class.",
        });
      } catch (classError) {
        console.error(`Error dropping class ${currentClassId}:`, classError);
        removalResults.push({
          classId: currentClassId?.toString() || "unknown",
          success: false,
          message: "Error processing this removal.",
        });
      }
    }

    const successCount = removalResults.filter((r) => r.success).length;
    const failureCount = removalResults.filter((r) => !r.success).length;

    return res.status(200).json({
      message: "Success",
      data: {
        studentId: targetStudentId.toString(),
        removalResults,
        summary: {
          total: removalResults.length,
          successful: successCount,
          failed: failureCount,
        },
      },
    });
  } catch (error) {
    console.error("Error in dropEnrolledClass:", error);
    return res.status(500).json({
      message: "Internal server error. Unexpected failure in dropping class.",
      data: null,
    });
  }
}


