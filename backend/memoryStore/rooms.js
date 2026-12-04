import yaml from "js-yaml";
import fs from "fs";

const data = yaml.load(fs.readFileSync("./yaml/rooms1.yaml", "utf8"));
export const rooms = data.rooms;
