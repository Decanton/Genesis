const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-001: Task Creation & Validation", () => {
  // Reset the in-memory database before each test
  beforeEach(() => {
    db.reset();
  });

  test("POST /api/tasks - creates a valid task with normalized data", async () => {
    const payload = {
      title: "  Fix Server  ",
      description: "Urgent fix",
      priority: 5,
      tags: ["DevOps", "devops", "  URGENT "],
      dueDate: new Date(Date.now() + 86400000).toISOString() // Tomorrow
    };

    const res = await request(app).post("/api/tasks").send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.title).toBe("Fix Server"); 
    expect(res.body.tags).toEqual(["devops", "urgent"]); // Normalized tags
    expect(res.body.priority).toBe(5);
  });

  test("POST /api/tasks - rejects missing title", async () => {
    const res = await request(app).post("/api/tasks").send({
      description: "No title provided"
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/title/i); // Error mentions title
  });

  test("POST /api/tasks - rejects invalid priority (out of range)", async () => {
    const res = await request(app).post("/api/tasks").send({
      title: "Bad Priority",
      priority: 10
    });
    expect(res.statusCode).toBe(400);
  });

  test("POST /api/tasks - rejects past due date", async () => {
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    const res = await request(app).post("/api/tasks").send({
      title: "Time Travel",
      dueDate: pastDate
    });
    expect(res.statusCode).toBe(400);
  });

  test("POST /api/tasks - handles subtasks validation", async () => {
    const res = await request(app).post("/api/tasks").send({
      title: "Subtask Test",
      subtasks: "This should be an array, not a string"
    });
    expect(res.statusCode).toBe(400);
  });

  test("POST /api/tasks - defaults empty tags array if missing", async () => {
    const res = await request(app).post("/api/tasks").send({
      title: "No Tags Task"
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.tags).toEqual([]);
  });
});