import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { ChevronRight } from "lucide-react-native";
import {
  formatNoteDate,
  formatDurationMinutes,
  getCleanPreview,
} from "../../utils/format";

export default function LectureCard({ item, onPress }) {
  const durationText = formatDurationMinutes(item.durationSeconds);
  const dateText = formatNoteDate(item.createdAt || item.recordDate);
  const preview =
    getCleanPreview(item.formattedNotes) ||
    "Özet içeriği görüntülemek için dokunun.";

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      className="mb-3 bg-[#141416] border border-[#222226] rounded-2xl p-4"
    >
      <View className="flex-row items-center flex-wrap mb-1.5">
        <View className="w-1.5 h-1.5 rounded-full bg-[#F97316] mr-1.5" />
        <Text className="text-[#F97316] text-xs font-semibold">
          {item.courseName}
        </Text>
        {dateText ? (
          <>
            <Text className="text-gray-500 text-xs mx-1.5">•</Text>
            <Text className="text-gray-400 text-xs">{dateText}</Text>
          </>
        ) : null}
        {durationText ? (
          <>
            <Text className="text-gray-500 text-xs mx-1.5">•</Text>
            <Text className="text-gray-200 text-xs font-semibold">
              {durationText}
            </Text>
          </>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between mb-1.5">
        <Text
          numberOfLines={1}
          className="text-white text-base font-bold flex-1 mr-2"
        >
          {item.subject}
        </Text>
        <ChevronRight size={16} color="#71717A" />
      </View>

      <Text numberOfLines={2} className="text-gray-400 text-xs leading-5">
        {preview}
      </Text>
    </TouchableOpacity>
  );
}
