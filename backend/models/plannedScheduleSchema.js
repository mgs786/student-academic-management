import { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";

const plannedCourseSchema = new Schema({
  subject: {
    type: String,
    required: true,
  },
  courseNum: {
    type: Number,
    required: true,
  },
  credits: {
    type: Number,
    required: true,
  },
  workload: {
    type: Number,
    required: true,
  },
});

const plannedTermSchema = new Schema({
  term: {
    type: termSchema,
    required: true,
  },
  workloadLimit: {
    type: Number,
    required: true,
    default: 18, // Subject to change later
  },
  plannedCourses: {
    type: [plannedCourseSchema],
    required: true,
    default: [],
  },
});

export const plannedScheduleSchema = new Schema({
  plannedGraduationTerm: {
    type: termSchema,
    default: null,
  },
  plannedTerms: {
    type: [plannedTermSchema],
    required: true,
    default: [],
  },
});
