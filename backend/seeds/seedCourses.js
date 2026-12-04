import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import Course from "../models/courseModel.js";
import { connectDb } from "../config/connectDb.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to parse credits
const parseCredits = (creditString) => {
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
const parseSBCs = (courseData) => {
  const sbcs = [];
  const sbcPattern = /^SBC:\s*(.+)$/;
  const validSBCs = [
    "ARTS", "GLO", "HUM", "LANG", "QPS", "SBS", "SNW", "TECH", "USA", "WRT",
    "EXP+", "HFA+", "SBS+", "STEM+", "CER", "DIV", "ESI", "SPK", "WRTD"
  ];
  
  for (const [key, value] of Object.entries(courseData)) {
    const match = key.match(sbcPattern);
    if (match) {
      // Split by comma and/or spaces and clean up each SBC
      let sbcList = match[1]
        .split(/[,\s]+/) // Split by comma and/or spaces
        .map(s => s.trim())
        .map(s => s.replace(/^Partially fulfills:\s*/i, "")) // Remove "Partially fulfills:" prefix
        .filter(s => s.length > 0); // Remove empty strings
      
      // Only include valid SBCs
      sbcList = sbcList.filter(sbc => validSBCs.includes(sbc));
      
      sbcs.push(...sbcList);
    }
  }
  
  return sbcs;
};

// Helper function to extract subject and course number from title
const parseCourseTitle = (title) => {
  // Format: "CSE 101 - Introduction to Computer Science" or "HWC 396A - Title"
  const match = title.match(/^([A-Z]{2,4})\s+(\d+)[A-Z]?\s+-\s+(.+)$/);
  
  if (match) {
    return {
      subject: match[1],
      courseNum: parseInt(match[2]),
      title: match[3],
    };
  }
  
  return null;
};

// Helper function to parse class standings from prerequisite text
const parseClassStandings = (prereqText) => {
  if (!prereqText) return [];
  
  const standings = [];
  const standingPattern = /U[1-4]/g;
  const matches = prereqText.match(standingPattern);
  
  if (matches) {
    // Remove duplicates
    return [...new Set(matches)];
  }
  
  return standings;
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
  // But preserve " or higher" and avoid splitting on "and" within course requirements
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
const parseCorequisiteCourses = (prereqText, coreqText) => {
  const result = [];
  
  // Process prerequisite text (might have embedded "co-requisite" mention)
  if (prereqText) {
    const coreqPattern = /co-?requisite[s]?[:\s()\]]*(.+?)(?=prerequisite|anti-requisite|sbc|dec|graded|$)/i;
    const match = prereqText.match(coreqPattern);
    
    if (match) {
      let coreqStr = match[1].trim();
      coreqStr = coreqStr.replace(/[,;.]+$/, '').trim();
      
      const andGroups = coreqStr.split(/\s+and\s+|;\s*/);
      
      for (const group of andGroups) {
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
    }
  }
  
  // Process dedicated corequisite field (value only, no "Corequisite:" prefix)
  if (coreqText) {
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
  }
  
  return result;
};

// Helper function to parse antirequisite courses
const parseAntirequisiteCourses = (prereqText, antireqText) => {
  const result = [];
  
  // Check both prerequisite text (might have "anti-requisite") and antirequisite field
  const texts = [prereqText, antireqText].filter(Boolean);
  
  for (const text of texts) {
    if (!text) continue;
    
    // Look for "May not be taken" or "anti-requisite" pattern
    const antireqPattern = /(?:may not be taken.+?credit for|anti-?requisite[:\s]+)(.+?)(?=\.|$)/i;
    const match = text.match(antireqPattern);
    
    if (match) {
      const antireqStr = match[1].trim();
      const orParts = antireqStr.split(/\sor\s/);
      
      for (const part of orParts) {
        const course = parseCourseRequirement(part);
        if (course) {
          result.push(course);
        }
      }
    }
  }
  
  return result;
};

// Helper function to parse prerequisite majors
const parsePrerequisiteMajors = (prereqText) => {
  if (!prereqText) return [];
  
  const result = [];
  
  // Match patterns like "CSE major", "BUS Major", "ACC minor"
  const majorPattern = /([A-Z]{2,4})\s+(?:major|minor)/gi;
  const matches = prereqText.matchAll(majorPattern);
  
  for (const match of matches) {
    const subject = match[1];
    // We don't have majorRef yet, so we'll leave it empty for now
    // This would need to be populated after Program model is seeded
    result.push({
      subject: subject,
      majorRef: null, // To be populated later
    });
  }
  
  // Remove duplicates based on subject
  const uniqueResult = result.filter((item, index, self) =>
    index === self.findIndex((t) => t.subject === item.subject)
  );
  
  return uniqueResult;
};

// Helper function to get credits field
const getCreditsField = (courseData) => {
  for (const [key, value] of Object.entries(courseData)) {
    if (key.toLowerCase().includes("credit")) {
      return value;
    }
  }
  return null;
};

// Helper function to get prerequisite text
const getPrerequisiteText = (courseData) => {
  for (const [key, value] of Object.entries(courseData)) {
    if (key.toLowerCase().includes("prerequisite") && !key.toLowerCase().includes("advisory")) {
      return value;
    }
  }
  return null;
};

// Helper function to get advisory prerequisite text
const getAdvisoryPrerequisiteText = (courseData) => {
  for (const [key, value] of Object.entries(courseData)) {
    if (key.toLowerCase().includes("advisory")) {
      return value;
    }
  }
  return null;
};

// Helper function to get corequisite text
const getCorequisiteText = (courseData) => {
  for (const [key, value] of Object.entries(courseData)) {
    if (key.toLowerCase().includes("corequisite")) {
      return value;
    }
  }
  return null;
};

// Helper function to get antirequisite text
const getAntirequisiteText = (courseData) => {
  for (const [key, value] of Object.entries(courseData)) {
    if (key.toLowerCase().includes("anti") && key.toLowerCase().includes("requisite")) {
      return value;
    }
  }
  return null;
};

// Helper function to check if department permission is required
const checkDepartmentPermission = (courseData) => {
  const prereqText = getPrerequisiteText(courseData);
  if (!prereqText) return false;
  
  return prereqText.toLowerCase().includes("permission") || 
         prereqText.toLowerCase().includes("consent");
};

// Main function to transform course data
const transformCourseData = (rawCourse) => {
  const titleInfo = parseCourseTitle(rawCourse.title);
  
  if (!titleInfo) {
    console.warn(`Could not parse title: ${rawCourse.title}`);
    return null;
  }
  
  const creditField = getCreditsField(rawCourse);
  const credits = parseCredits(creditField);
  const sbcs = parseSBCs(rawCourse);
  
  const prereqText = getPrerequisiteText(rawCourse);
  const advisoryPrereqText = getAdvisoryPrerequisiteText(rawCourse);
  const coreqText = getCorequisiteText(rawCourse);
  const antireqText = getAntirequisiteText(rawCourse);
  
  const classStandings = parseClassStandings(prereqText);
  const prerequisiteMajors = parsePrerequisiteMajors(prereqText);
  const prerequisiteCourses = parsePrerequisiteCourses(prereqText);
  const corequisiteCourses = parseCorequisiteCourses(prereqText, coreqText);
  const antirequisiteCourses = parseAntirequisiteCourses(prereqText, antireqText);
  
  // Transform SBCs to the required schema format
  const sbcsSatisfiedArray = sbcs.map(sbc => ({
    sbc: sbc,
    partialFulfillment: false, // Default to false - you may want to detect this from course data
  }));
  
  // Filter out prerequisite majors with null majorRef
  const validPrerequisiteMajors = prerequisiteMajors.filter(major => major.majorRef !== null);
  
  const courseData = {
    title: titleInfo.title,
    subject: titleInfo.subject,
    courseNum: titleInfo.courseNum,
    description: rawCourse.description || "No description available",
    credits: credits,
    version: {
      semester: "Fall", // Default - you may want to update this (capitalized)
      year: 2024, // Default - you may want to update this
    },
    departmentPermissionRequired: checkDepartmentPermission(rawCourse),
    prerequisiteClassStandings: classStandings,
    prerequisiteMajors: validPrerequisiteMajors,
    prerequisiteCourses: prerequisiteCourses,
    corequisiteCourses: corequisiteCourses,
    antirequisiteCourses: antirequisiteCourses,
    advisoryPrerequisites: advisoryPrereqText || undefined,
    sbcsSatisfied: sbcsSatisfiedArray,
  };
  
  return courseData;
};

// Main seeder function
const seedCourses = async () => {
  try {
    console.log("Starting course seeding process...");
    
    // Connect to database
    await connectDb();
    
    // Read the courses data file
    const dataPath = path.join(__dirname, "courses_data.json");
    console.log(`Reading data from: ${dataPath}`);
    
    const rawData = fs.readFileSync(dataPath, "utf8");
    const coursesData = JSON.parse(rawData);
    
    console.log(`Found ${coursesData.length} courses to process`);
    
    // Clear existing courses (optional - comment out if you want to keep existing data)
    console.log("Clearing existing courses...");
    await Course.deleteMany({});
    
    // Transform and insert courses
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    for (let i = 0; i < coursesData.length; i++) {
      const rawCourse = coursesData[i];
      
      try {
        const transformedCourse = transformCourseData(rawCourse);
        
        if (transformedCourse) {
          await Course.create(transformedCourse);
          successCount++;
          
          if (successCount % 100 === 0) {
            console.log(`Processed ${successCount} courses...`);
          }
        } else {
          errorCount++;
          errors.push({ index: i, title: rawCourse.title, error: "Failed to transform" });
        }
      } catch (error) {
        errorCount++;
        errors.push({ 
          index: i, 
          title: rawCourse.title, 
          error: error.message 
        });
      }
    }
    
    console.log("\n=== Seeding Complete ===");
    console.log(`Successfully inserted: ${successCount} courses`);
    console.log(`Errors: ${errorCount}`);
    
    if (errors.length > 0) {
      console.log("\nFirst 10 errors:");
      errors.slice(0, 10).forEach(err => {
        console.log(`- ${err.title}: ${err.error}`);
      });
    }
    
    // Close database connection
    await mongoose.connection.close();
    console.log("\nDatabase connection closed");
    
  } catch (error) {
    console.error("Error seeding courses:", error);
    process.exit(1);
  }
};

// Run the seeder
seedCourses();

