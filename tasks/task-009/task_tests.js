const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-009: Recurring Tasks Logic", () => {
  beforeEach(() => {
    db.reset();
  });

  test("1. POST /preview - Daily recurrence generates consecutive dates", async () => {
    const res = await request(app).post("/api/tasks/preview-recurrence").send({
      startDate: "2023-11-01T00:00:00.000Z", // Wednesday
      frequency: "daily",
      count: 3,
      skipWeekends: false
    });
    
    expect(res.statusCode).toBe(200);
    expect(res.body.dates).toEqual([
      "2023-11-01T00:00:00.000Z",
      "2023-11-02T00:00:00.000Z",
      "2023-11-03T00:00:00.000Z"
    ]);
  });

  test("2. POST /preview - Weekly recurrence adds 7 days", async () => {
    const res = await request(app).post("/api/tasks/preview-recurrence").send({
      startDate: "2023-11-01T00:00:00.000Z",
      frequency: "weekly",
      count: 2
    });
    
    expect(res.body.dates).toEqual([
      "2023-11-01T00:00:00.000Z",
      "2023-11-08T00:00:00.000Z"
    ]);
  });

  test("3. POST /preview - Skips weekends (Friday -> Monday)", async () => {
    const res = await request(app).post("/api/tasks/preview-recurrence").send({
      startDate: "2023-11-03T00:00:00.000Z", // Friday
      frequency: "daily",
      count: 2,
      skipWeekends: true
    });
    
    expect(res.body.dates).toEqual([
      "2023-11-03T00:00:00.000Z", // Friday
      "2023-11-06T00:00:00.000Z"  // Monday (Sat/Sun skipped)
    ]);
  });

  test("4. POST /preview - Skips weekends when start date IS a weekend", async () => {
    const res = await request(app).post("/api/tasks/preview-recurrence").send({
      startDate: "2023-11-04T00:00:00.000Z", // Saturday
      frequency: "daily",
      count: 2,
      skipWeekends: true
    });
    
    // Should move start date to Monday, then Tuesday
    expect(res.body.dates[0]).toBe("2023-11-06T00:00:00.000Z"); // Monday
    expect(res.body.dates[1]).toBe("2023-11-07T00:00:00.000Z"); // Tuesday
  });

  test("5. POST /preview - Validates frequency", async () => {
    const res = await request(app).post("/api/tasks/preview-recurrence").send({
      startDate: "2023-01-01T00:00:00.000Z",
      frequency: "hourly", // Invalid
      count: 5
    });
    expect(res.statusCode).toBe(400);
  });

  test("6. POST /preview - Handles count of 0", async () => {
    const res = await request(app).post("/api/tasks/preview-recurrence").send({
      startDate: "2023-01-01T00:00:00.000Z",
      frequency: "daily",
      count: 0
    });
    expect(res.body.dates).toEqual([]);
  });
});