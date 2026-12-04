import mongoose, { Schema } from "mongoose";
import { courseSubschema } from "./shared/courseSubschema.js";
import { userNameSchema } from "./shared/userNameSchema.js";
import { termSchema } from "./shared/termSchema.js";

const degreeRequirementWaiverSchema = new Schema(
  {
    /**
     * Student whose degree requirements are being waived.
     */
    student: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    /**
     * Registrar who created the waiver.
     */
    registrar: {
      type: new Schema({
        ref: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        name: {
          type: userNameSchema,
          required: true,
        },
      }),
      required: true,
    },
    waivedCourse: {
      type: courseSubschema,
      required: true,
    },
    /**
     * The term in which the waiver was created. This does NOT mean that the waiver is
     * applicable only to the specified term.
     */
    term: {
      type: termSchema,
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Student cannot be waived more than once for the same course
degreeRequirementWaiverSchema.index(
  {
    student: 1,
    "waivedCourse.subject": 1,
    "waivedCourse.courseNum": 1,
  },
  { unique: true }
);

export const DegreeRequirementWaiver = mongoose.model(
  "DegreeRequirementWaiver",
  degreeRequirementWaiverSchema
);
