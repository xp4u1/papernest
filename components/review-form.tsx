"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MAX_RATING, MIN_RATING } from "@/lib/reviews";
import { Check, Star } from "lucide-react";
import { FormEvent, useState, useTransition } from "react";

/** Selectable star values, from {@link MIN_RATING} to {@link MAX_RATING}. */
const RATING_VALUES = Array.from(
  { length: MAX_RATING - MIN_RATING + 1 },
  (_, index) => MIN_RATING + index,
);

/** Result of a review form action: an error for the form, or nothing when it redirects. */
export type ReviewFormResult = { error: string } | undefined;

/** Values that pre-fill the review form when editing an existing review. */
export type ReviewFormInitialValues = {
  title: string;
  content: string;
  rating: number;
  hasSpoiler: boolean;
};

/**
 * Form for writing or editing a review. Shared by the create page and the edit page.
 *
 * Submits through a transition so that the entered values stay in the form
 * when the action returns an error. `bookId` is only needed when creating.
 */
export default function ReviewForm({
  action,
  submitLabel,
  bookId,
  initial,
}: {
  action: (formData: FormData) => Promise<ReviewFormResult>;
  submitLabel: string;
  bookId?: number;
  initial?: ReviewFormInitialValues;
}) {
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState<number | null>(initial?.rating ?? null);
  const [hasSpoiler, setHasSpoiler] = useState(initial?.hasSpoiler ?? false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await action(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {bookId !== undefined && (
        <input type="hidden" name="book" value={bookId} />
      )}

      <Input
        name="title"
        placeholder="Titel"
        defaultValue={initial?.title}
        className="bg-background"
      />

      <Textarea
        rows={8}
        name="content"
        placeholder="Deine Rezension"
        defaultValue={initial?.content}
        className="bg-background"
      ></Textarea>

      <div className="flex flex-col gap-2">
        <span id="rating-label" className="text-xs text-muted-foreground">
          Bewertung
        </span>
        <div
          role="radiogroup"
          aria-labelledby="rating-label"
          className="flex gap-1"
        >
          <input type="hidden" name="rating" value={rating ?? ""} />
          {RATING_VALUES.map((value) => {
            const filled = rating !== null && value <= rating;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} ${value === 1 ? "Stern" : "Sterne"}`}
                onClick={() => setRating(value)}
                className="cursor-pointer rounded-none p-0.5 focus-visible:ring-1 focus-visible:ring-ring outline-none"
              >
                <Star
                  aria-hidden
                  className={
                    filled
                      ? "size-6 fill-primary text-primary"
                      : "size-6 text-muted-foreground"
                  }
                />
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          name="spoiler"
          className="sr-only"
          checked={hasSpoiler}
          onChange={(event) => setHasSpoiler(event.target.checked)}
        />
        <span
          aria-hidden
          className={
            hasSpoiler
              ? "flex size-4 items-center justify-center border border-primary bg-primary text-primary-foreground"
              : "flex size-4 items-center justify-center border border-input bg-background"
          }
        >
          {hasSpoiler && <Check className="size-3" />}
        </span>
        Enthält Spoiler
      </label>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="flex w-full justify-end">
        <Button color="primary" disabled={isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
