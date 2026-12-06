export const normalizeText = (text = "") =>
  text
    .trim()
    .replace(/[İIı]/g, "i")
    .replace(/[Şş]/g, "s")
    .replace(/[Ğğ]/g, "g")
    .replace(/[Üü]/g, "u")
    .replace(/[Öö]/g, "o")
    .replace(/[Çç]/g, "c")
    .toLowerCase()
    .replace(/\s+/g, " ");

// Kayıt sayacı için: ms -> "00:12:45"
export function formatDuration(millis = 0) {
  const totalSeconds = Math.floor(millis / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
    2,
    "0",
  );
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

// Not kartları için: saniye -> "12 dk"
export function formatDurationMinutes(seconds) {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} dk`;
}

export function parseApiDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "number") return new Date(value);

  // .NET'in 7 basamaklı salisesini (ör. .1234567) Hermes için 3 basamağa indir
  const cleanIso = String(value)
    .trim()
    .replace(/(\.\d{3})\d+/, "$1");
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(cleanIso);

  return new Date(hasTimezone ? cleanIso : `${cleanIso}Z`);
}

export function formatNoteDate(isoString) {
  const date = parseApiDate(isoString);
  if (!date || isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    const time = date.toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `Bugün ${time}`;
  }

  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getCleanPreview(markdown = "") {
  if (typeof markdown !== "string" || !markdown) return "";

  return markdown
    .replace(/^#+\s.*$/gm, "")
    .replace(/[*_`>#-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeLectureStatus(status) {
  if (typeof status === "number") {
    return (
      ["queued", "processing", "completed", "failed"][status] || "completed"
    );
  }
  return String(status || "completed").toLowerCase();
}
