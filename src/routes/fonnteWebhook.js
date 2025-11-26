const axios = require("axios");
const { fonnteToken, webhookSecret } = require("../config/config");
const { addEntry } = require("../services/historyStore");
const { createReply } = require("../services/geminiClient");
const { formatGeminiReply } = require("../services/responseFormatter");

// Simple in-memory deduplication
const processedMessages = new Set();

function registerFonnteWebhook(app) {
  app.post("/fonnte-webhook", async (req, res) => {
    console.log("Incoming from Fonnte:", req.body);

    // Validate webhook secret if configured
    if (webhookSecret) {
      const providedSecret = req.headers["x-webhook-secret"] || req.query.secret;
      if (providedSecret !== webhookSecret) {
        console.warn("Unauthorized webhook attempt");
        return res.status(401).json({ status: "unauthorized" });
      }
    }

    const {
      sender,
      message,
      name,
      pushname,
      contact_name: contactName,
      url,
      timestamp,
    } = req.body || {};

    if (!sender || !message) {
      return res.status(200).json({ status: "ignored" });
    }

    // Deduplication key: sender + timestamp (or message content if timestamp is unreliable)
    const dedupKey = `${sender}-${timestamp || message}`;
    if (processedMessages.has(dedupKey)) {
      console.log("Duplicate message ignored:", dedupKey);
      return res.status(200).json({ status: "ignored_duplicate" });
    }

    processedMessages.add(dedupKey);
    // Clear old keys periodically (e.g., keep for 5 minutes)
    setTimeout(() => processedMessages.delete(dedupKey), 5 * 60 * 1000);

    // IMMEDIATE ACK to prevent Fonnte retries
    res.json({ status: "ok" });

    // Process in background
    (async () => {
      try {
        const rawReply = await createReply(message, url);
        const reply = formatGeminiReply(rawReply);

        if (!reply) {
          throw new Error("Empty reply from Gemini");
        }

        const form = new URLSearchParams();
        form.append("target", sender);
        form.append("message", reply);

        await axios.post("https://api.fonnte.com/send", form, {
          headers: {
            Authorization: fonnteToken,
            "Content-Type": "application/x-www-form-urlencoded",
          },
        });

        const resolvedName = name || pushname || contactName || null;
        addEntry({ sender, name: resolvedName, question: message, reply });

      } catch (err) {
        console.error("Fonnte webhook error:", err);
        if (err.response) {
          console.error("Error response data:", err.response.data);
        }
      }
    })();
  });
}

module.exports = registerFonnteWebhook;
