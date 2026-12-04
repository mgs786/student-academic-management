import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";

const academicCalendarSchema = new Schema({
  term: {
    type: termSchema,
    required: true,
  },
  calendar: {
    type: new Schema(
      {
        major_and_minor_changes_end: { type: Date, required: true },
        waitlist: { type: Date, required: true },
        waitlist_process_ends: { type: Date, required: true },
        late_registration_ends: { type: Date, required: true },
        GPNC_selection_ends: { type: Date, required: true },
        course_withdrawal_ends: { type: Date, required: true },
        major_and_minor_changes_begin: { type: Date, required: true },
        advanced_registration_begins: { type: Date, required: true },
        semester_end: { type: Date, required: true },
      },
      { _id: false }
    ),
    required: true,
  },
});

academicCalendarSchema.index({ "term.year": 1, "term.semester": 1 }, { unique: true });

const AcademicCalendar = mongoose.model("AcademicCalendar", academicCalendarSchema);

export default AcademicCalendar;
