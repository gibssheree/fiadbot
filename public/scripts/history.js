const historyContainer = document.querySelector("#history");
const clearHistoryButton = document.querySelector("#clear-history");
const refreshHistoryButton = document.querySelector("#refresh-history");

async function fetchHistory() {
  try {
    const response = await fetch("/api/history");

    if (!response.ok) {
      throw new Error(`Gagal memuat histori (Status: ${response.status})`);
    }

    const { entries = [] } = await response.json();
    renderHistory(entries);
  } catch (error) {
    console.error("Error fetching history:", error);
    renderError(error.message);
  }
}

function renderHistory(entries) {
  if (!entries.length) {
    historyContainer.innerHTML =
      '<div class="empty-state">Belum ada histori chat. Kirim pesan melalui WhatsApp untuk memulai percakapan.</div>';
    return;
  }

  const total = entries.length;
  const cards = entries
    .map((entry, index) => createHistoryCard(entry, total - index))
    .join("");

  historyContainer.innerHTML = cards;
}

function createHistoryCard(entry, position) {
  return `
    <article class="history-card">
      <header class="history-card__header">
        <div class="history-card__identity">
          <span class="history-card__badge">#${position}</span>
          <div>
            <p class="history-card__name">${sanitize(formatContactName(entry))}</p>
            <p class="history-card__number">${sanitize(formatSender(entry.sender))}</p>
          </div>
        </div>
        <div class="history-card__actions">
          <p class="history-card__timestamp">${formatTimestamp(entry.timestamp)}</p>
          <button class="button button--subtle" data-delete-entry="${entry.id}" type="button">
            Hapus
          </button>
        </div>
      </header>
      <div class="history-card__body">
        <div class="history-card__section history-card__section--question">
          <p class="history-card__label">Pesan Pengguna</p>
          <p class="history-card__text">${formatMultiline(entry.question)}</p>
        </div>
        <div class="history-card__section history-card__section--reply">
          <p class="history-card__label">Jawaban Bot</p>
          <p class="history-card__reply">${formatMultiline(entry.reply)}</p>
        </div>
      </div>
    </article>
  `;
}

function renderError(message) {
  historyContainer.innerHTML = `<div class="error-state">Gagal memuat histori: ${sanitize(
    message,
  )}</div>`;
}

function formatSender(sender) {
  if (!sender) {
    return "Nomor tidak dikenal";
  }

  const clean = String(sender).trim();
  const withPlus = clean.startsWith("+") ? clean : `+${clean}`;

  return withPlus;
}

function formatContactName(entry) {
  const possibleName = entry?.name?.trim();

  if (possibleName) {
    return possibleName;
  }

  return "Nama belum tersedia";
}

function sanitize(value) {
  return (value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMultiline(value) {
  return sanitize(value).replace(/\n/g, "<br>");
}

function formatTimestamp(timestamp) {
  if (!timestamp) {
    return "Waktu tidak diketahui";
  }

  const date = new Date(timestamp);
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

clearHistoryButton?.addEventListener("click", async () => {
  if (!confirm("Yakin ingin menghapus seluruh histori?")) {
    return;
  }

  try {
    const response = await fetch("/api/history", { method: "DELETE" });

    if (!response.ok) {
      throw new Error(`Gagal menghapus histori (Status: ${response.status})`);
    }

    fetchHistory();
  } catch (error) {
    console.error("Error clearing history:", error);
    renderError(error.message);
  }
});

refreshHistoryButton?.addEventListener("click", () => {
  fetchHistory();
});

historyContainer?.addEventListener("click", async (event) => {
  const target = event.target;

  if (!(target instanceof HTMLElement)) {
    return;
  }

  const deleteButton = target.closest("[data-delete-entry]");
  if (!deleteButton) {
    return;
  }

  const entryId = Number(deleteButton.getAttribute("data-delete-entry"));
  if (!entryId || Number.isNaN(entryId)) {
    return;
  }

  if (!confirm("Hapus percakapan ini?")) {
    return;
  }

  try {
    const response = await fetch(`/api/history/${entryId}`, { method: "DELETE" });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.status === "not_found"
        ? "Percakapan tidak ditemukan"
        : `Gagal menghapus percakapan (Status: ${response.status})`);
    }

    fetchHistory();
  } catch (error) {
    console.error("Error deleting entry:", error);
    renderError(error.message);
  }
});

// Smart polling: Use longer interval to reduce server load
// Poll every 10 seconds instead of 5 seconds
const POLLING_INTERVAL = 10000; // 10 seconds

// Initial fetch
fetchHistory();

// Auto-refresh with configurable interval
let pollingInterval = setInterval(fetchHistory, POLLING_INTERVAL);

// Stop polling when page is hidden to save resources
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInterval(pollingInterval);
  } else {
    // Resume polling when page becomes visible again
    fetchHistory();
    pollingInterval = setInterval(fetchHistory, POLLING_INTERVAL);
  }
});
