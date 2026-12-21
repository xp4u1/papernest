# Architecture Decision Records

This folder records the architecture decisions of Papernest: what had to be decided, which options were considered, what we chose, and what follows from that choice.

## Format

Each record has these sections:

- **Topic**: the area the decision covers.
- **Decision to make**: the question in one or two sentences.
- **Options**: the alternatives that were considered.
- **Decision**: what we chose, and where it lives in the code.
- **Why**: the reasons. Records marked "(proposed, to confirm)" were written from the code and the team's summary and are waiting for correction.
- **Consequences**: what follows from the choice, including the costs and known problems.

Status is either `Accepted` or, when a decision is replaced, `Superseded by ADR-XXXX`. To change a decision, write a new record and mark the old one as superseded instead of editing its content.

## Index

### Language, framework and structure

- [ADR-0001: TypeScript for the whole codebase](0001-typescript.md)
- [ADR-0002: Next.js App Router as a full-stack monolith](0002-nextjs-app-router-monolith.md)
- [ADR-0003: Server actions as the write path](0003-server-actions-as-write-path.md)
- [ADR-0004: Server-side validation with hand-written parse functions](0004-validation-without-schema-library.md)
- [ADR-0026: Pure rules in separate modules from database access](0026-pure-rules-split-from-database-modules.md)

### Data

- [ADR-0005: PostgreSQL as the only datastore](0005-postgresql.md)
- [ADR-0006: Drizzle ORM with the schema in code](0006-drizzle-orm.md)
- [ADR-0007: Migration workflow](0007-migration-workflow.md)
- [ADR-0015: Forum post as the base entity; events and reviews extend it](0015-post-as-base-entity.md)
- [ADR-0016: Invariants enforced in the database](0016-database-enforced-invariants.md)
- [ADR-0017: Community edits recorded in a changelog, with moderator approval and revert](0017-changelog-and-moderation.md)
- [ADR-0018: Activity feed with denormalized payloads](0018-activity-feed-denormalized-payloads.md)
- [ADR-0019: Derived values computed on read](0019-derived-values-computed-on-read.md)
- [ADR-0020: Pagination with limit plus one and a page cap](0020-pagination-limit-plus-one.md)
- [ADR-0021: OpenLibrary as a source of suggestions, not a mirror](0021-openlibrary-as-suggestion-source.md)
- [ADR-0022: Search with ILIKE and escaped input](0022-search-with-ilike.md)
- [ADR-0023: Time zone and date handling](0023-time-zones-and-date-handling.md)
- [ADR-0030: Book series as text with a position on the book](0030-book-series-as-text-with-position.md)

### Security and access

- [ADR-0011: Authentication with better-auth and Discord OAuth](0011-authentication-better-auth-discord.md)
- [ADR-0012: Authorization checked inside every action and page](0012-authorization-in-actions.md)
- [ADR-0025: Spoiler hiding in the client](0025-spoilers-hidden-on-the-client.md)
- [ADR-0029: Configuration and secrets through environment variables](0029-config-and-secrets-via-environment.md)
- [ADR-0031: Account deletion by deleting the user row](0031-account-deletion-by-cascade.md)

### User interface

- [ADR-0013: Tailwind CSS with shadcn/ui components owned by the repo](0013-tailwind-and-shadcn-ui.md)
- [ADR-0014: Forms with native FormData and React transitions](0014-forms-with-formdata-and-transitions.md)
- [ADR-0024: Unsaved book editor state kept in sessionStorage](0024-client-drafts-in-session-storage.md)
- [ADR-0028: German user interface, English code and documentation](0028-language-german-ui-english-code.md)

### Build, delivery and quality

- [ADR-0008: Migrations run at container startup](0008-migrations-on-container-start.md)
- [ADR-0009: Docker image with the Next.js standalone build](0009-docker-standalone-image.md)
- [ADR-0010: CI/CD and deployment with GitHub Actions, GHCR and Dokploy](0010-ci-cd-and-deployment.md)
- [ADR-0027: Testing strategy](0027-testing-strategy.md)
