function formatGeminiReply(rawText) {
  if (!rawText) {
    return "";
  }

  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/_(.*?)_/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .replace(/\*/g, "");

  const entries = [];
  let buffer = [];

  const pushBuffer = () => {
    if (!buffer.length) {
      return;
    }

    const text = buffer.join(" ").replace(/\s+/g, " ").trim();
    if (text) {
      entries.push({ type: "paragraph", value: text });
    }

    buffer = [];
  };

  normalized.split("\n").forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed) {
      pushBuffer();
      return;
    }

    if (/^[\wÀ-ÖØ-öø-ÿ\s]+:$/iu.test(trimmed)) {
      pushBuffer();
      const title = trimmed.replace(/:$/, "").trim();
      entries.push({ type: "heading", value: title });
      return;
    }

    if (/^\d+\.\s+/.test(trimmed) || /^[-•]/.test(trimmed)) {
      pushBuffer();
      const content = trimmed
        .replace(/^\d+\.\s+/, "")
        .replace(/^[-•]+\s*/, "")
        .trim();

      if (content) {
        entries.push({ type: "bullet", value: content });
      }
      return;
    }

    buffer.push(trimmed);
  });

  pushBuffer();

  const subjectMatch = entries.find((entry) => entry.type === "paragraph");
  const subject = subjectMatch ? extractSubject(subjectMatch.value) : null;
  const title = subject ? `Penjelasan ${subject}` : "Penjelasan Topik";

  const introParagraphs = [];
  const sections = [];
  let currentSection = null;

  entries.forEach((entry) => {
    if (entry.type === "paragraph" && !introParagraphs.length) {
      introParagraphs.push(entry.value);
      return;
    }

    if (entry.type === "heading") {
      currentSection = {
        title: entry.value,
        description: [],
        items: [],
      };
      sections.push(currentSection);
      return;
    }

    if (entry.type === "paragraph") {
      if (currentSection) {
        currentSection.description.push(entry.value);
      } else {
        currentSection = {
          title: "Informasi Tambahan",
          description: [entry.value],
          items: [],
        };
        sections.push(currentSection);
      }
      return;
    }

    if (entry.type === "bullet") {
      if (!currentSection) {
        currentSection = {
          title: "Poin Penting",
          description: [],
          items: [],
        };
        sections.push(currentSection);
      }

      currentSection.items.push(entry.value);
    }
  });

  const formatted = [];
  formatted.push(title);

  if (introParagraphs.length) {
    formatted.push(introParagraphs.join(" "));
  }

  sections.forEach((section, index) => {
    formatted.push(`${index + 1}. ${section.title}`);

    if (section.description.length) {
      formatted.push(section.description.join(" "));
    }

    section.items.forEach((item) => {
      formatted.push(`- ${item}`);
    });
  });

  return formatted.join("\n\n").trim();
}

function extractSubject(paragraph) {
  const match = paragraph.match(
    /^\s*([A-Za-zÀ-ÖØ-öø-ÿ\s]+?)\s+(?:adalah|ialah)\b/iu,
  );
  if (match) {
    return match[1].trim();
  }
  return null;
}

module.exports = { formatGeminiReply };
