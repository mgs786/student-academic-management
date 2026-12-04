import mongoose, { Schema } from "mongoose";

const areaOfInterestSchema = new Schema({
  // name/subject; subjects seem to have a 1-1 correspondence with AOIs, based on users1.yaml
  name: {
    type: String,
    required: true,
    unique: true,
  },
  // This assumes the major has only one degree variant.
  /* Consider whether to add Program reference */
  associatedMajorName: {
    type: String,
    unique: true,
  },
  collegeAcronym: {
    type: String,
    required: true,
  },
});

const AreaOfInterest = mongoose.model("AreaOfInterest", areaOfInterestSchema);

export default AreaOfInterest;
