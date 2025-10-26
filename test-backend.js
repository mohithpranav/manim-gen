// Test script to verify backend video generation
// Run with: node test-backend.js

const API_URL = "http://localhost:3456";

async function testBackend() {
  console.log("🧪 Testing Backend API...\n");

  try {
    // 1. Health check
    console.log("1️⃣ Testing health endpoint...");
    const healthRes = await fetch(`${API_URL}/health`);
    const health = await healthRes.json();
    console.log("✅ Health check:", health);
    console.log();

    // 2. Create a test user (manually via Prisma for now)
    console.log("2️⃣ Creating test project...");
    const projectRes = await fetch(`${API_URL}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Test Animation Project",
        userId: "test-user-123", // You need to create this user in DB first
      }),
    });

    if (!projectRes.ok) {
      const error = await projectRes.text();
      console.error("❌ Failed to create project:", error);
      console.log(
        "\n⚠️  You need to create a user first. Run this in a Prisma console:"
      );
      console.log(
        "   npx prisma studio --schema=packages/db/prisma/schema.prisma"
      );
      console.log(
        '   Or manually: prisma.user.create({ data: { email: "test@example.com", id: "test-user-123" } })'
      );
      return;
    }

    const project = await projectRes.json();
    console.log("✅ Created project:", project);
    console.log();

    // 3. Generate video from prompt
    console.log("3️⃣ Generating video from prompt...");
    console.log("   (This will take a while - calling Ollama + Docker Manim)");
    const generateRes = await fetch(`${API_URL}/api/generate/video`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "Show a simple square moving from left to right",
        projectId: project.project.id,
        sceneIndex: 0,
        model: "codellama:7b-instruct",
      }),
    });

    if (!generateRes.ok) {
      const error = await generateRes.text();
      console.error("❌ Failed to generate video:", error);
      return;
    }

    const scene = await generateRes.json();
    console.log("✅ Generated scene:", scene);
    console.log();
    console.log(
      "📹 Video location: apps/backend/videos/" +
        scene.scene.videoUrl.split("/").pop()
    );
    console.log("🔗 Video URL:", `${API_URL}${scene.scene.videoUrl}`);
  } catch (error) {
    console.error("❌ Test failed:", error.message);
  }
}

testBackend();
