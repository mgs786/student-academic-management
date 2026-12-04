import express from "express";
import { authorize } from "../middleware/authorize.js";
import { exportUser } from "../routeHandlers/export/exportUser.js";

const exportRouter = express.Router();

exportRouter.get("/user/:userId", authorize(["registrar"]), exportUser);

export default exportRouter;
