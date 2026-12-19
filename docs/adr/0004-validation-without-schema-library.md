# ADR-0004: Server-side validation with hand-written parse functions

**Status:** Accepted

## Topic

How input from forms and actions is validated and turned into typed values.

## Decision to make

Choose a validation approach, and decide where it runs.

## Options

1. Hand-written `parse*` functions per form in `lib/`, returning `{ ok: true, fields } | { ok: false, error }` (current approach).
2. zod schemas shared between client and server.
3. valibot, yup or another schema library.
4. Validation only in the browser (HTML attributes and client code).

## Decision

Option 1 on the server, with no schema library. Examples: `parseBookForm` (`lib/book-editor.ts`), `parseAuthorForm` (`lib/author-editor.ts`), `parseReviewFields` (`lib/reviews.ts`), `parseEventDate` (`lib/events.ts`). Every action calls its parser before writing. The browser may also show HTML constraints (`required`, `maxLength`), but these are only hints.

## Why

- The rules are small and specific (ISBN check digits, https-only cover URLs, a 1–5 rating, German messages). Hand-written checks are readable and need no dependency.
- The parsers are pure functions, so they are unit tested directly (`lib/*.test.ts`).
- Server actions are reachable by anyone (ADR-0003), so validation on the server is the trust boundary. The team chose to keep this boundary explicit rather than share schemas.

## Consequences

- Every new form needs a parser and tests. This is more code than with a schema library, but each rule is visible in one place.
- Client and server rules can drift. The mitigation is that the server always decides and the client only shows the returned error.
- No automatic type inference from a schema. Parsers return explicit TypeScript types instead.
- Validation error messages are German and live in the parser, so translating the UI would mean changing each parser.
