import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import { DomainError, HttpError } from "../errors";
import { SettlementError } from "../domain/settleDebts";

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/** Forwards rejected promises to the error handler (Express 4 does not do this itself). */
export const asyncHandler =
  (fn: AsyncRoute): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: `route not found: ${req.method} ${req.path}` });
};

export function createErrorHandler(opts: { logErrors: boolean }): ErrorRequestHandler {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return (err, _req, res, _next) => {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      const first = issues[0];
      const message = first ? (first.field ? `${first.field}: ${first.message}` : first.message) : "invalid request";
      return res.status(400).json({ error: message, details: issues });
    }
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) });
    }
    if (err instanceof DomainError) {
      return res.status(400).json({ error: err.message });
    }
    const type = (err as { type?: string }).type;
    if (type === "entity.parse.failed") return res.status(400).json({ error: "request body is not valid JSON" });
    if (type === "entity.too.large") return res.status(413).json({ error: "request body is too large" });

    if (opts.logErrors) {
      console.error(err instanceof SettlementError ? "[settlement invariant]" : "[unhandled error]", err);
    }
    return res.status(500).json({ error: "internal server error" });
  };
}
