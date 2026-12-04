/**
 * Script to create a test user in the database
 * Note: This system uses Google OAuth, so there are no passwords
 */

import { connectDb } from "../config/connectDb.js";
import { logger } from "../config/logger.js";
import { User } from "../models/userModel.js";

// Connect to MongoDB
await connectDb();

// Create a test user (registrar role for simplicity)
const testUser = {
  sbuId: 123456789,
  name: {
    first: "Test",
    last: "User",
  },
  email: "test.user@stonybrook.edu",
  role: "registrar",
};

try {
  logger.info("Creating test user...");
  const createdUser = await User.create(testUser);
  logger.info("Test user created successfully!");
  logger.info("User details:");
  logger.info(`  - Email: ${createdUser.email}`);
  logger.info(`  - SBU ID: ${createdUser.sbuId}`);
  logger.info(`  - Name: ${createdUser.name.first} ${createdUser.name.last}`);
  logger.info(`  - Role: ${createdUser.role}`);
  logger.info(`  - User ID: ${createdUser._id}`);
  logger.info("\nNOTE: This system uses Google OAuth authentication.");
  logger.info("To login, use the email: test.user@stonybrook.edu");
} catch (error) {
  logger.error("Error creating user:", error);
}

process.exit(0);

