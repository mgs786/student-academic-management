import jwt from "jsonwebtoken";

export function createAuthToken(payload) {
  return `token=${jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "1h",
  })}; Path=/; HttpOnly`;
}
