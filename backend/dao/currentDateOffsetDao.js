import mongoose from "mongoose";
import ShareMessages from "../models/shareMessages.js";
import DateOffsetModel from "../models/dateOffsetModel.js";

export default class CurrentDateOffsetDao {
  /**
   * Edits the current date offset in the database.
   * @param {*} newOffset - The new offset value. Format: { hour: Number, day: Number, month: Number, year: Number }
   * @returns {Promise<{success: boolean, message: string}>} - The result of the operation.
   */
  static async editCurrentDateOffset(newOffset) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await DateOffsetModel.findOneAndUpdate(
          {},
          { $set: newOffset },
          {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
            runValidators: true,
            sort: { _id: 1 },
            session
          }
        );
      });
      return {
        success: true,
        code: 200,
        message: ShareMessages.SUCCESS,
      };
    } catch (error) {
      return {
        success: false,
        code: 500,
        message: ShareMessages.DATABASE_ERROR,
      };
    } finally {
      session.endSession();
    }
  }

  /**
   * Retrieves the current date offset from the database.
   * @returns {Promise<{success: boolean, data?: Object, message: string}>} - The result of the operation.
   */
  static async getCurrentDateOffset() {
    try {
      const offset = await DateOffsetModel.findOne({}, null, { lean: true });
      if (!offset) {
        return {
          success: true,
          code: 200,
          message: ShareMessages.NOT_FOUND,
          data: { hour: 0, day: 0, month: 0, year: 0 },
        };
      }
      return {
        success: true,
        code: 200,
        message: ShareMessages.SUCCESS,
        data: offset,
      };
    } catch (error) {
      return {
        success: false,
        code: 500,
        message: ShareMessages.DATABASE_ERROR,
      };
    }
  }
}
