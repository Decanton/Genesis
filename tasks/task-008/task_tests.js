const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-008: Bulk Import", () => {
  beforeEach(() => {
    db.reset();
  });

  test("1. POST /api/tasks/bulk - creates all valid tasks", async () => {
    const payload = [
      { title: "Task 1", priority: 1 },
      { title: "Task 2", priority: 2 }
    ];
    const res = await request(app).post("/api/tasks/bulk").send(payload);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.created).toBe(2);
    expect(res.body.failed).toBe(0);
    expect(db.tasks.length).toBe(2);
  });

  test("2. POST /api/tasks/bulk - handles partial failure (1 valid, 1 invalid)", async () => {
    const payload = [
      { title: "Good Task" },
      { description: "Missing Title" } // Invalid
    ];
    const res = await request(app).post("/api/tasks/bulk").send(payload);
    
    expect(res.body.created).toBe(1);
    expect(res.body.failed).toBe(1);
    expect(res.body.results[0].status).toBe("success");
    expect(res.body.results[1].status).toBe("error");
    expect(db.tasks.length).toBe(1);
  });

  test("3. POST /api/tasks/bulk - validates priority range", async () => {
    const payload = [{ title: "Bad Priority", priority: 10 }];
    const res = await request(app).post("/api/tasks/bulk").send(payload);
    
    expect(res.body.failed).toBe(1);
    expect(res.body.results[0].error).toMatch(/priority/i);
  });

  test("4. POST /api/tasks/bulk - rejects non-array input", async () => {
    const res = await request(app).post("/api/tasks/bulk").send({ title: "Not array" });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/array/i);
  });

  test("5. POST /api/tasks/bulk - rejects empty array", async () => {
    const res = await request(app).post("/api/tasks/bulk").send([]);
    expect(res.statusCode).toBe(400);
  });

  test("6. POST /api/tasks/bulk - returns correct indices in results", async () => {
    const payload = [
      { title: "First" },
      { title: "" }, // Fail
      { title: "Third" }
    ];
    const res = await request(app).post("/api/tasks/bulk").send(payload);
    
    expect(res.body.results).toHaveLength(3);
    expect(res.body.results[1].status).toBe("error");
    expect(res.body.results[2].data.title).toBe("Third");
  });
});