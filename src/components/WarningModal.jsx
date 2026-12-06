import React from "react";
import { Modal, View, Text, TouchableOpacity, Pressable } from "react-native";
import { AlertTriangle, MicOff } from "lucide-react-native";

export default function WarningModal({
  visible,
  variant = "warning", // "warning" (turuncu) | "danger" (kırmızı)
  icon = "alert", // "alert" | "mic"
  title = "Uyarı",
  message,
  buttonText = "Tamam",
  actionText,
  onAction,
  onClose,
}) {
  const isDanger = variant === "danger";
  const accentColor = isDanger ? "#EF4444" : "#F97316";
  const IconComponent = icon === "mic" ? MicOff : AlertTriangle;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 bg-black/75 items-center justify-center px-6"
        onPress={onClose}
      >
        <Pressable
          className="w-full bg-[#141416] rounded-3xl border border-[#26262C] overflow-hidden"
          onPress={() => {}}
        >
          {/* Üst vurgu şeridi */}
          <View
            className={`h-1 w-full ${isDanger ? "bg-red-500" : "bg-orange-500"}`}
          />

          <View className="p-5">
            {/* İkon kutusu */}
            <View
              className={`w-11 h-11 rounded-xl items-center justify-center mb-4 border ${
                isDanger
                  ? "bg-red-500/15 border-red-500/35"
                  : "bg-orange-500/15 border-orange-500/35"
              }`}
            >
              <IconComponent size={20} color={accentColor} />
            </View>

            <Text className="text-white text-lg font-bold mb-2">{title}</Text>
            <Text className="text-gray-400 text-sm leading-5 mb-5">
              {message}
            </Text>

            {actionText && onAction ? (
              <View className="flex-row gap-2.5">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onClose}
                  className="flex-1 py-3.5 rounded-xl bg-[#1C1C20] border border-[#2A2A30] items-center"
                >
                  <Text className="text-gray-300 text-sm font-semibold">
                    {buttonText}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onAction}
                  className={`flex-1 py-3.5 rounded-xl items-center border ${
                    isDanger
                      ? "bg-red-500/20 border-red-500/50"
                      : "bg-[#261D17] border-[#F97316]"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      isDanger ? "text-red-400" : "text-[#F97316]"
                    }`}
                  >
                    {actionText}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onClose}
                className="w-full py-3.5 rounded-xl bg-[#1C1C20] border border-[#2A2A30] items-center"
              >
                <Text className="text-white text-sm font-semibold">
                  {buttonText}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
