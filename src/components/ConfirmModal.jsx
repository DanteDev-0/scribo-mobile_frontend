import { Modal, View, Text, TouchableOpacity, Pressable } from "react-native";
import { Sparkles, AlertTriangle, Clock } from "lucide-react-native";

export default function ConfirmModal({
  visible,
  variant = "primary", // "primary" | "danger"
  title,
  description,
  liveBadge,
  cancelText = "Devam Et",
  confirmText = "Onayla",
  onCancel,
  onConfirm,
}) {
  const isDanger = variant === "danger";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View className="flex-1 justify-center items-center px-6">
        {/* Arka plan karartma (dışarı basınca kayda devam eder) */}
        <Pressable
          onPress={onCancel}
          className="absolute inset-0 bg-black/75"
        />

        {/* Modal Kartı */}
        <View className="w-full bg-[#141416] border border-[#26262C] rounded-3xl p-5 overflow-hidden">
          {/* Üst ince vurgu çizgisi */}
          <View
            className={`absolute top-0 left-0 right-0 h-[2px] ${
              isDanger ? "bg-red-500/80" : "bg-[#F97316]"
            }`}
          />

          {/* İkon + Canlı Süre Rozeti */}
          <View className="flex-row items-center justify-between mb-4">
            <View
              className={`w-11 h-11 rounded-2xl items-center justify-center border ${
                isDanger
                  ? "bg-red-500/10 border-red-500/30"
                  : "bg-[#261D17] border-[#4A2E16]"
              }`}
            >
              {isDanger ? (
                <AlertTriangle size={20} color="#F87171" />
              ) : (
                <Sparkles size={20} color="#F97316" />
              )}
            </View>

            {liveBadge ? (
              <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C20] border border-[#2A2A32]">
                <Clock size={12} color={isDanger ? "#F87171" : "#F97316"} />
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="text-gray-200 text-xs font-semibold"
                >
                  {liveBadge}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Başlık & Açıklama */}
          <Text className="text-white text-lg font-bold mb-1.5">{title}</Text>
          <Text className="text-gray-400 text-sm leading-5 mb-6">
            {description}
          </Text>

          {/* Aksiyon Butonları */}
          <View className="flex-row gap-2.5">
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onCancel}
              className="flex-1 py-3.5 rounded-2xl bg-[#1E1E22] border border-[#2C2C32] items-center justify-center"
            >
              <Text className="text-gray-300 text-sm font-semibold">
                {cancelText}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onConfirm}
              className={`flex-1 py-3.5 rounded-2xl items-center justify-center ${
                isDanger
                  ? "bg-red-500/15 border border-red-500/40"
                  : "bg-[#F97316]"
              }`}
            >
              <Text
                className={`text-sm font-bold ${
                  isDanger ? "text-red-400" : "text-[#161618]"
                }`}
              >
                {confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
