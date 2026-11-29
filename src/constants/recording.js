export const PRESET_COURSES = ["Mitoloji", "Seramik Çizim", "Prehistorya"];

export const MIN_RECORDING_SECONDS = 15;

export const BAR_WEIGHTS = [
  0.16, 0.24, 0.34, 0.26, 0.42, 0.56, 0.48, 0.78, 0.94, 0.7, 1.0, 0.86, 0.96,
  0.86, 1.0, 0.7, 0.94, 0.78, 0.48, 0.56, 0.42, 0.26, 0.34, 0.24, 0.16,
];

export const QUALITY_PRESETS = [
  {
    id: "long",
    label: "Uzun • 24k",
    maxInfo: "~2 sa+",
    bitRate: 24000,
    sampleRate: 24000,
  },
  {
    id: "balanced",
    label: "Dengeli • 32k",
    maxInfo: "~100 dk",
    bitRate: 32000,
    sampleRate: 24000,
  },
  {
    id: "clear",
    label: "Net • 64k",
    maxInfo: "~50 dk",
    bitRate: 64000,
    sampleRate: 44100,
  },
];
