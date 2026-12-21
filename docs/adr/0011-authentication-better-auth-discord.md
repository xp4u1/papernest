# ADR-0011: Authentication with better-auth and Discord OAuth

**Status:** Accepted

## Topic

How users sign in, where sessions and accounts are stored, and which identity provider is used.

## Decision to make

Choose an authentication library, the identity providers to support, and the session storage.

## Options

1. better-auth with the Discord social provider and the Drizzle adapter (sessions and accounts in PostgreSQL).
2. Auth.js (NextAuth) with the same provider.
3. Clerk or Auth0 (hosted identity service).
4. Own username and password implementation.
5. Email magic links or passwordless login.

## Decision

Option 1: better-auth (`better-auth` 1.7.31, `@better-auth/drizzle-adapter` 1.7.31). The only login method is Discord OAuth (`socialProviders.discord`). Sessions and accounts are rows in the `session`, `account` and `verification` tables. The session cookie is set through the `nextCookies()` plugin. The Discord username is mapped to the app's `username` field (`mapProfileToUser`). The field is declared as `input: true`, and a `databaseHooks.user.update.before` hook returns `false`, which cancels every later update of the user row made through better-auth.

Configuration lives in `lib/auth.ts`, and the client in `lib/auth-client.ts`. The auth endpoint is mounted at `/api/auth`.

## Why

- A lot of people already have a Discord account, so a single OAuth provider lets them sign in without creating yet another account.
- Discord also makes it easy to create a community Discord server for Papernest in the future, and users can connect the two with the same login.
- We do not want to handle passwords at all. Sending emails is expensive, and we do not want to keep track of passwords, two-factor authentication, password resets and the related support requests.
- better-auth integrates with Drizzle and Next.js without a hosted service, so user data stays in our database.
- The username from Discord gives every user a stable public handle used in URLs (`/user/<username>`).

## Consequences

- Users without a Discord account cannot sign up. This is a product decision and a barrier that should be tracked.
- The app depends on Discord being available for logins. Existing sessions keep working without Discord.
- The auth secret (`BETTER_AUTH_SECRET`) is mandatory; `lib/auth.ts` refuses to start without it.
- Usernames come from Discord and are unique in the database (`user.username` is `unique`). Renaming on Discord does not automatically update the app, because the update hook blocks username changes through better-auth.
- Adding another provider is cheap (one more `socialProviders` entry), but account linking rules must then be decided.
- `auth.api.getSession` is called in many places (every protected page and action). Its cost is part of every request.
