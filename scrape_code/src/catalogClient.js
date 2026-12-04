import fetch from "node-fetch";
import * as cheerio from "cheerio";

const BASE_URL = "https://catalog.stonybrook.edu";
const DEFAULT_CATOID = "7";
const DEFAULT_NAVOID = "225";

const DEFAULT_FILTERS = {
  "filter[27]": "-1", // subject prefix
  "filter[29]": "",
  "filter[course_type]": "-1",
  "filter[keyword]": "",
  "filter[32]": "1",
  "filter[cpage]": "1",
  "filter[exact_match]": "1",
  "filter[item_type]": "3",
  "filter[only_active]": "1",
  "filter[3]": "1",
};

const HTTP_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

export function buildCourseListUrl({
  prefix = null,
  courseType = null,
  keyword = "",
  page = 1,
  catoid = DEFAULT_CATOID,
  navoid = DEFAULT_NAVOID,
  filterOverrides = {},
} = {}) {
  const url = new URL("/content.php", BASE_URL);
  url.searchParams.set("catoid", catoid);
  url.searchParams.set("navoid", navoid);
  url.searchParams.set("expand", "");
  url.searchParams.set("search_database", "Filter");

  const filters = {
    ...DEFAULT_FILTERS,
    ...filterOverrides,
    "filter[cpage]": String(page),
  };

  filters["filter[27]"] =
    prefix && prefix !== "-1" ? prefix.toUpperCase() : DEFAULT_FILTERS["filter[27]"];

  if (courseType !== null && courseType !== undefined) {
    filters["filter[course_type]"] = String(courseType);
  }

  if (keyword) {
    filters["filter[keyword]"] = keyword;
  }

  Object.entries(filters).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  return url;
}

export function buildCourseDetailUrl({
  catoid = DEFAULT_CATOID,
  coid,
} = {}) {
  if (!coid) {
    throw new Error("Missing required course offering identifier (coid).");
  }

  const url = new URL("/preview_course_nopop.php", BASE_URL);
  url.searchParams.set("catoid", catoid);
  url.searchParams.set("coid", String(coid));
  return url;
}

