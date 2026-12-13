/**
 * A title a user earns once they reach a certain level
 * @type {LevelTitle}
 */
export type LevelTitle = {
  minLevel: number;
  title: string;
  emoji: string;
};

/**
 * All level titles, sorted ascending by minLevel
 */
export const LEVEL_TITLES: readonly LevelTitle[] = [
  { minLevel: 1, title: "Bücherküken", emoji: "🐣" },
  { minLevel: 5, title: "Seitenschnupperer", emoji: "🐾" },
  { minLevel: 10, title: "Leseratte", emoji: "🐀" },
  { minLevel: 15, title: "Lesezeichen-Hüter", emoji: "🔖" },
  { minLevel: 20, title: "Bücherwurm", emoji: "🐛" },
  { minLevel: 25, title: "Kapitelfuchs", emoji: "🦊" },
  { minLevel: 30, title: "Schmökereule", emoji: "🦉" },
  { minLevel: 35, title: "Bücherbär", emoji: "🐻" },
  { minLevel: 40, title: "Seitenzauberer", emoji: "🧙" },
  { minLevel: 45, title: "Hüter der Bibliothek", emoji: "🏛️" },
  { minLevel: 50, title: "Bibliotheksdrache", emoji: "🐉" },
];

/**
 * Get the highest title a user has unlocked for a level
 * @param level The user's current level
 * @returns The matching level title
 */
export function getLevelTitle(level: number): LevelTitle {
  let result = LEVEL_TITLES[0];
  for (const entry of LEVEL_TITLES) {
    if (level >= entry.minLevel) result = entry;
  }
  return result;
}
