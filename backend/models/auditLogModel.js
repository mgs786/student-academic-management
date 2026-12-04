import mongoose, { Schema } from "mongoose";

const auditLogEntrySchema = new Schema(
  {
    placedBy: {
      type: String,
      required: true,
    },
    actionType: {
      type: String,
      required: true,
    },
    actionDescription: {
      type: String,
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default auditLogEntrySchema;
