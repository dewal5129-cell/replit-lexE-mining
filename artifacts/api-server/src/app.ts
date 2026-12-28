import express, { type Express, type NextFunction, type Request, type Response } from "express";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// The website and API share an origin, so no other site needs access.
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set("cache-control", "no-store");
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: "Invalid request" });
    return;
  }
  // Query errors carry client details in their message, so log only the code.
  const cause = (err as { cause?: { code?: string; message?: string } }).cause;
  req.log.error({ name: (err as Error)?.name, code: cause?.code }, "Request failed");
  res.status(500).json({ error: "Something went wrong. Try again." });
});

export default app;
