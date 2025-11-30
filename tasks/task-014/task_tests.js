const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-014: Settings Inheritance", () => {
  beforeEach(() => {
    db.reset();
    
    // Seed Project with defaults
    db.projects = [
      { 
        id: "p1", 
        name: "Main Project", 
        settings: { theme: "light", email: true, sms: false } 
      }
    ];

    // Seed Tasks
    db.tasks.push(
      // Task 1: No overrides
      { id: "t1", projectId: "p1", title: "Task 1" },
      // Task 2: Partial override (theme)
      { id: "t2", projectId: "p1", title: "Task 2", settings: { theme: "dark" } },
      // Task 3: Full override
      { id: "t3", projectId: "p1", title: "Task 3", settings: { theme: "blue", email: false, sms: true } }
    );
  });

  test("1. GET /settings - Inherits all project defaults when task has no settings", async () => {
    const res = await request(app).get("/api/tasks/t1/settings");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ theme: "light", email: true, sms: false });
  });

  test("2. GET /settings - Overrides specific keys (Theme: dark)", async () => {
    const res = await request(app).get("/api/tasks/t2/settings");
    expect(res.body.theme).toBe("dark"); // Overridden
    expect(res.body.email).toBe(true);   // Inherited
  });

  test("3. GET /settings - Overrides all keys", async () => {
    const res = await request(app).get("/api/tasks/t3/settings");
    expect(res.body).toEqual({ theme: "blue", email: false, sms: true });
  });

  test("4. GET /settings - Returns 404 if task not found", async () => {
    const res = await request(app).get("/api/tasks/999/settings");
    expect(res.statusCode).toBe(404);
  });

  test("5. GET /settings - Returns 404 if project not found", async () => {
    db.tasks.push({ id: "t_orphan", projectId: "missing" });
    const res = await request(app).get("/api/tasks/t_orphan/settings");
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/project/i);
  });
  
  test("6. GET /settings - Handles undefined settings objects gracefully", async () => {
    // Project has no settings
    db.projects.push({ id: "p_empty", settings: null });
    db.tasks.push({ id: "t_empty", projectId: "p_empty", settings: { a: 1 } });
    
    const res = await request(app).get("/api/tasks/t_empty/settings");
    expect(res.body).toEqual({ a: 1 });
  });
});