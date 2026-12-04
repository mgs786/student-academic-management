import express from "express";
import { authorize } from "../middleware/authorize.js";
import getCurrentDate from "../routeHandlers/currentDate/getCurrentDate.js";
import editCurrentDateOffset from "../routeHandlers/currentDate/editCurrentDateOffset.js";
import { fetchCurrentTerm } from "../routeHandlers/currentDate/fetchCurrentTerm.js";

const currentDateRouter = express.Router();

// Fetching current term
currentDateRouter.get("/term", fetchCurrentTerm);

// Fetching current date with offset
currentDateRouter.get("/", authorize(["registrar"]), getCurrentDate);

// Edit current date offset
currentDateRouter.put("/", authorize(["registrar"]), editCurrentDateOffset);

export default currentDateRouter;
