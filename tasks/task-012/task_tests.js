const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-012: Comment Threading & Soft Delete", () => {
  beforeEach(() => {
    db.reset();
    // Seed a task
    db.tasks.push({ id: "t1", title: "Discussion Task" });
  });

  test("1. POST /comments - Creates a root comment", async () => {
    const res = await request(app).post("/api/comments")
      .set("x-user-id", "u1")
      .send({ taskId: "t1", text: "Root comment" });
    
    expect(res.statusCode).toBe(201);
    expect(res.body.text).toBe("Root comment");
    expect(res.body.parentId).toBeNull();
  });

  test("2. POST /comments - Creates a reply (nested comment)", async () => {
    // 1. Create Parent
    const parent = await request(app).post("/api/comments")
      .set("x-user-id", "u1").send({ taskId: "t1", text: "Parent" });
    const parentId = parent.body.id;

    // 2. Create Child
    const res = await request(app).post("/api/comments")
      .set("x-user-id", "u2").send({ taskId: "t1", text: "Reply", parentId });
    
    expect(res.statusCode).toBe(201);
    expect(res.body.parentId).toBe(parentId);
  });

  test("3. DELETE /comments - Soft deletes a comment", async () => {
    // 1. Create
    const c = await request(app).post("/api/comments")
      .set("x-user-id", "u1").send({ taskId: "t1", text: "To delete" });
    
    // 2. Delete
    const res = await request(app).delete(\`/api/comments/\${c.body.id}\`)
      .set("x-user-id", "u1"); // Owner
    
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/soft deleted/i);
    
    // Verify DB
    const stored = db.comments.find(x => x.id === c.body.id);
    expect(stored.isDeleted).toBe(true); // Still exists
  });

  test("4. GET /comments - Normal user sees tombstone for deleted comments", async () => {
    // Seed deleted comment
    db.comments.push({ 
      id: "c_del", taskId: "t1", userId: "u1", 
      text: "Bad words", isDeleted: true 
    });

    const res = await request(app).get("/api/comments?taskId=t1")
      .set("x-role", "user");
    
    expect(res.body[0].text).toBe("[This comment has been deleted]");
    expect(res.body[0].isDeleted).toBe(true);
  });

  test("5. GET /comments - Admin sees original content of deleted comments", async () => {
    db.comments.push({ 
      id: "c_del_2", taskId: "t1", userId: "u1", 
      text: "Secret Content", isDeleted: true 
    });

    const res = await request(app).get("/api/comments?taskId=t1")
      .set("x-role", "admin");
    
    expect(res.body[0].text).toBe("Secret Content");
  });

  test("6. POST /comments - Returns 404 if taskId does not exist", async () => {
    const res = await request(app).post("/api/comments")
      .set("x-user-id", "u1")
      .send({ taskId: "NON_EXISTENT", text: "Fail" });
    expect(res.statusCode).toBe(404);
  });
});
