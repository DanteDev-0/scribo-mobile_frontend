import React from "react";
import { View, Text, TextInput } from "react-native";
import { ScrollView, Pressable } from "react-native-gesture-handler";
import { normalizeText } from "../../utils/format";
import useTabSwipeLock from "../../hooks/useTabSwipeLock";

export default function CourseFormCard({
  courses = [],
  courseName,
  subject,
  formErrors,
  disabled,
  onChangeCourse,
  onChangeSubject,
}) {
  const { containerHandlers, scrollHandlers } = useTabSwipeLock();

  return (
    <View className="bg-[#141416] border border-[#222226] rounded-2xl p-3.5">
      <Text className="text-[11px] font-semibold tracking-wider text-gray-400 mb-2">
        DERS ADI
      </Text>

      {courses.length > 0 && (
        <View {...containerHandlers} className="mb-2.5">
          <ScrollView
            horizontal
            nestedScrollEnabled={true}
            overScrollMode="never"
            disallowInterruption={true}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: 8 }}
            {...scrollHandlers}
          >
            {courses.map((course) => {
              const selected =
                normalizeText(courseName) === normalizeText(course);

              return (
                <Pressable
                  key={course}
                  disabled={disabled}
                  onPress={() => onChangeCourse(course)}
                  style={({ pressed }) => ({
                    opacity: pressed && !disabled ? 0.75 : 1,
                  })}
                >
                  <View
                    className={`px-3.5 py-1.5 rounded-full border ${
                      selected
                        ? "bg-[#261D17] border-[#F97316]"
                        : "bg-[#1A1A1D] border-[#27272A]"
                    }`}
                  >
                    <Text
                      numberOfLines={1}
                      className={`text-xs font-semibold ${
                        selected ? "text-[#F97316]" : "text-gray-300"
                      }`}
                    >
                      {course}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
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
