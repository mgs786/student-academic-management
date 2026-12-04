import mongoose from 'mongoose';
import AcademicCalendar from '../models/academicCalendarModel.js'
import ShareMessages from '../models/shareMessages.js';
import { logger } from '../config/logger.js';
import RegistrationSchedule from '../models/registrationScheduleModel.js';
import { AcademicCalendarLog } from '../models/importLogModel.js';

export default class AcademicCalendarDao {
    /**
     * Imports an academic calendar into the database.
     * @param {Object} academic_calendar - The academic calendar data to import.
     * @param {String} registrarId - ObjectId of the registrar performing the import.
     * @returns {Promise<Object>} - The result of the import operation.
     */
    static async importAcademicCalendar(academic_calendar, registrarId) {
        // 1. Delete existing academic calendar entries
        const deleteResult = await this.deleteAcademicCalendar(academic_calendar.term);
        if (!deleteResult.success) 
            return deleteResult;

        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                // 2. Insert new academic calendar entries
                const newAcademicCalendar = new AcademicCalendar(academic_calendar);
                await newAcademicCalendar.save({ session });

                await AcademicCalendarLog.create({
                    registrar: registrarId,
                    status: "success",
                    version: {
                        semester: academic_calendar.term.semester,
                        semesterOrder: 4,
                        year: academic_calendar.term.year,
                    }
                });

                // 3. Create a new RegistrationSchedule if it does not already exist
                await RegistrationSchedule.updateOne(
                    { "term.year": academic_calendar.term.year, "term.semester": academic_calendar.term.semester },
                    { term: academic_calendar.term },
                    { upsert: true }
                );
            });
            logger.info(`Academic calendar imported successfully for ${academic_calendar.term.semester} ${academic_calendar.term.year}`);
            logger.info(`Registration schedule created/updated successfully for ${academic_calendar.term.semester} ${academic_calendar.term.year}`);
            return {
                success: true,
                code: 200,
                message: ShareMessages.SUCCESS
            };
        } catch (error) {
            logger.error(`Failed to import academic calendar for ${academic_calendar.term.semester} ${academic_calendar.term.year}: ${error.message}`);
            return {
                success: false,
                code: 500,
                message: ShareMessages.DATABASE_ERROR
            };
        } finally {
            session.endSession();
        }
    }

    /**
     * Deletes the academic calendar for a specific term.
     * @param {Object} term - The term information to delete.
     * @returns {Promise<Object>} - Deletion result object.
     */
    static async deleteAcademicCalendar(term) {
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                await AcademicCalendar.deleteMany({
                    'term.semester': term.semester,
                    'term.year': term.year
                }, { session }).exec();
            });
            logger.info(`Deleted academic calendar for ${term.semester} ${term.year}`);
            return {
                success: true,
                code: 200,
                message: ShareMessages.SUCCESS
            };
        } catch (error) {
            logger.error(`Failed to delete academic calendar for ${term.semester} ${term.year}: ${error.message}`);
            return {
                success: false,
                code: 500,
                message: ShareMessages.DATABASE_ERROR
            };
        } finally {
            session.endSession();
        }
    }

    /**
     * Retrieves the academic calendar for a specific term.
     * @param {Object} term - The term information to retrieve.
     * @returns {Promise<Object>} - Retrieval result object.
     */
    static async getAcademicCalendar(term) {
        try {
            const calendar = await AcademicCalendar.findOne({
                'term.semester': term.semester,
                'term.year': term.year
            }).exec();
            if (!calendar) {
                return {
                    success: false,
                    code: 404,
                    message: ShareMessages.NOT_FOUND
                };
            }
            return {
                success: true,
                code: 200,
                data: calendar
            };
        } catch (error) {
            logger.error(`Failed to get academic calendar for ${term.semester} ${term.year}: ${error.message}`);
            return {
                success: false,
                code: 500,
                message: ShareMessages.DATABASE_ERROR
            };
        }
    }

    /**
     * Retrieves all academic calendars sorted by semester end date.
     * @returns {Promise<Object>} - Retrieval result object.
     */
    static async getSortedAcademicCalendars() {
        try {
            const calendars = await AcademicCalendar.find().sort({ 'calendar.semester_end': 1 }).exec();
            return {
                success: true,
                code: 200,
                data: calendars
            };
        } catch (error) {
            logger.error(`Failed to get sorted academic calendars: ${error.message}`);
            return {
                success: false,
                code: 500,
                message: ShareMessages.DATABASE_ERROR
            };
        }
    }
}
