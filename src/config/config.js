const dotenv = require("dotenv");

dotenv.config();

const requiredVariables = ["GEMINI_API_KEY", "FONNTE_TOKEN"];

requiredVariables.forEach((key) => {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
});

module.exports = {
  port: Number(process.env.PORT) || 3000,
  geminiApiKey: process.env.GEMINI_API_KEY,
  fonnteToken: process.env.FONNTE_TOKEN,
  historyMaxEntries: Number(process.env.HISTORY_MAX_ENTRIES) || 100,
  webhookSecret: process.env.WEBHOOK_SECRET || null,
};
