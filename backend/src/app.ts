import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import type { Config } from "./config/env";
import { createErrorHandler, notFoundHandler } from "./middleware/errors";
import type { Repositories } from "./repositories/types";
import { createAuthRouter } from "./routes/auth.routes";
import { createGroupsRouter } from "./routes/groups.routes";
import { createServices } from "./services";

export interface AppDeps {
  repos: Repositories;
  config: Config;
}

/** Builds the Express app. All dependencies are injected, which keeps it trivially testable. */
export function createApp({ repos, config }: AppDeps) {
  const isTest = config.NODE_ENV === "test";
  const services = createServices(repos, config);
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1); // running behind the Next.js proxy / a platform load balancer
  app.use(helmet());
  app.use(cors({ origin: config.FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  if (!isTest) {
    app.use(
      "/api",
      rateLimit({
        windowMs: 60 * 1000,
        limit: 300,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: { error: "too many requests, slow down" },
      })
    );
  }

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", uptime: Math.round(process.uptime()) });
  });

  app.use("/api/auth", createAuthRouter(services, { rateLimit: !isTest }));
  app.use("/api/groups", createGroupsRouter(services));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logErrors: !isTest }));
  return app;
}
