export const GAME_CONFIG = {
  title: "Refract: Magnetic Railways",
  version: "1.4.0",
  gridSize: 48,
  storageKeys: {
    settings: "refract_magnetic_railways_settings",
  },
  defaultSettings: {
    volume: 75,
    sfx: true,
    showGrid: true,
    quality: "high",
  },
  colors: {
    background: "#070b14",
    gridLine: "rgba(34, 211, 238, 0.08)",
    cyan: "#22d3ee",
    magenta: "#f43f5e",
    textMuted: "#94a3b8",
  },
  loadingSteps: [
    { progress: 20, label: "Calibrating magnetic coils..." },
    { progress: 45, label: "Aligning prism junctions..." },
    { progress: 72, label: "Charging rail capacitors..." },
    { progress: 92, label: "Verifying track grid..." },
    { progress: 100, label: "All systems nominal." },
  ],
};
