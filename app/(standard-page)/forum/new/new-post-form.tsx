"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormEvent, useState, useTransition } from "react";
import { createPost } from "./actions";

/**
 * Form for a new forum post. Submits through a transition so that the entered
 * values stay in the form when the action returns an error.
 *
 * @param bookId - Id of the book to link the post to, from the `book` query parameter.
 */
export default function NewPostForm({ bookId }: { bookId?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await createPost(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {bookId && <input type="hidden" name="book" value={bookId} />}

      <Input name="title" placeholder="Titel" className="bg-background" />

      <Textarea
        rows={6}
        name="content"
        placeholder="Beitragstext"
        className="bg-background"
      ></Textarea>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="flex w-full justify-end">
        <Button color="primary" disabled={isPending}>
          Posten
        </Button>
      </div>
    </form>
  );
}
