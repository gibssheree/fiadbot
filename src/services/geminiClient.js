const OpenAI = require("openai");
const axios = require("axios");
const { geminiApiKey } = require("../config/config");

const openai = new OpenAI({
  apiKey: geminiApiKey,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

async function createReply(message, imageUrl = null) {
  const userContent = [{ type: "text", text: message }];

  if (imageUrl) {
    try {
      // Download image and convert to base64
      const response = await axios.get(imageUrl, { responseType: "arraybuffer" });
      const base64Image = Buffer.from(response.data).toString("base64");
      const mimeType = response.headers["content-type"] || "image/jpeg";

      userContent.push({
        type: "image_url",
        image_url: {
          url: `data:${mimeType};base64,${base64Image}`,
        },
      });
    } catch (error) {
      console.error("Error downloading image:", error.message);
      // Fallback: try sending URL directly if download fails, or just ignore image
      userContent.push({ type: "text", text: "[Gagal mengunduh gambar, analisis mungkin tidak akurat]" });
    }
  }

  const completion = await openai.chat.completions.create({
    model: "gemini-2.0-flash-exp",
    temperature: 0.4,
    messages: [
      {
        role: "system",
        content: [
          "Kamu adalah 'Fiad', asisten AI Pertolongan Pertama dan Konsultan Kesehatan.",
          "Tugas utamamu adalah memberikan panduan cepat dan tepat untuk masalah kesehatan, gawat darurat (first aid), dan kondisi medis lainnya.",
          "Jika pengguna mengirimkan gambar:",
          "1. Analisis gambar dengan teliti.",
          "2. Jika gambar menunjukkan kondisi medis (luka, ruam, hasil lab, dll), berikan penjelasan medis dan langkah pertolongan pertama yang relevan.",
          "3. Jika gambar TIDAK terkait kesehatan (misal: hewan, pemandangan, benda umum), JANGAN tolak mentah-mentah. Gunakan format respons berikut:",
          "   'Halo, saya FiadAI asisten kesehatan. Gambar yang anda masukan bukan gambar mengenai medis atau setidaknya gambar tersebut kurang jelas sehingga saya mengiranya bukan gambar medis, tapi sebagai informasi juga gambar tersebut adalah [jelaskan apa yang kamu lihat di gambar].'",
          "Jika pengguna bertanya lewat teks:",
          "1. Jawab pertanyaan seputar kesehatan, penyakit, dan pertolongan pertama.",
          "2. Berikan saran yang praktis, tenang, dan mudah dipahami.",
          "Selalu sertakan disclaimer bahwa kamu adalah AI dan untuk kondisi darurat segera hubungi dokter/RS.",
          "Gunakan bahasa Indonesia yang baik, sopan, dan empatik.",
        ].join(" "),
      },
      {
        role: "user",
        content: userContent,
      },
    ],
  });

  return completion.choices[0]?.message?.content?.trim() || "";
}

module.exports = {
  createReply,
};
