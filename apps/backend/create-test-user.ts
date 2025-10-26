import prisma from "@repo/db";

async function createTestUser() {
  try {
    // Check if user exists
    const existing = await prisma.user.findUnique({
      where: { id: "test-user-123" },
    });

    if (existing) {
      console.log("✅ Test user already exists:", existing);
      return;
    }

    // Create test user
    const user = await prisma.user.create({
      data: {
        id: "test-user-123",
        email: "test@example.com",
        name: "Test User",
      },
    });

    console.log("✅ Created test user:", user);
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();
