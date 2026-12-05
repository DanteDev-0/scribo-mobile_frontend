import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { createLectureRecord } from "../api/lectureApi"; // lectureApi.js içindeki yükleme fonksiyonun
import { getUserFriendlyError } from "../utils/errorHelper";
import {
  saveAudioPermanently,
  audioFileExists,
  deletePermanentAudio,
} from "../utils/audioStorage";

const QUEUE_STORAGE_KEY = "@scribo_pending_upload_queue_v1";
const AUTO_RETRY_INTERVAL_MS = 20000; // Bekleyen iş varken 20 sn'de bir sunucuyu dener

const UploadContext = createContext(null);

function isRetryableError(err) {
  const raw = String(err?.message || err || "").toLowerCase();
  // İstemci kaynaklı kalıcı hataları (400, 413 vb.) sonsuza kadar tekrar deneme
  if (
    raw.includes("400") ||
    raw.includes("401") ||
    raw.includes("403") ||
    raw.includes("413") ||
    raw.includes("415") ||
    raw.includes("422")
  ) {
    return false;
  }
  return true;
}

export function UploadProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const [completedVersion, setCompletedVersion] = useState(0);

  const jobsRef = useRef([]);
  const isProcessingRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  const updateJobs = useCallback((updater) => {
    const nextJobs =
      typeof updater === "function" ? updater(jobsRef.current) : updater;
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(nextJobs)).catch(
      (e) => console.warn("Kuyruk kaydedilemedi:", e),
    );
  }, []);

  // Kuyruğu sırayla ve çakışmadan (tek seferde 1 kayıt) işler
  const processQueue = useCallback(
    async ({ includeFailed = true, targetJobId = null } = {}) => {
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;

      const attemptedIds = new Set();

      try {
        while (true) {
          const nextJob = jobsRef.current.find((job) => {
            if (attemptedIds.has(job.id)) return false;
            if (targetJobId) return job.id === targetJobId;
            if (job.status === "pending") return true;
            if (
              includeFailed &&
              job.status === "failed" &&
              job.retryable !== false
            ) {
              return true;
            }
            return false;
          });

          if (!nextJob) break;
          attemptedIds.add(nextJob.id);

          // 1. Ses dosyası hâlâ cihazda mı kontrol et
          const exists = await audioFileExists(nextJob.audioUri);
          if (!exists) {
            updateJobs((prev) =>
              prev.map((j) =>
                j.id === nextJob.id
                  ? {
                      ...j,
                      status: "failed",
                      retryable: false,
                      error: "Ses dosyası cihazda bulunamadı.",
                    }
                  : j,
              ),
            );
            continue;
          }

          // 2. Durumu "processing" yap
          updateJobs((prev) =>
            prev.map((j) =>
              j.id === nextJob.id
                ? { ...j, status: "processing", error: null }
                : j,
            ),
          );

          try {
            // 3. Backend'e gönder
            await createLectureRecord({
              courseName: nextJob.courseName,
              subject: nextJob.subject,
              audioUri: nextJob.audioUri,
              durationSeconds: nextJob.durationSeconds,
            });

            // 4. Başarılıysa kuyruktan ve telefon deposundan temizle
            updateJobs((prev) => prev.filter((j) => j.id !== nextJob.id));
            await deletePermanentAudio(nextJob.audioUri);
            setCompletedVersion((v) => v + 1);
          } catch (err) {
            const retryable = isRetryableError(err);
            const friendly = getUserFriendlyError(err);

            updateJobs((prev) =>
              prev.map((j) =>
                j.id === nextJob.id
                  ? {
                      ...j,
                      status: "failed",
                      retryable,
                      error: retryable
                        ? `${friendly} Bağlantı gelince otomatik gönderilecek.`
                        : friendly,
                    }
                  : j,
              ),
            );

            // Sunucuya ulaşılamıyorsa diğer kayıtları aynı saniye boşa deneme
            if (retryable) break;
          }

          if (targetJobId) break;
        }
      } finally {
        isProcessingRef.current = false;
      }
    },
    [updateJobs],
  );

  // 1. Uygulama açılınca diske kaydedilmiş kuyruğu geri yükle
  useEffect(() => {
    let mounted = true;

    async function hydrateQueue() {
      try {
        const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
        if (!raw || !mounted) return;

        const saved = JSON.parse(raw);
        if (!Array.isArray(saved) || saved.length === 0) return;

        // Uygulama tam gönderim sırasında kapandıysa "processing" kalanları tekrar sıraya al
        const recovered = saved.map((job) =>
          job.status === "processing" ? { ...job, status: "pending" } : job,
        );

        jobsRef.current = recovered;
        setJobs(recovered);
        await AsyncStorage.setItem(
          QUEUE_STORAGE_KEY,
          JSON.stringify(recovered),
        );

        processQueue({ includeFailed: true });
      } catch (err) {
        console.warn("Kuyruk geri yüklenemedi:", err);
      }
    }

    hydrateQueue();
    return () => {
      mounted = false;
    };
  }, [processQueue]);

  // 2. İnternet geri gelince otomatik dene
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        processQueue({ includeFailed: true });
      }
    });
    return () => unsubscribe();
  }, [processQueue]);

  // 3. Uygulama arka plandan öne gelince otomatik dene
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      const wasBackground = appStateRef.current.match(/inactive|background/);
      appStateRef.current = nextState;

      if (wasBackground && nextState === "active") {
        processQueue({ includeFailed: true });
      }
    });
    return () => sub.remove();
  }, [processQueue]);

  // 4. Bekleyen kayıt varsa ve uygulama açıksa 20 sn'de bir sunucuyu yokla
  useEffect(() => {
    const hasRetryable = jobs.some(
      (j) =>
        j.status === "pending" ||
        (j.status === "failed" && j.retryable !== false),
    );
    if (!hasRetryable) return;

    const timer = setInterval(() => {
      if (appStateRef.current === "active") {
        processQueue({ includeFailed: true });
      }
    }, AUTO_RETRY_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [jobs, processQueue]);

  const enqueueUpload = useCallback(
    async ({ courseName, subject, audioUri, durationSeconds }) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const permanentUri = await saveAudioPermanently(audioUri, id);

      const newJob = {
        id,
        courseName,
        subject,
        audioUri: permanentUri || audioUri,
        durationSeconds,
        createdAt: new Date().toISOString(),
        status: "pending",
        retryable: true,
        error: null,
      };

      updateJobs((prev) => [newJob, ...prev]);
      processQueue({ includeFailed: false, targetJobId: id });
    },
    [updateJobs, processQueue],
  );

  const retryJob = useCallback(
    (jobId) => {
      updateJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, status: "pending", retryable: true, error: null }
            : j,
        ),
      );
      processQueue({ includeFailed: true, targetJobId: jobId });
    },
    [updateJobs, processQueue],
  );

  const dismissJob = useCallback(
    async (jobId) => {
      const target = jobsRef.current.find((j) => j.id === jobId);
      updateJobs((prev) => prev.filter((j) => j.id !== jobId));
      if (target?.audioUri) {
        await deletePermanentAudio(target.audioUri);
      }
    },
    [updateJobs],
  );

  return (
    <UploadContext.Provider
      value={{
        jobs,
        completedVersion,
        enqueueUpload,
        retryJob,
        dismissJob,
      }}
    >
      {children}
    </UploadContext.Provider>
  );
}

export function useUploads() {
  const ctx = useContext(UploadContext);
  if (!ctx) {
    throw new Error("useUploads must be used within UploadProvider");
  }
  return ctx;
}
