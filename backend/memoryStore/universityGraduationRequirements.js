import yaml from "js-yaml";
import fs from "fs";

export const universityGraduationRequirements = yaml.load(
  fs.readFileSync("./yaml/graduation_requirements.yaml", "utf8")
);