export async function fetchHtml(url) {
  const response = await fetch(url, { headers: HTTP_HEADERS });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status} for ${url}`);
  }
  return response.text();
}

export function parseCourseList(html) {
  const $ = cheerio.load(html);
  const results = new Map();

  $("a[href*='preview_course_nopop.php']").each((_, element) => {
    const anchor = $(element);
    const href = anchor.attr("href");
    if (!href) {
      return;
    }

    const detailUrl = new URL(href, BASE_URL);
    const coid = detailUrl.searchParams.get("coid");
    if (!coid) {
      return;
    }

    if (results.has(coid)) {
      return;
    }

    const catoid = detailUrl.searchParams.get("catoid") || DEFAULT_CATOID;
    const rawTitle = cleanText(anchor.text());
    if (!rawTitle) {
      return;
    }

    const { code, prefix, number, title } = parseCourseHeading(rawTitle);

    results.set(coid, {
      coid,
      catoid,
      code,
      prefix,
      number,
      title,
      detailUrl: detailUrl.href,
    });
  });

  return Array.from(results.values());
}

export function parseCourseDetail(html) {
  const $ = cheerio.load(html);
  const headingEl = $("#course_preview_title");
  if (!headingEl.length) {
    throw new Error("Unable to locate course heading in detail page.");
  }

  const container = headingEl.parent();
  const headingText = cleanText(headingEl.text());
  const { code, prefix, number, title } = parseCourseHeading(headingText);

  const description = extractDescription($, container);
  const { credits, creditHours, attributes } = extractAttributes($, container);

  return {
    code,
    prefix,
    number,
    title,
    description,
    credits,
    creditHours,
    attributes,
  };
}

function extractDescription($, container) {
  const descriptionParts = [];
  let capture = false;

  container.contents().each((_, node) => {
    if (!capture && node.type === "tag" && node.name === "hr") {
      capture = true;
      return;
    }

    if (!capture) {
      return;
    }

    if (node.type === "tag" && node.name === "strong") {
      return false;
    }

    if (node.type === "tag" && node.name === "br") {
      return;
    }

    if (node.type === "text") {
      const text = cleanText(node.data);
      if (text) {
        descriptionParts.push(text);
      }
      return;
    }

    if (node.type === "tag") {
      const text = cleanText($(node).text());
      if (text) {
        descriptionParts.push(text);
      }
    }
  });

  return cleanText(descriptionParts.join(" "));
}

function extractAttributes($, container) {
  const attributes = {};
  let credits = null;
  let creditHours = null;

  container.find("strong").each((_, element) => {
    const strongEl = $(element);
    const labelRaw = cleanText(strongEl.text());
    if (!labelRaw) {
      return;
    }

    const colonIndex = labelRaw.indexOf(":");
    const hasColon = colonIndex !== -1;

    if (!hasColon && /credit/i.test(labelRaw)) {
      // Keep the raw credits string (may be a range like "0-3 credits")
      credits = labelRaw;

      // Only set creditHours when the label is a single numeric value (e.g. "3 credits").
      // Avoid treating ranges like "0-3" or "0 to 3" as a single number (parseFloat would return 0).
      const singleNumberMatch = labelRaw.match(/^\s*(\d+(?:\.\d+)?)\s*$/);
      if (singleNumberMatch) {
        creditHours = parseFloat(singleNumberMatch[1]);
      } else {
        creditHours = null;
      }
      return;
    }

    let normalizedKey = labelRaw;
    let inlineValue = "";

    if (hasColon) {
      normalizedKey = labelRaw.slice(0, colonIndex).trim();
      inlineValue = labelRaw.slice(colonIndex + 1).trim();
    }

    let value = inlineValue;
    if (!value) {
      value = collectValueAfterStrong($, element);
    }

    if (!value) {
      return;
    }

    attributes[mapAttributeKey(normalizedKey)] = value;
  });

  return { credits, creditHours, attributes };
}

function collectValueAfterStrong($, startElement) {
  const values = [];
  let current = startElement.nextSibling;

  while (current) {
    if (current.type === "tag" && current.name === "strong") {
      break;
    }

    if (current.type === "tag" && (current.name === "br" || current.name === "hr")) {
      current = current.nextSibling;
      continue;
    }

    if (current.type === "tag" && (current.name === "div" || current.name === "table")) {
      break;
    }

    if (current.type === "tag") {
      const text = cleanText($(current).text());
      if (text) {
        values.push(text);
      }
    } else if (current.type === "text") {
      const text = cleanText(current.data);
      if (text) {
        values.push(text);
      }
    }

    current = current.nextSibling;
  }

  return cleanText(values.join(" "));
}

export function parseCourseHeading(rawHeading) {
  if (!rawHeading) {
    return { code: null, prefix: null, number: null, title: null };
  }

  const normalized = rawHeading.replace(/\u00a0/g, " ").trim();
  const [codePart = null, titlePart = null] = normalized.split(/\s+-\s+/);

  let prefix = null;
  let number = null;
  let code = null;

  if (codePart) {
    code = codePart.trim();
    const match = code.match(/^([A-Z& ]+)\s+(\d+[A-Z]*)/i);
    if (match) {
      prefix = match[1].replace(/\s+/g, "").toUpperCase();
      number = match[2].toUpperCase();
    }
  }

  return {
    code,
    prefix,
    number,
    title: titlePart ? titlePart.trim() : null,
  };
}

function mapAttributeKey(label) {
  const normalized = label.toLowerCase();

  const mappings = {
    "prerequisite(s)": "prerequisites",
    "corequisite(s)": "corequisites",
    "sbc": "sbc",
    "dec": "dec",
    "when offered": "whenOffered",
    "advisory prerequisite": "advisoryPrerequisites",
    "advisory prerequisite(s)": "advisoryPrerequisites",
  };

  return mappings[normalized] || normalized.replace(/\s+/g, "");
}

export async function fetchCourseList(options = {}) {
  const url = buildCourseListUrl(options);
  const html = await fetchHtml(url.href);
  return { url: url.href, html };
}

export async function fetchCourseDetail(options = {}) {
  const url = buildCourseDetailUrl(options);
  const html = await fetchHtml(url.href);
  return { url: url.href, html };
}

function cleanText(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

export function withDetailSummaries(summaries, detailMap) {
  return summaries.map((summary) => {
    const detail = detailMap.get(summary.coid);
    if (!detail) {
      return summary;
    }
    return {
      ...summary,
      ...detail,
    };
  });
}

