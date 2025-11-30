const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-013: Search Ranking", () => {
  beforeEach(() => {
    db.reset();
    const now = new Date();
    const yesterday = new Date(now - 86400000 * 2); // 2 days ago

    db.tasks.push(
      // Task A: Title match, Low Priority, Old
      { id: "1", title: "Fix login bug", description: "...", priority: 1, createdAt: yesterday },
      // Task B: Desc match, High Priority, Old
      { id: "2", title: "Update UI", description: "Fix the button", priority: 5, createdAt: yesterday },
      // Task C: Title match, High Priority, New
      { id: "3", title: "Urgent: Fix styling", description: "...", priority: 5, createdAt: now }
    );
  });

  test("1. GET /search - Finds matches in title and description", async () => {
    const res = await request(app).get("/api/search?q=fix");
    expect(res.body.length).toBe(3); // All 3 have "fix"
  });

  test("2. GET /search - Ranks 'New High Priority' (Task 3) first", async () => {
    // Task 3 Score: Title(20) + Priority(5*5=25) + Recency(5) = 50
    // Task 1 Score: Title(20) + Priority(1*5=5) + Recency(0) = 25
    const res = await request(app).get("/api/search?q=fix");
    expect(res.body[0].id).toBe("3");
  });

  test("3. GET /search - Ranks Priority higher than mere Description match", async () => {
    // Task 2 Score: Desc(10) + Priority(25) = 35
    // Task 1 Score: Title(20) + Priority(5) = 25
    // So Task 2 should beat Task 1 despite Task 1 having a title match
    const res = await request(app).get("/api/search?q=fix");
    const ids = res.body.map(t => t.id);
    // Order should be 3 (50), 2 (35), 1 (25)
    expect(ids).toEqual(["3", "2", "1"]);
  });

  test("4. GET /search - Returns empty array for no matches", async () => {
    const res = await request(app).get("/api/search?q=banana");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([]);
  });

  test("5. GET /search - Requires query parameter", async () => {
    const res = await request(app).get("/api/search");
    expect(res.statusCode).toBe(400);
  });

  test("6. GET /search - Case insensitive ranking", async () => {
    const res = await request(app).get("/api/search?q=FIX");
    expect(res.body.length).toBe(3);
    expect(res.body[0].id).toBe("3");
  });
});