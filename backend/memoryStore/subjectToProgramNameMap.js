import yaml from "js-yaml";
import fs from "fs";

// Subject (e.g., CSE) to Program name (e.g., Computer Science)
export const subjectToProgramNameMap = yaml.load(
  fs.readFileSync("./yaml/subject_to_program_name.yaml", "utf8")
);

export const getProgramName = (subject) => subjectToProgramNameMap[subject];
