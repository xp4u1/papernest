import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

/**
 * App Router auth endpoint handlers backed by better-auth.
 */
const { GET, POST } = toNextJsHandler({
  handler: auth.handler,
});

export { GET, POST };
