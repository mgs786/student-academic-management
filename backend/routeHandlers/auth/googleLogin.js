import { env } from "../../config/env.js";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import axios from "axios";
import StatusCodes from "http-status-codes";
import { User } from "../../models/userModel.js";
import { logger } from "../../config/logger.js";

export async function googleLogin(req, res) {
  const { authCode } = req.body;

  try {
    let email;

    // Conditionally perform Google authentication depending on environment variable setup
    if (env.ENABLE_GOOGLE_AUTH === "true") {
      // (TP: ChatGPT) Exchange authorization code for tokens
      const tokenRes = await axios.post("https://oauth2.googleapis.com/token", {
        code: authCode,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: "postmessage",
        grant_type: "authorization_code",
      });

      const { id_token } = tokenRes.data;

      // (TP: ChatGPT) Use OAuth2Client to verify integrity/authenticity of ID token
      const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
      const ticket = await client.verifyIdToken({
        idToken: id_token,
        audience: env.GOOGLE_CLIENT_ID,
      });

      email = ticket.getPayload().email;
    } else {
      email = env.IMPERSONATE_USER_EMAIL;
    }

    // Verify user's email domain is stonybrook.edu
    const domain = email.split("@")[1]?.toLowerCase();
    if (domain !== "stonybrook.edu") {
      const errorMessage = `Only @stonybrook.edu emails are allowed.`;
      logger.error(errorMessage);
      res.status(StatusCodes.FORBIDDEN).json({ message: errorMessage });
      return;
    }

    // Find info of requesting user
    const user = await User.findOne({ email }).select(
      "sbuId name role level subjects collegeAcronyms"
    );

    // Prohibit user from logging in if they do not exist in the database
    if (user === null) {
      const errorMessage = `Email does not exist in SAM.`;
      logger.error(errorMessage);
      res.status(StatusCodes.FORBIDDEN).json({ message: errorMessage });
      return;
    }

    // Create JWT that represents the user's authenticated session
    const { _id, sbuId, name, role, level, subjects, collegeAcronyms } = user;
    const advisorLevel = role === "academic_advisor" ? level : null;
    const advisorSubjects = role === "academic_advisor" ? subjects : null;
    const advisorCollegeAcronyms = role === "academic_advisor" ? collegeAcronyms : null;
    const sessionToken = jwt.sign(
      {
        _id,
        sbuId,
        name,
        email,
        role,
        advisorLevel,
        advisorSubjects,
        advisorCollegeAcronyms,
      },
      env.JWT_SECRET,
      // 1 hour in production, 400 days in development
      { expiresIn: env.NODE_ENV === "production" ? "1h" : "400d" }
    );

    // Send JWT in cookie
    res.cookie("token", sessionToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "strict",
      // 1 hour in production, 400 days in development
      maxAge: env.NODE_ENV === "production" ? 3600000 : 34560000000,
    });

    res.status(StatusCodes.OK).json({
      user: {
        _id,
        sbuId,
        name,
        email,
        role,
        advisorLevel,
        advisorSubjects,
        advisorCollegeAcronyms,
      },
    });
  } catch (error) {
    logger.error(error);
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ message: "Failed to authenticate with Google." });
  }
}
