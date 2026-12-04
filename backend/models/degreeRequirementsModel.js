import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";
import {
  courseSetSchema,
  courseSetCreditFulfillmentSchema,
  courseSetGpaFulfillmentSchema,
  courseSetCollectionSchema,
  courseSetCollectionGroupSchema,
} from "./shared/degreeAdmissionRequirements/courseSetSchemas.js";

// Degree requirements; also can be considered Program requirements
const degreeRequirementsSchema = new Schema(
  {
    // DO NOT NEED TO SPECIFY TYPE; if using MajorDegreeRequirements/MinorDegreeRequirements model,
    // appropriate type is set automatically.
    type: {
      type: String,
      enum: ["majorDegreeRequirements", "minorDegreeRequirements"],
      required: true,
    },
    version: {
      type: termSchema,
      required: true,
    },
    /**
     * Minimum number of credits required to fulfill Program requirements; sometimes, it is not
     * specified.
     */
    minCredits: {
      type: Number,
      default: null,
    },
    requirements: {
      type: [
        new Schema(
          {
            type: {
              type: String,
              required: true,
              enum: [
                "courseSet",
                "courseSetCreditFulfillment",
                "courseSetGpaFulfillment",
                "courseSetCollection",
                "courseSetCollectionGroup",
              ],
            },
            /**
             * `courseReuseEnabled` is true only if this requirement is allowed to be satisfied
             * using any of the student's courses, including courses that may have been used to
             * satisfy previous top-level requirements in `requirements`.
             *
             * NOTE: A requirement of any type can have this field, but they must be a top-level
             * requirement, not one that is nested.
             */
            courseReuseEnabled: {
              type: Boolean,
              required: true,
              default: false,
            },
            /**
             * `transferCoursesAllowed` is true only if this requirement is allowed to be satisfied
             * using transfer courses.
             *
             * NOTE: A requirement of any type can have this field, but they must be a top-level
             * requirement, not one that is nested.
             */
            transferCoursesAllowed: {
              type: Boolean,
              required: true,
              default: true,
            },
          },
          { discriminatorKey: "type", _id: false }
        ),
      ],
      required: true,
    },
  },
  { discriminatorKey: "type", collection: "degreerequirements" }
);

// Embedded discriminators for degreeRequirementsSchema
degreeRequirementsSchema.path("requirements").discriminator("courseSet", courseSetSchema);
degreeRequirementsSchema
  .path("requirements")
  .discriminator("courseSetCreditFulfillment", courseSetCreditFulfillmentSchema);
degreeRequirementsSchema
  .path("requirements")
  .discriminator("courseSetGpaFulfillment", courseSetGpaFulfillmentSchema);
degreeRequirementsSchema
  .path("requirements")
  .discriminator("courseSetCollection", courseSetCollectionSchema);
degreeRequirementsSchema
  .path("requirements")
  .discriminator("courseSetCollectionGroup", courseSetCollectionGroupSchema);

export const DegreeRequirements = mongoose.model("DegreeRequirements", degreeRequirementsSchema);

export const MajorDegreeRequirements = DegreeRequirements.discriminator(
  "majorDegreeRequirements",
  new Schema(
    {
      major: {
        type: new Schema(
          {
            majorName: {
              type: String,
              required: true,
            },
            degree: {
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
        ),
        required: true,
      },
      // Some majors (e.g., BIO) require a minor.
      minorRequired: {
        type: Boolean,
        default: null,
      },
      // If a minor is required, the college the minor must be in may be specified as well.
      minorCollege: {
        type: String,
        default: null,
      },
    },
    { _id: false }
  )
);

// Indexes for MajorDegreeRequirements
MajorDegreeRequirements.schema.index(
  {
    "major.majorName": 1,
    "major.degree": 1,
    "version.year": 1,
    "version.semester": 1,
  },
  { unique: true, partialFilterExpression: { type: "majorDegreeRequirements" } }
);
MajorDegreeRequirements.schema.index({ "major.majorRef": 1 });

export const MinorDegreeRequirements = DegreeRequirements.discriminator(
  "minorDegreeRequirements",
  new Schema(
    {
      minor: {
        type: new Schema(
          {
            minorName: {
              type: String,
              required: true,
            },
            minorRef: {
              type: Schema.Types.ObjectId,
              ref: "Program",
              required: true,
            },
          },
          { _id: false }
        ),
        required: true,
      },
    },
    { _id: false }
  )
);

// Indexes for MinorDegreeRequirements
MinorDegreeRequirements.schema.index(
  {
    "minor.minorName": 1,
    "version.year": 1,
    "version.semester": 1,
  },
  { unique: true, partialFilterExpression: { type: "minorDegreeRequirements" } }
);
MinorDegreeRequirements.schema.index({ "minor.minorRef": 1 });
