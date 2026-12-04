import { fileURLToPath } from "url";
import path from "path";
import Course from "../../models/courseModel.js";
import { getCurrentTerm } from "../../services/termUtils.js";
import { semesterToOrderMap } from "../../models/shared/termSchema.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve path to scrape_code module
const rootDir = path.resolve(__dirname, "../../..");
const scrapeCodePath = path.join(rootDir, "scrape_code", "src", "index.js");

// Cache the scraping module to avoid re-importing on every request
let scrapeModuleCache = null;
async function getScrapeModule() {
  if (!scrapeModuleCache) {
    scrapeModuleCache = await import(`file://${scrapeCodePath}`);
  }
  return scrapeModuleCache;
}

// Helper function to parse credits from scraper format
const parseCredits = (creditString, creditHours) => {
  if (creditHours !== null && creditHours !== undefined) {
    return [creditHours];
  }
  
  if (!creditString) return [0];
  
  // Remove trailing commas and "credits" or "credit" text
  const cleaned = creditString.toLowerCase().replace(/credits?|,/g, "").trim();
  
  // Check for range format like "0-3"
  const rangeMatch = cleaned.match(/(\d+)\s*-\s*(\d+)/);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1]);
    const end = parseInt(rangeMatch[2]);
    const credits = [];
    for (let i = start; i <= end; i++) {
      credits.push(i);
    }
    return credits;
  }
  
  // Check for single number
  const numberMatch = cleaned.match(/(\d+)/);
  if (numberMatch) {
    return [parseInt(numberMatch[1])];
  }
  
  return [0];
};

// Helper function to parse SBCs
const parseSBCs = (sbcString) => {
  if (!sbcString) return [];
  
  const validSBCs = [
    "ARTS", "GLO", "HUM", "LANG", "QPS", "SBS", "SNW", "TECH", "USA", "WRT", "STAS",
    "EXP+", "HFA+", "SBS+", "STEM+", "CER", "DIV", "ESI", "SPK", "WRTD"
  ];
  
  // Split by comma and/or spaces
  const sbcList = sbcString
    .split(/[,\s]+/)
    .map(s => s.trim().replace(/^Partially fulfills:\s*/i, ""))
    .filter(s => s.length > 0 && validSBCs.includes(s));
  
  return sbcList;
};

// Helper function to parse a single course requirement
const parseCourseRequirement = (courseStr) => {
  // Remove "credit for" if present
  courseStr = courseStr.replace(/credit for\s*/i, "").trim();
  
  // Match patterns like "CSE 214", "C or higher in CSE 214", "MAT 125"
  const coursePattern = /([A-Z]{2,4})\s+(\d+)/;
  const gradePattern = /([A-Z][\+\-]?)\s+or\s+higher/i;
  
  const courseMatch = courseStr.match(coursePattern);
  const gradeMatch = courseStr.match(gradePattern);
  
  if (courseMatch) {
    return {
      subject: courseMatch[1],
      courseNum: parseInt(courseMatch[2]),
      minGrade: gradeMatch ? gradeMatch[1] : "C",
      higher: courseStr.toLowerCase().includes("or higher"),
    };
  }
  
  return null;
};

// Helper function to parse prerequisite courses
const parsePrerequisiteCourses = (prereqText) => {
  if (!prereqText) return [];
  
  // Remove anti-requisite and co-requisite text
  prereqText = prereqText.split(/anti-requisite|co-?requisite/i)[0].trim();
  
  // Split by semicolon, comma, or " and " for AND logic
  const andGroups = prereqText.split(/[;,]|\sand\s(?![Hh]igher)/);
  
  const result = [];
  
  for (const group of andGroups) {
    const trimmedGroup = group.trim();
    if (!trimmedGroup) continue;
    
    // Split by " or " for OR logic
    const orParts = trimmedGroup.split(/\sor\s/);
    const orGroup = [];
    
    for (const part of orParts) {
      const course = parseCourseRequirement(part);
      if (course) {
        orGroup.push(course);
      }
    }
    
    if (orGroup.length > 0) {
      result.push(orGroup);
    }
  }
  
  return result;
};

