import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { Keyboard, AppState } from "react-native";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import {
  getLecturesByCourse,
  getCourseSummaries,
  softDeleteLecture,
  retryLectureProcessing,
} from "../api/lectureApi";
import { useUploads } from "../context/UploadContext";
import { getUserFriendlyError } from "../utils/errorHelper";
import { normalizeText, normalizeLectureStatus } from "../utils/format";
import { saveCoursesToCache } from "../utils/courseCache";
import {
  saveSummariesCache,
  getCachedSummaries,
  saveLecturesCache,
  getCachedLectures,
} from "../utils/notesCache";

const PAGE_SIZE = 5;
const OFFLINE_CACHE_NOTICE =
  "Sunucuya ulaşılamıyor. Kayıtlı son ders notları gösteriliyor.";

function mergeCoursesWithJobs(baseCourses, baseCounts, jobsList) {
  const map = new Map();

  for (const name of baseCourses || []) {
    const trimmed = (name || "").trim();
    if (!trimmed) continue;
    const key = normalizeText(trimmed);
    const count = baseCounts?.[name] ?? 0;

    if (!map.has(key)) {
      map.set(key, { name: trimmed, count });
    } else {
      map.get(key).count += count;
    }
  }

  const newFromJobs = [];
  const newFromJobsMap = new Map();

  for (const job of jobsList || []) {
    const trimmed = (job?.courseName || "").trim();
    if (!trimmed) continue;
    const key = normalizeText(trimmed);

    if (map.has(key)) {
      map.get(key).count += 1;
    } else if (newFromJobsMap.has(key)) {
      newFromJobsMap.get(key).count += 1;
    } else {
      const entry = { name: trimmed, count: 1 };
      newFromJobsMap.set(key, entry);
      newFromJobs.push(entry);
    }
  }

  // Yeni eklenen bekleyen dersler en solda görünsün
  const combined = [...newFromJobs, ...Array.from(map.values())];
  const mergedCourses = combined.map((c) => c.name);
  const mergedCounts = Object.fromEntries(
    combined.map((c) => [c.name, c.count]),
  );

  return { mergedCourses, mergedCounts };
}

function getLatestJobCourse(jobsList) {
  if (!Array.isArray(jobsList) || jobsList.length === 0) return null;

  const sorted = [...jobsList].sort((a, b) => {
    const timeA = new Date(a?.createdAt || 0).getTime() || 0;
    const timeB = new Date(b?.createdAt || 0).getTime() || 0;
    return timeB - timeA;
  });

  return sorted[0]?.courseName?.trim() || null;
}

