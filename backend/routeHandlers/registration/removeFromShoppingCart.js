import { Student } from "../../models/userModel.js";

/**
 * Remove multiple courses from student's shopping cart
 * Request body should contain:
 * {
 *   classIds: ["class_id_1", "class_id_2", ...]
 * }
 */
export async function removeFromShoppingCart(req, res) {
  try {
    // TEMPORARY: For testing without auth, accept student ID from header
    const studentId = req.headers["x-test-student-id"] || req.authUser?._id;
    if (!studentId) {
      return res.status(401).json({
        message: "Unauthorized. Student ID not found.",
        data: null,
      });
    }

    const { classIds } = req.body;

    // Validate request body
    if (!classIds || !Array.isArray(classIds) || classIds.length === 0) {
      return res.status(400).json({
        message: "Invalid request. Please provide an array of classIds to remove.",
        data: null,
      });
    }

    // Fetch the student
    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        message: "Student not found.",
        data: null,
      });
    }

    // Track initial cart size
    const initialCartSize = student.shoppingCart.length;

    // Array to store results for each classId
    const removalResults = [];

    // Process each classId to remove
    for (const classId of classIds) {
      try {
        if (!classId) {
          removalResults.push({
            classId: null,
            success: false,
            message: "Invalid classId.",
          });
          continue;
        }

        // Check if class exists in shopping cart
        const classIndex = student.shoppingCart.findIndex(
          (cartItem) => cartItem.classId.toString() === classId.toString()
        );

        if (classIndex === -1) {
          removalResults.push({
            classId: classId.toString(),
            success: false,
            message: "Class not found in shopping cart.",
          });
          continue;
        }

        // Remove from shopping cart
        student.shoppingCart.splice(classIndex, 1);

        removalResults.push({
          classId: classId.toString(),
          success: true,
          message: "Successfully removed from shopping cart.",
        });
      } catch (classError) {
        console.error(`Error removing class ${classId}:`, classError);
        removalResults.push({
          classId: classId?.toString() || "unknown",
          success: false,
          message: "Error processing this removal.",
        });
      }
    }

    // Save the student document
    await student.save();

    // Count successes and failures
    const successCount = removalResults.filter((r) => r.success).length;
    const failureCount = removalResults.filter((r) => !r.success).length;

    return res.status(200).json({
      message: "Success",
      data: {
        removalResults,
        summary: {
          total: removalResults.length,
          successful: successCount,
          failed: failureCount,
        },
        removedCount: initialCartSize - student.shoppingCart.length,
        remainingCartItems: student.shoppingCart.length,
      },
    });
  } catch (error) {
    console.error("Error in removeFromShoppingCart:", error);
    return res.status(500).json({
      message: "Internal server error. Unexpected failure in removing courses from shopping cart.",
      data: null,
    });
  }
}
