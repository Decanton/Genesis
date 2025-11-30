const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-011: Notifications & Digest", () => {
  beforeEach(() => {
    db.reset();
  });

  test("1. POST /preferences - Saves valid preferences", async () => {
    const res = await request(app).post("/api/notifications/preferences").set("x-user-id", "u1").send({
      channels: ["email"],
      quietHours: { start: "22:00", end: "08:00" },
      digestMode: true
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.quietHours.start).toBe("22:00");
  });

  test("2. POST /preferences - Rejects invalid time format", async () => {
    const res = await request(app).post("/api/notifications/preferences").set("x-user-id", "u1").send({
      quietHours: { start: "25:00", end: "morning" } // Invalid
    });
    expect(res.statusCode).toBe(400);
  });

  test("3. POST /preview-digest - Groups events when digestMode is true", async () => {
    // 1. Set Prefs
    await request(app).post("/api/notifications/preferences").set("x-user-id", "u1").send({
      digestMode: true,
      channels: ["email"]
    });

    // 2. Send Raw Events
    const events = [
      { type: "comment", text: "Nice!" },
      { type: "comment", text: "Great work" },
      { type: "like", text: "User liked post" }
    ];

    const res = await request(app).post("/api/notifications/preview-digest").set("x-user-id", "u1").send({ events });
    
    // Expect grouped result
    expect(res.body.summary).toContain("2 new comment notifications");
    expect(res.body.summary).toContain("1 new like notifications");
  });

  test("4. POST /preview-digest - Respects Quiet Hours", async () => {
    // 1. Set Quiet Hours (09:00 to 17:00) - Day sleeper?
    await request(app).post("/api/notifications/preferences").set("x-user-id", "u2").send({
      quietHours: { start: "09:00", end: "17:00" }
    });

    // 2. Send event at 12:00 (During quiet hours)
    const res = await request(app).post("/api/notifications/preview-digest").set("x-user-id", "u2").send({
      events: [{ type: "alert", timestamp: "2023-01-01T12:00:00Z" }]
    });

    expect(res.body.deliveryStatus).toBe("queued");
  });

  test("5. POST /preview-digest - Delivers immediately outside Quiet Hours", async () => {
    await request(app).post("/api/notifications/preferences").set("x-user-id", "u3").send({
      quietHours: { start: "09:00", end: "17:00" }
    });

    // Event at 20:00 (Outside quiet hours)
    const res = await request(app).post("/api/notifications/preview-digest").set("x-user-id", "u3").send({
      events: [{ type: "alert", timestamp: "2023-01-01T20:00:00Z" }]
    });

    expect(res.body.deliveryStatus).toBe("immediate");
  });

  test("6. Defaults - Handles missing preferences gracefully", async () => {
    // No prefs set for u4
    const res = await request(app).post("/api/notifications/preview-digest").set("x-user-id", "u4").send({
      events: [{ type: "info" }]
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.deliveryStatus).toBe("immediate"); // Default
  });
});