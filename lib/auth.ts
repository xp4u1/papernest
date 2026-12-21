import { db } from "@/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

/**
 * Reads `BETTER_AUTH_SECRET`, failing at startup if it is missing so that the
 * app never runs with an unset signing secret.
 *
 * @throws {Error} if the variable is unset or blank
 */
function requireAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) {
    console.error(
      "[auth] Missing BETTER_AUTH_SECRET. Refusing to start without a configured auth secret.",
    );
    throw new Error(
      "Missing required environment variable: BETTER_AUTH_SECRET",
    );
  }
  return secret;
}

/**
 * Server-side better-auth instance: Discord login stored through the Drizzle
 * adapter. The Discord username is copied into the `username` user field.
 * Served under `/api/auth` (see `app/api/auth/[...auth]/route.ts`).
 */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  basePath: "/api/auth",
  secret: requireAuthSecret(),
  plugins: [nextCookies()],
  socialProviders: {
    discord: {
      clientId: process.env.DISCORD_CLIENT_ID || "",
      clientSecret: process.env.DISCORD_CLIENT_SECRET || "",
      mapProfileToUser: (profile) => {
        return {
          username: profile.username,
        };
      },
    },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  user: {
    additionalFields: {
      username: {
        type: "string",
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      update: {
        before: async () => false,
      },
    },
  },
});
