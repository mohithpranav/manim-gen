import express from "express";
import prisma from "@repo/db";

export const scenesRouter = express.Router();

// GET /api/scenes?projectId=xxx - list scenes for a project
scenesRouter.get("/", async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId || typeof projectId !== "string") {
      return res.status(400).json({ error: "Missing projectId" });
    }
    const scenes = await prisma.scene.findMany({
      where: { projectId },
      orderBy: { index: "asc" },
    });
    res.json({ scenes });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch scenes" });
  }
});

// POST /api/scenes - create a new scene
scenesRouter.post("/", async (req, res) => {
  try {
    const { projectId, index, prompt, code, videoFilename } = req.body;
    if (!projectId || index == null || !prompt || !code) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const videoUrl = videoFilename ? `/videos/${videoFilename}` : null;
    const scene = await prisma.scene.create({
      data: { projectId, index, prompt, code, videoUrl },
    });
    res.json({ scene });
  } catch (error) {
    res.status(500).json({ error: "Failed to create scene" });
  }
});
