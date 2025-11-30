const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-020: Visibility Scopes", () => {
  beforeEach(() => {
    db.reset();
    db.tasks = [
      // User A (Team 1)
      { id: "1", title: "A Private", userId: "userA", teamId: "team1", visibility: "private" },
      { id: "2", title: "A Team",    userId: "userA", teamId: "team1", visibility: "team" },
      { id: "3", title: "A Public",  userId: "userA", teamId: "team1", visibility: "public" },
      // User B (Team 1)
      { id: "4", title: "B Private", userId: "userB", teamId: "team1", visibility: "private" },
      // User C (Team 2)
      { id: "5", title: "C Team",    userId: "userC", teamId: "team2", visibility: "team" }
    ];
  });

  test("1. GET /tasks - Owner sees ALL their own tasks", async () => {
    const res = await request(app).get("/api/tasks")
      .set("x-user-id", "userA")
      .set("x-team-id", "team1");
    
    const ids = res.body.map(t => t.id);
    expect(ids).toContain("1"); // Own Private
    expect(ids).toContain("2"); // Own Team
    expect(ids).toContain("3"); // Own Public
  });

  test("2. GET /tasks - User sees Teammate's TEAM tasks", async () => {
    // User B (Team 1) looking at User A (Team 1)
    const res = await request(app).get("/api/tasks")
      .set("x-user-id", "userB")
      .set("x-team-id", "team1");
    
    const ids = res.body.map(t => t.id);
    expect(ids).toContain("2"); // A's Team task
  });

  test("3. GET /tasks - User does NOT see Teammate's PRIVATE tasks", async () => {
    const res = await request(app).get("/api/tasks")
      .set("x-user-id", "userB")
      .set("x-team-id", "team1");
    
    const ids = res.body.map(t => t.id);
    expect(ids).not.toContain("1"); // A's Private task
  });

  test("4. GET /tasks - Stranger sees PUBLIC tasks", async () => {
    // User C (Team 2) looking
    const res = await request(app).get("/api/tasks")
      .set("x-user-id", "userC")
      .set("x-team-id", "team2");
    
    const ids = res.body.map(t => t.id);
    expect(ids).toContain("3"); // A's Public task
  });

  test("5. GET /tasks - Stranger does NOT see TEAM tasks of others", async () => {
    // User C (Team 2) looking at Team 1 data
    const res = await request(app).get("/api/tasks")
      .set("x-user-id", "userC")
      .set("x-team-id", "team2");
    
    const ids = res.body.map(t => t.id);
    expect(ids).not.toContain("2"); // A's Team task
  });

  test("6. GET /tasks - Handles missing headers (Guest view)", async () => {
    const res = await request(app).get("/api/tasks");
    const ids = res.body.map(t => t.id);
    
    // Guest sees ONLY public
    expect(ids).toContain("3");
    expect(ids).not.toContain("1");
    expect(ids).not.toContain("2");
    expect(ids).not.toContain("5");
  });
});