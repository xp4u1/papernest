"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { updateCurrentPage } from "@/lib/actions/bookshelf";

/** Props of {@link ReadingProgressDrawer}. */
interface ReadingProgressDrawerProps {
  entryId: number;
  currentPage: number;
  totalPages: number | null;
}

/**
 * Bottom drawer to set the current page of a shelf entry. The page is clamped
 * to 0 and the book's page count when known; saving records the progress.
 */
export function ReadingProgressDrawer({
  entryId,
  currentPage,
  totalPages,
}: ReadingProgressDrawerProps) {
  const [pageInput, setPageInput] = React.useState(
    currentPage === 0 ? "" : String(currentPage),
  );
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  const pageNumber =
    pageInput === ""
      ? 0
      : Math.max(0, Math.min(totalPages ?? Infinity, Number(pageInput)));

  function adjust(amount: number) {
    setPageInput(
      String(
        Math.max(0, Math.min(totalPages ?? Infinity, pageNumber + amount)),
      ),
    );
  }

  async function handleSubmit() {
    await updateCurrentPage(entryId, pageNumber);
    setOpen(false);
    router.refresh();
  }

  const progress = totalPages ? Math.round((pageNumber / totalPages) * 100) : 0;

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button
          aria-label="Lesefortschritt bearbeiten"
          className="cursor-pointer p-1 text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-3 w-3" />
        </button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>Lesefortschritt</DrawerTitle>
            <DrawerDescription>
              Bis zu welcher Seite hast du gelesen?
            </DrawerDescription>
          </DrawerHeader>
          <div className="p-4 pb-0">
            <div className="flex items-center justify-center space-x-2">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0 rounded-full"
                onClick={() => adjust(-1)}
                disabled={pageNumber <= 0}
              >
                <Minus />
                <span className="sr-only">Weniger</span>
              </Button>
              <div className="flex-1 text-center">
                <div className="text-7xl font-bold tracking-tighter">
                  {pageNumber}
                </div>
                <div className="text-[0.70rem] text-muted-foreground uppercase">
                  {totalPages ? `von ${totalPages} Seiten` : "Seiten"}
                </div>
              </div>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0 rounded-full"
                onClick={() => adjust(1)}
                disabled={totalPages != null && pageNumber >= totalPages}
              >
                <Plus />
                <span className="sr-only">Mehr</span>
              </Button>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Input
                type="text"
                inputMode="numeric"
                min={0}
                max={totalPages ?? undefined}
                value={pageInput}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "" || /^\d+$/.test(val)) setPageInput(val);
                }}
                className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              {totalPages && (
                <span className="text-sm text-muted-foreground shrink-0">
                  von {totalPages}
                </span>
              )}
            </div>
            {totalPages && (
              <div className="mt-4 h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
          <DrawerFooter>
            <Button onClick={handleSubmit}>Speichern</Button>
            <DrawerClose asChild>
              <Button variant="outline">Abbrechen</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
