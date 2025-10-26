import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";

// Load .env from project root BEFORE importing anything that may initialize Prisma
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

import { usersRouter } from "./routes/users.js";
import { projectsRouter } from "./routes/projects.js";
import { scenesRouter } from "./routes/scenes.js";
import { generateRouter } from "./routes/generate.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/users", usersRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/scenes", scenesRouter);
app.use("/api/generate", generateRouter);

// Serve static videos
app.use("/videos", express.static("videos"));

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
