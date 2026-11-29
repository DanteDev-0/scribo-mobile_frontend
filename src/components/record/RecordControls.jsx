import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Mic, Pause, Play, X } from "lucide-react-native";

export default function RecordControls({
  isActiveSession,
  isPaused,
  canStart,
  onStart,
  onTogglePause,
  onStop,
  onCancel,
}) {
  return (
    <View className="flex-row items-start justify-around px-2 pb-4 pt-2">
      {/* SOL: Duraklat / Devam Et */}
      {isActiveSession && (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onTogglePause}
          className="w-20 items-center gap-2"
        >
          <View
            className={`w-16 h-16 rounded-full items-center justify-center border ${
              isPaused
                ? "bg-[#261D17] border-[#F97316]"
                : "bg-[#1E1E22] border-[#2C2C32]"
            }`}
          >
            {isPaused ? (
              <Play size={22} color="#F97316" fill="#F97316" />
            ) : (
              <Pause size={22} color="#E5E7EB" />
            )}
          </View>
          <Text className="text-gray-300 text-xs font-medium">
            {isPaused ? "Devam Et" : "Duraklat"}
          </Text>
        </TouchableOpacity>
      )}

      {/* ORTA: Başlat -> Kayıt başlayınca Bitir ve Özetle */}
      {!isActiveSession ? (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onStart}
          className={`items-center gap-2 -mt-2 ${!canStart ? "opacity-55" : ""}`}
        >
          <View className="w-20 h-20 rounded-full bg-[#F97316] items-center justify-center border-4 border-[#2E1E14]">
            <Mic size={32} color="#161618" />
          </View>
          <Text className="text-[#F97316] text-xs font-bold">Başlat</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onStop}
          className="items-center gap-2 -mt-2"
        >
          <View className="w-20 h-20 rounded-full bg-[#241B1B] border-2 border-[#6E3B39] items-center justify-center">
            <View className="w-8 h-8 rounded-lg bg-[#FCA5A5] items-center justify-center">
              <View className="w-3.5 h-3.5 rounded-sm bg-[#7F1D1D]" />
            </View>
          </View>
          <Text className="text-[#FCA5A5] text-xs font-bold">
            Bitir ve Özetle
          </Text>
        </TouchableOpacity>
      )}

      {/* SAĞ: İptal */}
      {isActiveSession && (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onCancel}
          className="w-20 items-center gap-2"
        >
          <View className="w-16 h-16 rounded-full bg-[#1E1E22] border border-[#2C2C32] items-center justify-center">
            <X size={22} color="#9CA3AF" />
          </View>
          <Text className="text-gray-400 text-xs font-medium">İptal</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
