import React, { useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react-native";
import useNotes from "../hooks/userNotes";
import NotesSearchBar from "../components/notes/NotesSearchBar";
import CourseFilterBar from "../components/notes/CourseFilterBar";
import ProcessingJobCard from "../components/notes/ProcessingJobCard";
import LectureCard from "../components/notes/LectureCard";
import ConfirmModal from "../components/ConfirmModal";
import { normalizeLectureStatus } from "../utils/format";
import WarningModal from "../components/WarningModal";

export default function NotesScreen({ navigation }) {
  const notes = useNotes();
  const listRef = useRef(null);
  const [jobToDelete, setJobToDelete] = useState(null);
  const [lectureToDelete, setLectureToDelete] = useState(null);

  const handlePageChange = (nextPage) => {
    notes.setCurrentPage(nextPage);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const renderItem = ({ item }) => {
    const status = normalizeLectureStatus(item.status);

    if (status === "queued" || status === "processing" || status === "failed") {
      return (
        <ProcessingJobCard
          job={{
            id: item.id,
            courseName: item.courseName,
            subject: item.subject,
            createdAt: item.createdAt || item.recordDate,
            durationSeconds: item.durationSeconds,
            status,
            progress: item.progress ?? (status === "queued" ? 0 : 10),
            progressMessage: item.progressMessage,
            error:
              "Ders notu hazırlanırken bir hata oluştu. Tekrar deneyebilirsiniz.",
            retryable: true,
          }}
          onRetry={status === "failed" ? notes.retryLecture : undefined}
          onDismiss={
            status === "failed" ? () => setLectureToDelete(item) : undefined
          }
        />
      );
    }

    return (
      <LectureCard
        item={item}
        onPress={() => navigation.navigate("NoteDetail", { record: item })}
        onDelete={setLectureToDelete}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0D0D0F]" edges={["top"]}>
      <View className="flex-1 px-4 pt-3">
        {/* Başlık + Toplam Not Sayısı */}
        <View className="flex-row items-center gap-2.5 mb-3.5">
          <Text className="text-white text-2xl font-bold">Ders Notlarım</Text>
          <View className="px-2.5 py-0.5 rounded-full bg-[#1C1C20] border border-[#2A2A30]"></View>
        </View>

        <NotesSearchBar
          value={notes.inputText}
          onChangeText={notes.setInputText}
          onSearch={notes.handleSearch}
          onClear={notes.handleClearSearch}
        />

        <CourseFilterBar
          courses={notes.courses}
          activeFilter={notes.activeFilter}
          courseCounts={notes.courseCounts}
          onSelectCourse={notes.handleChipPress}
        />

        <FlatList
          ref={listRef}
          data={notes.paginatedLectures}
          keyExtractor={(item, idx) => String(item.id ?? idx)}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={notes.refreshing}
              onRefresh={notes.refresh}
              tintColor="#F97316"
            />
          }
          ListHeaderComponent={
            <>
              {notes.jobs.map((job) => (
                <ProcessingJobCard
                  key={job.id}
                  job={job}
                  onRetry={notes.retryJob}
                  onDismiss={setJobToDelete}
                />
              ))}

              {notes.error && (
                <View className="mb-3 p-3.5 rounded-xl bg-[#1F1215] border border-red-500/40 flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-red-400 font-semibold text-sm">
                      Bağlantı Hatası
                    </Text>
                    <Text className="text-red-300 text-xs mt-1">
                      {notes.error}
                    </Text>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={notes.refreshing}
                    onPress={notes.refresh}
                    className={`flex-row items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2B171B] border border-red-500/40 ${
                      notes.refreshing ? "opacity-50" : ""
                    }`}
                  >
                    <RefreshCw size={13} color="#FCA5A5" />
                    <Text className="text-red-200 text-xs font-semibold">
                      {notes.refreshing ? "Deneniyor..." : "Tekrar Dene"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          }
          ListFooterComponent={
            notes.totalPages > 1 ? (
              <View className="flex-row items-center justify-between pt-2 pb-4">
                <TouchableOpacity
                  activeOpacity={0.75}
                  disabled={notes.currentPage <= 1}
                  onPress={() => handlePageChange(notes.currentPage - 1)}
                  className={`flex-row items-center gap-1 px-3.5 py-2 rounded-xl border ${
                    notes.currentPage <= 1
                      ? "bg-[#111113] border-[#1E1E22] opacity-40"
                      : "bg-[#141416] border-[#26262C]"
                  }`}
                >
                  <ChevronLeft size={15} color="#E5E7EB" />
                  <Text className="text-gray-200 text-xs font-semibold">
                    Önceki
                  </Text>
                </TouchableOpacity>

                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="text-gray-400 text-xs font-medium"
                >
                  Sayfa {notes.currentPage} / {notes.totalPages}
                </Text>

                <TouchableOpacity
                  activeOpacity={0.75}
                  disabled={notes.currentPage >= notes.totalPages}
                  onPress={() => handlePageChange(notes.currentPage + 1)}
                  className={`flex-row items-center gap-1 px-3.5 py-2 rounded-xl border ${
                    notes.currentPage >= notes.totalPages
                      ? "bg-[#111113] border-[#1E1E22] opacity-40"
                      : "bg-[#141416] border-[#26262C]"
                  }`}
                >
                  <Text className="text-gray-200 text-xs font-semibold">
                    Sonraki
                  </Text>
                  <ChevronRight size={15} color="#E5E7EB" />
                </TouchableOpacity>
              </View>
            ) : null
          }
          ListEmptyComponent={
            notes.loading ? (
              <View className="flex-1 items-center justify-center py-16">
                <ActivityIndicator size="large" color="#F97316" />
              </View>
            ) : notes.jobs.length === 0 && !notes.error ? (
              <View className="flex-1 items-center justify-center py-16">
                <Text className="text-gray-500 text-sm">
                  {notes.activeFilter
                    ? `"${notes.activeFilter}" için kayıt bulunamadı.`
                    : "Henüz ders notu bulunmuyor."}
                </Text>
              </View>
            ) : null
          }
        />

        {/* İşlenen Kuyruk Kaydı Silme Onayı */}
        <ConfirmModal
          visible={jobToDelete !== null}
          variant="danger"
          title="Kaydı Sil"
          description={
            jobToDelete
              ? `"${jobToDelete.courseName} - ${jobToDelete.subject}" kaydı ve cihazdaki ses dosyası kalıcı olarak silinecek.`
              : ""
          }
          cancelText="Vazgeç"
          confirmText="Kalıcı Olarak Sil"
          onCancel={() => setJobToDelete(null)}
          onConfirm={() => {
            const targetId = jobToDelete?.id;
            setJobToDelete(null);
            if (targetId) {
              notes.dismissJob(targetId);
            }
          }}
        />

        {/* Kayıtlı Ders Notu Soft Delete Onayı */}
        <ConfirmModal
          visible={lectureToDelete !== null}
          variant="danger"
          title="Ders Notunu Sil"
          description={
            lectureToDelete
              ? `"${lectureToDelete.courseName} - ${lectureToDelete.subject}" notu silinecek. Devam etmek istiyor musun?`
              : ""
          }
          cancelText="Vazgeç"
          confirmText="Sil"
          onCancel={() => setLectureToDelete(null)}
          onConfirm={() => {
            const targetId = lectureToDelete?.id;
            setLectureToDelete(null);
            if (targetId) {
              notes.deleteLecture(targetId);
            }
          }}
        />

        {/* Boş Arama Uyarısı */}
        <WarningModal
          visible={notes.searchWarningVisible}
          title="Ders Adı Gerekli"
          message="Arama yapabilmek için lütfen bir ders adı yazın."
          buttonText="Tamam"
          onClose={notes.closeSearchWarning}
        />
      </View>
    </SafeAreaView>
  );
}
