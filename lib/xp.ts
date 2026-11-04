import { db } from "@/db";
import { userXp } from "@/db/schema";
import { sql } from "drizzle-orm";

/**
 * Fixed amount of XP granted for each action
 */
export const XP_REWARDS = {
  bookAdded: 5,
  per10Pages: 2,
  bookCompleted: 50,
  forumPost: 10,
  comment: 3,
  friendAccepted: 10,
} as const;

/**
 * Level progress derived from a user's total XP
 * @type {LevelInfo}
 */
export type LevelInfo = {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  totalXP: number;
};

/**
 * Calculate the XP needed to advance from a level to the next one
 * @param level The current level
 * @returns XP required for the next level
 */
export function xpForNextLevel(level: number): number {
  return 100 + 50 * (level - 1);
}

/**
 * Calculate the level and the progress within it from a total XP value
 * @param totalXP Total XP of the user
 * @returns The level and the progress towards the next level
 */
export function getLevelInfo(totalXP: number): LevelInfo {
  let level = 1;
  let xpIntoLevel = totalXP;

  while (xpIntoLevel >= xpForNextLevel(level)) {
    xpIntoLevel -= xpForNextLevel(level);
    level++;
  }

  return {
    level,
    xpIntoLevel,
    xpForNext: xpForNextLevel(level),
    totalXP,
  };
}

/**
 * Calculate the XP for a reading session
 * Every 10-page boundary crossed counts once, moving backwards grants nothing
 * @param startPage The page before the reading session
 * @param endPage The page after the reading session
 * @returns XP earned for the reading session
 */
export function xpForPages(startPage: number, endPage: number): number {
  if (endPage <= startPage) return 0;

  const steps = Math.floor(endPage / 10) - Math.floor(startPage / 10);
  return steps * XP_REWARDS.per10Pages;
}

/**
 * Add XP to a user, creating their XP entry on the first reward
 * @param userId ID of the user receiving the XP
 * @param amount Amount of XP to add
 * @returns {Promise<void>}
 */
export async function addXp(userId: string, amount: number): Promise<void> {
  if (amount <= 0) return;

  await db
    .insert(userXp)
    .values({ userId, totalXP: amount })
    .onConflictDoUpdate({
      target: userXp.userId,
      set: {
        totalXP: sql`${userXp.totalXP} + ${amount}`,
        updatedAt: new Date(),
      },
    });
}

/**
 * Fetch the level progress of a user
 * Users without an XP entry count as having 0 XP
 * @param userId ID of the user
 * @returns The level and the progress towards the next level
 */
export async function getUserLevel(userId: string): Promise<LevelInfo> {
  const entry = await db.query.userXp.findFirst({
    where: (fields, { eq }) => eq(fields.userId, userId),
  });

  return getLevelInfo(entry?.totalXP ?? 0);
}
