const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-016: Feature Flags", () => {
  beforeEach(() => {
    db.reset();
  });

  test("1. GET /features/dark-mode - Accessible (Global True)", async () => {
    const res = await request(app).get("/api/features/dark-mode");
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Dark Mode Active");
  });

  test("2. GET /features/beta - Blocked for normal user (Global False)", async () => {
    const res = await request(app).get("/api/features/beta")
      .set("x-user-id", "u_normal");
    expect(res.statusCode).toBe(403);
    expect(res.body.error).toBe("Feature disabled");
  });

  test("3. GET /features/beta - Accessible for allowed user (Override)", async () => {
    const res = await request(app).get("/api/features/beta")
      .set("x-user-id", "u_beta");
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Beta Dashboard Active");
  });

  test("4. GET /features/deprecated - Blocked for everyone (Global False, No Allowlist)", async () => {
    const res = await request(app).get("/api/features/deprecated")
      .set("x-user-id", "u_anyone");
    expect(res.statusCode).toBe(403);
  });

  test("5. GET /features/unknown - Defaults to blocked", async () => {
    const res = await request(app).get("/api/features/unknown");
    expect(res.statusCode).toBe(403);
  });
  
  test("6. Middleware - Handles missing User ID gracefully", async () => {
    // Should still block 'beta' if no user ID provided
    const res = await request(app).get("/api/features/beta");
    expect(res.statusCode).toBe(403);
  });
});