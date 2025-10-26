import express from "express";
import prisma from "@repo/db";

export const projectsRouter = express.Router();

// GET /api/projects - list all projects
projectsRouter.get("/", async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      include: { scenes: true, user: true },
    });
    res.json({ projects });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

// POST /api/projects - create a new project
projectsRouter.post("/", async (req, res) => {
  try {
    const { title, userId } = req.body;
    if (!title || !userId) {
      return res.status(400).json({ error: "Missing title or userId" });
    }
    const project = await prisma.project.create({
      data: { title, userId },
    });
    res.json({ project });
  } catch (error) {
    res.status(500).json({ error: "Failed to create project" });
  }
});
