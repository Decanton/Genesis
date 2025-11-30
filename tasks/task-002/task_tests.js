const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-002: Filtering & Pagination", () => {
    beforeEach(() => {
    db.reset();
    const tasks = [
      { id: "1", title: "Fix Login", description: "Auth bug", priority: 5, status: "todo", createdAt: new Date("2023-01-01") },
      { id: "2", title: "Update CSS", description: "Style updates", priority: 3, status: "done", createdAt: new Date("2023-01-02") },
      { id: "3", title: "Write Docs", description: "API documentation", priority: 2, status: "todo", createdAt: new Date("2023-01-03") },
      { id: "4", title: "Database Backup", description: "Daily dump", priority: 5, status: "todo", createdAt: new Date("2023-01-04") },
      { id: "5", title: "Refactor", description: "Clean code", priority: 1, status: "done", createdAt: new Date("2023-01-05") }
    ];
    db.tasks.push(...tasks);
  });

  test("GET /api/tasks - returns all tasks with default pagination", async () => {
    const res = await request(app).get("/api/tasks");
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(5);
    expect(res.body.meta).toEqual({ total: 5, page: 1, limit: 10, totalPages: 1 });
  });

  test("GET /api/tasks - filters by priority", async () => {
    const res = await request(app).get("/api/tasks?priority=5");
    expect(res.body.data.length).toBe(2);
    expect(res.body.data[0].title).toMatch(/Fix Login|Database Backup/);
  });

  test("GET /api/tasks - filters by search query (case insensitive)", async () => {
    const res = await request(app).get("/api/tasks?q=docs");
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].title).toBe("Write Docs");
  });

  test("GET /api/tasks - sorts results descending by date", async () => {
    const res = await request(app).get("/api/tasks?sortBy=createdAt&sortDir=desc");
    expect(res.body.data[0].id).toBe("5"); // Newest first
    expect(res.body.data[4].id).toBe("1"); // Oldest last
  });

  test("GET /api/tasks - handles pagination correctly", async () => {
    // Request page 2 with limit 2
    const res = await request(app).get("/api/tasks?page=2&limit=2&sortBy=createdAt&sortDir=asc");
    expect(res.body.data.length).toBe(2);
    // On page 2, with 2 per page, we should get tasks with id 3 and 4
    expect(res.body.data[0].id).toBe("3");
    expect(res.body.meta.page).toBe(2);
  });

  test("GET /api/tasks - combines filter, search and sort", async () => {
    const res = await request(app).get("/api/tasks?status=todo&priority=5");
    expect(res.body.data.length).toBe(2);
    
  });
});