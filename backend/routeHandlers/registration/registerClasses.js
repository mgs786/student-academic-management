import { Student } from "../../models/userModel.js";
import ClassModel from "../../models/classModel.js";
import Course from "../../models/courseModel.js";
import RegistrationHold from "../../models/registrationHoldModel.js";
import { gradeToPointValueMap } from "../../services/gradeToPointValueMap.js";
import { getTermValue } from "../../services/termUtils.js";
import { semesterToOrderMap } from "../../models/shared/termSchema.js";

export async function registerClasses(req, res) {
  try {
    // TEMPORARY: For testing without auth, accept student ID from header
    const studentId = req.headers["x-test-student-id"] || req.authUser?._id;
    if (!studentId) {
      return res.status(401).json({
        message: "Unauthorized. Student ID not found.",
        data: null,
      });
    }

    // If student has registration hold, prevent ehm from registering
    const registrationHold = await RegistrationHold.findOne({
      blockedStudent: studentId,
    });

    if (registrationHold) {
      return res.status(403).json({
        message: "Registration Blocked: You have an active hold.",
        data: null,
      });
    }

    // Fetch the student with their shopping cart populated
    const student = await Student.findById(studentId).populate("shoppingCart.classId");

    // Validate shopping cart
    if (!student) {
      return res.status(404).json({
        message: "Student not found.",
        data: null,
      });
    }

    if (!student.shoppingCart || student.shoppingCart.length === 0) {
      return res.status(400).json({
        message: "Shopping cart is empty. Add classes to your shopping cart before registering.",
        data: null,
      });
    }

    const studentEnrolledClasses = await ClassModel.find(
      { "enrolledStudents.student": studentId },
      {
        "course.subject": 1,
        "course.courseNum": 1,
        section: 1,
        term: 1,
        days: 1,
        startTime: 1,
        endTime: 1,
        enrolledStudents: { $elemMatch: { student: studentId } },
      }
    ).lean();

    const studentCourseIndex = buildStudentCourseIndex(studentEnrolledClasses, student);
    const courseLookupCache = new Map();

    // Array to store registration results for each class
    const registrationResults = [];

    // Arrays to track which classes to keep/remove from shopping cart
    const classesToRemoveFromCart = [];
    const classesToKeepInCart = [];

    // Attempt to register for each class in shopping cart
    for (const cartItem of student.shoppingCart) {
      try {
        // Check if class exists (should exist since we populated)
        if (!cartItem || !cartItem.classId || !cartItem.classId._id) {
          registrationResults.push({
            classId: null,
            success: false,
            message: "Invalid class in shopping cart.",
          });
          continue;
        }

        const classId = cartItem.classId._id;
        const classItem = cartItem.classId;

        // Fetch the latest class data
        const currentClass = await ClassModel.findById(classId);

        if (!currentClass) {
          registrationResults.push({
            classId: classId.toString(),
            courseInfo: classItem.course || {},
            section: classItem.section,
            success: false,
            message: "Class no longer exists.",
          });
          classesToRemoveFromCart.push(classId);
          continue;
        }

        // Check if student is already enrolled in this class
        const alreadyEnrolled = currentClass.enrolledStudents.some(
          (enrolled) => enrolled.student.toString() === studentId.toString()
        );

        if (alreadyEnrolled) {
          registrationResults.push({
            classId: classId.toString(),
            courseInfo: currentClass.course,
            section: currentClass.section,
            success: false,
            message: "Already enrolled in this class.",
          });
          classesToRemoveFromCart.push(classId);
          continue;
        }

        const courseDoc = await getCourseForClass(currentClass, courseLookupCache);
        const unmetPrerequisites = getUnmetCoursePrerequisites(courseDoc, studentCourseIndex);

        if (unmetPrerequisites.length > 0) {
          registrationResults.push({
            classId: classId.toString(),
            courseInfo: currentClass.course,
            section: currentClass.section,
            success: false,
            message: `Missing prerequisites: ${unmetPrerequisites.join("; ")}.`,
          });
          classesToKeepInCart.push(classId);
          continue;
        }

        // Check if class is full
        if (currentClass.enrolledStudents.length >= currentClass.enrolledCapacity) {
          // Calculate waitlist capacity as 20% of room capacity (enrolledCapacity)
          const calculatedWaitlistCapacity = Math.ceil(currentClass.enrolledCapacity * 0.2);
          const effectiveWaitlistCapacity = Math.max(
            currentClass.waitlistCapacity,
            calculatedWaitlistCapacity
          );
          const hasWaitlistRoom = currentClass.waitlist.length < effectiveWaitlistCapacity;

          // Check if student is already on waitlist
          const alreadyOnWaitlist = currentClass.waitlist.some(
            (waitlistedId) => waitlistedId.toString() === studentId.toString()
          );

          if (alreadyOnWaitlist) {
            registrationResults.push({
              classId: classId.toString(),
              courseInfo: currentClass.course,
              section: currentClass.section,
              success: false,
              message: "Already on waitlist for this class.",
            });
            classesToRemoveFromCart.push(classId);
            continue;
          }

          if (hasWaitlistRoom) {
            // Add student to waitlist
            currentClass.waitlist.push(studentId);

            await currentClass.save();

            registrationResults.push({
              classId: classId.toString(),
              courseInfo: currentClass.course,
              section: currentClass.section,
              success: true,
              onWaitlist: true,
              waitlistPosition: currentClass.waitlist.length,
              message: "Class is full. Successfully added to waitlist.",
            });

            classesToRemoveFromCart.push(classId);
            continue;
          } else if (!hasWaitlistRoom) {
            registrationResults.push({
              classId: classId.toString(),
              courseInfo: currentClass.course,
              section: currentClass.section,
              success: false,
              message: "Class is full and waitlist is also full.",
            });
            classesToKeepInCart.push(classId);
            continue;
          }
        }

        // Check for time conflicts with already enrolled classes
        let hasTimeConflict = false;
        let conflictingClass = null;

        for (const enrolledClass of studentEnrolledClasses.filter(
          (enrolledClass) =>
            enrolledClass.term?.year === currentClass.term?.year &&
            enrolledClass.term?.semester === currentClass.term?.semester
        )) {
          if (checkTimeConflict(enrolledClass, currentClass)) {
            hasTimeConflict = true;
            conflictingClass = enrolledClass;
            break;
          }
        }

        if (hasTimeConflict) {
          registrationResults.push({
            classId: classId.toString(),
            courseInfo: currentClass.course,
            section: currentClass.section,
            success: false,
            message: `Time conflict with ${conflictingClass.course.subject} ${conflictingClass.course.courseNum} - ${conflictingClass.section}.`,
          });
          classesToKeepInCart.push(classId);
          continue;
        }

        // All validations passed - register the student
        currentClass.enrolledStudents.push({
          student: studentId,
          gpnc: null,
          grade: null,
          instructorSubmittedGrade: null,
          credits: currentClass.course.credits || 3,
        });

        await currentClass.save();

        registrationResults.push({
          classId: classId.toString(),
          courseInfo: currentClass.course,
          section: currentClass.section,
          success: true,
          message: "Successfully registered.",
        });

        classesToRemoveFromCart.push(classId);
        studentEnrolledClasses.push({
          course: currentClass.course,
          section: currentClass.section,
          term: currentClass.term,
          days: currentClass.days,
          startTime: currentClass.startTime,
          endTime: currentClass.endTime,
        });
      } catch (classError) {
        console.error(`Error registering for class ${cartItem.classId?._id}:`, classError);
        registrationResults.push({
          classId: cartItem.classId?._id?.toString() || "unknown",
          courseInfo: cartItem.classId?.course || {},
          section: cartItem.classId?.section,
          success: false,
          message: "Error processing registration for this class.",
        });
        classesToKeepInCart.push(cartItem.classId?._id);
      }
    }

    // Update shopping cart - remove successfully registered classes
    student.shoppingCart = student.shoppingCart.filter((cartItem) => {
      const cartClassId = cartItem.classId?._id?.toString() || cartItem.classId.toString();

      return !classesToRemoveFromCart.some((removeId) => removeId.toString() === cartClassId);
    });

    await student.save();

    // Count successes and failures
    const successCount = registrationResults.filter((r) => r.success).length;
    const failureCount = registrationResults.filter((r) => !r.success).length;

    return res.status(200).json({
      message: "Success",
      data: {
        registrationResults,
        summary: {
          total: registrationResults.length,
          successful: successCount,
          failed: failureCount,
        },
        remainingCartItems: student.shoppingCart.length,
      },
    });
  } catch (error) {
    console.error("Error in registerClasses:", error);
    return res.status(500).json({
      message: "Internal server error. Unexpected failure in registering student for classes.",
      data: null,
    });
  }
}