export default function useNotes() {
  const { jobs, completedVersion, retryJob, dismissJob } = useUploads();
  const [courses, setCourses] = useState([]);
  const [courseCounts, setCourseCounts] = useState({});
  const [lectures, setLectures] = useState([]);
  const [inputText, setInputText] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const isFocused = useIsFocused();
  const [searchWarningVisible, setSearchWarningVisible] = useState(false);

  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  const activeFilterRef = useRef("");
  const serverSummariesRef = useRef({ courses: [], counts: {} });
  const knownServerCoursesRef = useRef(new Set());
  const hasLoadedServerOnceRef = useRef(false);
  const seenJobIdsRef = useRef(new Set());
  const pendingAutoSelectRef = useRef(null);

  const prefetchOtherCourses = useCallback(async (courseList, activeCourse) => {
    const activeKey = normalizeText(activeCourse);
    const others = courseList
      .filter((c) => normalizeText(c) !== activeKey)
      .slice(0, 10);

    await Promise.allSettled(
      others.map(async (course) => {
        const data = await getLecturesByCourse(course);
        if (Array.isArray(data)) {
          await saveLecturesCache(course, data);
        }
      }),
    );
  }, []);

  const fetchLectures = useCallback(async (courseName) => {
    const query = (courseName || "").trim();
    if (!query) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getLecturesByCourse(query);
      const list = Array.isArray(data) ? data : [];
      setLectures(list);
      setCurrentPage(1);
      saveLecturesCache(query, list);
    } catch (err) {
      const cached = await getCachedLectures(query);
      const hasJobForCourse = jobsRef.current.some(
        (j) => normalizeText(j?.courseName) === normalizeText(query),
      );

      setLectures(cached ?? []);
      setCurrentPage(1);

      if (cached !== null) {
        setError(OFFLINE_CACHE_NOTICE);
      } else if (hasJobForCourse) {
        setError(null);
      } else {
        setError(getUserFriendlyError(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAll = useCallback(
    async ({ isRefresh = false, silent = false } = {}) => {
      try {
        if (isRefresh) setRefreshing(true);
        else if (!silent) setLoading(true);

        setError(null);
        const summaries = await getCourseSummaries();
        const validList = Array.isArray(summaries)
          ? summaries.filter((item) => item?.courseName)
          : [];

        const serverCourses = validList.map((item) => item.courseName.trim());
        const serverCounts = Object.fromEntries(
          validList.map((item) => [item.courseName.trim(), item.count ?? 0]),
        );

        // Sunucuya yeni eklenen dersi tespit et (ilk açılış hariç)
        let newlyAddedServerCourse = null;
        if (hasLoadedServerOnceRef.current) {
          newlyAddedServerCourse =
            serverCourses.find(
              (c) => !knownServerCoursesRef.current.has(normalizeText(c)),
            ) || null;
        }
        knownServerCoursesRef.current = new Set(
          serverCourses.map((c) => normalizeText(c)),
        );
        hasLoadedServerOnceRef.current = true;

        serverSummariesRef.current = {
          courses: serverCourses,
          counts: serverCounts,
        };
        saveSummariesCache(serverCourses, serverCounts);

        const { mergedCourses, mergedCounts } = mergeCoursesWithJobs(
          serverCourses,
          serverCounts,
          jobsRef.current,
        );

        setCourses(mergedCourses);
        setCourseCounts(mergedCounts);
        saveCoursesToCache(mergedCourses).catch(() => {});

        if (mergedCourses.length === 0) {
          activeFilterRef.current = "";
          setActiveFilter("");
          setInputText("");
          setLectures([]);
          setCurrentPage(1);
          return;
        }

        const pendingTarget = pendingAutoSelectRef.current;
        const matchedPending = pendingTarget
          ? mergedCourses.find(
              (c) => normalizeText(c) === normalizeText(pendingTarget),
            )
          : null;
        if (matchedPending) {
          pendingAutoSelectRef.current = null;
        }

        const current = activeFilterRef.current;
        const matchedCurrent = current
          ? mergedCourses.find(
              (c) => normalizeText(c) === normalizeText(current),
            )
          : null;

        const targetCourse =
          matchedPending ??
          newlyAddedServerCourse ??
          matchedCurrent ??
          mergedCourses[0];

        if (normalizeText(targetCourse) !== normalizeText(current)) {
          setCurrentPage(1);
        }

        activeFilterRef.current = targetCourse;
        setActiveFilter(targetCourse);
        setInputText(targetCourse);

        const existsOnServer = serverCourses.some(
          (c) => normalizeText(c) === normalizeText(targetCourse),
        );

        if (existsOnServer) {
          const data = await getLecturesByCourse(targetCourse);
          const list = Array.isArray(data) ? data : [];
          setLectures(list);
          saveLecturesCache(targetCourse, list);
        } else {
          setLectures([]);
        }

        // Çevrimdışı okuma için diğer dersleri arka planda sessizce önbelleğe al
        if (!silent) {
          prefetchOtherCourses(serverCourses, targetCourse);
        }
      } catch (err) {
        const cached = await getCachedSummaries();
        const baseCourses =
          cached?.courses ?? serverSummariesRef.current.courses;
        const baseCounts = cached?.counts ?? serverSummariesRef.current.counts;

        serverSummariesRef.current = {
          courses: baseCourses,
          counts: baseCounts,
        };

        const { mergedCourses, mergedCounts } = mergeCoursesWithJobs(
          baseCourses,
          baseCounts,
          jobsRef.current,
        );

        setCourses(mergedCourses);
        setCourseCounts(mergedCounts);

        if (mergedCourses.length === 0) {
          setLectures([]);
          setError(getUserFriendlyError(err));
          return;
        }

        const pendingTarget = pendingAutoSelectRef.current;
        const matchedPending = pendingTarget
          ? mergedCourses.find(
              (c) => normalizeText(c) === normalizeText(pendingTarget),
            )
          : null;
        if (matchedPending) {
          pendingAutoSelectRef.current = null;
        }

        const current = activeFilterRef.current;
        const matchedCurrent = current
          ? mergedCourses.find(
              (c) => normalizeText(c) === normalizeText(current),
            )
          : null;

        const targetCourse =
          matchedPending ?? matchedCurrent ?? mergedCourses[0];

        if (normalizeText(targetCourse) !== normalizeText(current)) {
          setCurrentPage(1);
        }

        activeFilterRef.current = targetCourse;
        setActiveFilter(targetCourse);
        setInputText(targetCourse);

        const cachedLectures = await getCachedLectures(targetCourse);
        setLectures(cachedLectures ?? []);

        const hasCachedData =
          baseCourses.length > 0 ||
          (cachedLectures && cachedLectures.length > 0);
        setError(
          hasCachedData ? OFFLINE_CACHE_NOTICE : getUserFriendlyError(err),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [prefetchOtherCourses],
  );

  // Yeni bir çevrimdışı/bekleyen kayıt eklendiğinde chip listesini anında güncelle ve seçili yap
  useEffect(() => {
    const newJobs = jobs.filter((j) => !seenJobIdsRef.current.has(j.id));
    seenJobIdsRef.current = new Set(jobs.map((j) => j.id));

    const newestJobCourse = getLatestJobCourse(newJobs);
    if (newestJobCourse) {
      pendingAutoSelectRef.current = newestJobCourse;
    }

    const { courses: baseCourses, counts: baseCounts } =
      serverSummariesRef.current;
    const { mergedCourses, mergedCounts } = mergeCoursesWithJobs(
      baseCourses,
      baseCounts,
      jobs,
    );

    if (mergedCourses.length > 0 || baseCourses.length > 0) {
      setCourses(mergedCourses);
      setCourseCounts(mergedCounts);
    }

    if (newestJobCourse) {
      const matched =
        mergedCourses.find(
          (c) => normalizeText(c) === normalizeText(newestJobCourse),
        ) || newestJobCourse;

      activeFilterRef.current = matched;
      setActiveFilter(matched);
      setInputText(matched);
      setCurrentPage(1);

      const existsInBase = baseCourses.some(
        (c) => normalizeText(c) === normalizeText(matched),
      );
      if (existsInBase) {
        getCachedLectures(matched).then((cached) => {
          if (cached) setLectures(cached);
        });
      } else {
        setLectures([]);
      }
      return;
    }

    // Seçili ders sadece bekleyen bir kayıttan geliyorsa ve kullanıcı onu sildiyse ilk derse dön
    const current = activeFilterRef.current;
    if (
      current &&
      mergedCourses.length > 0 &&
      !mergedCourses.some((c) => normalizeText(c) === normalizeText(current))
    ) {
      const fallback = mergedCourses[0];
      activeFilterRef.current = fallback;
      setActiveFilter(fallback);
      setInputText(fallback);
      setCurrentPage(1);
      getCachedLectures(fallback).then((cached) => {
        setLectures(cached ?? []);
      });
    }
  }, [jobs]);

  useFocusEffect(
    useCallback(() => {
      loadAll({ isRefresh: false });
    }, [loadAll, completedVersion]),
  );

  const deleteLecture = useCallback(
    async (id) => {
      try {
        setError(null);
        await softDeleteLecture(id);
        setLectures((prev) => {
          const next = prev.filter((item) => item.id !== id);
          if (activeFilterRef.current) {
            saveLecturesCache(activeFilterRef.current, next);
          }
          return next;
        });
        await loadAll({ silent: true });
      } catch (err) {
        setError(getUserFriendlyError(err));
      }
    },
    [loadAll],
  );

  const retryLecture = useCallback(async (id) => {
    try {
      setError(null);
      setLectures((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "Queued",
                progress: 0,
                progressMessage: "Sırada bekliyor...",
                errorMessage: null,
              }
            : item,
        ),
      );
      await retryLectureProcessing(id);
    } catch (err) {
      setError(getUserFriendlyError(err));
    }
  }, []);

  const hasActiveProcessing = useMemo(
    () =>
      lectures.some((item) => {
        const st = normalizeLectureStatus(item.status);
        return st === "queued" || st === "processing";
      }),
    [lectures],
  );

  useEffect(() => {
    if (!isFocused || !hasActiveProcessing) return;

    const timer = setInterval(async () => {
      if (AppState.currentState !== "active") return;
      const currentCourse = activeFilterRef.current;
      if (!currentCourse) return;

      try {
        const data = await getLecturesByCourse(currentCourse);
        if (Array.isArray(data)) {
          setLectures(data);
          saveLecturesCache(currentCourse, data);
        }
      } catch {
        // Sessiz polling hata verirse ekranı bozma
      }
    }, 3500);

    return () => clearInterval(timer);
  }, [isFocused, hasActiveProcessing]);

  const handleSearch = () => {
    Keyboard.dismiss();
    const trimmed = inputText.trim();
    if (!trimmed) {
      setSearchWarningVisible(true);
      return;
    }

    activeFilterRef.current = trimmed;
    setActiveFilter(trimmed);
    fetchLectures(trimmed);
  };

  const handleClearSearch = () => {
    setInputText("");
  };

  const handleChipPress = (course) => {
    Keyboard.dismiss();
    if (
      !course ||
      normalizeText(activeFilterRef.current) === normalizeText(course)
    ) {
      return;
    }

    activeFilterRef.current = course;
    setInputText(course);
    setActiveFilter(course);
    fetchLectures(course);
  };

  // Bekleyen kayıt kartları sadece ait olduğu ders seçiliyken görünsün
  const visibleJobs = useMemo(() => {
    if (!activeFilter) return jobs;
    const activeKey = normalizeText(activeFilter);
    return jobs.filter(
      (job) => !job?.courseName || normalizeText(job.courseName) === activeKey,
    );
  }, [jobs, activeFilter]);

  const totalPages = Math.max(1, Math.ceil(lectures.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedLectures = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return lectures.slice(start, start + PAGE_SIZE);
  }, [lectures, safePage]);

  return {
    courses,
    jobs: visibleJobs,
    filteredLectures: lectures,
    paginatedLectures,
    currentPage: safePage,
    totalPages,
    setCurrentPage,
    courseCounts,
    inputText,
    setInputText,
    activeFilter,
    loading,
    refreshing,
    error,
    refresh: () => loadAll({ isRefresh: true }),
    handleSearch,
    handleClearSearch,
    handleChipPress,
    deleteLecture,
    retryJob,
    dismissJob,
    retryLecture,
    searchWarningVisible,
    closeSearchWarning: () => setSearchWarningVisible(false),
  };
}
