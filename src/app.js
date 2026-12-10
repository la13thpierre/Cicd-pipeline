const express = require("express");
const app = express();
app.use(express.json());

const links = {};

function makeCode() {
  return Math.random().toString(36).slice(2, 8);
}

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
