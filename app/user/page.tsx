import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

/** `/user`: redirects to the signed-in user's own profile, or to `/login`. */
export default async function ProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  redirect(!session?.session ? "/login" : `/user/${session.user.username}`);
}
