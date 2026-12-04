import { Schema } from "mongoose";

export const courseSubschema = new Schema(
  {
    subject: {
      type: String,
      required: true,
    },
    courseNum: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);
