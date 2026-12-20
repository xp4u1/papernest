# ADR-0014: Forms with native FormData and React transitions

**Status:** Accepted

## Topic

How forms are built, submitted and show errors.

## Decision to make

Choose whether to use a form library (react-hook-form, TanStack Form), a schema library in the forms, or native form handling with server actions.

## Options

1. Native `<form>` elements, values read from `FormData`, submitted to a server action via `startTransition` or `<Form action>`; errors returned in the action result.
2. react-hook-form with zod resolver.
3. TanStack Form.
4. Uncontrolled forms with plain `fetch` to route handlers.

## Decision

Option 1. Forms read their values from `FormData` (`new FormData(event.currentTarget)`) and call a server action inside `startTransition`. The error text returned by the action is shown in a `role="alert"` paragraph, and the entered values stay in the DOM because the form is not reset. Examples: `NewPostForm`, `ReviewForm`, `AuthorEditorForm`, `BookEditorForm`. `next/form` is used where a plain action suffices (`ForumCommentSection`).

## Why

- Forms match the server action design (ADR-0003): the same `FormData` object goes to the server and to the parser (ADR-0004).
- No extra client-side state library; the forms stay small.
- Keeping the user's values after an error works with uncontrolled inputs and `defaultValue`.

## Consequences

- Client-side field-level validation (messages under each field) is not provided. Errors are shown for the whole form and only after a round trip.
- Some forms need manual state for extra fields (rating stars, spoiler checkbox) because they are not plain inputs.
- Forms are not reset after success where the app redirects; forms that stay on the page (the author editor) manage their own success message.
- The book editor needed extra code to survive navigation (see ADR-0024), because the form state lives only in the DOM.
