import mongoose, { Schema } from "mongoose";
import { userNameSchema } from "./shared/userNameSchema.js";

const requestingStudentSchema = new Schema(
  {
    studentRef: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sbuId: {
      type: Number,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    name: {
      type: userNameSchema,
      required: true,
    },
  },
  { _id: false }
);

const requestedProgramSchema = new Schema(
  {
    programRef: {
      type: Schema.Types.ObjectId,
      ref: "Program",
      required: true,
    },
    type: {
      type: String,
      enum: ["major", "minor"],
      required: true,
    },
    // Corresponds to `name` in Program (e.g., "CSE", "AMS")
    programName: {
      type: String,
      required: true,
    },
    degree: {
      type: String,
      default: null, // Not applicable to minors
    },
  },
  { _id: false }
);

const programChangeRequestSchema = new Schema(
  {
    requestType: {
      type: String,
      enum: ["add", "drop"],
      required: true,
    },
    /**
     * Student who made the request.
     */
    requestingStudent: {
      type: requestingStudentSchema,
      required: true,
    },
    requestedProgram: {
      type: requestedProgramSchema,
      required: true,
    },
    accepted: {
      type: Boolean,
      default: null,
    },
    /**
     * Academic advisor who accepted or rejected the request.
     */
    evaluatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true, discriminatorKey: "requestType", collection: "programchangerequests" }
);

const programAddRequest = new Schema({
  /**
   * requestToTransferIntoCeas is true only if all of the following conditions below are
   * satisfied:
   *
   * 1. The ProgramAddRequest is a major declaration request.
   * 2. The requesting student is not originally an AOI or major in CEAS.
   * 3. The requested major is in CEAS.
   */
  requestToTransferIntoCeas: {
    type: Boolean,
    required: true,
  },
});

// Index for querying all requests a particular student made
programChangeRequestSchema.index({ "requestingStudent.studentRef": 1 });

// Index for querying unevaluated add requests for CEAS advisors to approve
programChangeRequestSchema.index({
  accepted: 1,
  requestToTransferIntoCeas: 1,
  createdAt: 1,
});

// Index for querying add requests CEAS advisors already evaluated
programChangeRequestSchema.index({
  requestToTransferIntoCeas: 1,
  accepted: 1,
  updatedAt: -1,
});

// Index for querying unevaluated add/drop requests for department-level advisors to approve
programChangeRequestSchema.index({
  accepted: 1,
  "requestedProgram.programName": 1,
  "requestedProgram.type": 1,
  requestToTransferIntoCeas: 1, // ProgramDropRequests are treated as if this field is null for this index
  createdAt: 1,
});

// Index for querying add/drop requests department-level advisors already evaluated
programChangeRequestSchema.index({
  "requestedProgram.programName": 1,
  "requestedProgram.type": 1,
  requestToTransferIntoCeas: 1, // ProgramDropRequests are treated as if this field is null for this index
  accepted: 1,
  updatedAt: -1,
});

// Base ProgramChangeRequest model
export const ProgramChangeRequest = mongoose.model(
  "ProgramChangeRequest",
  programChangeRequestSchema
);

// Request models derived from ProgramChangeRequest
export const ProgramAddRequest = ProgramChangeRequest.discriminator("add", programAddRequest);
export const ProgramDropRequest = ProgramChangeRequest.discriminator("drop", new Schema({}));
