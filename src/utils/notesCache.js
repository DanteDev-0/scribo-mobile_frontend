import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeText } from "./format";

const SUMMARIES_CACHE_KEY = "@scribo_notes_summaries_cache";
const LECTURES_CACHE_PREFIX = "@scribo_lectures_cache_";

const getLecturesKey = (courseName) =>
  `${LECTURES_CACHE_PREFIX}${encodeURIComponent(normalizeText(courseName))}`;

export async function saveSummariesCache(courses, counts) {
  try {
    await AsyncStorage.setItem(
      SUMMARIES_CACHE_KEY,
      JSON.stringify({ courses, counts }),
    );
  } catch {
    // Önbellek yazma hatası akışı bozmamalı
  }
}

export async function getCachedSummaries() {
  try {
    const raw = await AsyncStorage.getItem(SUMMARIES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.courses)) return null;

    return {
      courses: parsed.courses,
      counts:
        parsed.counts && typeof parsed.counts === "object" ? parsed.counts : {},
    };
  } catch {
    return null;
  }
}

export async function saveLecturesCache(courseName, lectures) {
  const trimmed = (courseName || "").trim();
  if (!trimmed || !Array.isArray(lectures)) return;

  try {
    await AsyncStorage.setItem(
      getLecturesKey(trimmed),
      JSON.stringify(lectures),
    );
  } catch {
    // Önbellek yazma hatası akışı bozmamalı
  }
}

export async function getCachedLectures(courseName) {
  const trimmed = (courseName || "").trim();
  if (!trimmed) return null;

  try {
    const raw = await AsyncStorage.getItem(getLecturesKey(trimmed));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
