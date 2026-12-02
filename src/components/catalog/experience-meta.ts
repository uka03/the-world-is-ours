export const EXP_CATEGORY_LABEL = { NATURE: "Nature", ADVENTURE: "Adventure", CULTURE: "Culture", FOOD: "Food", ROMANCE: "Romance" } as const;
export const DIFFICULTY_LABEL = { EASY: "Easy", MODERATE: "Moderate", CHALLENGING: "Challenging", EXTREME: "Extreme" } as const;
export const CATEGORY_IMAGE: Record<keyof typeof EXP_CATEGORY_LABEL, string> = {
  NATURE: "photo-1469474968028-56623f02e42e",
  ADVENTURE: "photo-1464822759023-fed622ff2c3b",
  CULTURE: "photo-1493976040374-85c8e12f0c0e",
  FOOD: "photo-1504674900247-0877df9cc836",
  ROMANCE: "photo-1507525428034-b723cf961d3e",
};
