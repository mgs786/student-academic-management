import mongoose from "mongoose";
import Course from "../models/courseModel.js";
import ShareMessages from "../models/shareMessages.js";
import Fuse from "fuse.js";

export class CourseDao {
  static async searchCoursesByKeyword(keyword, page = 1, pageSize = 10) {
    // Configure Fuse.js options
    const fuseOptions = {
      includeScore: true,
      includeMatches: true,
      keys: [{ name: "description", weight: 1 }],
      threshold: 0.3,         // lower = stricter matches (0.0–1.0)
      ignoreLocation: true,   // good for long text fields
      minMatchCharLength: 2,
    };

    // 1. Fetch all courses
    const docs = await Course.find(
      {},
      { title: 1, subject: 1, courseNum: 1, description: 1 }
    ).lean();

    // 2. Perform fuzzy search
    const fuse = new Fuse(docs, fuseOptions);
    const matched = fuse.search(keyword);

    // 3. Paginate and sort results
    const sorted = matched
      .map(({ item }) => ({ ...item }))
      .sort(compareSubjectThenNum);
    const items = sorted.slice((page - 1) * pageSize, page * pageSize);

    return {
      success: true,
      code: 200,
      message: ShareMessages.SUCCESS,
      data: items
    };
  }

  /**
   * Get course units by subject and course number.
   * Returns null if course not found.
   * @param {string} subject 
   * @param {number} courseNum 
   * @returns {Promise<number|null>} The units of the course or null if not found
   */
  static async searchCourseUnitsBySubjectAndNumber(subject, courseNum) {
    const course = await Course.findOne(
      { subject: subject, courseNum: courseNum },
      { title: 1, subject: 1, courseNum: 1, credits: 1 }
    ).lean();
    if (!course || !course.credits) return 3;
    const credits = Array.isArray(course.credits) ? course.credits : [];
    if (!credits.length) return null;
    return credits.length ? credits[credits.length - 1] : 0;
  }
}

function compareSubjectThenNum(a, b) {
  const s = (a.subject || "").localeCompare(b.subject || "", undefined, { sensitivity: "base" });
  if (s !== 0) return s;
  return (a.courseNum ?? 0) - (b.courseNum ?? 0);
}
