import { Platform } from "react-native";
import notifee, {
  AndroidImportance,
  AndroidForegroundServiceType,
} from "@notifee/react-native";

const CHANNEL_ID = "lecture-recording";
const NOTIFICATION_ID = "active-lecture-recording";

// Uygulama açılır açılmaz (bileşen dışında) 1 kez kaydedilmeli
export function registerRecordingForegroundService() {
  if (Platform.OS !== "android") return;

  notifee.registerForegroundService(() => {
    // stopRecordingNotification çağrılana kadar servisi ayakta tutar
    return new Promise(() => {});
  });
}

export async function startRecordingNotification(courseName, subject) {
  if (Platform.OS !== "android") return;

  try {
    await notifee.requestPermission();

    await notifee.createChannel({
      id: CHANNEL_ID,
      name: "Ders Kaydı",
      importance: AndroidImportance.LOW, // Ses/titreşim çıkarmaz, sessizce üstte durur
    });

    await notifee.displayNotification({
      id: NOTIFICATION_ID,
      title: `Kayıt alınıyor • ${courseName}`,
      body:
        subject || "Başka uygulamadayken veya ekran kapalıyken kayıt sürer.",
      android: {
        channelId: CHANNEL_ID,
        asForegroundService: true,
        ongoing: true,
        showChronometer: true,
        timestamp: Date.now(),
        color: "#F97316",
        foregroundServiceTypes: [
          AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE,
        ],
        pressAction: { id: "default" }, // Bildirime basınca direkt uygulamaya döner
      },
    });
  } catch (err) {
    console.warn("Foreground service başlatılamadı:", err);
  }
}

export async function stopRecordingNotification() {
  if (Platform.OS !== "android") return;

  try {
    await notifee.stopForegroundService();
    await notifee.cancelNotification(NOTIFICATION_ID);
  } catch (err) {
    console.warn("Foreground service durdurulamadı:", err);
  }
}
