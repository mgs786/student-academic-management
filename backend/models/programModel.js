import mongoose, { Schema } from "mongoose";

const programSchema = new Schema({
  // name/subject
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["major", "minor"],
    required: true,
  },
  restricted: {
    type: Boolean,
    required: true,
  },
  // Only applicable to majors
  degree: {
    type: String,
  },
  collegeAcronym: {
    type: String,
    required: true,
  },
});

programSchema.index(
  { name: 1, degree: 1, type: 1 },
  { unique: true, partialFilterExpression: { type: "major" } }
);
programSchema.index(
  { name: 1, type: 1 },
  { unique: true, partialFilterExpression: { type: "minor" } }
);
programSchema.index({ type: 1 });

const Program = mongoose.model("Program", programSchema);

export default Program;
