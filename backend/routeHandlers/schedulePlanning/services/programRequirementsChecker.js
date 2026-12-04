import {
  MajorDegreeRequirements,
  MinorDegreeRequirements,
} from "../../../models/degreeRequirementsModel.js";

function normalizeSubject(subject) {
  return (subject || "").toUpperCase();
}

function normalizeCourseNum(num) {
  if (num == null) return null;
  const n = Number(num);
  return Number.isNaN(n) ? null : n;
}

function courseMatchesExplicitCourse(explicitCourse, subject, courseNum) {
  if (!explicitCourse) return false;

  const expSubj = normalizeSubject(explicitCourse.subject);
  const expNum = normalizeCourseNum(explicitCourse.courseNum);

  return (
    expSubj === normalizeSubject(subject) &&
    expNum === normalizeCourseNum(courseNum)
  );
}

function courseMatchesRange(range, subject, courseNum) {
  if (!range) return false;

  const rSubj = normalizeSubject(range.subject);
  const [min, max] = range.courseNumRange || [];

  const n = normalizeCourseNum(courseNum);
  const minNum = normalizeCourseNum(min);
  const maxNum = normalizeCourseNum(max);

  if (rSubj !== normalizeSubject(subject)) return false;
  if (n == null || minNum == null || maxNum == null) return false;

  return n >= minNum && n <= maxNum;
}

function isExcluded(excludedCourses, subject, courseNum) {
  if (!Array.isArray(excludedCourses)) return false;
  return excludedCourses.some((ex) =>
    courseMatchesExplicitCourse(ex, subject, courseNum)
  );
}

class ProgramRequirementsChecker {
  constructor(program, degreeReqDoc) {
    this.program = program;
    this.degreeReqDoc = degreeReqDoc;
    this.cache = new Map();
  }

  static async create(program) {
    const { majorName, isMajor } = program;
    let degreeReqDoc;

    if (isMajor) {
      degreeReqDoc = await MajorDegreeRequirements.findOne({
        "major.majorName": majorName,
      })
        .sort({ "version.year": -1, "version.semesterOrder": -1 })
        .lean();
    } else {
      degreeReqDoc = await MinorDegreeRequirements.findOne({
        "minor.minorName": majorName,
      })
        .sort({ "version.year": -1, "version.semesterOrder": -1 })
        .lean();
    }

    if (!degreeReqDoc) {
      throw new Error(
        `No degree requirements found for ${isMajor ? "major" : "minor"} ${majorName}`
      );
    }

    return new ProgramRequirementsChecker(program, degreeReqDoc);
  }

  isCourseRequired(subject, number) {
    const key = this._key(subject, number);
    if (this.cache.has(key)) return this.cache.get(key);

    const required = this._degreeRequirementsContainsCourse(subject, number);
    this.cache.set(key, required);
    return required;
  }

  annotateCourses(courses) {
    return courses.map((c) => {
      const required = this.isCourseRequired(c.subject, c.courseNum ?? c.number);
      return {
        ...c,
        courseNum: c.courseNum ?? c.number,
        required,
      };
    });
  }

  _key(subject, number) {
    return `${normalizeSubject(subject)}|${normalizeCourseNum(number)}`;
  }

  _degreeRequirementsContainsCourse(subject, courseNum) {
    const doc = this.degreeReqDoc;
    if (!doc || !Array.isArray(doc.requirements)) return false;

    return doc.requirements.some((req) =>
      this._requirementContainsCourse(req, subject, courseNum)
    );
  }

  _requirementContainsCourse(requirement, subject, courseNum) {
    if (!requirement) return false;

    switch (requirement.type) {
      case "courseSet":
      case "courseSetCreditFulfillment":
      case "courseSetGpaFulfillment":
        return this._courseSetLikeContainsCourse(requirement, subject, courseNum);

      case "courseSetCollection":
        if (Array.isArray(requirement.courseSets)) {
          return requirement.courseSets.some((cs) =>
            this._courseSetLikeContainsCourse(cs, subject, courseNum)
          );
        }
        return false;

      case "courseSetCollectionGroup":
        if (Array.isArray(requirement.courseSetCollections)) {
          return requirement.courseSetCollections.some((collection) =>
            Array.isArray(collection.courseSets) &&
            collection.courseSets.some((cs) =>
              this._courseSetLikeContainsCourse(cs, subject, courseNum)
            )
          );
        }
        return false;

      default:
        return false;
    }
  }

  _courseSetLikeContainsCourse(courseSetLike, subject, courseNum) {
    if (!courseSetLike) return false;

    if (isExcluded(courseSetLike.excludedCourses, subject, courseNum)) {
      return false;
    }

    if (Array.isArray(courseSetLike.courses)) {
      const inExplicit = courseSetLike.courses.some((c) =>
        courseMatchesExplicitCourse(c, subject, courseNum)
      );
      if (inExplicit) return true;
    }

    if (Array.isArray(courseSetLike.courseRanges)) {
      const inRange = courseSetLike.courseRanges.some((range) =>
        courseMatchesRange(range, subject, courseNum)
      );
      if (inRange) return true;
    }

    return false;
  }
}

export default ProgramRequirementsChecker;
