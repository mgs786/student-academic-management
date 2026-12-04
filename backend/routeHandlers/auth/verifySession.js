import { env } from "../../config/env.js";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";

export async function verifySession(req, res) {
  try {
    const token = req.cookies.token;

    // Verify existence of token
    if (!token) {
      res.status(StatusCodes.OK).json({ user: null });
      return;
    }

    // Verify JWT and send back user info
    const { _id, sbuId, name, email, role, advisorLevel, advisorSubjects, advisorCollegeAcronyms } =
      jwt.verify(token, env.JWT_SECRET);
    res.status(StatusCodes.OK).json({
      user: {
        _id,
        sbuId,
        name,
        email,
        role,
        advisorLevel: advisorLevel ?? null,
        advisorSubjects: advisorSubjects ?? null,
        advisorCollegeAcronyms: advisorCollegeAcronyms ?? null,
      },
    });
  } catch (error) {
    res.status(StatusCodes.OK).json({ user: null });
  }
}
