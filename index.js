const path = require("path");
const express = require("express");
const rateLimit = require("express-rate-limit");
const registerFonnteWebhook = require("./src/routes/fonnteWebhook");
const { port } = require("./src/config/config.js");
const {
  getEntries,
  deleteEntry,
  clearHistory,
} = require("./src/services/historyStore");

const app = express();

app.use(express.json());

// Trust proxy (required for rate limiting behind proxies like ngrok/Heroku)
app.set("trust proxy", 1);

// Rate limiting for webhook endpoint
const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Limit each IP to 30 requests per minute
  message: { status: "rate_limit_exceeded", message: "Too many requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for API endpoints
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // Limit each IP to 60 requests per minute
  message: { status: "rate_limit_exceeded", message: "Too many requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to webhook
app.use("/fonnte-webhook", webhookLimiter);

// Apply rate limiting to API routes
app.use("/api", apiLimiter);

const publicDirectory = path.join(__dirname, "public");
app.use(express.static(publicDirectory));

app.get("/api/history", (_req, res) => {
  res.json({ entries: getEntries() });
});

app.delete("/api/history/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ status: "invalid_id" });
  }

  const deleted = deleteEntry(id);

  if (!deleted) {
    return res.status(404).json({ status: "not_found" });
  }

  res.json({ status: "deleted" });
});

app.delete("/api/history", (_req, res) => {
  clearHistory();
  res.json({ status: "cleared" });
});

registerFonnteWebhook(app);

app.get("/", (_req, res) => {
  res.sendFile(path.join(publicDirectory, "index.html"));
});

app.listen(port, () => {
  console.log(`WA Gemini bot listening on http://localhost:${port}`);
});
