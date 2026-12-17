/** Essential controls appear on the start screen. Pause shows the full list. */
export const FLIGHT_CONTROLS = [
  { keys: ["Mouse"], label: "Steer", essential: true },
  { keys: ["W", "S"], label: "Throttle up / down", essential: true },
  { keys: ["A", "D"], label: "Roll left / right", essential: true },
  { keys: ["↑", "↓", "←", "→"], label: "Pitch / yaw" },
  { keys: ["Click", "Space"], label: "Fire", essential: true },
  { keys: ["1", "2"], label: "Gun / missile", essential: true },
  { keys: ["Shift"], label: "Hold for precise aim", essential: true },
  { keys: ["O"], label: "Toggle mouse steering" },
  { keys: ["M"], label: "Resize radar" },
  { keys: ["F"], label: "Toggle fullscreen" },
  { keys: ["P"], label: "Pause / resume" },
];
