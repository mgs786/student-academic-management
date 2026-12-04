import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";
import { gradeEnum } from "./shared/gradeEnum.js";
import { classStandingEnum } from "./shared/classStandingEnum.js";
import { sbcEnum } from "./shared/sbcEnum.js";

const prerequisiteMajorSchema = new Schema(
  {
    subject: {
      type: String,
      required: true,
    },
    majorRef: {
      type: Schema.Types.ObjectId,
      ref: "Program",
      required: true,
    },
  },
  { _id: false }
);

const courseRequirementSchema = new Schema(
  {
    subject: {
      type: String,
      required: true,
    },
    courseNum: {
      type: Number,
      required: true,
    },
    /**
     * Minimum grade required (typically C). It may be worthwhile to just omit this field and
     * assume the minimum required grade to be C for every prerequisite course.
     */
    minGrade: {
      type: String,
      enum: gradeEnum,
      required: true,
      default: "C",
    },
    /**
     * A course requirement can specify Course X or higher. I've only seen this for BIO courses
     * though, like BIO 312.
     *
     * ex: "MAT 125 or higher" means either MAT 125, 126, 127, 128,... must be taken.
     */
    higher: {
      type: Boolean,
      required: true,
    },
  },
  { _id: false }
);

const sbcRequirementSchema = new Schema({
  sbc: {
    type: String,
    enum: sbcEnum,
    required: true,
  },
  /**
   * Certain courses only partially fulfill an SBC. If two courses which partially fulfill the same
   * SBC are completed, the specified SBC will be fully fulfilled.
   *
   * ex: CSE 416 partially fulfills ESI, EXP+, SBS+, STEM+.
   */
  partialFulfillment: {
    type: Boolean,
    required: true,
  },
});

const courseSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  subject: {
    type: String,
    required: true,
  },
  courseNum: {
    type: Number,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  /**
   * An array of the numbers of credits the course can be taken for in the case of courses with
   * variable-credit (e.g., 0-3 credits).
   *
   * ex: If credits = [1, 2, 3], the specified course can be taken for either 1, 2, or 3 credits.
   */
  credits: {
    type: [Number],
    required: true,
    validate: {
      validator: function (arr) {
        return arr.length > 0;
      },
      message: "At least one item is required.",
    },
  },
  version: {
    type: termSchema,
    required: true,
  },
  departmentPermissionRequired: {
    type: Boolean,
    required: true,
  },
  /**
   * ["U2", "U3", "U4"] is logically equivalent to needing to be either U2, U3, or U4.
   */
  prerequisiteClassStandings: {
    type: [{
      type: String,
      enum: classStandingEnum,
    }],
    required: true,
    default: [],
  },
  /**
   * ["CSE", "ISE"] is logically equivalent to needing to be either a CSE or ISE major.
   */
  prerequisiteMajors: {
    type: [prerequisiteMajorSchema],
    required: true,
    default: [],
  },
  /**
   * The commas on the outer array represent logical AND and the commas on the inner array(s)
   * represent logical OR.
   *
   * ex: "CSE 160 or CSE 214; CSE 150 or CSE 213" is logically equivalent to
   * [["CSE 160", "CSE 214"], ["CSE 150", "CSE 213"]].
   */
  prerequisiteCourses: {
    type: [[courseRequirementSchema]],
    required: true,
    default: [],
  },
  /**
   * The commas on the outer array represent logical AND and the commas on the inner array(s)
   * represent logical OR.
   *
   * ex: "CSE 160 or CSE 214; CSE 150 or CSE 213" is logically equivalent to
   * [["CSE 160", "CSE 214"], ["CSE 150", "CSE 213"]].
   */
  corequisiteCourses: {
    type: [[courseRequirementSchema]],
    required: true,
    default: [],
  },
  /**
   * The commas on the array represent logical OR.
   *
   * ex. "May not be taken by students with credit for CSE 114 or CSE 160" (antirequisite taken
   * from CSE 101) is logically equivalent to ["CSE 114", "CSE 160"].
   */
  antirequisiteCourses: {
    type: [courseRequirementSchema],
    required: true,
    default: [],
  },
  /**
   * We won't enforce advisory prerequisites (unless project requirements say otherwise in the
   * future), so store them as a String representation for now.
   */
  advisoryPrerequisites: {
    type: String,
  },
  /**
   * An array of all the SBCs satisfied by the specified Course.
   */
  sbcsSatisfied: {
    type: [sbcRequirementSchema],
    required: true,
    default: [],
  },
});

courseSchema.index(
  { subject: 1, courseNum: 1, "version.year": 1, "version.semester": 1 },
  { unique: true }
);
courseSchema.index({ credits: 1 });

// Helps with searches that involve identifying a keyword in a string
courseSchema.index({ description: "text" });

const Course = mongoose.model("Course", courseSchema);

export default Course;
