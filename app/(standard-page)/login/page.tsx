"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/** Login page (`/login`): a single button that starts the Discord sign-in. */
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
        <h1 className="text-2xl font-semibold">Anmelden</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Melde dich bei einem bestehenden Konto an oder registriere dich, um
          Funktionen wie das Erstellen eines eigenen Bücherregals oder das
          Kommentieren von Beiträgen zu nutzen.
        </p>

        <Button onClick={handleDiscordSignIn} className="mt-6 text-md p-5">
          Mit Discord anmelden
        </Button>
      </div>
    </div>
  );
}
