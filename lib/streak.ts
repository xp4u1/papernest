import { db } from "@/db";
import { sql } from "drizzle-orm";

/**
 * Streak of consecutive reading days
 * @type {Streak}
 */
export type Streak = {
  current: number;
  best: number;
};

/**
 * Fetch the reading streak of a user from their page and status activity
 * Computed in SQL: distinct days, grouped into runs of consecutive days (gaps-and-islands).
 * The current streak stays alive until the end of yesterday's run, so it counts if today is still empty.
 * Forum activity does not count, page events without progress are ignored.
 * shortcut: the day is the DB session's date of created_at, upgrade to a per-user timezone if users in other zones see off-by-one days
 * @param userId ID of the user
 * @returns The current and best streak in days
 */
export async function getUserStreak(userId: string): Promise<Streak> {
  const result = await db.execute<Streak>(sql`
    WITH days AS (
      SELECT DISTINCT created_at::date AS day
      FROM activity_event
      WHERE actor_user_id = ${userId}
        AND (
          activity_type = 'status'
          OR (
            activity_type = 'page'
            AND (payload->>'endPage')::int > (payload->>'startPage')::int
          )
        )
    ),
    islands AS (
      SELECT day, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS grp
      FROM days
    ),
    runs AS (
      SELECT MAX(day) AS end_day, COUNT(*) AS len
      FROM islands
      GROUP BY grp
    )
    SELECT
      COALESCE(MAX(CASE WHEN end_day >= CURRENT_DATE - 1 THEN len END), 0)::int AS current,
      COALESCE(MAX(len), 0)::int AS best
    FROM runs
  `);

  return result.rows[0];
}
