import express from "express";
import prisma from "@repo/db";

export const usersRouter = express.Router();

// GET /api/users - list all users
usersRouter.get("/", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { projects: true },
    });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// POST /api/users - create a new user
usersRouter.post("/", async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Missing email" });
    }
    const user = await prisma.user.create({
      data: {
        email,
        name,
      },
    });
    res.json({ user });
  } catch (error: any) {
    console.error("Create user error:", error);
    if (error?.code === "P2002") {
      return res
        .status(400)
        .json({ error: "User with this email already exists" });
    }
    // Return the error message for easier debugging (remove or sanitize in prod)
    return res
      .status(500)
      .json({ error: error?.message || "Failed to create user" });
  }
});

// GET /api/users/:id - get a specific user
usersRouter.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id },
      include: { projects: true },
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});
