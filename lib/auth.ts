import { db } from "@/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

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
        input: false,
      },
    },
  },
});
