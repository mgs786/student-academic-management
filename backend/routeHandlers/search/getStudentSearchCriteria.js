import { StatusCodes } from "http-status-codes";
import { Student } from "../../models/userModel.js";
import Result from "../../models/result.js";

export async function getStudentSearchCriteria(req, res) {
  try {
    // Create queries for search criteria
    const majorsQuery = Student.distinct("majors.majorName");
    const minorsQuery = Student.distinct("minors.minorName");
    const areaOfInterestsQuery = Student.distinct("aoi", { aoi: { $ne: null } });
    const collegeAcronymsQuery = Student.distinct("collegeAcronym", {
      collegeAcronym: { $ne: null },
    });
    const actualGraduationTermsQuery = Student.aggregate([
      { $match: { actualGraduationTerm: { $ne: null } } },
      {
        $group: {
          _id: {
            semester: "$actualGraduationTerm.semester",
            semesterOrder: "$actualGraduationTerm.semesterOrder",
            year: "$actualGraduationTerm.year",
          },
        },
      },
      { $replaceRoot: { newRoot: "$_id" } }, // Make grouped fields top-level fields
      { $sort: { year: 1, semesterOrder: 1 } },
      { $project: { year: 1, semester: 1 } },
    ]);

    // Execute queries for search criteria
    let [majors, minors, areaOfInterests, collegeAcronyms, actualGraduationTerms] =
      await Promise.all([
        majorsQuery,
        minorsQuery,
        areaOfInterestsQuery,
        collegeAcronymsQuery,
        actualGraduationTermsQuery,
      ]);

    Result.success(res, StatusCodes.OK, "Success", {
      searchCriteria: {
        majors, // [String]
        minors, // [String]
        areaOfInterests, // [String]
        collegeAcronyms, // [String]
        actualGraduationTerms, // [{ semester: String, year: Number }]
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
