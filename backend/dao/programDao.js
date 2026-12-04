import { StatusCodes } from "http-status-codes";
import Program from "../models/programModel.js";
import ShareMessages from "../models/shareMessages.js";

export default class ProgramDao {
    /**
     * Get all programs by type (major or minor)
     * @param {"major" | "minor"} requestType "major" or "minor"
     * @returns 
     */
  static async getAllProgramsByType(requestType) {
    let data = null;
    if (requestType === "major") 
      data = await Program.find({ type: "major" });
    else if (requestType === "minor") 
      data = await Program.find({ type: "minor" });
    if (data) {
      return { 
        success: true,
        code: StatusCodes.OK,
        message: ShareMessages.SUCCESS,
        data: data 
      };
    } else {
      return { 
        success: false,
        code: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ShareMessages.DATABASE_ERROR 
      };
    }
  }
}
