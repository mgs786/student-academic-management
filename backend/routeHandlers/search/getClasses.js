import { ClassDao } from "../../dao/classDao.js";
import { CourseDao } from "../../dao/courseDao.js";
import { semesterToOrderMap } from "../../models/shared/termSchema.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";

const semester = new Set(["Fall", "Spring", "SummerI", "SummerII"]);
const daysMap = {
  mon: { value: "M", priority: 1 },
  tue: { value: "T", priority: 2 },
  wed: { value: "W", priority: 3 },
  thu: { value: "R", priority: 4 },
  fri: { value: "F", priority: 5 },
  sat: { value: "S", priority: 6 },
  sun: { value: "Su", priority: 7 },
};
const PAGE_SIZE = 10;

export async function getClasses(req, res) {
  if (!validArgs(req.query)) return Result.failure(res, 400, ShareMessages.INVALID_REQUEST);
  const filters = transformInput(req.query);
  const page =
    req.query.page && !isNaN(Number.parseInt(req.query.page)) && Number.parseInt(req.query.page) > 0
      ? Number.parseInt(req.query.page)
      : 1;

  // If classNum is provided, return the specific class
  //   if (req.query.classNum && !isNaN(Number.parseInt(req.query.classNum))) {
  //     const classNum = Number.parseInt(req.query.classNum);
  //     const searchResult = await ClassDao.getClassByClassNum(
  //       {
  //         semester: req.query.semester,
  //         semesterOrder: semesterToOrderMap[req.query.semester],
  //         year: Number.parseInt(req.query.year),
  //       },
  //       classNum
  //     );
  //     if (searchResult.success)
  //       return Result.success(res, 200, "Success", {
  //         classes: searchResult.data,
  //         page: 1,
  //         pageSize: 1,
  //       });
  //     return Result.failure(res, searchResult.code, searchResult.message);
  //   }

  //   const keyword = 'introduction';
  //   const courseSearchResult = await CourseDao.searchCoursesByKeyword(keyword);
  //     if (courseSearchResult.success) {
  //         console.log("Courses matching keyword:", courseSearchResult.data);
  //     }

  const searchResult = await ClassDao.searchClasses(filters, page, PAGE_SIZE);
  if (searchResult.success)
    return Result.success(res, 200, "Success", {
      classes: await extractCourseCredits(searchResult.data),
      page: searchResult.pagination.page,
      pageSize: searchResult.pagination.pageSize,
      totalResults: searchResult.pagination.totalResults,
      totalPages: searchResult.pagination.totalPages,
    });
  return Result.failure(res, searchResult.code, searchResult.message);
}

/*  --- Helper Functions ---  */

/**
 * Validates the query parameters for the search request.
 * Semester and year are required parameters.
 * @param {Object} query - The query parameters from the request.
 * @returns {boolean} True if the query parameters are valid, false otherwise.
 */
function validArgs(query) {
  if (
    !query.semester ||
    !semester.has(query.semester) ||
    !query.year ||
    isNaN(Number.parseInt(query.year))
  )
    return false;
  return true;
}

/**
 * Transforms the query parameters from the request into a format suitable for database filtering.
 * @param {Object} query - The query parameters from the request.
 * @returns {Object} The transformed filters for the database query.
 */
function transformInput(query) {
  // const {
  //   semester, // "Fall" | "Spring" | "SummerI" | "SummerII"
  //   year,
  //   classNum,
  //   subject,
  //   courseNum,
  //   sbcs = [], // ["ARTS" | "DIV" | "USA" |...]
  //   days = [], // ["mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"]
  //   keyword, // Search for classes that have the keyword in their course description
  //   instructor,
  //   page = 1, // Keep it 10 results per page for now
  // } = req.query;

  const filter = [];

  filter.push({ "term.semester": query.semester });
  filter.push({ "term.year": Number.parseInt(query.year) });
  if (query.classNum && !isNaN(Number.parseInt(query.classNum)))
    filter.push({ classNum: Number.parseInt(query.classNum) });
  if (query.subject) filter.push({ "course.subject": query.subject.toUpperCase() });
  if (query.courseNum && !isNaN(Number.parseInt(query.courseNum)))
    filter.push({ "course.courseNum": Number.parseInt(query.courseNum) });
  if (query.days) {
    const transformedDays = transformDays(Array.isArray(query.days) ? query.days : [query.days]);
    if (transformedDays.length > 0) {
      const presenceClauses = transformedDays.map((day) => ({
        days: { $regex: new RegExp(day, "i") },
      }));
      filter.push(...presenceClauses);
    }
  }
  if (query.instructor) filter.push({ instructors: { $regex: query.instructor, $options: "i" } });
  let ret = { conditions: { $and: filter }, keyword: null, sbcs: [] };
  if (query.keyword && query.keyword.trim().length > 0) ret.keyword = query.keyword.trim();
  if (query.sbcs) {
    const sbcsArray = Array.isArray(query.sbcs) ? query.sbcs : [query.sbcs];
    ret.sbcs = sbcsArray;
  }
  return ret;
}

async function extractCourseCredits(classes) {
  let extracted = [];
  for (const cls of classes) {
    const units = await CourseDao.searchCourseUnitsBySubjectAndNumber(cls.subject, cls.courseNum);
    extracted.push({
      ...cls,
      units: units,
    });
  }
  return extracted;
}

/**
 * Transforms an array of day strings into their corresponding values in the daysMap.
 * @param {Array<string>} days Array of day strings (e.g., ["mon", "tue", "wed"])
 * @returns {Array<string>} Array of corresponding day values (e.g., ["M", "T", "W"])
 */
function transformDays(days) {
  const transformed = days
    .map((day) => daysMap[day.toLowerCase()])
    .filter((day) => day !== undefined)
    .sort((a, b) => a.priority - b.priority)
    .map((day) => day.value);
  return transformed;
}
