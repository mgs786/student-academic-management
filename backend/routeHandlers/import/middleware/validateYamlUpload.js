import path from "path";
import yaml from "js-yaml";
import Result from "../../../models/result.js";
import { StatusCodes } from "http-status-codes";

export function validateYamlUpload(req, res, next) {
  // Ensure a file was uploaded
  if (!req.file) {
    Result.failure(res, StatusCodes.BAD_REQUEST, "No file uploaded.");
    return;
  }

  // Validate file extension
  const ext = path.extname(req.file.originalname).toLowerCase();
  if (ext !== ".yaml" && ext !== ".yml") {
    Result.failure(res, StatusCodes.BAD_REQUEST, "File is not a YAML file.");
    return;
  }

  // Attempt to parse YAML file to ensure its validity
  try {
    const yamlString = req.file.buffer.toString();

    // Attach parsed YAML to request
    req.parsedYaml = yaml.load(yamlString);
  } catch (err) {
    Result.failure(res, StatusCodes.BAD_REQUEST, "Invalid YAML file format.");
    return;
  }

  next();
}
