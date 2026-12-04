import yaml from "js-yaml";
import fs from "fs";

// College acronym (e.g., CEAS) to college name (e.g., College of Engineering and Applied Sciences)
const collegeAcronymToNameMap = yaml.load(
  fs.readFileSync("./yaml/college_acronym_to_name.yaml", "utf8")
);

export const getCollegeName = (collegeAcronym) => collegeAcronymToNameMap[collegeAcronym];
