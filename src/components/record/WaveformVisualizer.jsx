import React, { useState, useEffect } from "react";
import { View } from "react-native";
import { BAR_WEIGHTS } from "../../constants/recording";

export default function WaveformVisualizer({
  isRecording,
  isPaused,
  metering,
}) {
  const [pulsePhase, setPulsePhase] = useState(0);

  useEffect(() => {
    if (!isRecording || isPaused) return;
    const interval = setInterval(() => {
      setPulsePhase((prev) => prev + 0.65);
    }, 100);
    return () => clearInterval(interval);
  }, [isRecording, isPaused]);

  const normalizedLevel =
    typeof metering === "number" && metering > -160
      ? Math.max(0.25, Math.min(1, (metering + 60) / 55))
      : 0.65;

  const active = isRecording && !isPaused;

  return (
    <View className="w-full h-24 bg-[#141416] border border-[#222226] rounded-2xl px-4 flex-row items-center justify-center gap-[5px]">
      {BAR_WEIGHTS.map((weight, index) => {
        const isCenterGroup = index >= 6 && index <= 18;
        const isPeachAccent =
          index === 9 || index === 11 || index === 13 || index === 15;

        let barHeight = 8 + weight * 14;
        if (active) {
          const waveOffset = 0.78 + 0.22 * Math.sin(pulsePhase + index * 0.55);
          barHeight = Math.max(
            10,
            Math.round(weight * normalizedLevel * waveOffset * 68),
          );
        }

        let barColor = "#2E2E33";
        if (active) {
          if (!isCenterGroup) {
            barColor = "#3F3F46";
          } else if (isPeachAccent) {
            barColor = "#FDA4AF";
          } else {
            barColor = "#F97316";
          }
        } else if (isPaused && isCenterGroup) {
          barColor = "#52525B";
        }

        return (
          <View
            key={index}
            style={{
              width: 3.5,
              height: barHeight,
              backgroundColor: barColor,
              borderRadius: 999,
            }}
          />
        );
      })}
    </View>
  );
}
