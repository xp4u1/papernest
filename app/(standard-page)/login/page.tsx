"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const handleDiscordSignIn = async () => {
    await authClient.signIn.social({
      provider: "discord",
      callbackURL: "/home",
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex w-full max-w-lg flex-col">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Sign in to an existing account or register to access features like
          creating your own bookshelf or commenting on posts.
        </p>

        <Button onClick={handleDiscordSignIn} className="mt-6 text-md p-5">
          Sign in with Discord
        </Button>
      </div>
    </div>
  );
}
