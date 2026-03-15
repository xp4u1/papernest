import { createAuthClient } from "better-auth/react";

/**
 * Client-side better-auth instance used by App Router client components.
 */
export const authClient = createAuthClient({
  basePath: "/api/auth",
});
