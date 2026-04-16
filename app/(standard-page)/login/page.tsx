"use client";

import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const handleDiscordSignIn = async () => {
    await authClient.signIn.social({
      provider: "discord",
      callbackURL: "/protected",
    });
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Sign in with Discord to access protected pages.
      </p>
      <button
        type="button"
        onClick={handleDiscordSignIn}
        className="mt-6 rounded-md bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        Sign in with Discord
      </button>
    </main>
  );
}
