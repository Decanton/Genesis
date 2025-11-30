const request = require("supertest");
const { app, db } = require("../../src/backend/app");

describe("Task-010: Tag Statistics", () => {
  beforeEach(() => {
    db.reset();
  });

  test("1. GET /stats - Returns empty stats for empty DB", async () => {
    const res = await request(app).get("/api/tags/stats");
    expect(res.statusCode).toBe(200);
    expect(res.body.totalTags).toBe(0);
    expect(res.body.stats).toEqual([]);
  });

  test("2. GET /stats - Counts single tag occurrence", async () => {
    db.tasks.push({ id: "1", tags: ["bug"] });
    const res = await request(app).get("/api/tags/stats");
    expect(res.body.stats[0]).toEqual({ tag: "bug", count: 1 });
  });

  test("3. GET /stats - Aggregates counts across multiple tasks", async () => {
    db.tasks.push(
      { id: "1", tags: ["bug", "ui"] },
      { id: "2", tags: ["bug", "backend"] }
    );
    const res = await request(app).get("/api/tags/stats");
    
    // 'bug' appears twice
    const bugStat = res.body.stats.find(s => s.tag === "bug");
    expect(bugStat.count).toBe(2);
    
    // 'ui' appears once
    const uiStat = res.body.stats.find(s => s.tag === "ui");
    expect(uiStat.count).toBe(1);
  });

  test("4. GET /stats - Sorts by frequency descending", async () => {
    db.tasks.push(
      { id: "1", tags: ["common"] },
      { id: "2", tags: ["common", "rare"] },
      { id: "3", tags: ["common", "rare", "legendary"] }
    );
    // common=3, rare=2, legendary=1
    const res = await request(app).get("/api/tags/stats");
    expect(res.body.stats[0].tag).toBe("common");
    expect(res.body.stats[1].tag).toBe("rare");
    expect(res.body.stats[2].tag).toBe("legendary");
  });

  test("5. GET /stats - Sorts alphabetically when counts are tied", async () => {
    db.tasks.push(
      { id: "1", tags: ["beta"] },
      { id: "2", tags: ["alpha"] }
    );
    // Both count=1. 'alpha' comes before 'beta'.
    const res = await request(app).get("/api/tags/stats");
    expect(res.body.stats[0].tag).toBe("alpha");
    expect(res.body.stats[1].tag).toBe("beta");
  });

  test("6. GET /stats - Ignores tasks with missing/empty tags", async () => {
    db.tasks.push(
      { id: "1", tags: ["valid"] },
      { id: "2" }, // No tags field
      { id: "3", tags: [] } // Empty tags
    );
    const res = await request(app).get("/api/tags/stats");
    expect(res.body.totalTags).toBe(1);
    expect(res.body.stats.length).toBe(1);
  });
});