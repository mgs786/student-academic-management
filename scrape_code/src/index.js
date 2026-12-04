import {
  buildCourseDetailUrl,
  buildCourseListUrl,
  fetchCourseDetail,
  fetchCourseList,
  parseCourseDetail,
  parseCourseHeading,
  parseCourseList,
  withDetailSummaries,
} from "./catalogClient.js";

const DEFAULT_OPTIONS = {
  expandDetails: false,
  limit: null,
};

export {
  buildCourseDetailUrl,
  buildCourseListUrl,
  fetchCourseDetail,
  fetchCourseList,
  parseCourseDetail,
  parseCourseHeading,
  parseCourseList,
  withDetailSummaries,
} from "./catalogClient.js";

export async function getCoursesByPrefix(prefix, options = {}) {
  if (!prefix) {
    throw new Error("Course prefix is required.");
  }
  return retrieveCourses(
    {
      prefix,
      page: options.page ?? 1,
      courseType: options.courseType ?? null,
    },
    options
  );
}

export async function getCoursesByCourseType(courseType, options = {}) {
  if (courseType === undefined || courseType === null) {
    throw new Error("Course type is required.");
  }

  return retrieveCourses(
    {
      courseType,
      prefix: options.prefix ?? null,
      page: options.page ?? 1,
    },
    options
  );
}

export async function searchCourses(keyword, options = {}) {
  if (!keyword) {
    throw new Error("Keyword is required for search.");
  }

  return retrieveCourses(
    {
      keyword,
      prefix: options.prefix ?? null,
      courseType: options.courseType ?? null,
      page: options.page ?? 1,
    },
    options
  );
}

export async function getCourseDetailById({ coid, catoid }) {
  if (!coid) {
    throw new Error("Course offering identifier (coid) is required.");
  }

  const { html, url } = await fetchCourseDetail({ coid, catoid });
  const course = parseCourseDetail(html);
  return {
    course,
    sourceUrl: url,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getCourseByCode(prefix, courseNumber, options = {}) {
  if (!prefix || !courseNumber) {
    throw new Error("Both prefix and course number are required.");
  }

  const normalizedNumber = String(courseNumber).toUpperCase();

  const { courses } = await retrieveCourses(
    {
      prefix,
      page: options.page ?? 1,
      courseType: options.courseType ?? null,
    },
    { ...options, expandDetails: false }
  );

  const match = courses.find(
    (course) => course.number && course.number.toUpperCase() === normalizedNumber
  );

  if (!match) {
    return null;
  }

  const detail = await getCourseDetailById({
    coid: match.coid,
    catoid: match.catoid,
  });

  return {
    ...match,
    ...detail.course,
    sourceUrl: detail.sourceUrl,
    fetchedAt: detail.fetchedAt,
  };
}

async function retrieveCourses(filterOptions, options = {}) {
  const { expandDetails, limit } = { ...DEFAULT_OPTIONS, ...options };

  const { html, url } = await fetchCourseList(filterOptions);
  const summaries = parseCourseList(html);

  const limitedSummaries =
    typeof limit === "number" && limit >= 0 ? summaries.slice(0, limit) : summaries;

  if (!expandDetails) {
    return {
      sourceUrl: url,
      page: filterOptions.page ?? 1,
      totalOnPage: summaries.length,
      courses: limitedSummaries,
    };
  }

  const detailMap = new Map();
  for (const summary of limitedSummaries) {
    const { html: detailHtml } = await fetchCourseDetail({
      coid: summary.coid,
      catoid: summary.catoid,
    });
    detailMap.set(summary.coid, parseCourseDetail(detailHtml));
  }

  const enrichedCourses = withDetailSummaries(limitedSummaries, detailMap).map((course) => ({
    ...course,
    fetchedAt: new Date().toISOString(),
  }));

  return {
    sourceUrl: url,
    page: filterOptions.page ?? 1,
    totalOnPage: summaries.length,
    courses: enrichedCourses,
  };
}

