import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { normalizeText } from "../../utils/format";

export default function CourseFormCard({
  courses = [],
  courseName,
  subject,
  formErrors,
  disabled,
  onChangeCourse,
  onChangeSubject,
}) {
  return (
    <View className="bg-[#141416] border border-[#222226] rounded-2xl p-3.5">
      <Text className="text-[11px] font-semibold tracking-wider text-gray-400 mb-2">
        DERS ADI
      </Text>

      {courses.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="mb-2.5"
          contentContainerStyle={{ gap: 8 }}
        >
          {courses.map((course) => {
            const selected =
              normalizeText(courseName) === normalizeText(course);
            return (
              <TouchableOpacity
                key={course}
                activeOpacity={0.75}
                disabled={disabled}
                onPress={() => onChangeCourse(course)}
                className={`px-3.5 py-1.5 rounded-full border ${
                  selected
                    ? "bg-[#261D17] border-[#F97316]"
                    : "bg-[#1A1A1D] border-[#27272A]"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    selected ? "text-[#F97316]" : "text-gray-300"
                  }`}
                >
                  {course}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <TextInput
        value={courseName}
        onChangeText={onChangeCourse}
        editable={!disabled}
        placeholder="Ders adı girin..."
        placeholderTextColor="#6B7280"
        returnKeyType="done"
        className={`bg-[#1A1A1D] border rounded-xl px-3.5 py-3 text-white text-sm mb-2.5 ${
          formErrors.courseName ? "border-red-500/80" : "border-[#27272A]"
        }`}
      />

      <TextInput
        value={subject}
        onChangeText={onChangeSubject}
        editable={!disabled}
        autoCapitalize="words"
        placeholder="Konu girin..."
        placeholderTextColor="#6B7280"
        returnKeyType="done"
        className={`bg-[#1A1A1D] border rounded-xl px-3.5 py-3 text-white text-sm ${
          formErrors.subject ? "border-red-500/80" : "border-[#27272A]"
        }`}
      />

      {(formErrors.courseName || formErrors.subject) && (
        <Text className="text-red-400 text-xs mt-2 ml-1">
          Kaydı başlatmak için ders adı ve konu girmelisiniz.
        </Text>
      )}
    </View>
  );
}
