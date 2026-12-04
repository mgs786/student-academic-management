import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";

const registrationScheduleSchema = new Schema({
  term: {
    type: termSchema,
    required: true,
  },

  /**
   * U1 students with less than `thresholdU1` credits enroll on `lowerU1EnrollmentDate`.
   * U1 students with at least `thresholdU1` credits enroll on `upperU1EnrollmentDate`.
   */
  thresholdU1: {
    type: Number,
    default: null,
    min: [1, "thresholdU1 must be at least 1."],
    max: [23, "thresholdU1 cannot exceed 23."],
  },
  lowerU1EnrollmentDate: {
    type: Date,
    default: null,
  },
  upperU1EnrollmentDate: {
    type: Date,
    default: null,
  },

  /**
   * U2 students with less than `thresholdU2` credits enroll on `lowerU2EnrollmentDate`.
   * U2 students with at least `thresholdU2` credits enroll on `upperU2EnrollmentDate`.
   */
  thresholdU2: {
    type: Number,
    default: null,
    min: [25, "thresholdU2 must be at least 25."],
    max: [56, "thresholdU2 cannot exceed 56."],
  },
  lowerU2EnrollmentDate: {
    type: Date,
    default: null,
  },
  upperU2EnrollmentDate: {
    type: Date,
    default: null,
  },

  /**
   * U3 students with less than `thresholdU3` credits enroll on `lowerU3EnrollmentDate`.
   * U3 students with at least `thresholdU3` credits enroll on `upperU3EnrollmentDate`.
   */
  thresholdU3: {
    type: Number,
    default: null,
    min: [58, "thresholdU3 must be at least 58."],
    max: [84, "thresholdU3 cannot exceed 84."],
  },
  lowerU3EnrollmentDate: {
    type: Date,
    default: null,
  },
  upperU3EnrollmentDate: {
    type: Date,
    default: null,
  },

  /**
   * U4 students with less than `thresholdU4` credits enroll on `lowerU4EnrollmentDate`.
   * U4 students with at least `thresholdU4` credits enroll on `upperU4EnrollmentDate`.
   */
  thresholdU4: {
    type: Number,
    default: null,
    min: [86, "thresholdU4 must be at least 86."],
  },
  lowerU4EnrollmentDate: {
    type: Date,
    default: null,
  },
  upperU4EnrollmentDate: {
    type: Date,
    default: null,
  },
});

registrationScheduleSchema.index({ "term.year": 1, "term.semester": 1 }, { unique: true });

const RegistrationSchedule = mongoose.model("RegistrationSchedule", registrationScheduleSchema);

export default RegistrationSchedule;
