import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongoServer;

// Start MongoDB memory server on startup
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

// Stop MongoDB memory server after all tests are evaluated
afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});
