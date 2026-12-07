import { Platform } from "react-native";
import notifee, {
  AndroidImportance,
  AndroidForegroundServiceType,
  AndroidVisibility,
  EventType,
} from "@notifee/react-native";
import { formatDuration } from "./format";

const CHANNEL_ID = "lecture-recording-v2";
const NOTIFICATION_ID = "active-lecture-recording";
const APP_ICON = require("../../assets/icon.png");

let actionHandler = null;

export function setRecordingNotificationActionHandler(handler) {
  actionHandler = handler;
}

function handleNotificationEvent({ type, detail }) {
  if (type === EventType.ACTION_PRESS && detail.pressAction?.id) {
    actionHandler?.(detail.pressAction.id);
  }
}

// Uygulama açılır açılmaz (bileşen dışında) 1 kez kaydedilmeli
export function registerRecordingForegroundService() {
  if (Platform.OS !== "android") return;

  notifee.registerForegroundService(() => {
    return new Promise(() => {});
  });

  notifee.onForegroundEvent(handleNotificationEvent);
  notifee.onBackgroundEvent(async (event) => {
    handleNotificationEvent(event);
  });
}

async function renderNotification({
  courseName,
  subject,
  isPaused = false,
  elapsedMillis = 0,
}) {
  await notifee.displayNotification({
    id: NOTIFICATION_ID,
    title: isPaused
      ? `Duraklatıldı • ${courseName}`
      : `Kayıt alınıyor • ${courseName}`,
    subtitle: isPaused
      ? `Beklemede (${formatDuration(elapsedMillis)})`
      : "Canlı Kayıt",
    body: subject || "Ekran kapalıyken ders kaydı arka planda sürer.",
    android: {
      channelId: CHANNEL_ID,
      asForegroundService: true,
      ongoing: true,
      onlyAlertOnce: true, // Güncellemede tekrar ses/bildirim zıplaması yapmaz
      showChronometer: !isPaused,
      timestamp: Date.now() - elapsedMillis,
      color: isPaused ? "#71717A" : "#F97316",
      largeIcon: APP_ICON,
      visibility: AndroidVisibility.PUBLIC,
      foregroundServiceTypes: [
        AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE,
      ],
      pressAction: { id: "default" },
      actions: [
        {
          title: isPaused ? "▶ Devam Et" : "⏸ Duraklat",
          pressAction: { id: "toggle_pause" },
        },
        {
          title: "Uygulamayı Aç",
          pressAction: { id: "default" },
        },
      ],
    },
  });
}

export async function startRecordingNotification(courseName, subject) {
  if (Platform.OS !== "android") return;

  try {
    await notifee.requestPermission();

    await notifee.createChannel({
      id: CHANNEL_ID,
      name: "Ders Kaydı",
      importance: AndroidImportance.DEFAULT,
      vibration: false,
      visibility: AndroidVisibility.PUBLIC,
    });

    await renderNotification({
      courseName,
      subject,
      isPaused: false,
      elapsedMillis: 0,
      visibility: AndroidVisibility.PUBLIC,
    });
  } catch (err) {
    console.warn("Foreground service başlatılamadı:", err);
  }
}

export async function updateRecordingNotification(
  courseName,
  subject,
  isPaused,
  elapsedMillis,
) {
  if (Platform.OS !== "android") return;

  try {
    await renderNotification({
      courseName,
      subject,
      isPaused,
      elapsedMillis,
    });
  } catch (err) {
    console.warn("Bildirim güncellenemedi:", err);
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
