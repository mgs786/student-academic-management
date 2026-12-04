import { StatusCodes } from "http-status-codes";
import Result from "../models/result.js";

export function authorize(allowedRoles = []) {
  return (req, res, next) => {
    // If authorization middleware always runs after authentication middleware, the following
    // should never be true.
    if (!req.authUser) {
      Result.failure(res, StatusCodes.UNAUTHORIZED, "Unauthenticated user.");
      return;
    }

    // Role-based access control
    if (!allowedRoles.includes(req.authUser.role)) {
      Result.failure(res, StatusCodes.FORBIDDEN, "Unallowed role.");
      return;
    }

    next();
  };
}
