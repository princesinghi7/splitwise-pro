import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AUTH_COOKIE_NAME } from "../constants";
import { currentUser, createRequireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";
import type { Services } from "../services";
import { loginSchema, registerSchema } from "../validation/schemas";

export function createAuthRouter(services: Services, opts: { rateLimit: boolean }) {
  const router = Router();
  const requireAuth = createRequireAuth(services.auth);

  // Brute-force protection for credential endpoints.
  const limiter = opts.rateLimit
    ? rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 30,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: { error: "too many attempts, please try again in a few minutes" },
      })
    : (_req: unknown, _res: unknown, next: () => void) => next();

  router.post(
    "/register",
    limiter,
    asyncHandler(async (req, res) => {
      const input = registerSchema.parse(req.body);
      const user = await services.auth.register(input);
      res.cookie(AUTH_COOKIE_NAME, services.auth.signToken(user.id), services.auth.cookieOptions());
      res.status(201).json({ user });
    })
  );

  router.post(
    "/login",
    limiter,
    asyncHandler(async (req, res) => {
      const input = loginSchema.parse(req.body);
      const user = await services.auth.login(input);
      res.cookie(AUTH_COOKIE_NAME, services.auth.signToken(user.id), services.auth.cookieOptions());
      res.json({ user });
    })
  );

  router.post("/logout", (_req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, services.auth.clearCookieOptions());
    res.json({ ok: true });
  });

  router.get("/me", requireAuth, (req, res) => {
    res.json({ user: currentUser(req) });
  });

  return router;
}
