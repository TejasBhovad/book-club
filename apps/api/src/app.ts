import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
  // Render, nginx and other hosts sit in front of the API; trust one hop so rate limits see the real IP.
  if (env.NODE_ENV === "production") app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
          "img-src": ["'self'", "data:"],
          // The sample video is hosted elsewhere (SAMPLE_VIDEO_URL).
          "media-src": ["'self'", "https:"],
          "connect-src": ["'self'"],
          // The host terminates HTTPS; upgrading would break plain-HTTP local runs.
          "upgrade-insecure-requests": null,
        },
      },
    }),
  );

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

  // In production one server hosts both: the API under /api and the built web app everywhere else.
  const webDist = env.WEB_DIST ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/dist");
  if (env.NODE_ENV === "production" && existsSync(path.join(webDist, "index.html"))) {
    app.use(
      express.static(webDist, {
        index: false,
        setHeaders(res, file) {
          // Vite fingerprints everything in /assets, so those can be cached forever.
          if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        },
      }),
    );
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api")) return next();
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(webDist, "index.html"));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
