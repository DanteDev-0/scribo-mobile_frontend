import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import useNotes from "../hooks/userNotes";
import NotesSearchBar from "../components/notes/NotesSearchBar";
import CourseFilterBar from "../components/notes/CourseFilterBar";
import ProcessingJobCard from "../components/notes/ProcessingJobCard";
import LectureCard from "../components/notes/LectureCard";
import ConfirmModal from "../components/ConfirmModal";

export default function NotesScreen({ navigation }) {
  const notes = useNotes();
  const [jobToDelete, setJobToDelete] = useState(null);

  const renderItem = ({ item }) => {
    if (item.status === "Processing") {
      return (
        <ProcessingJobCard
          job={{
            id: item.id,
            courseName: item.courseName,
            subject: item.subject,
            createdAt: item.createdAt || item.recordDate,
            durationSeconds: item.durationSeconds,
            status: "processing",
          }}
        />
      );
    }

    return (
      <LectureCard
        item={item}
        onPress={() => navigation.navigate("NoteDetail", { record: item })}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0D0D0F]" edges={["top"]}>
      <View className="flex-1 px-4 pt-3">
        {/* Başlık + Filtrelenmiş Not Sayısı */}
        <View className="flex-row items-center gap-2.5 mb-3.5">
          <Text className="text-white text-2xl font-bold">Ders Notlarım</Text>
          <View className="px-2.5 py-0.5 rounded-full bg-[#1C1C20] border border-[#2A2A30]">
            <Text className="text-gray-400 text-xs font-medium">
              {notes.filteredLectures.length} Not
            </Text>
          </View>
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
          data={notes.filteredLectures}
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
                <View className="mb-3 p-3.5 rounded-xl bg-[#1F1215] border border-red-500/40">
                  <Text className="text-red-400 font-semibold text-sm">
                    Bağlantı Hatası
                  </Text>
                  <Text className="text-red-300 text-xs mt-1">
                    {notes.error}
                  </Text>
                </View>
              )}
            </>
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
      </View>
    </SafeAreaView>
  );
}
