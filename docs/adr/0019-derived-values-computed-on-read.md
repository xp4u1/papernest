# ADR-0019: Derived values (levels, XP, streaks, ratings) computed on read

**Status:** Accepted

## Topic

Which numbers shown in the app are stored and which are calculated when needed.

## Decision to make

Choose between storing derived values (level, streak, average rating) and computing them from source data each time.

## Options

1. Store only source values (total XP, activity rows, review rows) and compute levels, streaks and averages on read (current approach, with one exception: total XP is an accumulated stored value).
2. Store derived values and update them on every change (denormalized counters, cached columns).
3. Compute everything in SQL views or materialized views refreshed by a job.

## Decision

Option 1, with these specifics:

- Level and progress are computed from total XP in code: `getLevelInfo` in `lib/xp.ts`. The total is stored in `user_xp.total_xp` and incremented with an upsert (`addXp`).
- The reading streak is computed in SQL on every request (gaps-and-islands over distinct days, `lib/streak.ts`).
- The average community rating is computed with `avg` and `count` in `getBookReviewStats`.
- The reading heatmap is aggregated in the page component from activity rows.

XP rewards are constants in `XP_REWARDS`, applied by actions when something happens.

## Why

- Changing the level curve or the streak rule does not need a data migration; the new rule applies to all users at once.
- Counters that are updated on each change are easy to get wrong after bugs or direct writes.
- The data volume is small enough that on-read computation is fast (to be measured as data grows).

## Consequences

- Total XP is the only stored score. If an XP rule changes, existing totals are not recalculated; a migration would be needed to change history.
- Streak and rating queries run on every profile or book page view. Indexes on the relevant columns matter, and the cost must be watched as data grows.
- The day boundary for streaks uses the database session date (`created_at::date`), which can be off for users in other time zones. This is recorded as a shortcut in the code.
- The XP grant and the activity write are separate statements, not in one transaction, so a failure between them can leave the two out of step.
