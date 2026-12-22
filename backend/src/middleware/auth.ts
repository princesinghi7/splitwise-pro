import type { RequestHandler } from "express";
import { AUTH_COOKIE_NAME } from "../constants";
import { HttpError } from "../errors";
import type { AuthService } from "../services/authService";
import type { AuthUser } from "../types";
import { asyncHandler } from "./errors";

export function createRequireAuth(auth: AuthService): RequestHandler {
  return asyncHandler(async (req, _res, next) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    const user = typeof token === "string" ? await auth.authenticate(token) : null;
    if (!user) throw new HttpError(401, "not signed in");
    req.user = user;
    next();
  });
}

/** Returns the authenticated user; only call from handlers behind requireAuth. */
export function currentUser(req: { user?: AuthUser }): AuthUser {
  if (!req.user) throw new HttpError(401, "not signed in");
  return req.user;
}
