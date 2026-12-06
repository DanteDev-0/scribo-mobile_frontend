import AsyncStorage from "@react-native-async-storage/async-storage";
import { getCourseSummaries } from "../api/lectureApi";
import { normalizeText } from "./format";

const COURSES_CACHE_KEY = "@scribo_courses_cache";

export async function getCachedCourses() {
  const raw = await AsyncStorage.getItem(COURSES_CACHE_KEY);
  if (raw === null) return null; // Daha önce hiç çekilmemiş
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveCoursesToCache(courseList) {
  const unique = [];
  const seen = new Set();

  for (const name of courseList) {
    const trimmed = (name || "").trim();
    if (!trimmed) continue;
    const key = normalizeText(trimmed);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(trimmed);
    }
  }

  await AsyncStorage.setItem(COURSES_CACHE_KEY, JSON.stringify(unique));
  return unique;
}

// Cache varsa sunucuya gitmez; yoksa SADECE 1 KEZ API'den çeker
export async function loadCoursesOnce() {
  const cached = await getCachedCourses();
  if (cached !== null) {
    return cached;
  }

  const summaries = await getCourseSummaries();
  const names = Array.isArray(summaries)
    ? summaries.map((item) => item?.courseName).filter(Boolean)
    : [];

  return await saveCoursesToCache(names);
}

// Kullanıcı input'a yeni bir ders yazıp kayıt gönderdiğinde yerel listeye ekler
export async function addCourseToCache(courseName) {
  const trimmed = (courseName || "").trim();
  if (!trimmed) return await getCachedCourses();

  const current = (await getCachedCourses()) ?? [];
  const exists = current.some(
    (c) => normalizeText(c) === normalizeText(trimmed),
  );

  if (exists) return current;

  const updated = [trimmed, ...current];
  return await saveCoursesToCache(updated);
}
