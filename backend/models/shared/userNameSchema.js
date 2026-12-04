import { Schema } from "mongoose";

export const userNameSchema = new Schema(
  {
    first: {
      type: String,
      required: true,
    },
    middle: {
      type: String,
    },
    last: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);
