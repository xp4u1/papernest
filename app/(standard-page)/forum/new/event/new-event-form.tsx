"use client";

import EventAuthorPicker from "@/components/event-author-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormEvent, useState, useTransition } from "react";
import { createEvent } from "./actions";

/**
 * Event editor form. Submits through a transition so that the entered values
 * stay in the form when the action returns an error. Selected authors are
 * submitted via the hidden inputs rendered by {@link EventAuthorPicker}.
 */
export default function NewEventForm() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await createEvent(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Input name="title" placeholder="Titel" className="bg-background" />

      <Textarea
        rows={6}
        name="content"
        placeholder="Beschreibung"
        className="bg-background"
      ></Textarea>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="flex flex-col gap-2 text-xs text-muted-foreground">
          Datum und Uhrzeit
          <Input
            type="datetime-local"
            name="startsAt"
            className="bg-background text-foreground"
          />
        </label>

        <label className="flex flex-col gap-2 text-xs text-muted-foreground">
          Ort
          <Input
            name="location"
            placeholder="z. B. Frankfurter Buchmesse, Halle 4.1"
            className="bg-background text-foreground"
          />
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">Autoren</span>
        <EventAuthorPicker />
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="flex w-full justify-end">
        <Button color="primary" disabled={isPending}>
          Event veröffentlichen
        </Button>
      </div>
    </form>
  );
}