// Helper function to parse corequisite courses
const parseCorequisiteCourses = (coreqText) => {
  if (!coreqText) return [];
  
  const result = [];
  let coreqStr = coreqText.trim();
  coreqStr = coreqStr.replace(/[,;.]+$/, '').trim();
  
  // Split by semicolon or " and " for AND logic
  const andGroups = coreqStr.split(/\s+and\s+|;\s*/);
  
  for (const group of andGroups) {
    // Split by " or " for OR logic within each AND group
    const orParts = group.split(/\s+or\s+/);
    const orGroup = [];
    
    for (const part of orParts) {
      const course = parseCourseRequirement(part);
      if (course) {
        orGroup.push(course);
      }
    }
    
    if (orGroup.length > 0) {
      result.push(orGroup);
    }
  }
  
  return result;
};

// Helper function to parse antirequisite courses
const parseAntirequisiteCourses = (prereqText) => {
  if (!prereqText) return [];
  
  // Look for "May not be taken" or "anti-requisite" pattern
  const antireqPattern = /(?:may not be taken.+?credit for|anti-?requisite[:\s]+)(.+?)(?=\.|$)/i;
  const match = prereqText.match(antireqPattern);
  
  if (!match) return [];
  
  const antireqStr = match[1].trim();
  const orParts = antireqStr.split(/\sor\s/);
  const result = [];
  
  for (const part of orParts) {
    const course = parseCourseRequirement(part);
    if (course) {
      result.push(course);
    }
  }
  
  return result;
};

// Helper function to parse class standings from prerequisite text
const parseClassStandings = (prereqText) => {
  if (!prereqText) return [];
  
  const standingPattern = /U[1-4]/g;
  const matches = prereqText.match(standingPattern);
  
  if (matches) {
    return [...new Set(matches)];
  }
  
  return [];
};

// Helper function to check if department permission is required
const checkDepartmentPermission = (prereqText) => {
  if (!prereqText) return false;
  
  return prereqText.toLowerCase().includes("permission") || 
         prereqText.toLowerCase().includes("consent");
};

// Transform scraped course data to Course model format
const transformScrapedCourse = (scrapedCourse, term) => {
  // Extract course number (handle cases like "101A" by taking only the numeric part)
  const courseNumMatch = scrapedCourse.number?.match(/^(\d+)/);
  if (!courseNumMatch) {
    console.warn(`Could not parse course number from: ${scrapedCourse.number}`);
    return null;
  }
  
  const courseNum = parseInt(courseNumMatch[1]);
  const prefix = scrapedCourse.prefix || scrapedCourse.code?.split(/\s+/)[0];
  
  if (!prefix) {
    console.warn(`Could not parse prefix from course: ${JSON.stringify(scrapedCourse)}`);
    return null;
  }
  
  // Parse credits
  const credits = parseCredits(scrapedCourse.credits, scrapedCourse.creditHours);
  
  // Parse SBCs
  const sbcString = scrapedCourse.attributes?.sbc || "";
  const sbcs = parseSBCs(sbcString);
  const sbcsSatisfiedArray = sbcs.map(sbc => ({
    sbc: sbc,
    partialFulfillment: sbcString.toLowerCase().includes("partially fulfills"),
  }));
  
  // Get prerequisite text
  const prereqText = scrapedCourse.attributes?.prerequisites || "";
  const coreqText = scrapedCourse.attributes?.corequisites || "";
  const advisoryPrereqText = scrapedCourse.attributes?.advisoryPrerequisites || "";
  
  // Parse requirements
  const classStandings = parseClassStandings(prereqText);
  const prerequisiteCourses = parsePrerequisiteCourses(prereqText);
  const corequisiteCourses = parseCorequisiteCourses(coreqText);
  const antirequisiteCourses = parseAntirequisiteCourses(prereqText);
  const departmentPermissionRequired = checkDepartmentPermission(prereqText);
  
  // Prerequisite majors would need Program model reference - skip for now
  const prerequisiteMajors = [];
  
  const courseData = {
    title: scrapedCourse.title || "Untitled Course",
    subject: prefix,
    courseNum: courseNum,
    description: scrapedCourse.description || "No description available",
    credits: credits,
    version: {
      semester: term.semester,
      year: term.year,
      semesterOrder: semesterToOrderMap[term.semester],
    },
    departmentPermissionRequired: departmentPermissionRequired,
    prerequisiteClassStandings: classStandings,
    prerequisiteMajors: prerequisiteMajors,
    prerequisiteCourses: prerequisiteCourses,
    corequisiteCourses: corequisiteCourses,
    antirequisiteCourses: antirequisiteCourses,
    advisoryPrerequisites: advisoryPrereqText || undefined,
    sbcsSatisfied: sbcsSatisfiedArray,
  };
  
  return courseData;
};

