import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { QUALITY_PRESETS } from "../../constants/recording";

export default function QualitySelector({
  selectedQuality,
  disabled,
  onSelect,
}) {
  return (
    <View className="w-full mt-5">
      <View className="flex-row items-center justify-between mb-2 px-1">
        <Text className="text-[11px] font-semibold tracking-wider text-gray-400">
          SES KALİTESİ
        </Text>
        <Text className="text-[11px] text-gray-500">
          Tek parça maks. {selectedQuality.maxInfo}
        </Text>
      </View>

      <View className="flex-row gap-2">
        {QUALITY_PRESETS.map((preset) => {
          const active = selectedQuality.id === preset.id;
          return (
            <TouchableOpacity
              key={preset.id}
              activeOpacity={0.75}
              disabled={disabled}
              onPress={() => onSelect(preset)}
              className={`flex-1 py-2.5 rounded-xl border items-center ${
                active
                  ? "bg-[#261D17] border-[#F97316]"
                  : "bg-[#141416] border-[#222226]"
              } ${disabled ? "opacity-40" : ""}`}
            >
              <Text
                className={`text-xs font-semibold ${
                  active ? "text-[#F97316]" : "text-gray-300"
                }`}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
