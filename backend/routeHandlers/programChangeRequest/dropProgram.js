import { ProgramDropRequest } from "../../models/programChangeRequestModel.js";
import { Student } from "../../models/userModel.js";
import Program from "../../models/programModel.js";
import AcademicCalendarDao from "../../dao/academicCalendarDao.js";
import getCurrentDate from "../currentDate/getCurrentDate.js";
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

export async function dropProgram(req, res) {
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
      return Result.failure(res, 400, "Degree is required for major drop requests");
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

    // 4. Check if student already has this program (required for drop)
    if (type === "major") {
      const hasMajor = student.majors.some(
        m => m.majorName === programName && m.degree === degree
      );
      if (!hasMajor) {
        return Result.failure(res, 400, "Student does not have this major to drop");
      }
    } else {
      const hasMinor = student.minors.some(m => m.minorName === programName);
      if (!hasMinor) {
        return Result.failure(res, 400, "Student does not have this minor to drop");
      }
    }

    // 5. Check if there's already a pending drop request for this program
    const existingRequest = await ProgramDropRequest.findOne({
      "requestingStudent.studentRef": studentId,
      "requestedProgram.programName": programName,
      "requestedProgram.type": type,
      ...(type === "major" && { "requestedProgram.degree": degree }),
      accepted: null
    });

    if (existingRequest) {
      return Result.failure(res, 400, "A pending drop request for this program already exists");
    }

    // 6. Validate effective term and check if request is within allowed dates
    const currentDateResult = await getCurrentDate(null, new TempRes());
    if (!currentDateResult || currentDateResult.message !== ShareMessages.SUCCESS || !currentDateResult.data) {
      return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
    }
    const currentDate = currentDateResult.data;

    // Get academic calendar for effective term and compute an effective window
    const effectiveTermObj = {
      semester: effectiveTerm.semester,
      year: effectiveTerm.year
    };
    const calendarResult = await AcademicCalendarDao.getAcademicCalendar(effectiveTermObj);
    
    if (!calendarResult.success) {
      return Result.failure(res, 404, "Academic calendar not found for the specified term");
    }

    const calendar = calendarResult.data.calendar;

    // Compute window allowing begin dates to be sourced from previous terms
    async function computeMajorMinorWindow(term, currentCal) {
      const windowEnd = currentCal.major_and_minor_changes_end;
      try {
        const allRes = await AcademicCalendarDao.getSortedAcademicCalendars();
        if (!allRes.success || !Array.isArray(allRes.data)) {
          return { windowStart: null, windowEnd };
        }

        const begins = allRes.data
          .map((c) => c.calendar && c.calendar.major_and_minor_changes_begin)
          .filter((d) => d instanceof Date);

        const validBegins = begins.filter((d) => d <= windowEnd);
        if (validBegins.length > 0) {
          const windowStart = new Date(Math.max(...validBegins.map((d) => d.getTime())));
          return { windowStart, windowEnd };
        }
          // No begin found before end. Try permissive fallback: pair the
          // current term's begin with the next term's end so calendars that
          // intentionally place begin/end across files are supported.
          const idx = allRes.data.findIndex((c) => {
            return c.term && c.term.semester === term.semester && c.term.year === term.year;
          });
          if (idx !== -1) {
            const currentEntry = allRes.data[idx];
            const maybeBegin = currentEntry?.calendar?.major_and_minor_changes_begin;
            if (maybeBegin instanceof Date) {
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

    if (!windowStart || currentDate < windowStart || currentDate > windowEnd) {
      const startText = windowStart ? windowStart.toISOString() : "(no valid start date found)";
      return Result.failure(
        res,
        400,
        `Requests can only be submitted between ${startText} and ${windowEnd.toISOString()}`
      );
    }

    // 7. Create the drop request
    const programDropRequest = new ProgramDropRequest({
      requestType: "drop",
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
      evaluatedBy: null
    });

    await programDropRequest.save();

    return Result.success(res, 201, "Program drop request created successfully", {
      requestId: programDropRequest._id
    });
  } catch (error) {
    logger.error(`Error creating program drop request: ${error.message}`);
    return Result.failure(res, 500, ShareMessages.SERVER_ERROR);
  }
}

