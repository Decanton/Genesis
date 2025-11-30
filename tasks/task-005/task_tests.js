const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-005: Rate Limiting", () => {
  beforeEach(() => {
    // In a real app we would reset the rate limit store here.
    // For this puzzle, we use unique user IDs per test to ensure isolation.
  });

  test("1. GET /api/tasks - allows first request", async () => {
    const res = await request(app).get("/api/tasks").set("x-user-id", "user_1");
    expect(res.statusCode).toBe(200);
  });

  test("2. GET /api/tasks - includes correct rate limit headers", async () => {
    const res = await request(app).get("/api/tasks").set("x-user-id", "user_headers");
    expect(res.headers["x-ratelimit-limit"]).toBe("5");
    expect(res.headers["x-ratelimit-remaining"]).toBeDefined();
  });

  test("3. GET /api/tasks - decrements remaining count", async () => {
    const agent = request(app);
    const res1 = await agent.get("/api/tasks").set("x-user-id", "user_count");
    const res2 = await agent.get("/api/tasks").set("x-user-id", "user_count");
    
    const remaining1 = parseInt(res1.headers["x-ratelimit-remaining"]);
    const remaining2 = parseInt(res2.headers["x-ratelimit-remaining"]);
    expect(remaining2).toBeLessThan(remaining1);
  });

  test("4. GET /api/tasks - allows exactly 5 requests", async () => {
    const uid = "user_limit_check";
    for (let i = 0; i < 5; i++) {
      const res = await request(app).get("/api/tasks").set("x-user-id", uid);
      expect(res.statusCode).toBe(200);
    }
  });

  test("5. GET /api/tasks - blocks 6th request with 429", async () => {
    const uid = "user_block_check";
    // Exhaust limit
    for (let i = 0; i < 5; i++) {
      await request(app).get("/api/tasks").set("x-user-id", uid);
    }
    // 6th Request
    const res = await request(app).get("/api/tasks").set("x-user-id", uid);
    expect(res.statusCode).toBe(429);
    expect(res.body.error).toMatch(/too many requests/i);
  });

  test("6. GET /api/tasks - different users have separate limits", async () => {
    // User A exhausts limit
    const userA = "user_A";
    for (let i = 0; i < 5; i++) {
      await request(app).get("/api/tasks").set("x-user-id", userA);
    }
    const resA = await request(app).get("/api/tasks").set("x-user-id", userA);
    expect(resA.statusCode).toBe(429);

    // User B should still be allowed
    const userB = "user_B";
    const resB = await request(app).get("/api/tasks").set("x-user-id", userB);
    expect(resB.statusCode).toBe(200);
  });

  test("7. GET /api/tasks - handles missing user ID (fallback to IP/default)", async () => {
    // We just check that it doesn't crash and returns a valid response
    const res = await request(app).get("/api/tasks"); // No header
    expect(res.statusCode).toBe(200);
    expect(res.headers["x-ratelimit-remaining"]).toBeDefined();
  });
});