/**
 * Helper function to check if two classes have time conflicts
 */
function checkTimeConflict(class1, class2) {
  // If classes are on different days, no conflict
  if (!doClassDaysOverlap(class1.days, class2.days)) {
    return false;
  }

  // Check if time ranges overlap
  // Pass the endTime as context to help infer AM/PM for startTime if missing
  const start1 = parseTime(class1.startTime, class1.endTime);
  const end1 = parseTime(class1.endTime);
  const start2 = parseTime(class2.startTime, class2.endTime);
  const end2 = parseTime(class2.endTime);

  // If any time couldn't be parsed (returns 0 or null), skip conflict check
  // This handles TBA or invalid time formats
  if (start1 === null || end1 === null || start2 === null || end2 === null) {
    return false;
  }

  // Two time ranges overlap if one starts before the other ends
  // But they don't overlap if one ends exactly when the other starts
  return start1 < end2 && start2 < end1;
}

/**
 * Helper function to check if two class day strings have overlapping days
 */
function doClassDaysOverlap(days1, days2) {
  const daySet1 = new Set(days1.split("").filter((c) => c !== " "));
  const daySet2 = new Set(days2.split("").filter((c) => c !== " "));

  for (const day of daySet1) {
    if (daySet2.has(day)) {
      return true;
    }
  }

  return false;
}

