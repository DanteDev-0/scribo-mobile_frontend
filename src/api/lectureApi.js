// Visual Studio launchSettings.json içindeki "http" profilinin portunu yaz
const BASE_URL = "http://10.0.2.2:5213/api";

const APP_KEY = process.env.EXPO_PUBLIC_APP_KEY || "";

function withAppKey(extraHeaders = {}) {
  return {
    "X-App-Key": APP_KEY,
    ...extraHeaders,
  };
}

export async function getLecturesByCourse(courseName = "", date = null) {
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

  const response = await fetch(url, {
    method: "GET",
    headers: withAppKey(),
  });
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
    xhr.timeout = 120000;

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

export async function getCourseSummaries() {
  const url = `${BASE_URL}/Lecture/courses`;
  console.log("GET isteği atılıyor:", url);

  const response = await fetch(url, {
    method: "GET",
    headers: withAppKey(),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return await response.json();
}

export async function softDeleteLecture(id) {
  const url = `${BASE_URL}/Lecture/${id}/soft-delete`;
  console.log("DELETE isteği atılıyor:", url);

  const response = await fetch(url, {
    method: "DELETE",
    headers: withAppKey(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return true;
}

export async function retryLectureProcessing(id) {
  const url = `${BASE_URL}/Lecture/${id}/retry`;
  console.log("POST retry isteği atılıyor:", url);

  const response = await fetch(url, {
    method: "POST",
    headers: withAppKey(),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  return true;
}
