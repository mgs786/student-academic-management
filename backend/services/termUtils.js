import { semesterToOrderMap } from "../models/shared/termSchema.js";
import AcademicCalendarDao from "../dao/academicCalendarDao.js";
import getCurrentDate from "../routeHandlers/currentDate/getCurrentDate.js";

class TempRes {
  constructor() {
    this.code = 200;
    this.message = "";
    this.data = null;
  }

  status(code) {
    this.code = code;
    return this;
  }

  json(data) {
    this.data = data;
    return data;
  }
}

/**
 * Get the current academic term.
 * @returns {Promise<Object>} - The current academic term
 */
export async function getCurrentTerm() {
  // 1. Get the current date
  const currentDateResult = await getCurrentDate(null, new TempRes());
  if (!currentDateResult.success) { 
    const month = (new Date()).getMonth() + 1;
    const year = (new Date()).getFullYear();
    return generateAssumedTerm(month, year);
  }

  const adjustedDate = currentDateResult.data;
  const day = adjustedDate.getDate();
  const month = adjustedDate.getMonth() + 1;
  const year = adjustedDate.getFullYear();

  // 2. Get all academic calendars sorted by their semester end dates
  const searchResult = await AcademicCalendarDao.getSortedAcademicCalendars();
  if (!searchResult.success) return generateAssumedTerm(month, year);

  // 3. Find the first term whose semester end date is >= current date
  for (const ac of searchResult.data) {
    const semesterEnd = ac.calendar.semester_end;
    const endDay = semesterEnd.getDate();
    const endMonth = semesterEnd.getMonth() + 1;
    const endYear = semesterEnd.getFullYear();
    if (
      year < endYear ||
      (year === endYear && month < endMonth) ||
      (year === endYear && month === endMonth && day <= endDay)
    ) {
      return ac.term;
    }
  }

  // 4. If no such term is found, return an assumed term based on current month and year
  return generateAssumedTerm(month, year);
}

// Generate an assumed term based on month and year
function generateAssumedTerm(month, year) {
  const semester = month >= 6 ? "Fall" : "Spring";
  return {
    semester,
    semesterOrder: semesterToOrderMap[semester],
    year,
  };
}

// Return negative if termA < termB, positive if termA > termB, 0 if equal
export function termCmp(termA, termB) {
  if (termA.year !== termB.year) return termA.year - termB.year;
  return termA.semesterOrder - termB.semesterOrder;
}

// TODO: Implement this function to convert a term string for summer session
export function str2term(termStr) {
  const match = termStr.match(/(Spring|SummerI|SummerII|Fall)\s*(\d{4})/);
  if (!match) return null;
  const semester = match[1];
  const year = Number.parseInt(match[2], 10);
  return {
    semester,
    semesterOrder: semesterToOrderMap[semester],
    year,
  };
}

/**
 * Returns the numeric representation of a term by applying a short formula.
 *
 * Each academic year has 4 semesters (Spring = 1, SummerI = 2, SummerII = 3, Fall = 4).
 * If you multiply the year by 4 and add the semester offset, you get a strictly increasing index.
 *
 * For example, Fall 2025 is 8103, Spring 2026 is 8104, SummerI 2026 is 8105, etc.
 *
 * This function can be especially useful for cases where SAM needs to find information from the
 * nearest term for which a course catalog is available.
 *
 * @param {{
 *    semester: String;
 *    year: Number;
 * }} term
 * @returns {Number}
 */
export function getTermValue(term) {
  return term.year * 4 + (semesterToOrderMap[term.semester] - 1);
}