/**
 * Helper function to parse time string (e.g., "10:00 AM" or "12:30") to minutes since midnight
 * @param {string} timeString - The time string to parse
 * @param {string} contextTime - Optional context time (e.g., endTime) to help infer AM/PM if missing
 * @returns {number|null} Minutes since midnight, or null if time is TBA or invalid
 */
function parseTime(timeString, contextTime = null) {
  // Handle TBA or empty strings
  if (!timeString || timeString.trim().toUpperCase() === "TBA") {
    return null;
  }

  // Try to match with AM/PM first
  let match = timeString.match(/(\d+):(\d+)\s*(AM|PM)/i);

  if (match) {
    let hours = parseInt(match[1]);
    const minutes = parseInt(match[2]);
    const period = match[3].toUpperCase();

    if (period === "PM" && hours !== 12) {
      hours += 12;
    } else if (period === "AM" && hours === 12) {
      hours = 0;
    }

    return hours * 60 + minutes;
  }

  // If no AM/PM, try to match just the time
  match = timeString.match(/(\d+):(\d+)/);
  if (!match) {
    return null;
  }

  let hours = parseInt(match[1]);
  const minutes = parseInt(match[2]);

  // If we have a context time, use it to infer AM/PM
  if (contextTime) {
    const contextMatch = contextTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (contextMatch) {
      const contextPeriod = contextMatch[3].toUpperCase();
      const contextHours12 = parseInt(contextMatch[1]); // 12-hour format

      // Convert context to 24-hour for comparison
      let contextHours24 = contextHours12;
      if (contextPeriod === "PM" && contextHours12 !== 12) {
        contextHours24 = contextHours12 + 12;
      } else if (contextPeriod === "AM" && contextHours12 === 12) {
        contextHours24 = 0;
      }

      // Infer AM/PM based on context
      if (contextPeriod === "PM") {
        // If context is PM, the start time is likely also PM (same day)
        // Special case: if hours is 12, it's noon (12 PM)
        if (hours === 12) {
          // 12:XX is noon (12 PM), so hours stays 12
        } else if (hours >= 1 && hours <= 11) {
          // For class schedules, if endTime is PM, startTime is almost always PM too
          hours += 12; // Convert to 24-hour (PM)
        }
      } else {
        // Context is AM
        if (hours === 12) {
          hours = 0; // Midnight (12 AM)
        }
        // Otherwise keep hours as-is (AM, 1-11)
      }
    } else {
      // Context doesn't have AM/PM either, can't reliably infer
      return null;
    }
  } else {
    // No context, can't reliably determine AM/PM
    return null;
  }

  return hours * 60 + minutes;
}

