import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import Markdown from "react-native-markdown-display";
import { markdownStyles } from "../constants/markdownStyles";
import { formatNoteDate, formatDurationMinutes } from "../utils/format";

export default function NoteDetailScreen({ navigation, route }) {
  const record = route.params?.record;

  if (!record) {
    return (
      <SafeAreaView
        className="flex-1 bg-[#0D0D0F] items-center justify-center px-6"
        edges={["top", "bottom"]}
      >
        <Text className="text-gray-400 text-sm mb-4">Not bulunamadı.</Text>
        <Pressable
          onPress={() => navigation.goBack()}
          className="px-4 py-2 rounded-xl bg-[#141416] border border-[#222226]"
        >
          <Text className="text-gray-200 text-xs font-semibold">Geri Dön</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const dateText = formatNoteDate(record.createdAt || record.recordDate);
  const durationText = formatDurationMinutes(record.durationSeconds);

  return (
    <SafeAreaView
      className="flex-1 bg-[#0D0D0F] px-5 pt-3"
      edges={["top", "bottom"]}
    >
      {/* Üst Bar */}
      <View className="flex-row items-center justify-between mb-4">
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          className="p-2 -ml-2 rounded-full active:bg-[#141416]"
        >
          <ArrowLeft color="#F3F4F6" size={22} />
        </Pressable>

        <View className="px-3 py-1 rounded-full bg-[#141416] border border-[#26262C]">
          <Text className="text-[#F97316] text-xs font-semibold uppercase tracking-wider">
            {record.courseName}
          </Text>
        </View>

        <View className="w-8" />
      </View>

      {/* İçerik */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Text className="text-2xl font-bold text-gray-100 leading-8">
          {record.subject}
        </Text>

        {(dateText || durationText) && (
          <View className="flex-row items-center mt-2 mb-4 pb-4 border-b border-[#222226]">
            {dateText ? (
              <Text className="text-gray-400 text-xs">{dateText}</Text>
            ) : null}
            {dateText && durationText ? (
              <Text className="text-gray-600 text-xs mx-2">•</Text>
            ) : null}
            {durationText ? (
              <Text className="text-gray-300 text-xs font-medium">
                {durationText}
              </Text>
            ) : null}
          </View>
        )}

        <Markdown style={markdownStyles}>
          {record.formattedNotes || "_Özet içeriği boş._"}
        </Markdown>
      </ScrollView>
    </SafeAreaView>
  );
}
