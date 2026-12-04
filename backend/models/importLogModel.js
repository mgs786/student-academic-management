import mongoose, { Schema } from "mongoose";
import { userNameSchema } from "./shared/userNameSchema.js";
import { termSchema } from "./shared/termSchema.js";

const importLogSchema = new Schema(
  {
    // Registrar who performed the import
    registrar: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    /**
     * The status of the import.
     *
     * "success": No issues were found at all.
     *
     * "warning": There were issues with some of the items imported due to constraints set by SAM
     * (e.g., no two users with the same SBU ID), but the import process executed successfully and
     * properly as intended, processing all items in the import.
     *
     * "failure": The server sent back an error response to the client during the import due to an
     * unexpected internal server failure/error. Not all items may have been processed. The status
     * should NEVER be "failure" in normal usage; this status exists to take into account of errors
     * during testing.
     */
    status: {
      type: String,
      enum: ["success", "warning", "failure"],
      required: true,
    },
    logType: {
      type: String,
      enum: ["user", "degreeAdmission", "academic_calendar"],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    discriminatorKey: "logType",
    collection: "importlogs",
  }
);

importLogSchema.index({ registrar: 1, createdAt: -1 });

// Base ImportLog model
export const ImportLog = mongoose.model("ImportLog", importLogSchema);

const userSubschema = new Schema(
  {
    name: {
      type: userNameSchema,
      required: true,
    },
    sbuId: {
      type: Schema.Types.Mixed,
      validate: {
        validator: (sbuId) => typeof sbuId === "number" || sbuId === "UNKNOWN_SBU_ID",
        message: `sbuId must be a number or the string "UNKNOWN_SBU_ID".`,
      },
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["student", "instructor", "academic_advisor", "registrar"],
      required: true,
    },
  },
  { _id: false }
);

export const UserImportLog = ImportLog.discriminator(
  "user",
  new Schema({
    fileName: {
      type: String,
      required: true,
    },
    userImportErrors: {
      type: [
        new Schema({
          errorType: {
            type: String,
            enum: ["duplicate", "unknown"],
            required: true,
          },
          // User who was failed to be imported
          user: {
            type: userSubschema,
            required: true,
          },
        }),
      ],
      required: true,
      default: [],
    },
    classScheduleErrors: {
      type: [
        new Schema({
          // User with the unknown classes
          user: {
            type: userSubschema,
            required: true,
          },
          // String representations of unknown classes in YAML file
          unknownClasses: {
            type: [
              new Schema({
                classStr: {
                  type: String,
                  required: true,
                },
              }),
            ],
            required: true,
            default: [],
          },
        }),
      ],
      required: true,
      default: [],
    },
    transferCourseErrors: {
      type: [
        new Schema({
          // User with the invalid transfer courses
          user: {
            type: userSubschema,
            required: true,
          },
          // String representations of invalid transfer courses in YAML file
          invalidTransferCourses: {
            type: [
              new Schema({
                transferCourseStr: {
                  type: String,
                  required: true,
                },
              }),
            ],
            required: true,
            default: [],
          },
        }),
      ],
      required: true,
      default: [],
    },
  })
);

const reqImportErrorSchema = new Schema({
  errorType: {
    type: String,
    enum: ["duplicate", "unknown"],
    required: true,
  },
  programType: {
    type: String,
    enum: ["major", "minor"],
    required: true,
  },
  major: {
    type: String,
  },
  degree: {
    type: String,
  },
  minor: {
    type: String,
  },
  version: {
    type: termSchema,
    required: true,
  },
});

export const DegreeAdmissionRequirementsLog = ImportLog.discriminator(
  "degreeAdmission",
  new Schema({
    fileName: {
      type: String,
      required: true,
    },
    degreeReqImportErrors: {
      type: [reqImportErrorSchema],
      required: true,
      default: [],
    },
    admissionReqImportErrors: {
      type: [reqImportErrorSchema],
      required: true,
      default: [],
    },
  })
);

export const AcademicCalendarLog = ImportLog.discriminator(
  "academic_calendar",
  new Schema({
    version: {
      type: termSchema,
      required: true,
    },
  })
);
