const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-004: Optimistic Concurrency Control", () => {
  beforeEach(() => {
    db.reset();
    // Seed a task with version 1
    db.tasks.push({ 
      id: "201", 
      title: "Shared Task", 
      version: 1, 
      description: "Original" 
    });
  });

  test("PUT /api/tasks/:id - succeeds with correct version and increments it", async () => {
    const res = await request(app)
      .put("/api/tasks/201")
      .send({ title: "Updated Once", version: 1 }); // Sending current version
    
    expect(res.statusCode).toBe(200);
    expect(res.body.version).toBe(2); // Should increment
    expect(res.body.title).toBe("Updated Once");
    
    // Verify DB state
    const task = db.tasks.find(t => t.id === "201");
    expect(task.version).toBe(2);
  });

  test("PUT /api/tasks/:id - fails with 409 if version is stale", async () => {
    // First update bumps version to 2
    db.tasks[0].version = 2; 

    // Client tries to update using old version 1
    const res = await request(app)
      .put("/api/tasks/201")
      .send({ title: "Stale Update", version: 1 });
    
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/conflict/i);
  });

  test("PUT /api/tasks/:id - fails with 400 if version is missing", async () => {
    const res = await request(app)
      .put("/api/tasks/201")
      .send({ title: "Lazy Update" }); // No version sent
    
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/version/i);
  });
});