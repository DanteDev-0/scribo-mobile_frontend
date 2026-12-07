import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
// Expo SDK 54+ kullanıyorsan alttaki satırı 'expo-file-system/legacy' yap:
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

async function scanDir(dir) {
  const found = [];
  const entries = await FileSystem.readDirectoryAsync(dir);

  for (const name of entries) {
    const uri = dir.endsWith("/") ? `${dir}${name}` : `${dir}/${name}`;
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) continue;

    if (info.isDirectory) {
      const subFiles = await scanDir(uri);
      found.push(...subFiles);
    } else if ((info.size || 0) > 1024 * 1024) {
      found.push({
        uri,
        name,
        sizeMB: ((info.size || 0) / (1024 * 1024)).toFixed(2),
      });
    }
  }
  return found;
}

export default function CacheRecovery() {
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState("");

  const handleScan = async () => {
    try {
      setStatus("Taranıyor...");
      if (!FileSystem.cacheDirectory) {
        setStatus("cacheDirectory bulunamadı.");
        return;
      }
      const list = await scanDir(FileSystem.cacheDirectory);
      setFiles(list);
      setStatus(`${list.length} büyük dosya bulundu.`);
    } catch (e) {
      setStatus(`Hata: ${e?.message || String(e)}`);
    }
  };

  return (
    <View className="m-3 p-3 rounded-xl bg-neutral-900 border border-neutral-800 gap-2">
      <TouchableOpacity
        onPress={handleScan}
        className="bg-orange-500 py-3 px-4 rounded-lg active:opacity-80"
      >
        <Text className="text-white font-bold text-center">
          Önbelleği Tara (Kurtarma)
        </Text>
      </TouchableOpacity>

      {status ? (
        <Text className="text-neutral-400 text-xs">{status}</Text>
      ) : null}

      {files.map((f) => (
        <TouchableOpacity
          key={f.uri}
          onPress={() => Sharing.shareAsync(f.uri)}
          className="bg-neutral-800 p-3 rounded-lg active:opacity-80"
        >
          <Text className="text-white text-sm">
            {f.name} ({f.sizeMB} MB) — Paylaş
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
