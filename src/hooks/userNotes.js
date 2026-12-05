import { useState, useCallback, useRef } from "react";
import { Keyboard } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { getLecturesByCourse, getCourseSummaries } from "../api/lectureApi";
import { useUploads } from "../context/UploadContext";
import { getUserFriendlyError } from "../utils/errorHelper";
import { normalizeText } from "../utils/format";

export default function useNotes() {
  const { jobs, completedVersion, retryJob, dismissJob } = useUploads();
  const [courses, setCourses] = useState([]);
  const [courseCounts, setCourseCounts] = useState({});
  const [lectures, setLectures] = useState([]);
  const [inputText, setInputText] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const activeFilterRef = useRef("");

  const fetchLectures = useCallback(async (courseName) => {
    const query = (courseName || "").trim();
    if (!query) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getLecturesByCourse(query);
      setLectures(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getUserFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Açılışta, sekme dönüşünde, yeni kayıt bittiğinde ve pull-to-refresh'te çalışır
  const loadAll = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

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
      setCourseCounts(counts);

      // Veritabanında hiç kayıt yoksa boş istek atmadan çık
      if (courseList.length === 0) {
        activeFilterRef.current = "";
        setActiveFilter("");
        setInputText("");
        setLectures([]);
        return;
      }

      // Önceden seçili ders hâlâ varsa onu koru, yoksa ilk dersi seç
      const current = activeFilterRef.current;
      const matchedCurrent = current
        ? courseList.find((c) => normalizeText(c) === normalizeText(current))
        : null;
      const targetCourse = matchedCurrent ?? courseList[0];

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
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll(false);
    }, [loadAll, completedVersion]),
  );

  const handleSearch = () => {
    Keyboard.dismiss();
    const trimmed = inputText.trim();
    if (!trimmed) return;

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

  return {
    courses,
    jobs,
    filteredLectures: lectures,
    courseCounts,
    inputText,
    setInputText,
    activeFilter,
    loading,
    refreshing,
    error,
    refresh: () => loadAll(true),
    handleSearch,
    handleClearSearch,
    handleChipPress,
    retryJob,
    dismissJob,
  };
}
