const request = require("supertest");
const app = require("../src/app");

test("health returns ok", async () => {
  const res = await request(app).get("/health");
  expect(res.status).toBe(200);
  expect(res.body.status).toBe("ok");
});

test("shorten rejects a bad url", async () => {
  const res = await request(app).post("/shorten").send({ url: "nope" });
  expect(res.status).toBe(400);
});

test("shorten then redirect counts clicks", async () => {
  const made = await request(app).post("/shorten").send({ url: "https://example.com" });
  expect(made.status).toBe(201);
  const code = made.body.code;
  const hit = await request(app).get("/" + code);
  expect(hit.status).toBe(302);
  expect(hit.headers.location).toBe("https://example.com");
  const stats = await request(app).get("/stats/" + code);
  expect(stats.body.clicks).toBe(1);
});

test("unknown code gives 404", async () => {
  const res = await request(app).get("/zzzzzz");
  expect(res.status).toBe(404);
});
test("version returns a sha", async () => {
  const res = await request(app).get("/version");
  expect(res.status).toBe(200);
  expect(res.body.sha).toBeDefined();
});

test("GET /metrics exposes request counters", async () => {
  const request = require("supertest");
  const app = require("../src/app");
  await request(app).get("/health");
  const res = await request(app).get("/metrics");
  expect(res.status).toBe(200);
  expect(res.text).toContain("http_requests_total");
});

test("GET / serves the front page", async () => {
  const request = require("supertest");
  const app = require("../src/app");
  const res = await request(app).get("/");
  expect(res.status).toBe(200);
  expect(res.text).toContain("<html");
});
