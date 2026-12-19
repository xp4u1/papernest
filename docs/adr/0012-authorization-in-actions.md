# ADR-0012: Authorization checked inside every action and page

**Status:** Accepted

## Topic

Where access rules (who may read or change what) are enforced.

## Decision to make

Choose the enforcement point: central middleware, route-level guards, database row-level security, or checks in each action and page.

## Options

1. Explicit checks in each server action and page (`getSession`, ownership filters in queries, role checks).
2. Next.js middleware that redirects unauthenticated users for a list of paths.
3. PostgreSQL row-level security policies.
4. A policy library (for example CASL) used throughout.

## Decision

Option 1: explicit checks in each action and page. The patterns in the code are:

- Ownership is part of the query: for example `removeFromBookshelf` looks up the entry with `eq(fields.userId, userId)`, so another user's entry is reported as "not found".
- Roles are read from the database on every call: `isCommunityMod(session.user.id)` in `lib/community-mod.ts`, which is used by actions (`approveEdit`, `revertEdit`, `createEvent`) and pages (`/moderation`, `/forum/new/event`).
- Pages that require a login call `auth.api.getSession` and `redirect("/login")`.
- Profile visibility is decided by a pure function (`canViewProfile`) called from the profile page.

## Why

- Server actions are public HTTP endpoints (ADR-0003). Each action must check access anyway, so duplicating a check in middleware would not be enough.
- Rules sit next to the data they protect, which makes them easy to review and test (`*.test.ts` in `lib/actions/`).
- Reading the mod flag from the database per call means revoking a moderator takes effect immediately, without waiting for a session refresh.

## Consequences

- Every new action or page must repeat the check. Forgetting one is a security bug, so reviews must look for it. There is no central place that lists all protected routes.
- Hiding a page in the UI is not protection; the action or page must check again.
- Database queries per request grow (one extra query for role checks on moderation pages and in the navbar).
- Tests for access rules are needed per action (for example `forum/new/event/actions.test.ts` and `lib/actions/moderation.test.ts`).
- Row-level security is not used, so a direct database connection bypasses all rules.
