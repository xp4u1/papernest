"use client";

import { EyeOff } from "lucide-react";
import * as React from "react";

/**
 * Covers content that contains spoilers while the reader has spoilers hidden.
 *
 * With `active` false, or after the overlay was clicked, the children are shown
 * unchanged. Otherwise they are blurred behind an overlay button. Clicking the
 * overlay reveals the content for this page view only; it comes back on reload.
 */
export default function SpoilerOverlay({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const [revealed, setRevealed] = React.useState(false);

  if (!active || revealed) {
    return <>{children}</>;
  }

  return (
    <div className="relative">
      <div aria-hidden className="select-none blur-sm">
        {children}
      </div>

      <button
        type="button"
        onClick={() => setRevealed(true)}
        className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-2 bg-background/70 outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <EyeOff className="size-6 text-primary" aria-hidden />
        <span className="font-bold font-heading text-sm">Enthält Spoiler</span>
        <span className="text-xs text-muted-foreground">
          Klicke hier, um die Rezension anzuzeigen
        </span>
      </button>
    </div>
  );
}