function buildStudentCourseIndex(studentEnrolledClasses, studentDoc) {
  const subjectToCoursesMap = new Map();

  function addCourseAttempt(subject, courseNum, grade) {
    if (!subject || typeof courseNum !== "number") {
      return;
    }

    const gradeValue = getComparableGradeValue(grade);
    if (gradeValue === null) {
      return;
    }

    if (!subjectToCoursesMap.has(subject)) {
      subjectToCoursesMap.set(subject, new Map());
    }

    const courseMap = subjectToCoursesMap.get(subject);
    const existingEntry = courseMap.get(courseNum);
    if (!existingEntry || gradeValue > existingEntry.gradeValue) {
      courseMap.set(courseNum, { gradeValue, grade });
    }
  }

  for (const classDoc of studentEnrolledClasses) {
    const subject = classDoc.course?.subject;
    const courseNum = classDoc.course?.courseNum;
    const grade = classDoc.enrolledStudents?.[0]?.grade;
    addCourseAttempt(subject, courseNum, grade);
  }

  for (const unknownClass of studentDoc.unknownClasses || []) {
    addCourseAttempt(
      unknownClass.course?.subject,
      unknownClass.course?.courseNum,
      unknownClass.grade
    );
  }

  for (const transferCourse of studentDoc.transferCourses || []) {
    if (!transferCourse.equivalentCourse) {
      continue;
    }
    addCourseAttempt(
      transferCourse.equivalentCourse.subject,
      transferCourse.equivalentCourse.courseNum,
      transferCourse.grade
    );
  }

  return subjectToCoursesMap;
}

function getComparableGradeValue(grade) {
  if (!grade) {
    return null;
  }

  if (grade in gradeToPointValueMap) {
    return gradeToPointValueMap[grade];
  }

  if (grade === "P" || grade === "S") {
    return gradeToPointValueMap["C"];
  }

  return null;
}

async function getCourseForClass(classDoc, cache) {
  if (!classDoc?.course) {
    return null;
  }

  const { subject, courseNum } = classDoc.course;
  if (!subject || typeof courseNum !== "number") {
    return null;
  }

  const primaryKey = `${subject}_${courseNum}_${classDoc.term?.year}_${classDoc.term?.semester}`;
  if (cache.has(primaryKey)) {
    return cache.get(primaryKey);
  }

  let course = await Course.findOne({
    subject,
    courseNum,
    "version.year": classDoc.term?.year,
    "version.semester": classDoc.term?.semester,
  }).lean();

  if (!course) {
    const fallbackKey = `${subject}_${courseNum}_fallback`;
    if (cache.has(fallbackKey)) {
      course = cache.get(fallbackKey);
    } else {
      const courseCandidates = await Course.find({ subject, courseNum }).lean();
      course = selectNearestCourseVersion(courseCandidates, classDoc.term);
      cache.set(fallbackKey, course);
    }
  }

  cache.set(primaryKey, course || null);
  return course || null;
}

