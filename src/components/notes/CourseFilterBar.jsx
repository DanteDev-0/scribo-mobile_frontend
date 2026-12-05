import React from "react";
import { ScrollView, TouchableOpacity, Text } from "react-native";
import { normalizeText } from "../../utils/format";

export default function CourseFilterBar({
  courses,
  activeFilter,
  courseCounts,
  onSelectCourse,
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={true}
      persistentScrollbar={true}
      indicatorStyle="white"
      style={{ flexGrow: 0 }}
      className="mb-3"
      contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
    >
      {courses.map((course) => {
        const isActive = normalizeText(activeFilter) === normalizeText(course);
        const count = courseCounts[course] ?? 0;
        const displayCount = count > 10 ? "10+" : String(count);

        return (
          <TouchableOpacity
            key={course}
            activeOpacity={0.75}
            onPress={() => onSelectCourse(course)}
            className={`px-3.5 py-2 rounded-full border ${
              isActive
                ? "bg-[#F97316] border-[#F97316]"
                : "bg-[#141416] border-[#26262C]"
            }`}
          >
            <Text
              numberOfLines={1}
              className={`text-xs font-semibold ${
                isActive ? "text-[#161618]" : "text-gray-200"
              }`}
            >
              {course}
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className={`text-xs font-medium ${
                  isActive ? "text-black/60" : "text-gray-500"
                }`}
              >
                {"  "}
                {displayCount}
              </Text>
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
