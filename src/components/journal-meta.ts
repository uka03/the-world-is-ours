export const MOODS = {
  BLISSFUL: { label: "Blissful", mark: "☀" },
  ADVENTUROUS: { label: "Adventurous", mark: "⛰" },
  PEACEFUL: { label: "Peaceful", mark: "☾" },
  ROMANTIC: { label: "Romantic", mark: "♡" },
  CURIOUS: { label: "Curious", mark: "✦" },
  TIRED: { label: "Tired", mark: "☁" },
  HOMESICK: { label: "Homesick", mark: "⌂" },
} as const;
export type MoodKey = keyof typeof MOODS;
