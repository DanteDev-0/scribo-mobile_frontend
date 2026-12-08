import React, { useState, useCallback } from "react";
import { View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import useLectureRecorder from "../hooks/useLectureRecorder";
import CourseFormCard from "../components/record/CourseFormCard";
import WaveformVisualizer from "../components/record/WaveformVisualizer";
import QualitySelector from "../components/record/QualitySelector";
import RecordControls from "../components/record/RecordControls";
import ConfirmModal from "../components/ConfirmModal";
import { MIN_RECORDING_SECONDS } from "../constants/recording";
import { formatDuration } from "../utils/format";
import { loadCoursesOnce, addCourseToCache } from "../utils/courseCache";
import WarningModal from "../components/WarningModal";

export default function RecordScreen({ navigation }) {
  const rec = useLectureRecorder(navigation);
  const [courses, setCourses] = useState([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      loadCoursesOnce()
        .then((list) => {
          if (active && Array.isArray(list)) {
            setCourses(list);
          }
        })
        .catch(() => {
          // İlk açılışta sunucu kapalıysa ekranı bozma, elle ders yazmaya devam edebilsin
        });

      return () => {
        active = false;
      };
    }, []),
  );

  const handleConfirm = async () => {
    const courseToCache = rec.courseName.trim();
    const shouldCache = rec.modalType !== "too_short" && Boolean(courseToCache);

    if (shouldCache) {
      try {
        const updated = await addCourseToCache(courseToCache);
        if (Array.isArray(updated)) {
          setCourses(updated);
        }
      } catch {
        // Cache yazılamasa bile kaydı göndermeyi engelleme
      }
    }

    rec.confirmModalAction();
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0D0D0F]" edges={["top"]}>
      <ScrollView
        nestedScrollEnabled={true}
        className="flex-1 bg-[#0D0D0F]"
        contentContainerStyle={{
          flexGrow: 1,
          padding: 16,
          justifyContent: "space-between",
        }}
        keyboardShouldPersistTaps="handled"
      >
        <CourseFormCard
          courses={courses}
          courseName={rec.courseName}
          subject={rec.subject}
          formErrors={rec.formErrors}
          disabled={rec.isActiveSession}
          onChangeCourse={rec.handleCourseChange}
          onChangeSubject={rec.handleSubjectChange}
        />

        <View className="items-center my-6">
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="text-white text-5xl font-bold tracking-wider mb-6"
          >
            {formatDuration(rec.durationMillis)}
          </Text>

          <WaveformVisualizer
            isRecording={rec.isRecording}
            isPaused={rec.isPaused}
            metering={rec.metering}
          />

          <QualitySelector
            selectedQuality={rec.selectedQuality}
            disabled={rec.isActiveSession}
            onSelect={rec.setSelectedQuality}
          />
        </View>

        <RecordControls
          isActiveSession={rec.isActiveSession}
          isPaused={rec.isPaused}
          canStart={rec.canStart}
          onStart={rec.handleStartRecording}
          onTogglePause={rec.handleTogglePause}
          onStop={rec.handleStopAndUpload}
          onCancel={rec.handleCancel}
        />
      </ScrollView>

      <ConfirmModal
        visible={rec.modalType !== null}
        variant={rec.modalType === "too_short" ? "danger" : "primary"}
        title={
          rec.modalType === "too_short"
            ? "Kayıt Çok Kısa"
            : "Kaydı Bitir ve Özetle"
        }
        description={
          rec.modalType === "too_short"
            ? `Özet oluşturmak için kayıt en az ${MIN_RECORDING_SECONDS} saniye olmalı. Kayda devam edebilir veya bu denemeyi silebilirsin.`
            : `"${rec.courseName.trim() || "Genel Ders"}" kaydı sonlandırılıp arka planda özetleme kuyruğuna gönderilecek.`
        }
        liveBadge={formatDuration(rec.durationMillis)}
        cancelText="Kayda Devam Et"
        confirmText={
          rec.modalType === "too_short" ? "Kaydı Sil" : "Bitir ve Özetle"
        }
        onCancel={rec.closeModal}
        onConfirm={handleConfirm}
      />
      <WarningModal
        visible={rec.alertModal !== null}
        variant={rec.alertModal?.variant}
        icon={rec.alertModal?.icon}
        title={rec.alertModal?.title}
        message={rec.alertModal?.message}
        buttonText={rec.alertModal?.buttonText || "Tamam"}
        actionText={rec.alertModal?.actionText}
        onAction={rec.alertModal?.onAction}
        onClose={rec.closeAlertModal}
      />
    </SafeAreaView>
  );
}
