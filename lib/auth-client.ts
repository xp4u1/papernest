import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { auth } from "./auth";

/**
 * Client-side better-auth instance used by App Router client components.
 */
export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [inferAdditionalFields<typeof auth>()],
});
