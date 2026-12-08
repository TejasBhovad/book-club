import { createRequire } from "node:module";
import cors from "cors";
import express, { type RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./env.js";

const require = createRequire(import.meta.url);
const pinoHttp = require("pino-http") as () => RequestHandler;
import { demoReader } from "./middleware/demoReader.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { apiRouter } from "./routes/index.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());

  if (env.NODE_ENV !== "production") {
    app.use(cors());
  }
  if (env.NODE_ENV !== "test") {
    app.use(pinoHttp());
    app.use(
      rateLimit({
        windowMs: 60_000,
        limit: 300,
        standardHeaders: true,
        legacyHeaders: false,
      }),
    );
  }

  app.use(express.json({ limit: "16kb" }));
  app.use(demoReader);
  app.use("/api", apiRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
