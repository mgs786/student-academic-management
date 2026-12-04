import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { StatusCodes } from "http-status-codes";
import Result from "../models/result.js";
import { logger } from "../config/logger.js";

export function authenticate(req, res, next) {
  try {
    const token = req.cookies.token;

    // Verify existence of token
    if (!token) {
      Result.failure(res, StatusCodes.UNAUTHORIZED, "Missing token.");
      return;
    }

    // Verify JWT and attach user info to request
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.authUser = payload; // e.g., { _id, sbuId, role }

    next();
  } catch (error) {
    logger.error(error);
    Result.failure(res, StatusCodes.UNAUTHORIZED, "Invalid token.");
  }
}
