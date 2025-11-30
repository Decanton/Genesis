const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-003: User Access Control", () => {
  beforeEach(() => {
    db.reset();
    // Seed tasks with specific owners
    db.tasks.push(
      { id: "101", title: "Dickens Task", userId: "dickens", description: "work" },
      { id: "102", title: "Owuor Task", userId: "owuor", description: "work" }
    );
  });

  test("PUT /api/tasks/:id - returns 401 if not authenticated", async () => {
    const res = await request(app).put("/api/tasks/101").send({ title: "Hacked" });
    expect(res.statusCode).toBe(401);
  });

  test("PUT /api/tasks/:id - allows owner to update their task", async () => {
    const res = await request(app)
      .put("/api/tasks/101")
      .set("x-user-id", "dickens") // Simulate authentication as Dickens
      .send({ title: "Dickens Updated" }); // Update title
    
    expect(res.statusCode).toBe(200);
    expect(res.body.title).toBe("Dickens Updated");
  });

  test("PUT /api/tasks/:id - forbids user from updating another's task", async () => {
    const res = await request(app)
      .put("/api/tasks/101") // Task owned by Dickens
      .set("x-user-id", "owuor") // Simulate authentication as Owuor
      .send({ title: "Bob Hacked" });
    
    expect(res.statusCode).toBe(403);
        const task = db.tasks.find(t => t.id === "101");
    expect(task.title).toBe("Dickens Task");
  });

  test("DELETE /api/tasks/:id - allows admin to delete any task", async () => {
    const res = await request(app)
      .delete("/api/tasks/101")
      .set("x-user-id", "admin_user")
      .set("x-role", "admin"); // Simulate admin role
    
    expect(res.statusCode).toBe(200);
    expect(db.tasks.find(t => t.id === "101")).toBeUndefined();
  });

  test("DELETE /api/tasks/:id - returns 404 for non-existent task", async () => {
    const res = await request(app)
      .delete("/api/tasks/999")
      .set("x-user-id", "dickens");
    expect(res.statusCode).toBe(404);
  });
});
EOF