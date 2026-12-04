import { fileURLToPath } from "url";
import path from "path";
import { readFile } from "fs/promises";
import { Model, Types } from "mongoose";

/**
 * (TP: Claude) Recursively converts MongoDB extended JSON ObjectIds to Mongoose ObjectIds.
 */
function convertExtendedJSON(obj) {
  if (obj === null || obj === undefined) return obj;

  if (Array.isArray(obj)) {
    return obj.map(convertExtendedJSON);
  }

  if (typeof obj === "object") {
    // Check if this is an extended JSON ObjectId
    if (obj.$oid) {
      return new Types.ObjectId(obj.$oid);
    }

    // Check if this is an extended JSON Date
    if (obj.$date) {
      return new Date(obj.$date);
    }

    // Recursively convert nested objects
    const converted = {};
    for (const [key, value] of Object.entries(obj)) {
      converted[key] = convertExtendedJSON(value);
    }
    return converted;
  }

  return obj;
}

/**
 * Seeds the MongoDB memory server with the specified fixtures and returns the data from those
 * fixtures.
 *
 * @param {{
 *  model: Model;
 *  fixtureName: String;
 * }} seeds
 * @param {String} fixtureFolderName
 * @returns An object with the data from each fixture.
 */
export async function seedDb(seeds, fixtureFolderName) {
  const results = {};

  /**
   * Read each fixture into `results`.
   */
  for (const { model, fixtureName } of seeds) {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    const filePath = path.join(currentDir, `../${fixtureFolderName}`, `${fixtureName}.json`);
    const rawData = JSON.parse(await readFile(filePath, "utf-8"));

    // Convert extended JSON ObjectIds to Mongoose ObjectIds
    const data = convertExtendedJSON(rawData);

    results[fixtureName] = await model.insertMany(data);
  }

  return results;
}
