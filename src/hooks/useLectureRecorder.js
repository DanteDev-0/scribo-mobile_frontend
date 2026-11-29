import { useState, useRef, useEffect, useCallback } from "react";
import { Alert, AppState } from "react-native";
import {
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  AudioModule,
} from "expo-audio";
import { useUploads } from "../context/UploadContext";
import { QUALITY_PRESETS, MIN_RECORDING_SECONDS } from "../constants/recording";
import {
  startRecordingNotification,
  stopRecordingNotification,
} from "../utils/recordingService";

export default function useLectureRecorder(navigation) {
  const [courseName, setCourseName] = useState("Mitoloji");
  const [subject, setSubject] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedMillis, setElapsedMillis] = useState(0);
  const [selectedQuality, setSelectedQuality] = useState(QUALITY_PRESETS[1]);
  const [modalType, setModalType] = useState(null); // null | "confirm_stop" | "too_short"
  const [formErrors, setFormErrors] = useState({
    courseName: false,
    subject: false,
  });

  const accumulatedMsRef = useRef(0); // Duraklatmadan önce biriken süre (ms)
  const segmentStartRef = useRef(null); // Aktif kayıt parçasının başlangıç zamanı (ms)

  const { enqueueUpload } = useUploads();

  const audioRecorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 24000,
    numberOfChannels: 1,
    bitRate: 32000,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(audioRecorder, 100);

  const isActiveSession = recorderState.isRecording || isPaused;
  const canStart = courseName.trim().length > 0 && subject.trim().length > 0;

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

  const handleStartRecording = async () => {
    const isCourseEmpty = !courseName.trim();
    const isSubjectEmpty = !subject.trim();

    if (isCourseEmpty || isSubjectEmpty) {
      setFormErrors({
        courseName: isCourseEmpty,
        subject: isSubjectEmpty,
      });
      return;
    }

    setFormErrors({ courseName: false, subject: false });

    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Mikrofon İzni Gerekli",
          "Ders kaydı alabilmek için mikrofon izni vermelisiniz.",
        );
        return;
      }

      await AudioModule.setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
        shouldPlayInBackground: true,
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

      await startRecordingNotification(courseName.trim(), subject.trim());
      audioRecorder.record();

      accumulatedMsRef.current = 0;
      segmentStartRef.current = Date.now();
      setElapsedMillis(0);
    } catch (err) {
      console.log("Kayıt başlatma hatası:", err);
      Alert.alert("Hata", "Ses kaydı başlatılamadı.");
    }
  };

  const handleTogglePause = () => {
    try {
      if (isPaused) {
        audioRecorder.record();
        segmentStartRef.current = Date.now();
        setIsPaused(false);
      } else {
        audioRecorder.pause();
        if (segmentStartRef.current) {
          accumulatedMsRef.current += Date.now() - segmentStartRef.current;
          segmentStartRef.current = null;
        }
        setElapsedMillis(accumulatedMsRef.current);
        setIsPaused(true);
      }
    } catch (err) {
      console.log("Duraklat/Devam hatası:", err);
    }
  };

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

      // Arka planda native kaydın gerçekten kesilip kesilmediğini doğrulamak için:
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
        Alert.alert("Hata", "Ses dosyası oluşturulamadı.");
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
      Alert.alert("Hata", "Kayıt sonlandırılamadı.");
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
  };
}
