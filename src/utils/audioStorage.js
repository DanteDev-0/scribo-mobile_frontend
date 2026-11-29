import * as FileSystem from "expo-file-system/legacy";

const FOLDER_URI = `${FileSystem.documentDirectory}pending_lectures/`;

function normalizeFileUri(uri) {
  if (!uri) return null;
  if (uri.startsWith("file://") || uri.startsWith("content://")) {
    return uri;
  }
  return `file://${uri}`;
}

export async function saveAudioPermanently(tempUri, jobId) {
  const safeUri = normalizeFileUri(tempUri);
  if (!safeUri) return null;

  try {
    const dirInfo = await FileSystem.getInfoAsync(FOLDER_URI);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(FOLDER_URI, { intermediates: true });
    }

    const destUri = `${FOLDER_URI}lecture_${jobId}.m4a`;
    await FileSystem.copyAsync({ from: safeUri, to: destUri });
    return destUri;
  } catch (err) {
    console.warn("Ses dosyası kopyalanamadı:", err, safeUri);
    return safeUri;
  }
}

export async function audioFileExists(uri) {
  const safeUri = normalizeFileUri(uri);
  if (!safeUri) return false;

  try {
    const info = await FileSystem.getInfoAsync(safeUri);
    return Boolean(info.exists);
  } catch (err) {
    console.warn("Dosya kontrol hatası:", err, safeUri);
    return true; // Kontrol başarısızsa yüklemeyi engelleme, XHR denesin
  }
}

export async function deletePermanentAudio(uri) {
  const safeUri = normalizeFileUri(uri);
  if (!safeUri) return;

  try {
    await FileSystem.deleteAsync(safeUri, { idempotent: true });
  } catch (err) {
    console.warn("Yerel ses dosyası silinemedi:", err);
  }
}
