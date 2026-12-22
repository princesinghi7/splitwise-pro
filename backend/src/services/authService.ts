import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import type { CookieOptions } from "express";
import type { Config } from "../config/env";
import { ConflictError, HttpError } from "../errors";
import type { Repositories } from "../repositories/types";
import type { AuthUser, User } from "../types";
import type { LoginInput, RegisterInput } from "../validation/schemas";

const toAuthUser = (u: User): AuthUser => ({ id: u.id, name: u.name, email: u.email });

export type AuthService = ReturnType<typeof createAuthService>;

export function createAuthService(
  repos: Repositories,
  config: Pick<Config, "JWT_SECRET" | "JWT_EXPIRES_IN_DAYS" | "BCRYPT_ROUNDS" | "NODE_ENV">
) {
  // Compared against when the email is unknown, so response time does not reveal which emails exist.
  const dummyHash = bcrypt.hashSync("not-a-real-password", config.BCRYPT_ROUNDS);
  const maxAgeSeconds = config.JWT_EXPIRES_IN_DAYS * 24 * 60 * 60;
  const baseCookie: CookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: config.NODE_ENV === "production",
    path: "/",
  };

  return {
    async register(input: RegisterInput): Promise<AuthUser> {
      if (await repos.users.findByEmail(input.email)) {
        throw new ConflictError("an account with that email already exists");
      }
      const user: User = {
        id: randomUUID(),
        name: input.name,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, config.BCRYPT_ROUNDS),
        createdAt: new Date().toISOString(),
      };
      await repos.users.create(user);
      return toAuthUser(user);
    },

    async login(input: LoginInput): Promise<AuthUser> {
      const user = await repos.users.findByEmail(input.email);
      const passwordOk = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);
      if (!user || !passwordOk) throw new HttpError(401, "invalid email or password");
      return toAuthUser(user);
    },

    signToken(userId: string): string {
      return jwt.sign({}, config.JWT_SECRET, { algorithm: "HS256", subject: userId, expiresIn: maxAgeSeconds });
    },

    /** Resolves a token to its user, or null if the token is invalid, expired or the user is gone. */
    async authenticate(token: string): Promise<AuthUser | null> {
      try {
        const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ["HS256"] });
        const userId = typeof payload === "object" ? payload.sub : undefined;
        if (!userId) return null;
        const user = await repos.users.findById(userId);
        return user ? toAuthUser(user) : null;
      } catch {
        return null;
      }
    },

    cookieOptions(): CookieOptions {
      return { ...baseCookie, maxAge: maxAgeSeconds * 1000 };
    },

    clearCookieOptions(): CookieOptions {
      return { ...baseCookie };
    },
  };
}
