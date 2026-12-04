import yaml from 'js-yaml';
import { logger } from '../../config/logger.js';
import { semesterToOrderMap } from '../../models/shared/termSchema.js';
import AcademicCalendarDao from '../../dao/academicCalendarDao.js';
import ShareMessages from '../../models/shareMessages.js';
import Result from '../../models/result.js';

export async function importAcademicCalendar(req, res) {
  /*
    req.file = {
      fieldname: 'file',
      originalname: 'academic_calendar_Fall2025.yaml',
      encoding: '7bit',
      mimetype: 'application/octet-stream',
      buffer: <Buffer 23 20 73 ...>,
      size: 686
    }
  */

  // 1. Validate request and parse YAML content
  const { valid, data } = validArgs(req);
  if (!valid) {
    logger.error(`Invalid request to import academic calendar.`);
    return Result.failure(res, 400, ShareMessages.INVALID_REQUEST);
  }

  // 2. Transform data to match AcademicCalendar model
  const academic_calendar = transformAcademicCalendar(data);

  // 3. Validate academic calendar dates
  const validDates = await validAcademicCalendarDates(academic_calendar);
  if (!validDates) {
    logger.error(`Invalid academic calendar dates.`);
    return Result.failure(res, 400, ShareMessages.INVALID_REQUEST);
  }

  // 4. Import academic calendar into database
  const importResult = await AcademicCalendarDao.importAcademicCalendar(academic_calendar, req.authUser._id);
  if (importResult.success) {
    logger.info(`Academic calendar imported successfully.`);
    return Result.success(res, 200, importResult.message);
  } else {
    logger.error(`Failed to import academic calendar: ${importResult.message}`);
    return Result.failure(res, importResult.code, importResult.message);
  }
}

/**
 * Validate request arguments for importing academic calendar
 * @param {Object} req - Express request object 
 * @returns {Object} - Validation result
 */
function validArgs(req) {
  const file = req.file;
  if (!file || !file.buffer || 0 === file.size || 
    !file.originalname.endsWith('.yaml') || file.mimetype !== 'application/octet-stream') 
    return { valid: false };
  const fileContent = file.buffer.toString('utf-8');
  try {
    const parsedData = yaml.load(fileContent);
    if (!parsedData.academic_calendar) return { valid: false };
    return { valid: true, data: parsedData.academic_calendar };
  } catch (e) {
    return { valid: false };
  }
}

/**
 * Transform academic calendar data to match database schema
 * @param {Object} academic_calendar 
 * @returns {Object} - Transformed academic calendar
 */
function transformAcademicCalendar(academic_calendar) {
  return {
    term: {
      semester: academic_calendar.term.semester,
      semesterOrder: semesterToOrderMap[academic_calendar.term.semester],
      year: academic_calendar.term.year
    },
    calendar: {
      major_and_minor_changes_end: new Date(academic_calendar.major_and_minor_changes_end),
      waitlist: new Date(academic_calendar.waitlist),
      waitlist_process_ends: new Date(academic_calendar.waitlist_process_ends),
      late_registration_ends: new Date(academic_calendar.late_registration_ends),
      GPNC_selection_ends: new Date(academic_calendar.GPNC_selection_ends),
      course_withdrawal_ends: new Date(academic_calendar.course_withdrawal_ends),
      major_and_minor_changes_begin: new Date(academic_calendar.major_and_minor_changes_begin),
      advanced_registration_begins: new Date(academic_calendar.advanced_registration_begins),
      semester_end: new Date(academic_calendar.semester_end),
    }
  };
}

/**
 * Validate academic calendar dates
 * @param {Object} academic_calendar 
 * @returns {Promise<boolean>} - Whether the dates are valid
 */
async function validAcademicCalendarDates(academic_calendar) {
  const term = academic_calendar.term;
  let lastTerm = { ...term };
  if (term.semester === 'Spring') {
    lastTerm.semester = 'Fall';
    lastTerm.year -= 1;
  } else if (term.semester.startsWith('Summer')) {
    lastTerm.semester = 'Spring';
  } else if (term.semester === 'Fall') {
    lastTerm.semester = 'Summer';
  }

  const dates = academic_calendar.calendar;

  // 1. Get academic calendar for last term
  const lastAcademicCalendarResult = await AcademicCalendarDao.getAcademicCalendar(lastTerm);
  if (lastAcademicCalendarResult.success) {
    // a. 'major_and_minor_changes_end' must be after last term's 'major_and_minor_changes_begin'
    // b. all fields must be after last term's 'semester_end'
    const lastDates = lastAcademicCalendarResult.data.calendar;
    return dates.major_and_minor_changes_end > lastDates.major_and_minor_changes_begin &&
      dates.waitlist > lastDates.semester_end &&
      dates.waitlist_process_ends > lastDates.semester_end &&
      dates.late_registration_ends > lastDates.semester_end &&
      dates.GPNC_selection_ends > lastDates.semester_end &&
      dates.course_withdrawal_ends > lastDates.semester_end &&
      dates.major_and_minor_changes_begin > lastDates.semester_end &&
      dates.advanced_registration_begins > lastDates.semester_end &&
      dates.semester_end > lastDates.semester_end;
  }

  // 2. No last term academic calendar found, just validate internal date logic
  return dates.waitlist < dates.waitlist_process_ends &&
    dates.major_and_minor_changes_begin < dates.semester_end &&
    dates.major_and_minor_changes_end < dates.semester_end &&
    dates.waitlist < dates.semester_end &&
    dates.waitlist_process_ends < dates.semester_end &&
    dates.late_registration_ends < dates.semester_end &&
    dates.GPNC_selection_ends < dates.semester_end &&
    dates.course_withdrawal_ends < dates.semester_end &&
    dates.major_and_minor_changes_begin < dates.semester_end &&
    dates.advanced_registration_begins < dates.semester_end;
}
