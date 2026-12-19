# ADR-0023: Time zone and date handling

**Status:** Accepted

## Topic

How dates and times are stored, entered and displayed, especially event start times and "day" boundaries.

## Decision to make

Choose the storage format, the time zone used for display and input, the date library, and the day boundary used for daily statistics.

## Options

1. Store timestamps in UTC (`timestamp` in PostgreSQL); convert on input and output. Event times are entered and displayed in `Europe/Berlin` with luxon; the heatmap day rolls over at 04:00 local time (current approach).
2. Store the user's time zone per user and convert everything per user.
3. Store local time strings without zone.
4. Use `date-fns` or the native `Intl` API without luxon.

## Decision

Option 1:

- Timestamps are stored as `timestamp` columns created with `defaultNow()`.
- Event input (`datetime-local`) is parsed in `EVENT_TIME_ZONE = "Europe/Berlin"` (`parseEventDate`), and output is formatted in the same zone (`formatEventDate`, `formatEventDay`), using luxon.
- Relative times ("vor 2 Stunden") use luxon with `de-DE`.
- The reading heatmap treats hours before 04:00 as the previous day, so late-night reading counts for that day.

## Why

- The community is German and events happen in German time; a single fixed zone avoids asking every user for their time zone.
- UTC storage avoids ambiguity during daylight-saving changes for stored instants.
- luxon handles time zones and German formatting in one library.

## Consequences

- Users outside Germany see German local times for events, which is intended for this community but would need a per-user setting later.
- The streak calculation uses the database session date (`created_at::date`), which is not the Berlin date. A known off-by-one risk is recorded in the code (ADR-0019).
- The heatmap uses the browser's local time, so it can disagree with the server's day boundary for other users.
- Timestamp columns are `timestamp without time zone`. The app must always write UTC for this to be correct; this is an implicit convention that the database does not enforce.
