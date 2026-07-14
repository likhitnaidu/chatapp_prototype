import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT) || 4000,
  dbPath: path.join(__dirname, "..", "..", "data", "chat.db"),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  rateLimit: {
    windowMs: 60_000, // 1 minute
    max: 120, // 120 requests per minute per IP
  },
};
