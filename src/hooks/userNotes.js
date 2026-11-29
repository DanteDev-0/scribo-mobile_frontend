import { useState, useCallback, useMemo } from "react";
import { Keyboard } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { getLecturesByCourse } from "../api/lectureApi";
import { useUploads } from "../context/UploadContext";
import { getUserFriendlyError } from "../utils/errorHelper";
import { PRESET_COURSES } from "../constants/recording";
import { normalizeText } from "../utils/format";

export default function useNotes() {
  const { jobs, completedVersion, retryJob, dismissJob } = useUploads();
  const [lectures, setLectures] = useState([]);
  const [inputText, setInputText] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchLectures = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError(null);
      const data = await getLecturesByCourse("");
      setLectures(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getUserFriendlyError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Sekmeye geçişte ve arka planda yeni bir not tamamlandığında tek seferde yeniler
  useFocusEffect(
    useCallback(() => {
      fetchLectures(false);
    }, [fetchLectures, completedVersion]),
  );

  const handleSearch = () => {
    Keyboard.dismiss();
    setActiveFilter(inputText.trim());
  };

  const handleClearSearch = () => {
    Keyboard.dismiss();
    setInputText("");
    setActiveFilter("");
  };

  const handleChipPress = (course) => {
    Keyboard.dismiss();
    const isAlreadyActive =
      normalizeText(activeFilter) === normalizeText(course);
    const next = isAlreadyActive ? "" : course;

    setInputText(next);
    setActiveFilter(next);
  };

  const filteredLectures = useMemo(() => {
    const q = normalizeText(activeFilter);
    if (!q) return lectures;

    return lectures.filter(
      (item) =>
        normalizeText(item.courseName).includes(q) ||
        normalizeText(item.subject).includes(q),
    );
  }, [lectures, activeFilter]);

  const courseCounts = useMemo(() => {
    const counts = {};
    for (const course of PRESET_COURSES) {
      const key = normalizeText(course);
      counts[course] = lectures.filter((item) =>
        normalizeText(item.courseName).includes(key),
      ).length;
    }
    return counts;
  }, [lectures]);

  return {
    courses: PRESET_COURSES,
    jobs,
    filteredLectures,
    courseCounts,
    inputText,
    setInputText,
    activeFilter,
    loading,
    refreshing,
    error,
    retryJob,
    refresh: () => fetchLectures(true),
    handleSearch,
    handleClearSearch,
    handleChipPress,
    retryJob,
    dismissJob,
  };
}
