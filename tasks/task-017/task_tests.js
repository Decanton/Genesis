const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-017: Focus Mode", () => {
  beforeEach(() => {
    db.reset();
    if (!db.focusSessions) db.focusSessions = {};
  });

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  test("1. POST /start - Starts a new session", async () => {
    const res = await request(app).post("/api/focus/start").set("x-user-id", "u1");
    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("active");
  });

  test("2. POST /stop - Calculates duration for simple session", async () => {
    // 1. Start
    await request(app).post("/api/focus/start").set("x-user-id", "u1");
    
    // Wait 100ms (simulate time)
    await sleep(100);

    // 2. Stop
    const res = await request(app).post("/api/focus/stop").set("x-user-id", "u1");
    expect(res.statusCode).toBe(200);
    // Allow small margin of error for execution time
    expect(res.body.duration).toBeGreaterThanOrEqual(100);
    expect(res.body.duration).toBeLessThan(500);
  });

  test("3. Pause/Resume - Excludes pause time from total", async () => {
    // 1. Start
    await request(app).post("/api/focus/start").set("x-user-id", "u2");
    await sleep(100); // Active for 100ms

    // 2. Pause
    await request(app).post("/api/focus/pause").set("x-user-id", "u2");
    await sleep(200); // Paused for 200ms (Should NOT count)

    // 3. Resume
    await request(app).post("/api/focus/resume").set("x-user-id", "u2");
    await sleep(100); // Active for 100ms

    // 4. Stop
    const res = await request(app).post("/api/focus/stop").set("x-user-id", "u2");
    
    // Total Active: ~200ms. If pause counted, it would be ~400ms.
    expect(res.body.duration).toBeGreaterThanOrEqual(200);
    expect(res.body.duration).toBeLessThan(350); 
  });

  test("4. Invalid Transition - Cannot resume if already active", async () => {
    await request(app).post("/api/focus/start").set("x-user-id", "u3");
    const res = await request(app).post("/api/focus/resume").set("x-user-id", "u3");
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/active/);
  });

  test("5. Invalid Transition - Cannot start if already running", async () => {
    await request(app).post("/api/focus/start").set("x-user-id", "u4");
    const res = await request(app).post("/api/focus/start").set("x-user-id", "u4");
    expect(res.statusCode).toBe(400);
  });

  test("6. POST /stop - Returns 404 if no session exists", async () => {
    const res = await request(app).post("/api/focus/stop").set("x-user-id", "ghost");
    expect(res.statusCode).toBe(404);
  });
});