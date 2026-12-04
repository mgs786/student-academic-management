import { StatusCodes } from "http-status-codes";
import { AcademicAdvisor } from "../../models/userModel.js";
import Result from "../../models/result.js";

export async function getAcademicAdvisorSearchCriteria(req, res) {
  try {
    // Create queries for search criteria
    const departmentsQuery = AcademicAdvisor.distinct("subjects", { subjects: { $ne: null } });
    const collegeAcronymsQuery = AcademicAdvisor.distinct("collegeAcronyms", {
      collegeAcronyms: { $ne: null },
    });

    const [departments, collegeAcronyms] = await Promise.all([
      departmentsQuery,
      collegeAcronymsQuery,
    ]);

    Result.success(res, StatusCodes.OK, "Success", {
      searchCriteria: {
        departments, // [String]
        collegeAcronyms, // [String]
      },
    });
  } catch (error) {
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch search criteria."
    );
  }
}
