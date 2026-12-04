/**
 * This script is intended to be ran only once before starting the web server.
 */

import { connectDb } from "../config/connectDb.js";
import yaml from "js-yaml";
import fs from "fs";
import Program from "../models/programModel.js";
import AreaOfInterest from "../models/areaOfInterestModel.js";
import { logger } from "../config/logger.js";

logger.info("Begin seeding database with academic programs...");

await connectDb();

const { programs, areaOfInterests } = yaml.load(
  fs.readFileSync("./yaml/academic_programs.yaml", "utf8")
);

// Seed majors and minors in database
await Program.insertMany(programs);

// Seed AOIs in database
for (const aoi of areaOfInterests) {
  const program = await Program.findOne({ name: aoi.name, type: "major" }).lean();
  await AreaOfInterest.create({
    name: aoi.name,
    associatedMajor: program._id,
    collegeAcronym: aoi.collegeAcronym,
    subject: aoi.subject,
  });
}

logger.info("Database successfully seeded!");

process.exit(0);
