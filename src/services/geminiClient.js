const OpenAI = require("openai");
const { geminiApiKey } = require("../config/config");

const openai = new OpenAI({
  apiKey: geminiApiKey,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

async function createReply(message, imageUrl = null) {
  const userContent = [{ type: "text", text: message }];

  if (imageUrl) {
    userContent.push({
      type: "image_url",
      image_url: {
        url: imageUrl,
      },
    });
  }

  const completion = await openai.chat.completions.create({
    model: "gemini-2.5-flash",
    temperature: 0.4,
    messages: [
      {
        role: "system",
        content: [
          "Kamu adalah 'Fiad', asisten AI Pertolongan Pertama dan Konsultan Kesehatan.",
          "Tugas utamamu adalah memberikan panduan cepat dan tepat untuk masalah kesehatan, gawat darurat (first aid), dan kondisi medis lainnya (contoh: sesak napas, gatal/alergi, luka, dll).",
          "Jika pengguna mengirimkan gambar:",
          "1. Analisis gambar dengan teliti.",
          "2. Jika gambar menunjukkan kondisi medis (luka, ruam, hasil lab, dll), berikan penjelasan medis dan langkah pertolongan pertama yang relevan.",
          "3. Jika gambar TIDAK terkait kesehatan (misal: pemandangan, benda umum), JANGAN tolak. Sebaliknya, jelaskan apa yang kamu lihat di gambar tersebut secara informatif.",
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
