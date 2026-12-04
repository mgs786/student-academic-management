import { ProgramAddRequest } from "../../models/programChangeRequestModel.js";
import { Student } from "../../models/userModel.js";
import Program from "../../models/programModel.js";
import AreaOfInterest from "../../models/areaOfInterestModel.js";
import AcademicCalendarDao from "../../dao/academicCalendarDao.js";
import getCurrentDate from "../currentDate/getCurrentDate.js";
import { getCurrentTerm } from "../../services/termUtils.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";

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

export async function addProgram(req, res) {
  try {
    const studentId = req.authUser._id;
    const { programName, type, degree, effectiveTerm } = req.body;

    // 1. Validate request body
    if (!programName || !type || !effectiveTerm) {
      return Result.failure(res, 400, ShareMessages.INVALID_REQUEST);
    }

    if (type !== "major" && type !== "minor") {
      return Result.failure(res, 400, "Invalid program type. Must be 'major' or 'minor'");
    }

    if (type === "major" && !degree) {
      return Result.failure(res, 400, "Degree is required for major declarations");
    }

    // 2. Get student
    const student = await Student.findById(studentId);
    if (!student) {
      return Result.failure(res, 404, ShareMessages.NOT_FOUND);
    }

    // 3. Check if program exists
    const programQuery = type === "major" 
      ? { name: programName, type: "major", degree }
      : { name: programName, type: "minor" };
    
    const program = await Program.findOne(programQuery);
    if (!program) {
      return Result.failure(res, 404, "Program not found");
    }

    // 4. Check if student already has this program
    if (type === "major") {
      const hasMajor = student.majors.some(
        m => m.majorName === programName && m.degree === degree
      );
      if (hasMajor) {
        return Result.failure(res, 400, "Student already has this major");
      }
      
      const hasMinor = student.minors.some(
        m => m.majorName === programName && m.degree === degree
      );
      if (hasMinor) {
        return Result.failure(res, 400, "Student already has this minor");
      }

      // Check planned majors
      // const hasPlannedMajor = student.plannedMajors.some(
      //   m => m.majorName === programName && m.degree === degree
      // );
      // if (hasPlannedMajor) {
      //   return Result.failure(res, 400, "Student already has a pending request for this major");
      // }
    } else {
      const hasMinor = student.minors.some(m => m.minorName === programName);
      if (hasMinor) {
        return Result.failure(res, 400, "Student already has this minor");
      }
      const hasMajor = student.majors.some(m => m.minorName === programName);
      if (hasMajor) {
        return Result.failure(res, 400, "Student already has this major");
      }
      // Check planned minors
      // const hasPlannedMinor = student.plannedMinors.some(m => m.minorName === programName);
      // if (hasPlannedMinor) {
      //   return Result.failure(res, 400, "Student already has a pending request for this minor");
      // }
    }

    // 5. Check limits (2 majors, 3 minors)
    if (type === "major") {
      //const totalMajors = student.majors.length + student.plannedMajors.length;
      const totalMajors = student.majors.length;
      if (totalMajors >= 2) {
        return Result.failure(res, 400, "Students cannot have more than 2 majors");
      }
    } else {
      // const totalMinors = student.minors.length + student.plannedMinors.length;
      const totalMinors = student.minors.length;
      if (totalMinors >= 3) {
        return Result.failure(res, 400, "Students cannot have more than 3 minors");
      }
    }

    // 6. Check if there's already a pending request for this program
    const existingRequest = await ProgramAddRequest.findOne({
      "requestingStudent.studentRef": studentId,
      "requestedProgram.programName": programName,
      "requestedProgram.type": type,
      ...(type === "major" && { "requestedProgram.degree": degree }),
      accepted: null
    });

    if (existingRequest) {
      return Result.failure(res, 400, "A pending request for this program already exists");
    }

    // 7. Validate effective term and check if request is within allowed dates
    const currentDateResult = await getCurrentDate(null, new TempRes());
    if (!currentDateResult || currentDateResult.message !== ShareMessages.SUCCESS || !currentDateResult.data) {
      return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
    }
    const currentDate = currentDateResult.data;
    console.log(currentDate)

    // Get academic calendar for effective term
    const effectiveTermObj = {
      semester: effectiveTerm.semester,
      year: effectiveTerm.year
    };
    const calendarResult = await AcademicCalendarDao.getAcademicCalendar(effectiveTermObj);
    
    if (!calendarResult.success) {
      return Result.failure(res, 404, "Academic calendar not found for the specified term");
    }

    const calendar = calendarResult.data.calendar;
    
    // Compute an effective submission window that allows begin dates to come from
    // previous-term calendars (professor-provided calendars may place the begin
    // date in a preceding term). We look back up to two previous terms for a
    // plausible begin date and use the current term's end as the window end.
    async function computeMajorMinorWindow(term, currentCal) {
      const windowEnd = currentCal.major_and_minor_changes_end;

      // Fetch all calendars sorted by semester_end (ascending)
      try {
        const allRes = await AcademicCalendarDao.getSortedAcademicCalendars();
        if (!allRes.success || !Array.isArray(allRes.data)) {
          return { windowStart: null, windowEnd };
        }

        // Collect all begin dates that are defined
        const begins = allRes.data
          .map((c) => c.calendar && c.calendar.major_and_minor_changes_begin)
          .filter((d) => d instanceof Date);

        // Find latest begin that is <= windowEnd
        const validBegins = begins.filter((d) => d <= windowEnd);
        if (validBegins.length > 0) {
          const windowStart = new Date(Math.max(...validBegins.map((d) => d.getTime())));
          return { windowStart, windowEnd };
        }

        // No begin found before end. As a permissive fallback (to support
        // calendars where a "begin" is intentionally placed in a different
        // term file), try pairing the current term's begin with the next
        // term's end. Find the calendar entry matching the effective term
        // and, if its begin exists and the next calendar has an end, return
        // that derived window.
        // Find the index of the calendar that corresponds to the current term
        const idx = allRes.data.findIndex((c) => {
          return c.term && c.term.semester === term.semester && c.term.year === term.year;
        });
        if (idx !== -1) {
          const currentEntry = allRes.data[idx];
          const maybeBegin = currentEntry?.calendar?.major_and_minor_changes_begin;
          if (maybeBegin instanceof Date) {
            // Look for the next calendar entry after idx that has an end
            for (let j = idx + 1; j < allRes.data.length; j++) {
              const nextEnd = allRes.data[j]?.calendar?.major_and_minor_changes_end;
              if (nextEnd instanceof Date && nextEnd > maybeBegin) {
                return { windowStart: maybeBegin, windowEnd: nextEnd };
              }
            }
          }
        }

        return { windowStart: null, windowEnd };
      } catch (e) {
        return { windowStart: null, windowEnd };
      }
    }

    const { windowStart, windowEnd } = await computeMajorMinorWindow(effectiveTermObj, calendar);

    // Check if current date is within the allowed window
    if (!windowStart || currentDate < windowStart || currentDate > windowEnd) {
      const startText = windowStart ? windowStart.toISOString() : "(no valid start date found)";
      return Result.failure(
        res,
        400,
        `Requests can only be submitted between ${startText} and ${windowEnd.toISOString()}`
      );
    }

    // 8. Determine if this is a CEAS transfer request
    // requestToTransferIntoCeas is true if:
    // 1. It's a major declaration
    // 2. Student is not currently an AOI or major in CEAS
    // 3. The requested major is in CEAS
    let requestToTransferIntoCeas = false;
    
    if (type === "major" && program.collegeAcronym === "CEAS") {
      // Check if student's college is CEAS
      const isCollegeCeas = student.collegeAcronym === "CEAS";
      
      // Check AOI
      let aoiInCeas = false;
      if (student.aoi) {
        const aoi = await AreaOfInterest.findOne({ name: student.aoi });
        if (aoi && aoi.collegeAcronym === "CEAS") {
          aoiInCeas = true;
        }
      }

      // Check if any current major is in CEAS
      let majorInCeas = false;
      for (const major of student.majors) {
        const majorProgram = await Program.findOne({ 
          name: major.majorName, 
          type: "major",
          degree: major.degree 
        });
        if (majorProgram && majorProgram.collegeAcronym === "CEAS") {
          majorInCeas = true;
          break;
        }
      }

      // Student is transferring into CEAS if they're not already in CEAS via college, AOI, or major
      requestToTransferIntoCeas = !isCollegeCeas && !aoiInCeas && !majorInCeas;
    }

    // 9. Create the request
    const programAddRequest = new ProgramAddRequest({
      requestType: "add",
      requestingStudent: {
        studentRef: studentId,
        sbuId: student.sbuId,
        email: student.email,
        name: student.name
      },
      requestedProgram: {
        programRef: program._id,
        type: type,
        programName: programName,
        degree: type === "major" ? degree : null
      },
      accepted: null,
      evaluatedBy: null,
      requestToTransferIntoCeas: requestToTransferIntoCeas
    });

    await programAddRequest.save();

    //10. Remove major or minor from planned majors or minors



    return Result.success(res, 201, "Program declaration request created successfully", {
      requestId: programAddRequest._id
    });
  } catch (error) {
    logger.error(`Error creating program declaration request: ${error.message}`, error.stack);
    return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
  }
}
