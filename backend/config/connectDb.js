import { env } from "./env.js";
import { logger } from "./logger.js";
import mongoose from "mongoose";

export const connectDb = async () => {
  try {
    await mongoose.connect(env.MONGO_URI);
    logger.info(`Connected to database at ${env.MONGO_URI}`);

    // Sync indexes for all models in case they are changed
    for (const modelName of Object.keys(mongoose.models)) {
      const model = mongoose.models[modelName];
      await model.syncIndexes();
    }
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
};
