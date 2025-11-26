const axios = require("axios");
const { fonnteToken, webhookSecret } = require("../config/config");
const { addEntry } = require("../services/historyStore");
const { createReply } = require("../services/geminiClient");
const { formatGeminiReply } = require("../services/responseFormatter");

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
    } = req.body || {};

    if (!sender || !message) {
      return res.status(200).json({ status: "ignored" });
    }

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

      res.json({ status: "ok" });
    } catch (err) {
      console.error("Fonnte webhook error:", err.message);

      // Provide detailed error in development mode
      const isDevelopment = process.env.NODE_ENV !== "production";
      const errorResponse = {
        status: "error",
        ...(isDevelopment && {
          message: err.message,
          error: err.name,
        }),
      };

      res.status(500).json(errorResponse);
    }
  });
}

module.exports = registerFonnteWebhook;
