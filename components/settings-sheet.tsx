"use client";

import { useState, useTransition } from "react";
import { RiGlobalLine, RiLockLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { updateProfileVisibility } from "@/lib/actions/settings";
import { PROFILE_VISIBILITY_OPTIONS } from "@/lib/profile-visibility-rules";
import type { ProfileVisibility } from "@/db/schema";
import { cn } from "@/lib/utils";

export function SettingsSheet({
  open,
  onOpenChange,
  initialVisibility,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialVisibility: ProfileVisibility;
}) {
  const [visibility, setVisibility] =
    useState<ProfileVisibility>(initialVisibility);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function select(next: ProfileVisibility) {
    if (next === visibility || isPending) return;
    const previous = visibility;
    setVisibility(next);
    setError(null);
    startTransition(async () => {
      const result = await updateProfileVisibility(next);
      if (!result.success) {
        setVisibility(previous);
        setError(result.error ?? "Speichern fehlgeschlagen");
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle className="text-lg font-bold font-heading">
            Einstellungen
          </SheetTitle>
          <SheetDescription>
            Lege fest, wer dein Profil einsehen darf.
          </SheetDescription>
        </SheetHeader>

        <SheetBody>
          <section className="flex flex-col gap-3">
            <h2 className="font-bold font-heading text-sm">
              Profil-Sichtbarkeit
            </h2>

            {PROFILE_VISIBILITY_OPTIONS.map((option) => {
              const selected = visibility === option.value;
              const Icon =
                option.value === "public" ? RiGlobalLine : RiLockLine;
              return (
                <Button
                  key={option.value}
                  type="button"
                  variant="outline"
                  role="radio"
                  aria-checked={selected}
                  disabled={isPending}
                  onClick={() => select(option.value)}
                  className={cn(
                    "h-auto w-full justify-start gap-3 p-3 text-left whitespace-normal",
                    selected && "border-primary bg-primary/10",
                  )}
                >
                  <Icon className="mt-0.5 size-4 shrink-0" />
                  <span className="flex flex-col gap-0.5">
                    <span className="font-bold">{option.label}</span>
                    <span className="text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                </Button>
              );
            })}

            {error && <p className="text-xs text-destructive">{error}</p>}
          </section>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
