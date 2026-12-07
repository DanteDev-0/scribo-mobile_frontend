import { useState, useRef, useEffect, useCallback } from "react";
import { AppState, Linking } from "react-native";
import {
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  AudioModule,
} from "expo-audio";
import { useUploads } from "../context/UploadContext";
import { checkDuplicateLecture } from "../api/lectureApi";
import { getLecturesByCourse } from "../api/lectureApi";
import { QUALITY_PRESETS, MIN_RECORDING_SECONDS } from "../constants/recording";
import { normalizeText } from "../utils/format";
import { getCachedCourses } from "../utils/courseCache";
import { getCachedLectures, getCachedSummaries } from "../utils/notesCache";
import {
  startRecordingNotification,
  stopRecordingNotification,
  updateRecordingNotification,
  setRecordingNotificationActionHandler,
} from "../utils/recordingService";

const DUPLICATE_CHECK_TIMEOUT_MS = 2500;

export default function useLectureRecorder(navigation) {
  const [alertModal, setAlertModal] = useState(null);
  const [courseName, setCourseName] = useState("");
  const [subject, setSubject] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const [elapsedMillis, setElapsedMillis] = useState(0);
  const [selectedQuality, setSelectedQuality] = useState(QUALITY_PRESETS[1]);
  const [modalType, setModalType] = useState(null); // null | "confirm_stop" | "too_short"
  const [formErrors, setFormErrors] = useState({
    courseName: false,
    subject: false,
  });

  const closeAlertModal = () => setAlertModal(null);
  const accumulatedMsRef = useRef(0); // Duraklatmadan önce biriken süre (ms)
  const segmentStartRef = useRef(null); // Aktif kayıt parçasının başlangıç zamanı (ms)
  const checkingRef = useRef(false);

  const { jobs, enqueueUpload } = useUploads();

  const audioRecorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 24000,
    numberOfChannels: 1,
    bitRate: 32000,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(audioRecorder, 100);

  const isActiveSession = recorderState.isRecording || isPaused;
  const canStart =
    courseName.trim().length > 0 &&
    subject.trim().length > 0 &&
    !isCheckingDuplicate;

  const getCurrentElapsedMillis = useCallback(() => {
    const runningMs = segmentStartRef.current
      ? Date.now() - segmentStartRef.current
      : 0;
    return accumulatedMsRef.current + runningMs;
  }, []);

  const syncElapsedMillis = useCallback(() => {
    setElapsedMillis(getCurrentElapsedMillis());
  }, [getCurrentElapsedMillis]);

  const resetTimer = useCallback(() => {
    accumulatedMsRef.current = 0;
    segmentStartRef.current = null;
    setElapsedMillis(0);
  }, []);

  useEffect(() => {
    if (!recorderState.isRecording || isPaused) return;

    syncElapsedMillis();
    const timer = setInterval(syncElapsedMillis, 250);
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        syncElapsedMillis();
      }
    });

    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [recorderState.isRecording, isPaused, syncElapsedMillis]);

  const handleCourseChange = (text) => {
    setCourseName(text);
    if (formErrors.courseName && text.trim()) {
      setFormErrors((prev) => ({ ...prev, courseName: false }));
    }
  };

  const handleSubjectChange = (text) => {
    setSubject(text);
    if (formErrors.subject && text.trim()) {
      setFormErrors((prev) => ({ ...prev, subject: false }));
    }
  };

  // Mevcut ders adıyla eşleştir + aynı konu var mı kontrol et (kuyruk -> API -> cache)
  const resolveCourseAndCheckDuplicate = async (rawCourse, rawSubject) => {
    const targetCourseKey = normalizeText(rawCourse);
    const targetSubjectKey = normalizeText(rawSubject);

    const [cachedCourses, cachedSummaries] = await Promise.all([
      getCachedCourses().catch(() => null),
      getCachedSummaries().catch(() => null),
    ]);

    const knownCourses = [
      ...(Array.isArray(cachedSummaries?.courses)
        ? cachedSummaries.courses
        : []),
      ...(Array.isArray(cachedCourses) ? cachedCourses : []),
    ];

    const matchingCourseNames = [];
    const seenExact = new Set();

    for (const name of knownCourses) {
      const trimmed = (name || "").trim();
      if (!trimmed) continue;
      if (
        normalizeText(trimmed) === targetCourseKey &&
        !seenExact.has(trimmed)
      ) {
        seenExact.add(trimmed);
        matchingCourseNames.push(trimmed);
      }
    }

    // Daha önce kayıtlı bir dersle eşleşiyorsa aynı yazımı kullan
    const resolvedCourse = matchingCourseNames[0] || rawCourse;

    // 1) Telefondaki bekleyen kuyrukta aynı ders + konu var mı?
    const existsInQueue = jobs.some(
      (job) =>
        normalizeText(job?.courseName) === targetCourseKey &&
        normalizeText(job?.subject) === targetSubjectKey,
    );
    if (existsInQueue) {
      return { resolvedCourse, isDuplicate: true };
    }

    // 2) Backend'e kısa timeout ile sor (eski bölünmüş yazımlar varsa hepsine bak)
    const namesToQuery =
      matchingCourseNames.length > 0 ? matchingCourseNames : [resolvedCourse];

    try {
      const existsOnServer = await checkDuplicateLecture(
        resolvedCourse,
        rawSubject,
        { timeoutMs: DUPLICATE_CHECK_TIMEOUT_MS },
      );

      return { resolvedCourse, isDuplicate: existsOnServer };
    } catch {
      // 3) Sunucu kapalıysa veya zaman aşımı olduysa yerel önbelleğe düş
      const cachedResults = await Promise.all(
        namesToQuery.map((name) => getCachedLectures(name).catch(() => null)),
      );

      const existsInCache = cachedResults.some(
        (list) =>
          Array.isArray(list) &&
          list.some(
            (item) => normalizeText(item?.subject) === targetSubjectKey,
          ),
      );

      return { resolvedCourse, isDuplicate: existsInCache };
    }
  };

  const handleStartRecording = async () => {
    if (checkingRef.current) return;

    const trimmedCourse = courseName.trim();
    const trimmedSubject = subject.trim();
    const isCourseEmpty = !trimmedCourse;
    const isSubjectEmpty = !trimmedSubject;

    if (isCourseEmpty || isSubjectEmpty) {
      setFormErrors({
        courseName: isCourseEmpty,
        subject: isSubjectEmpty,
      });
      return;
    }

    setFormErrors({ courseName: false, subject: false });

    checkingRef.current = true;
    setIsCheckingDuplicate(true);

    let resolvedCourse = trimmedCourse;
    try {
      const checkResult = await resolveCourseAndCheckDuplicate(
        trimmedCourse,
        trimmedSubject,
      );
      resolvedCourse = checkResult.resolvedCourse;

      if (resolvedCourse !== trimmedCourse) {
        setCourseName(resolvedCourse);
      }

      if (checkResult.isDuplicate) {
        setAlertModal({
          variant: "warning",
          icon: "alert",
          title: "Aynı Konu Zaten Var",
          message: `"${resolvedCourse}" dersinde "${trimmedSubject}" adında bir kayıt zaten mevcut. Lütfen farklı bir konu adı girin.`,
          buttonText: "Tamam",
        });
        return;
      }
    } finally {
      checkingRef.current = false;
      setIsCheckingDuplicate(false);
    }

    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setAlertModal({
          variant: "warning",
          icon: "mic",
          title: "Mikrofon İzni Gerekli",
          message:
            "Ders kaydı alabilmek için mikrofon erişimine izin vermelisin. Cihaz ayarlarından Scribo için mikrofon iznini açabilirsin.",
          buttonText: "Vazgeç",
          actionText: "Ayarları Aç",
          onAction: () => {
            setAlertModal(null);
            Linking.openSettings();
          },
        });
        return;
      }
      await startRecordingNotification(resolvedCourse, trimmedSubject);

      await AudioModule.setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
        shouldPlayInBackground: true,
        allowsBackgroundRecording: true,
        interruptionMode: "doNotMix",
      });

      setIsPaused(false);

      await audioRecorder.prepareToRecordAsync({
        ...RecordingPresets.HIGH_QUALITY,
        sampleRate: selectedQuality.sampleRate,
        numberOfChannels: 1,
        bitRate: selectedQuality.bitRate,
        isMeteringEnabled: true,
      });

      audioRecorder.record();

      accumulatedMsRef.current = 0;
      segmentStartRef.current = Date.now();
      setElapsedMillis(0);
    } catch (err) {
      console.log("Kayıt başlatma hatası:", err);
      setAlertModal({
        variant: "danger",
        icon: "alert",
        title: "Kayıt Başlatılamadı",
        message:
          "Ses kaydı başlatılırken bir sorun oluştu. Lütfen tekrar dene.",
      });
    }
  };

  const handleTogglePause = () => {
    try {
      if (isPaused) {
        audioRecorder.record();
        segmentStartRef.current = Date.now();
        setIsPaused(false);
        updateRecordingNotification(
          courseName.trim(),
          subject.trim(),
          false,
          accumulatedMsRef.current,
        );
      } else {
        audioRecorder.pause();
        if (segmentStartRef.current) {
          accumulatedMsRef.current += Date.now() - segmentStartRef.current;
          segmentStartRef.current = null;
        }
        setElapsedMillis(accumulatedMsRef.current);
        setIsPaused(true);
        updateRecordingNotification(
          courseName.trim(),
          subject.trim(),
          true,
          accumulatedMsRef.current,
        );
      }
    } catch (err) {
      console.log("Duraklat/Devam hatası:", err);
    }
  };

  // Bildirim kartındaki Duraklat / Devam Et butonunu dinler
  const togglePauseRef = useRef(handleTogglePause);
  togglePauseRef.current = handleTogglePause;

  useEffect(() => {
    setRecordingNotificationActionHandler((actionId) => {
      if (actionId === "toggle_pause") {
        togglePauseRef.current();
      }
    });
    return () => setRecordingNotificationActionHandler(null);
  }, []);

  const handleCancel = async () => {
    try {
      if (recorderState.isRecording || isPaused) {
        await audioRecorder.stop();
      }
    } catch (err) {
      console.log("İptal hatası:", err);
    } finally {
      await stopRecordingNotification();
      resetTimer();
      setIsPaused(false);
    }
  };

  const executeStopAndUpload = async () => {
    try {
      const totalElapsedMs = getCurrentElapsedMillis();
      const nativeDurationMs = recorderState.durationMillis || 0;

      console.log(
        `[Scribo Test] Gerçek süre: ${Math.round(totalElapsedMs / 1000)}sn | Native süre: ${Math.round(nativeDurationMs / 1000)}sn`,
      );

      const durationSeconds = Math.max(1, Math.round(totalElapsedMs / 1000));

      await audioRecorder.stop();
      await stopRecordingNotification();
      resetTimer();
      setIsPaused(false);

      const uri = audioRecorder.uri || recorderState.url;

      if (!uri) {
        setAlertModal({
          variant: "danger",
          icon: "alert",
          title: "Dosya Oluşturulamadı",
          message: "Kaydedilen ses dosyasına ulaşılamadı.",
        });
        return;
      }

      const finalCourse = courseName.trim() || "Genel Ders";
      const finalSubject = subject.trim() || `${finalCourse} Dersi`;

      await enqueueUpload({
        courseName: finalCourse,
        subject: finalSubject,
        audioUri: uri,
        durationSeconds,
      });

      setSubject("");
      navigation.navigate("Notes");
    } catch (err) {
      console.log("Kayıt durdurma hatası:", err);
      setAlertModal({
        variant: "danger",
        icon: "alert",
        title: "Kayıt Sonlandırılamadı",
        message: "Kayıt durdurulurken bir hata oluştu.",
      });
    }
  };

  const handleStopAndUpload = () => {
    const currentSeconds = Math.floor(getCurrentElapsedMillis() / 1000);

    if (currentSeconds < MIN_RECORDING_SECONDS) {
      setModalType("too_short");
      return;
    }

    setModalType("confirm_stop");
  };

  const closeModal = () => setModalType(null);

  const confirmModalAction = () => {
    const current = modalType;
    setModalType(null);
    if (current === "too_short") {
      handleCancel();
    } else {
      executeStopAndUpload();
    }
  };

  return {
    courseName,
    subject,
    isPaused,
    isActiveSession,
    canStart,
    isCheckingDuplicate,
    selectedQuality,
    setSelectedQuality,
    formErrors,
    modalType,
    isRecording: recorderState.isRecording,
    durationMillis: elapsedMillis,
    metering: recorderState.metering,
    handleCourseChange,
    handleSubjectChange,
    handleStartRecording,
    handleTogglePause,
    handleStopAndUpload,
    handleCancel,
    closeModal,
    confirmModalAction,
    alertModal,
    closeAlertModal,
  };
}
