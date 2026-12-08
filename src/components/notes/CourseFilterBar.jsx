import React from "react";
import { View, Text } from "react-native";
import { ScrollView, Pressable } from "react-native-gesture-handler";
import { normalizeText } from "../../utils/format";
import useTabSwipeLock from "../../hooks/useTabSwipeLock";

export default function CourseFilterBar({
  courses,
  activeFilter,
  courseCounts,
  onSelectCourse,
}) {
  const { containerHandlers, scrollHandlers } = useTabSwipeLock();

  return (
    <View {...containerHandlers} className="mb-3">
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
          const isActive =
            normalizeText(activeFilter) === normalizeText(course);
          const count = courseCounts[course] ?? 0;
          const displayCount = count > 10 ? "10+" : String(count);

          return (
            <Pressable
              key={course}
              onPress={() => onSelectCourse(course)}
              style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
            >
              <View
                className={`px-3.5 py-1.5 rounded-full border ${
                  isActive
                    ? "bg-[#261D17] border-[#F97316]"
                    : "bg-[#1A1A1D] border-[#27272A]"
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs font-semibold ${
                    isActive ? "text-[#F97316]" : "text-gray-300"
                  }`}
                >
                  {course}
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className={`text-xs font-medium ${
                      isActive ? "text-[#F97316]/70" : "text-gray-500"
                    }`}
                  >
                    {"  "}
                    {displayCount}
                  </Text>
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
