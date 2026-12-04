import express from "express";
import { googleLogin } from "../routeHandlers/auth/googleLogin.js";
import { logout } from "../routeHandlers/auth/logout.js";
import { verifySession } from "../routeHandlers/auth/verifySession.js";

const authRouter = express.Router();

authRouter.post("/login", googleLogin);
authRouter.post("/logout", logout);
authRouter.get("/verify", verifySession);

export default authRouter;
