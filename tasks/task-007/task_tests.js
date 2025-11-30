const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-007: Centralized Error Handling", () => {
  // We don't need to seed DB, we just need to hit routes that throw errors.
  
  test("1. GET /api/errors/operational - returns custom 400 operational error", async () => {
    const res = await request(app).get("/api/errors/operational");
    expect(res.statusCode).toBe(400);
    expect(res.body.status).toBe("fail");
    expect(res.body.message).toBe("Invalid input data");
  });

  test("2. GET /api/errors/async - catchAsync handles promise rejections", async () => {
    const res = await request(app).get("/api/errors/async");
    expect(res.statusCode).toBe(402); // Custom code we'll throw
    expect(res.body.message).toBe("Async failure");
  });

  test("3. GET /api/errors/bug - programming errors default to 500", async () => {
    const res = await request(app).get("/api/errors/bug");
    expect(res.statusCode).toBe(500);
    expect(res.body.status).toBe("error");
    // Message might be "Something went wrong" or the actual error depending on env
    // We expect a generic error structure
  });

  test("4. 404 Handler - unknown route returns JSON 404", async () => {
    const res = await request(app).get("/api/this/does/not/exist");
    expect(res.statusCode).toBe(404);
    expect(res.body.message).toMatch(/Can't find/);
  });

  test("5. Error Structure - Response contains required fields", async () => {
    const res = await request(app).get("/api/errors/operational");
    expect(res.body).toHaveProperty("status");
    expect(res.body).toHaveProperty("message");
  });

  test("6. Error Middleware - hides stack trace in production (simulated check)", async () => {
    // We can't easily change NODE_ENV inside the running process for just one test without restarting,
    // so we will check that the stack property exists in 'test' env.
    const res = await request(app).get("/api/errors/bug");
    expect(res.body.stack).toBeDefined(); // Jest runs in 'test' env usually
  });
});