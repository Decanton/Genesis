const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-018: Attachment Metadata", () => {
  beforeEach(() => {
    db.reset();
    if (!db.attachments) db.attachments = [];
    db.tasks.push({ id: "t1", title: "Task 1" });
  });

  const validPayload = {
    taskId: "t1",
    fileName: "spec.pdf",
    fileSize: 1024,
    mimeType: "application/pdf",
    checksum: "abc123hash"
  };

  test("1. POST /attachments - Stores valid metadata", async () => {
    const res = await request(app).post("/api/attachments").send(validPayload);
    expect(res.statusCode).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(db.attachments.length).toBe(1);
  });

  test("2. POST /attachments - Rejects file too large (>10MB)", async () => {
    const res = await request(app).post("/api/attachments").send({
      ...validPayload,
      fileSize: 10485761 // 10MB + 1 byte
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/size/i);
  });

  test("3. POST /attachments - Rejects invalid mime type", async () => {
    const res = await request(app).post("/api/attachments").send({
      ...validPayload,
      mimeType: "application/exe"
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/type/i);
  });

  test("4. POST /attachments - Prevents duplicates (Same Checksum on Task)", async () => {
    // 1. Upload first
    await request(app).post("/api/attachments").send(validPayload);
    
    // 2. Upload duplicate
    const res = await request(app).post("/api/attachments").send(validPayload);
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/duplicate/i);
  });

  test("5. POST /attachments - Rejects if task does not exist", async () => {
    const res = await request(app).post("/api/attachments").send({
      ...validPayload,
      taskId: "ghost_task"
    });
    expect(res.statusCode).toBe(404);
  });

  test("6. DELETE /attachments/:id - Removes metadata", async () => {
    // 1. Create
    const created = await request(app).post("/api/attachments").send(validPayload);
    const id = created.body.id;

    // 2. Delete
    const res = await request(app).delete(\`/api/attachments/\${id}\`);
    expect(res.statusCode).toBe(200);
    expect(db.attachments.length).toBe(0);
  });
});