// Function to get catalog IDs based on year
function getCatalogIds(year) {
  // Map year to catoid and navoid
  const catalogMap = {
    2025: { catoid: "7", navoid: "225" },
    2026: { catoid: "8", navoid: "484" },
  };
  
  // Return the catalog IDs for the year, or default to 2025
  return catalogMap[year] || catalogMap[2025];
}

// Main route handler
export async function addCoursesByPrefix(req, res) {
  try {
    // Accept both old format (prefix, limit) and new format (term, subjects)
    const { prefix, limit, term, subjects } = req.body;
    
    let prefixesToProcess = [];
    let currentTerm;
    let catoid, navoid;
    
    // New format: {term: {semester: "fall", year: 2025}, subjects: ["CSE"]}
    if (term && subjects && Array.isArray(subjects)) {
      // Get catalog IDs based on year
      const catalogIds = getCatalogIds(term.year);
      catoid = catalogIds.catoid;
      navoid = catalogIds.navoid;
      
      // Convert semester to proper format (Fall, Spring, etc.)
      const semesterCapitalized = term.semester.charAt(0).toUpperCase() + term.semester.slice(1).toLowerCase();
      if (semesterCapitalized === "Fall") {
        currentTerm = {
          semester: "Fall",
          semesterOrder: semesterToOrderMap["Fall"],
          year: term.year,
        };
      } else if (semesterCapitalized === "Spring") {
        currentTerm = {
          semester: "Spring",
          semesterOrder: semesterToOrderMap["Spring"],
          year: term.year,
        };
      } else {
        // Default to Fall if unknown
        currentTerm = {
          semester: "Fall",
          semesterOrder: semesterToOrderMap["Fall"],
          year: term.year,
        };
      }
      
      prefixesToProcess = subjects;
    } 
    // Old format: {prefix: "AFS", limit: 3}
    else if (prefix) {
      prefixesToProcess = [prefix];
      
      // Get current term for course version (fallback)
      try {
        currentTerm = await getCurrentTerm();
      } catch (error) {
        console.warn("Error getting current term, using fallback:", error.message);
        // Fallback: determine term from current date
        const now = new Date();
        const month = now.getMonth() + 1; // 1-12
        const year = now.getFullYear();
        const semester = month >= 6 ? "Fall" : "Spring";
        currentTerm = {
          semester: semester,
          semesterOrder: semesterToOrderMap[semester],
          year: year,
        };
      }
      
      // Use default catalog IDs for old format
      const catalogIds = getCatalogIds(currentTerm.year);
      catoid = catalogIds.catoid;
      navoid = catalogIds.navoid;
    } 
    else {
      return res.status(400).json({
        message: "Either 'prefix' or 'term' and 'subjects' are required.",
        data: null
      });
    }
    
    if (!currentTerm) {
      return res.status(500).json({
        message: "Could not determine current term.",
        data: null
      });
    }
    
    console.log(`Scraping courses for prefixes: ${prefixesToProcess.join(", ")} for term ${currentTerm.semester} ${currentTerm.year} using catoid=${catoid}, navoid=${navoid}`);
    
    // Get the scraping module (cached after first import)
    const scrapeModule = await getScrapeModule();
    const { fetchCourseList, parseCourseList, fetchCourseDetail, parseCourseDetail, withDetailSummaries } = scrapeModule;
    
    // Process all prefixes
    let allCourses = [];
    let totalSuccessCount = 0;
    let totalSkippedCount = 0;
    let totalErrorCount = 0;
    const allErrors = [];
    
    for (const prefixToProcess of prefixesToProcess) {
      try {
        console.log(`Processing prefix: ${prefixToProcess}`);
        
        // Fetch course list with custom catoid and navoid
        const { html, url } = await fetchCourseList({
          prefix: prefixToProcess,
          catoid: catoid,
          navoid: navoid,
          page: 1,
        });
        
        // Parse course summaries
        const summaries = parseCourseList(html);
        
        // Apply limit if specified
        const limitNum = limit ? parseInt(limit) : null;
        const limitedSummaries = limitNum && limitNum >= 0 ? summaries.slice(0, limitNum) : summaries;
        
        // Fetch details for each course
        const detailMap = new Map();
        for (const summary of limitedSummaries) {
          try {
            const { html: detailHtml } = await fetchCourseDetail({
              coid: summary.coid,
              catoid: summary.catoid || catoid, // Use catoid from summary or fallback
            });
            detailMap.set(summary.coid, parseCourseDetail(detailHtml));
          } catch (error) {
            console.error(`Error fetching detail for ${summary.code}:`, error.message);
          }
        }
        
        // Merge summaries with details
        const enrichedCourses = withDetailSummaries(limitedSummaries, detailMap).map((course) => ({
          ...course,
          fetchedAt: new Date().toISOString(),
        }));
        
        allCourses = allCourses.concat(enrichedCourses);
        console.log(`Found ${enrichedCourses.length} courses for prefix ${prefixToProcess}`);
        
      } catch (error) {
        console.error(`Error processing prefix ${prefixToProcess}:`, error.message);
        totalErrorCount++;
        allErrors.push({
          prefix: prefixToProcess,
          error: error.message
        });
      }
    }
    
    if (allCourses.length === 0) {
      return res.status(404).json({
        message: `No courses found for prefixes: ${prefixesToProcess.join(", ")}`,
        data: {
          prefixes: prefixesToProcess,
          coursesFound: 0,
          coursesInserted: 0,
          coursesSkipped: 0,
        }
      });
    }
    
    console.log(`Found ${allCourses.length} total courses for all prefixes`);
    
    // Transform and insert/update courses
    let insertedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    const errors = [];
    
    for (const scrapedCourse of allCourses) {
      try {
        const transformedCourse = transformScrapedCourse(scrapedCourse, currentTerm);
        
        if (!transformedCourse) {
          skippedCount++;
          errors.push({
            course: scrapedCourse.code || scrapedCourse.title,
            error: "Failed to transform course data"
          });
          continue;
        }
        
        // Build the query to find existing course (based on unique index)
        const query = {
          subject: transformedCourse.subject,
          courseNum: transformedCourse.courseNum,
          "version.year": transformedCourse.version.year,
          "version.semester": transformedCourse.version.semester,
        };
        
        // Check if course already exists
        const existingCourse = await Course.findOne(query);
        
        if (existingCourse) {
          // Update existing course - properly handle all fields including nested objects
          existingCourse.title = transformedCourse.title;
          existingCourse.description = transformedCourse.description;
          existingCourse.credits = transformedCourse.credits;
          existingCourse.version = transformedCourse.version;
          existingCourse.departmentPermissionRequired = transformedCourse.departmentPermissionRequired;
          existingCourse.prerequisiteClassStandings = transformedCourse.prerequisiteClassStandings;
          existingCourse.prerequisiteMajors = transformedCourse.prerequisiteMajors;
          existingCourse.prerequisiteCourses = transformedCourse.prerequisiteCourses;
          existingCourse.corequisiteCourses = transformedCourse.corequisiteCourses;
          existingCourse.antirequisiteCourses = transformedCourse.antirequisiteCourses;
          existingCourse.advisoryPrerequisites = transformedCourse.advisoryPrerequisites;
          existingCourse.sbcsSatisfied = transformedCourse.sbcsSatisfied;
          
          await existingCourse.save();
          updatedCount++;
          console.log(`↻ Updated: ${transformedCourse.subject} ${transformedCourse.courseNum}`);
        } else {
          // Create new course
          await Course.create(transformedCourse);
          insertedCount++;
          console.log(`✓ Inserted: ${transformedCourse.subject} ${transformedCourse.courseNum}`);
        }
        
      } catch (error) {
        errorCount++;
        errors.push({
          course: scrapedCourse.code || scrapedCourse.title,
          error: error.message
        });
        console.error(`✗ Error processing course ${scrapedCourse.code}:`, error.message);
      }
    }
    
    return res.status(200).json({
      message: "Success",
      data: {
        prefixes: prefixesToProcess,
        term: currentTerm,
        coursesFound: allCourses.length,
        coursesInserted: insertedCount,
        coursesUpdated: updatedCount,
        coursesSkipped: skippedCount,
        coursesErrored: errorCount + totalErrorCount,
        errors: [...errors, ...allErrors].slice(0, 10), // Return first 10 errors if any
      }
    });
    
  } catch (error) {
    console.error("Error in addCoursesByPrefix:", error);
    return res.status(500).json({
      message: "Internal server error. Failed to scrape and add courses.",
      data: null,
      error: error.message
    });
  }
}
