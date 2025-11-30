const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-015: Audit Logs", () => {
  beforeEach(() => {
    db.reset();
    if (!db.auditLogs) db.auditLogs = [];
  });

  test("1. POST /sensitive-action - Creates an audit log entry", async () => {
    const res = await request(app).post("/api/sensitive-action")
      .set("x-user-id", "u1")
      .send({ action: "UPDATE_PROFILE", details: { field: "email" } });
    
    expect(res.statusCode).toBe(200);
    
    // Check DB directly
    expect(db.auditLogs.length).toBe(1);
    expect(db.auditLogs[0].userId).toBe("u1");
    expect(db.auditLogs[0].action).toBe("UPDATE_PROFILE");
  });

  test("2. GET /audit - Retrieves logs", async () => {
    db.auditLogs.push({ id: "1", userId: "u1", action: "LOGIN", timestamp: new Date() });
    
    const res = await request(app).get("/api/audit");
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].action).toBe("LOGIN");
  });

  test("3. GET /audit - Filters by userId", async () => {
    db.auditLogs.push(
      { id: "1", userId: "u1", action: "A" },
      { id: "2", userId: "u2", action: "B" }
    );
    
    const res = await request(app).get("/api/audit?userId=u1");
    expect(res.body.length).toBe(1);
    expect(res.body[0].userId).toBe("u1");
  });

  test("4. GET /audit - Filters by action", async () => {
    db.auditLogs.push(
      { id: "1", userId: "u1", action: "LOGIN" },
      { id: "2", userId: "u1", action: "LOGOUT" }
    );
    
    const res = await request(app).get("/api/audit?action=LOGOUT");
    expect(res.body.length).toBe(1);
    expect(res.body[0].action).toBe("LOGOUT");
  });

  test("5. POST /sensitive-action - Captures IP address", async () => {
    await request(app).post("/api/sensitive-action")
      .set("x-user-id", "u1")
      .send({ action: "TEST" });
    
    expect(db.auditLogs[0].ip).toBeDefined();
    // Supertest IP is usually ::1 or 127.0.0.1
  });

  test("6. POST /sensitive-action - Rejects missing userId header", async () => {
    const res = await request(app).post("/api/sensitive-action")
      .send({ action: "TEST" });
    expect(res.statusCode).toBe(400);
  });
});