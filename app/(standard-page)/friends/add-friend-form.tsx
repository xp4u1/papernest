"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addFriend } from "@/lib/actions/friends";

/** Form to send a friend request by username. Shows the error message on failure. */
export function AddFriendForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await addFriend(username);
    setLoading(false);
    if (result.success) {
      setUsername("");
      router.refresh();
    } else {
      setError(result.error ?? "Unbekannter Fehler");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Nutzername"
        />
        <Button type="submit" disabled={loading || !username.trim()}>
          Hinzufügen
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </form>
  );
}
