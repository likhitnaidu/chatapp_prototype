import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { config } from "./config/index.js";
import { authRouter } from "./routes/auth.js";
import { chatRouter } from "./routes/chat.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { registerChatSocket } from "./sockets/chatSocket.js";

// Importing this triggers schema creation as a side effect on first load.
import "./db/index.js";

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: config.corsOrigin },
});

// --- Security middleware ---
// helmet: sets a sane set of security-related HTTP headers (X-Frame-Options,
// X-Content-Type-Options, etc.) with one line instead of hand-rolling each.
app.use(helmet());

// cors: restrict cross-origin requests to the known frontend origin only —
// without this, any website could call this API from a victim's browser.
app.use(cors({ origin: config.corsOrigin }));

app.use(express.json());

// rate limiting: caps requests per IP per window to blunt brute-force
// username guessing and basic denial-of-service via request flooding.
app.use(
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/chat", chatRouter);

// Must be registered after all routes — Express calls this when any
// route handler calls next(err).
app.use(errorHandler);

registerChatSocket(io);

httpServer.listen(config.port, () => {
  console.log(`Chat server listening on http://localhost:${config.port}`);
});
