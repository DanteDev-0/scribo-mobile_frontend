import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { AudioLines, RotateCcw, Trash2 } from "lucide-react-native";
import { formatNoteDate, formatDurationMinutes } from "../../utils/format";

export default function ProcessingJobCard({ job, onRetry, onDismiss }) {
  const status = String(job.status || "processing").toLowerCase();
  const isFailed = status === "failed";
  const isQueued = status === "queued" || status === "pending";
  const isUploading = status === "uploading";
  const durationText = formatDurationMinutes(job.durationSeconds);

  const hasProgress =
    !isFailed &&
    typeof job.progress === "number" &&
    !Number.isNaN(job.progress);
  const clampedProgress = hasProgress
    ? Math.max(4, Math.min(100, Math.round(job.progress)))
    : 0;

  const badgeLabel = isUploading
    ? "Yükleniyor"
    : isQueued
      ? "Sırada"
      : "İşleniyor";

  const descriptionText =
    job.progressMessage ||
    (isUploading
      ? "Ses dosyası sunucuya yükleniyor..."
      : isQueued
        ? "Ders notu işleme sırasına alındı, birazdan başlayacak..."
        : "Ses metne dönüştürülüyor ve özet hazırlanıyor...");

  return (
    <View
      className={`mb-3 rounded-2xl border overflow-hidden ${
        isFailed
          ? "bg-[#1A1214] border-[#4C1D24]"
          : "bg-[#151518] border-[#2D241C]"
      }`}
    >
      <View
        className={`h-[2px] w-full ${isFailed ? "bg-red-500" : "bg-[#F97316]"}`}
      />

      <View className="p-4">
        {/* Üst Meta Satırı + Durum Rozeti */}
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center flex-1 mr-2">
            <View
              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                isFailed ? "bg-red-400" : "bg-[#F97316]"
              }`}
            />
            <Text
              numberOfLines={1}
              className="text-[#F97316] text-[11px] font-bold uppercase tracking-wider"
            >
              {job.courseName}
            </Text>
            <Text className="text-gray-500 text-xs mx-1.5">•</Text>
            <Text className="text-gray-400 text-xs">
              {formatNoteDate(job.createdAt)}
            </Text>
            {durationText ? (
              <>
                <Text className="text-gray-500 text-xs mx-1.5">•</Text>
                <Text className="text-gray-300 text-xs font-medium">
                  {durationText}
                </Text>
              </>
            ) : null}
          </View>

          {isFailed ? (
            <View className="px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/30">
              <Text className="text-red-400 text-[11px] font-semibold">
                Hata
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2A1D12] border border-[#4A2E16]">
              <ActivityIndicator size={12} color="#F97316" />
              <Text className="text-[#F97316] text-[11px] font-semibold">
                {badgeLabel}
              </Text>
            </View>
          )}
        </View>

        {/* Başlık + Ses İkonu */}
        <View className="flex-row items-center justify-between">
          <Text
            numberOfLines={1}
            className="text-white text-base font-bold flex-1 mr-3"
          >
            {job.subject}
          </Text>
          {!isFailed && (
            <View className="w-8 h-8 rounded-lg bg-[#221A15] items-center justify-center">
              <AudioLines size={16} color="#F97316" />
            </View>
          )}
        </View>

        {/* Hata Durumu veya İlerleme Çubuğu */}
        {isFailed ? (
          <View className="mt-2.5">
            <Text numberOfLines={2} className="text-red-300 text-xs mb-2.5">
              {job.error || "Ders notu hazırlanırken bir hata oluştu."}
            </Text>
            <View className="flex-row items-center gap-2">
              {onRetry && job.retryable !== false && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => onRetry(job.id)}
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F97316]"
                >
                  <RotateCcw size={13} color="#161618" />
                  <Text className="text-[#161618] text-xs font-bold">
                    Tekrar Dene
                  </Text>
                </TouchableOpacity>
              )}

              {onDismiss && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => onDismiss(job)}
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#26181A] border border-red-500/30"
                >
                  <Trash2 size={13} color="#F87171" />
                  <Text className="text-red-400 text-xs font-semibold">
                    Sil
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          <View className="mt-2">
            <Text className="text-gray-400 text-xs leading-4">
              {descriptionText}
            </Text>

            {hasProgress && (
              <View className="mt-3">
                <View className="h-1.5 w-full rounded-full bg-[#26262C] overflow-hidden">
                  <View
                    style={{ width: `${clampedProgress}%` }}
                    className="h-full rounded-full bg-[#F97316]"
                  />
                </View>

                <View className="flex-row items-center justify-between mt-1.5">
                  <Text className="text-gray-500 text-[11px]">
                    Arka planda hazırlanıyor
                  </Text>
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className="text-[#F97316] text-[11px] font-semibold"
                  >
                    %{Math.round(job.progress)} Tamamlandı
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}
