import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";
import { userNameSchema } from "./shared/userNameSchema.js";
import { gradeEnum } from "./shared/gradeEnum.js";
import { courseSubschema } from "./shared/courseSubschema.js";

const enrolledStudentSchema = new Schema(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    gpnc: {
      type: String,
      default: null,
    },
    // Student's final grade for the course
    grade: {
      type: String,
      enum: gradeEnum,
      default: null,
    },
    // The grade the instructor submitted for the student; may differ from the final grade, in case
    // the student chose GPNC for the class
    instructorSubmittedGrade: {
      type: String,
      enum: gradeEnum,
      default: null,
    },
    // The number of credits the student is taking the class for
    credits: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const locationSchema = new Schema(
  {
    room: {
      type: String,
      required: true,
    },
    building: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const classSchema = new Schema({
  // First, try to find the course information in the term this Class is offered in. If SAM needs
  // course information for a term whose course catalog has not been scraped, SAM uses the
  // information from the nearest term for which a course catalog is available.
  course: {
    type: courseSubschema,
    required: true,
  },
  term: {
    type: termSchema,
    required: true,
  },
  classNum: {
    type: Number,
    default: null, // Some classes on the class schedule PDF do not have a written class number
  },
  /**
   * If this class is a lab/recitation associated with a lecture component, parentClassSection holds
   * the section of the associated lecture.
   */
  parentClassSection: {
    type: String,
    default: null,
  },
  hasLab: {
    type: Boolean,
    required: true,
    default: false,
  },
  component: {
    type: String,
    required: true,
  },
  section: {
    type: String,
    required: true,
  },
  /**
   * It might be worthwhile to convert the "days" field into an array field, if useful.
   */
  days: {
    type: String,
    required: true,
  },
  startTime: {
    type: String,
    required: true,
  },
  endTime: {
    type: String,
    required: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  location: {
    type: locationSchema,
    required: true,
  },
  instructors: {
    type: [String],
    required: true,
    default: [],
  },
  enrolledStudents: {
    type: [enrolledStudentSchema],
    required: true,
    default: [],
  },
  enrolledCapacity: {
    type: Number,
    required: true,
    default: 0,
  },
  waitlist: {
    type: [Schema.Types.ObjectId],
    ref: "User",
    default: [],
  },
  waitlistCapacity: {
    type: Number,
    required: true,
    default: 0,
  },
});

// Index for querying for classes in class search
classSchema.index({ classNum: 1, "term.year": 1, "term.semester": 1 });
classSchema.index({ parentClassSection: 1, "term.year": 1, "term.semester": 1 });
classSchema.index({ "course.subject": 1, "term.year": 1, "term.semester": 1 });

// Indices for querying an instructor's and student's classes respectively
classSchema.index({ instructors: 1 });
classSchema.index({ "enrolledStudents.student": 1 });
classSchema.index({ waitlist: 1 });

const ClassModel = mongoose.model("Class", classSchema);

export default ClassModel;
