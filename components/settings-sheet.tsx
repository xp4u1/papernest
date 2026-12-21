"use client";

import { useState, useTransition } from "react";
import { RiEyeOffLine, RiGlobalLine, RiLockLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  deleteAccount,
  updateHideSpoilers,
  updateProfileVisibility,
} from "@/lib/actions/settings";
import { PROFILE_VISIBILITY_OPTIONS } from "@/lib/profile-visibility-rules";
import type { ProfileVisibility } from "@/db/schema";
import { cn } from "@/lib/utils";

/**
 * Side sheet with the user's settings: profile visibility and hiding spoilers.
 * Each change is saved immediately; on failure the control reverts and shows an error.
 *
 * @param open - Whether the sheet is shown.
 * @param onOpenChange - Called when the sheet asks to open or close.
 * @param initialVisibility - The stored profile visibility when the sheet opened.
 * @param initialHideSpoilers - The stored spoiler setting when the sheet opened.
 */
export function SettingsSheet({
  open,
  onOpenChange,
  initialVisibility,
  initialHideSpoilers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialVisibility: ProfileVisibility;
  initialHideSpoilers: boolean;
}) {
  const [visibility, setVisibility] =
    useState<ProfileVisibility>(initialVisibility);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [hideSpoilers, setHideSpoilers] = useState(initialHideSpoilers);
  const [spoilerError, setSpoilerError] = useState<string | null>(null);
  const [spoilerPending, startSpoilerTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, startDeleteTransition] = useTransition();

  function confirmAccountDeletion() {
    setDeleteError(null);
    startDeleteTransition(async () => {
      // on success the action redirects, so a result only comes back on failure
      const result = await deleteAccount();
      if (result) {
        setDeleteError(result.error);
        setConfirmDelete(false);
      }
    });
  }

  function toggleHideSpoilers() {
    if (spoilerPending) return;
    const previous = hideSpoilers;
    const next = !previous;
    setHideSpoilers(next);
    setSpoilerError(null);
    startSpoilerTransition(async () => {
      const result = await updateHideSpoilers(next);
      if (!result.success) {
        setHideSpoilers(previous);
        setSpoilerError(result.error ?? "Speichern fehlgeschlagen");
      }
    });
  }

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
            Passe deine Profil- und App-Einstellungen an.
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

          <section className="flex flex-col gap-3">
            <h2 className="font-bold font-heading text-sm">Spoiler</h2>

            <Button
              type="button"
              variant="outline"
              role="switch"
              aria-checked={hideSpoilers}
              disabled={spoilerPending}
              onClick={toggleHideSpoilers}
              className={cn(
                "h-auto w-full justify-start gap-3 p-3 text-left whitespace-normal",
                hideSpoilers && "border-primary bg-primary/10",
              )}
            >
              <RiEyeOffLine className="mt-0.5 size-4 shrink-0" />
              <span className="flex flex-col gap-0.5">
                <span className="font-bold">Spoiler ausblenden</span>
                <span className="text-muted-foreground">
                  Rezensionen mit Spoilern werden verborgen. Ein Klick auf die
                  Rezension zeigt sie an.
                </span>
              </span>
            </Button>

            {spoilerError && (
              <p className="text-xs text-destructive">{spoilerError}</p>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-bold font-heading text-sm">Konto</h2>

            {confirmDelete ? (
              <div
                role="alertdialog"
                aria-label="Konto löschen bestätigen"
                className="flex flex-col gap-3 border-2 border-destructive p-3"
              >
                <p className="text-xs">
                  Dein Konto und alle deine Daten (Bücherregal, Beiträge,
                  Kommentare, Freundschaften, XP) werden unwiderruflich
                  gelöscht.
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={deletePending}
                    onClick={confirmAccountDeletion}
                  >
                    Endgültig löschen
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={deletePending}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Abbrechen
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDelete(true)}
                className="justify-start text-destructive"
              >
                Konto löschen
              </Button>
            )}

            {deleteError && (
              <p className="text-xs text-destructive">{deleteError}</p>
            )}
          </section>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
