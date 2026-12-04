import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";
import {
  courseSetSchema,
  courseSetCreditFulfillmentSchema,
  courseSetGpaFulfillmentSchema,
  courseSetCollectionSchema,
  courseSetCollectionGroupSchema,
} from "./shared/degreeAdmissionRequirements/courseSetSchemas.js";

const admissionRequirementsSchema = new Schema(
  {
    // DO NOT NEED TO SPECIFY TYPE; if using MajorAdmissionRequirements/MinorAdmissionRequirements model,
    // appropriate type is set automatically.
    type: {
      type: String,
      enum: ["majorAdmissionRequirements", "minorAdmissionRequirements"],
      required: true,
    },
    version: {
      type: termSchema,
      required: true,
    },
    /**
     * Minimum cumulative GPA required to be admitted into the specified Program; sometimes, it is
     * not specified.
     */
    minCumGpa: {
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
  { discriminatorKey: "type", collection: "admissionrequirements" }
);

// Embedded discriminators for admissionRequirementsSchema
admissionRequirementsSchema.path("requirements").discriminator("courseSet", courseSetSchema);
admissionRequirementsSchema
  .path("requirements")
  .discriminator("courseSetCreditFulfillment", courseSetCreditFulfillmentSchema);
admissionRequirementsSchema
  .path("requirements")
  .discriminator("courseSetGpaFulfillment", courseSetGpaFulfillmentSchema);
admissionRequirementsSchema
  .path("requirements")
  .discriminator("courseSetCollection", courseSetCollectionSchema);
admissionRequirementsSchema
  .path("requirements")
  .discriminator("courseSetCollectionGroup", courseSetCollectionGroupSchema);

export const AdmissionRequirements = mongoose.model(
  "AdmissionRequirements",
  admissionRequirementsSchema
);

export const MajorAdmissionRequirements = AdmissionRequirements.discriminator(
  "majorAdmissionRequirements",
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
    },
    { _id: false }
  )
);

// Indexes for MajorAdmissionRequirements
MajorAdmissionRequirements.schema.index(
  {
    "major.majorName": 1,
    "major.degree": 1,
    "version.year": 1,
    "version.semester": 1,
  },
  { unique: true, partialFilterExpression: { type: "majorAdmissionRequirements" } }
);
MajorAdmissionRequirements.schema.index({ "major.majorRef": 1 });

export const MinorAdmissionRequirements = AdmissionRequirements.discriminator(
  "minorAdmissionRequirements",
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

// Indexes for MinorAdmissionRequirements
MinorAdmissionRequirements.schema.index(
  {
    "minor.minorName": 1,
    "version.year": 1,
    "version.semester": 1,
  },
  { unique: true, partialFilterExpression: { type: "minorAdmissionRequirements" } }
);
MinorAdmissionRequirements.schema.index({ "minor.minorRef": 1 });
