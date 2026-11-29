import React from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { Search, X } from "lucide-react-native";

export default function NotesSearchBar({
  value,
  onChangeText,
  onSearch,
  onClear,
}) {
  return (
    <View className="flex-row items-center bg-[#141416] border border-[#26262C] rounded-2xl p-1.5 pl-3.5 mb-3">
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSearch}
        returnKeyType="search"
        placeholder="Ders adına göre ara..."
        placeholderTextColor="#6B7280"
        className="flex-1 text-white text-sm py-2"
      />

      {value.length > 0 ? (
        <TouchableOpacity onPress={onClear} hitSlop={8} className="p-2 mr-1">
          <X size={16} color="#9CA3AF" />
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onSearch}
        className="flex-row items-center gap-1.5 bg-[#F97316] px-4 py-2.5 rounded-xl"
      >
        <Search size={15} color="#161618" strokeWidth={2.5} />
        <Text className="text-[#161618] text-xs font-bold">Ara</Text>
      </TouchableOpacity>
    </View>
  );
}
