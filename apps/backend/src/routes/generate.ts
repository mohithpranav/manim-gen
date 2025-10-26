import express from "express";
import prisma from "@repo/db";
import { randomUUID } from "crypto";
import path from "path";
import fs from "fs/promises";
import { execSync } from "child_process";

export const generateRouter = express.Router();

// Helper: call local Ollama to generate Manim code
async function generateManimCode(prompt: string, model = "codellama:7b") {
  const ollamaUrl = "http://127.0.0.1:11434/api/generate";
  console.log(`[Ollama] Calling ${ollamaUrl} with model ${model}`);

  try {
    const res = await fetch(ollamaUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt: `You are a Manim animation expert. Generate valid Python Manim Community Edition code for: "${prompt}"

Requirements:
- Use "from manim import *" import
- Create a class that extends Scene
- Class name must be "MyScene"
- Use only basic Manim objects: Circle, Square, Text, Dot, Line, Arrow
- Use only these methods: play(), wait(), Create(), FadeIn(), FadeOut(), Write()
- For movement use: shift(RIGHT*2), shift(LEFT*2), shift(UP*2), shift(DOWN*2)
- Keep it simple and working
- Return ONLY the Python code, no explanations

Example:
from manim import *

class MyScene(Scene):
    def construct(self):
        circle = Circle()
        circle.set_fill(BLUE, opacity=0.5)
        self.play(Create(circle))
        self.wait(1)`,
        stream: false,
        options: { temperature: 0.1, num_ctx: 4096 },
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`[Ollama] HTTP error ${res.status}: ${errorText}`);
      throw new Error(`Ollama error: ${errorText}`);
    }

    const data = await res.json();
    const raw = data.response || "";
    console.log(`[Ollama] Response received (${raw.length} chars)`);

    const fenceMatch = raw.match(/```(?:python)?\n([\s\S]*?)```/i);
    const code =
      fenceMatch && fenceMatch[1] ? fenceMatch[1].trim() : raw.trim();
    console.log(`[Ollama] Extracted code (${code.length} chars)`);

    return code;
  } catch (error) {
    console.error("[Ollama] Connection error:", error);
    throw error;
  }
}

// Helper: run Manim in Docker to render code to video
async function renderManimToVideo(
  code: string,
  outFile: string
): Promise<void> {
  // Create directories - process.cwd() is already apps/backend when running with -w backend
  const tempDir = path.join(process.cwd(), "tmp");
  const videosDir = path.join(process.cwd(), "videos");
  await fs.mkdir(tempDir, { recursive: true });
  await fs.mkdir(videosDir, { recursive: true });

  // Write code to temp file
  const codePath = path.join(tempDir, `${randomUUID()}.py`);
  await fs.writeFile(codePath, code, "utf8");

  try {
    // Convert Windows paths to Docker-compatible format
    const dockerCodePath = codePath
      .replace(/\\/g, "/")
      .replace(/^([A-Z]):/, (match, drive) => `/${drive.toLowerCase()}`);
    const dockerVideosPath = videosDir
      .replace(/\\/g, "/")
      .replace(/^([A-Z]):/, (match, drive) => `/${drive.toLowerCase()}`);

    // Run Manim in Docker with proper entry point - specify the scene class name
    const dockerCmd = `docker run --rm -v "${dockerCodePath}:/manim/scene.py" -v "${dockerVideosPath}:/output" manimcommunity/manim manim scene.py MyScene -ql --media_dir /output`;
    console.log("[Docker] Running command:", dockerCmd);
    execSync(dockerCmd, { stdio: "inherit" });

    // Move the generated video to the expected location
    // Manim outputs to: /output/videos/scene/480p15/MyScene.mp4
    const generatedVideo = path.join(
      videosDir,
      "videos",
      "scene",
      "480p15",
      "MyScene.mp4"
    );
    const finalVideo = path.join(videosDir, outFile);
    console.log("[Docker] Looking for video at:", generatedVideo);

    if (
      await fs
        .access(generatedVideo)
        .then(() => true)
        .catch(() => false)
    ) {
      await fs.rename(generatedVideo, finalVideo);
      console.log("[Docker] Video moved to:", finalVideo);
    } else {
      console.error("[Docker] Generated video not found at:", generatedVideo);
      throw new Error("Generated video file not found");
    }
  } finally {
    // Clean up temp file
    await fs.unlink(codePath).catch(() => {});
  }
}

// POST /api/generate/video
generateRouter.post("/video", async (req, res) => {
  try {
    const { prompt, projectId, sceneIndex, model } = req.body;
    if (!prompt || !projectId || sceneIndex == null) {
      return res
        .status(400)
        .json({ error: "Missing prompt, projectId, or sceneIndex" });
    }

    console.log(
      `[Generate Video] Starting for project ${projectId}, scene ${sceneIndex}`
    );
    console.log(`[Generate Video] Prompt: ${prompt}`);

    // 1. Generate Manim code
    console.log("[Generate Video] Step 1: Generating Manim code via Ollama...");
    const code = await generateManimCode(prompt, model);
    console.log("[Generate Video] Manim code generated successfully");
    console.log("[Generate Video] Generated code:\n", code);

    // 2. Render video
    console.log(
      "[Generate Video] Step 2: Rendering video with Manim Docker..."
    );
    const videoFilename = `scene_${projectId}_${sceneIndex}_${Date.now()}.mp4`;
    await renderManimToVideo(code, videoFilename);
    console.log(
      `[Generate Video] Video rendered successfully: ${videoFilename}`
    );

    // 3. Create Scene in DB
    console.log("[Generate Video] Step 3: Saving scene to database...");
    const scene = await prisma.scene.create({
      data: {
        projectId,
        index: sceneIndex,
        prompt,
        code,
        videoUrl: `/videos/${videoFilename}`,
      },
    });

    console.log(
      `[Generate Video] Scene created successfully with ID: ${scene.id}`
    );
    res.json({ scene });
  } catch (error) {
    console.error("Generate video error:", error);
    res.status(500).json({ error: "Failed to generate video" });
  }
});
