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

const PAGE_SIZE = 5;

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

  const fetchLectures = useCallback(async (courseName) => {
    const query = (courseName || "").trim();
    if (!query) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getLecturesByCourse(query);
      setLectures(Array.isArray(data) ? data : []);
      setCurrentPage(1);
    } catch (err) {
      setError(getUserFriendlyError(err));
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

        const courseList = validList.map((item) => item.courseName);
        const counts = Object.fromEntries(
          validList.map((item) => [item.courseName, item.count ?? 0]),
        );

        setCourses(courseList);
        const pendingJobCourses = jobsRef.current
          .map((j) => j?.courseName?.trim())
          .filter(Boolean);

        setCourses(courseList);
        saveCoursesToCache([...pendingJobCourses, ...courseList]).catch(
          () => {},
        );
        setCourseCounts(counts);

        if (courseList.length === 0) {
          activeFilterRef.current = "";
          setActiveFilter("");
          setInputText("");
          setLectures([]);
          setCurrentPage(1);
          return;
        }

        const current = activeFilterRef.current;
        const matchedCurrent = current
          ? courseList.find((c) => normalizeText(c) === normalizeText(current))
          : null;
        const targetCourse = matchedCurrent ?? courseList[0];

        if (normalizeText(targetCourse) !== normalizeText(current)) {
          setCurrentPage(1);
        }

        activeFilterRef.current = targetCourse;
        setActiveFilter(targetCourse);
        setInputText(targetCourse);

        const data = await getLecturesByCourse(targetCourse);
        setLectures(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(getUserFriendlyError(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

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
        setLectures((prev) => prev.filter((item) => item.id !== id));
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

  const totalPages = Math.max(1, Math.ceil(lectures.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedLectures = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return lectures.slice(start, start + PAGE_SIZE);
  }, [lectures, safePage]);

  return {
    courses,
    jobs,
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
