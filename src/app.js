const express = require("express");
const path = require("path");
const client = require("prom-client");
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const requests = new client.Counter({
  name: "http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status"],
});

const duration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Request duration in seconds",
  labelNames: ["method", "route", "status"],
});

app.use((req, res, next) => {
  const end = duration.startTimer();
  res.on("finish", () => {
    const labels = {
      method: req.method,
      route: req.route ? req.route.path : "unmatched",
      status: res.statusCode,
    };
    requests.inc(labels);
    end(labels);
  });
  next();
});

const links = {};

function makeCode() {
  return Math.random().toString(36).slice(2, 8);
}

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.get("/version", (req, res) => res.json({ sha: process.env.GIT_SHA || "dev" }));

app.post("/shorten", (req, res) => {
  const url = req.body.url;
  if (!url || !/^https?:\/\//.test(url)) {
    return res.status(400).json({ error: "valid url required" });
  }
  const code = makeCode();
  links[code] = { url, clicks: 0 };
  res.status(201).json({ code, short: "/" + code });
});

app.get("/stats/:code", (req, res) => {
  const link = links[req.params.code];
  if (!link) return res.status(404).json({ error: "not found" });
  res.json(link);
});

app.get("/:code", (req, res) => {
  const link = links[req.params.code];
  if (!link) return res.status(404).json({ error: "not found" });
  link.clicks++;
  res.redirect(link.url);
});

module.exports = app;
// trigger deploy