function selectNearestCourseVersion(courses, targetTerm) {
  if (!Array.isArray(courses) || courses.length === 0) {
    return null;
  }

  const targetValue = getSafeTermValue(targetTerm);
  if (targetValue === null) {
    return courses[0];
  }

  const selectedCourse = courses.reduce((nearestCourse, currentCourse) => {
    const currentValue = getSafeTermValue(currentCourse?.version);
    if (currentValue === null) {
      return nearestCourse;
    }

    if (!nearestCourse) {
      return currentCourse;
    }

    const nearestValue = getSafeTermValue(nearestCourse.version);
    if (nearestValue === null) {
      return currentCourse;
    }

    const currentDiff = Math.abs(currentValue - targetValue);
    const nearestDiff = Math.abs(nearestValue - targetValue);

    if (currentDiff < nearestDiff) {
      return currentCourse;
    }

    if (currentDiff > nearestDiff) {
      return nearestCourse;
    }

    return currentValue < nearestValue ? currentCourse : nearestCourse;
  }, null);

  return selectedCourse ?? courses[0];
}

function getSafeTermValue(term) {
  if (!term || typeof term.year !== "number") {
    return null;
  }

  if (typeof term.semesterOrder === "number") {
    return getTermValue(term);
  }

  const semesterOrder = semesterToOrderMap[term.semester];
  if (typeof semesterOrder === "number") {
    return term.year * 4 + (semesterOrder - 1);
  }

  return null;
}

function getUnmetCoursePrerequisites(courseDoc, studentCourseIndex) {
  if (
    !courseDoc ||
    !Array.isArray(courseDoc.prerequisiteCourses) ||
    courseDoc.prerequisiteCourses.length === 0
  ) {
    return [];
  }

  const unmetGroups = [];

  for (const requirementGroup of courseDoc.prerequisiteCourses) {
    if (!Array.isArray(requirementGroup) || requirementGroup.length === 0) {
      continue;
    }

    const groupSatisfied = requirementGroup.some((requirement) =>
      doesStudentMeetRequirement(requirement, studentCourseIndex)
    );

    if (!groupSatisfied) {
      unmetGroups.push(formatRequirementGroup(requirementGroup));
    }
  }

  return unmetGroups;
}

function doesStudentMeetRequirement(requirement, studentCourseIndex) {
  if (!requirement) {
    return false;
  }

  const { subject, courseNum, minGrade = "C", higher = false } = requirement;
  if (!subject || typeof courseNum !== "number") {
    return false;
  }

  const courseMap = studentCourseIndex.get(subject);
  if (!courseMap) {
    return false;
  }

  const minimumGradeValue = getComparableGradeValue(minGrade) ?? getComparableGradeValue("C");

  const relevantCourses = [];
  if (higher) {
    for (const [completedCourseNum, entry] of courseMap.entries()) {
      if (completedCourseNum >= courseNum) {
        relevantCourses.push(entry);
      }
    }
  } else if (courseMap.has(courseNum)) {
    relevantCourses.push(courseMap.get(courseNum));
  }

  return relevantCourses.some(
    (entry) => entry?.gradeValue !== null && entry.gradeValue >= minimumGradeValue
  );
}

function formatRequirementGroup(requirementGroup) {
  if (requirementGroup.length === 1) {
    return formatRequirement(requirementGroup[0]);
  }

  return requirementGroup.map(formatRequirement).join(" or ");
}

function formatRequirement(requirement) {
  if (!requirement) {
    return "unspecified prerequisite";
  }

  const { subject, courseNum, minGrade, higher } = requirement;
  const base =
    subject && courseNum !== undefined ? `${subject} ${courseNum}` : "unspecified course";
  const courseText = higher ? `${base} or higher` : base;
  return minGrade ? `${courseText} (min grade ${minGrade})` : courseText;
}
