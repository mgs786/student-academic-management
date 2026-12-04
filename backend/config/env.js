import dotenv from "dotenv";
import { logger } from "./logger.js";

dotenv.config();

// Environment variable object
export const env = {
  NODE_ENV: process.env.NODE_ENV,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  SERVER_PORT: process.env.PORT || 8000,
  MONGO_URI: process.env.MONGO_URI,
  ENABLE_GOOGLE_AUTH: process.env.ENABLE_GOOGLE_AUTH,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  IMPERSONATE_USER_EMAIL: process.env.IMPERSONATE_USER_EMAIL,
  JWT_SECRET: process.env.JWT_SECRET,
};

// Exit on absence of key environment variables
let envVariablesSet = true;
if (!env.NODE_ENV || (env.NODE_ENV !== "development" && env.NODE_ENV !== "production")) {
  logger.error(
    `NODE_ENV is required in .env. It must be set to either "development" or "production".`
  );
  envVariablesSet = false;
}

if (!env.MONGO_URI) {
  logger.error("MONGO_URI is required in .env.");
  envVariablesSet = false;
}

if (env.ENABLE_GOOGLE_AUTH !== "true" && env.ENABLE_GOOGLE_AUTH !== "false") {
  logger.error(
    `ENABLE_GOOGLE_AUTH is required in .env. It must be set to either "true" or "false".`
  );
  envVariablesSet = false;
}

if (env.ENABLE_GOOGLE_AUTH === "true") {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    logger.error(
      `GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required in .env in order to perform Google authentication.`
    );
    envVariablesSet = false;
  }
} else {
  if (!env.IMPERSONATE_USER_EMAIL) {
    logger.error(
      `IMPERSONATE_USER_EMAIL is required in .env if Google authentication is turned off. This should be set to the email of the user in the database you want to impersonate.`
    );
    envVariablesSet = false;
  }
}

if (!env.JWT_SECRET) {
  logger.error(`JWT_SECRET is required in .env.`);
  envVariablesSet = false;
}

if (!envVariablesSet) {
  process.exit(1);
}
