import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import { logger } from "../../config/logger.js";
import RegistrationSchedule from "../../models/registrationScheduleModel.js";
import AcademicCalendar from "../../models/academicCalendarModel.js";

export async function getRegistrationSchedule(req, res) {
  try {
    let schedules = await RegistrationSchedule.find({}).lean();

    const academicCalendars = await AcademicCalendar.find({}).lean();

    const scheduleWithCalendar = schedules.map((schedule) => {
      const matchingCalendar = academicCalendars.find(
        (calendar) =>
          calendar.term.year === schedule.term.year &&
          calendar.term.semester === schedule.term.semester
      );

      return {
        ...schedule,
        advancedRegistrationDate: matchingCalendar
          ? matchingCalendar.calendar.advanced_registration_begins
          : null,
      };
    });

    // sort schedules from most recent to older term
    scheduleWithCalendar.sort((a, b) => {
      if (b.term.year !== a.term.year) {
        return b.term.year - a.term.year;
      }
      return b.term.semesterOrder - a.term.semesterOrder;
    });

    Result.success(res, StatusCodes.OK, "Success", {
      schedules: scheduleWithCalendar,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch student dashboard info."
    );
  }
}
