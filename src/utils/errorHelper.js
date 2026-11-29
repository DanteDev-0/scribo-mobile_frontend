export function getUserFriendlyError(error) {
  // Geliştirici için gerçek teknik detayı sadece terminalde tut
  if (__DEV__) {
    console.warn("[API Error Detail]:", error?.message || error);
  }

  const raw = String(error?.message || error || "").toLowerCase();

  if (
    raw.includes("timeout") ||
    raw.includes("timed out") ||
    raw.includes("aborted") ||
    raw.includes("zaman aşım")
  ) {
    return "İstek zaman aşımına uğradı. Lütfen tekrar deneyin.";
  }

  if (raw.includes("timeout") || raw.includes("aborted")) {
    return "İstek zaman aşımına uğradı. Lütfen tekrar deneyin.";
  }

  if (raw.includes("413")) {
    return "Ses dosyası boyutu çok büyük.";
  }

  if (raw.includes("500") || raw.includes("502") || raw.includes("503")) {
    return "Sunucuda geçici bir sorun oluştu. Birazdan tekrar deneyin.";
  }

  return "Bir hata oluştu. Lütfen tekrar deneyin.";
}
