import { env } from "../../config/env.js";
import { StatusCodes } from "http-status-codes";

export async function logout(req, res) {
  res.clearCookie("token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
  });
  res.sendStatus(StatusCodes.NO_CONTENT);
}
