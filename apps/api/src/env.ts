import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../.env") });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default("mongodb://localhost:27017/bookclub"),
  DEMO_READER_ID: z.string().min(1).default("demo-reader"),
  SAMPLE_VIDEO_URL: z
    .string()
    .url()
    .default("https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"),
  OPENROUTER_API_KEY: z.string().default(""),
  OPENROUTER_MODELS: z
    .string()
    .default("nvidia/nemotron-3-ultra-550b-a55b:free,nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,openrouter/free"),
  /** Sent to OpenRouter as HTTP-Referer so requests show up under this app in its dashboard. */
  APP_URL: z.string().default("http://localhost:5173"),
  /** Folder with the built web app. In production the API serves it; defaults to apps/web/dist. */
  WEB_DIST: z.string().optional(),
  AI_DAILY_LIMIT: z.coerce.number().int().positive().default(10),
});

export const env = schema.parse(process.env);
export type Env = z.infer<typeof schema>;
