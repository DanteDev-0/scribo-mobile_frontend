// Visual Studio launchSettings.json içindeki "http" profilinin portunu yaz
const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://scribo.objectika.com/api"
).replace(/\/+$/, "");

const APP_KEY = process.env.EXPO_PUBLIC_APP_KEY || "";

const DEFAULT_TIMEOUT_MS = 10000;
const UPLOAD_TIMEOUT_MS = 300000; // 5 dk (uzun ders kayıtları için)

function withAppKey(extraHeaders = {}) {
  return {
    "X-App-Key": APP_KEY,
    ...extraHeaders,
  };
}

async function fetchWithTimeout(
  url,
  options = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
) {
  const controller = timeoutMs > 0 ? new AbortController() : null;
  const timer =
    timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    return await fetch(url, {
      ...options,
      ...(controller ? { signal: controller.signal } : {}),
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function getLecturesByCourse(
  courseName = "",
  date = null,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const params = new URLSearchParams();

  if (courseName && courseName.trim()) {
    params.append("courseName", courseName.trim());
  }
  if (date) {
    params.append("date", date);
  }

  const query = params.toString();
  const url = query ? `${BASE_URL}/Lecture?${query}` : `${BASE_URL}/Lecture`;
  console.log("GET isteği atılıyor:", url);

  const response = await fetchWithTimeout(
    url,
    {
      method: "GET",
      headers: withAppKey(),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return await response.json();
}

export function createLectureRecord({
  courseName,
  subject,
  audioUri,
  durationSeconds,
}) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();

    formData.append("CourseName", courseName.trim());
    formData.append("Subject", subject.trim());
    if (durationSeconds != null) {
      formData.append("DurationSeconds", String(durationSeconds));
    }
    formData.append("AudioFile", {
      uri: audioUri,
      name: `lecture_${Date.now()}.m4a`,
      type: "audio/m4a",
    });

    const url = `${BASE_URL}/Lecture`;
    console.log("POST (XHR) isteği atılıyor:", url);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    // Content-Type bilerek yazılmıyor; Android boundary'yi otomatik ekler
    const headers = withAppKey({ Accept: "application/json" });
    Object.entries(headers).forEach(([key, value]) => {
      if (value) xhr.setRequestHeader(key, value);
    });

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve(xhr.responseText);
        }
      } else {
        reject(new Error(`HTTP ${xhr.status}: ${xhr.responseText}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Sunucuya bağlanılamadı (XHR Network Error)."));
    };

    xhr.ontimeout = () => {
      reject(new Error("İstek zaman aşımına uğradı."));
    };

    xhr.send(formData);
  });
}

export async function getCourseSummaries({
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const url = `${BASE_URL}/Lecture/courses`;
  console.log("GET isteği atılıyor:", url);

  const response = await fetchWithTimeout(
    url,
    {
      method: "GET",
      headers: withAppKey(),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return await response.json();
}

export async function softDeleteLecture(
  id,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const url = `${BASE_URL}/Lecture/${id}/soft-delete`;
  console.log("DELETE isteği atılıyor:", url);

  const response = await fetchWithTimeout(
    url,
    {
      method: "DELETE",
      headers: withAppKey(),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return true;
}

export async function retryLectureProcessing(
  id,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  const url = `${BASE_URL}/Lecture/${id}/retry`;
  console.log("POST retry isteği atılıyor:", url);

  const response = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: withAppKey(),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return true;
}

export async function checkDuplicateLecture(
  courseName,
  subject,
  { timeoutMs = 2500 } = {},
) {
  const params = new URLSearchParams({
    courseName: courseName.trim(),
    subject: subject.trim(),
  });

  const response = await fetchWithTimeout(
    `${BASE_URL}/Lecture/check-duplicate?${params.toString()}`,
    {
      method: "GET",
      headers: withAppKey(),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return Boolean(data?.exists);
}
