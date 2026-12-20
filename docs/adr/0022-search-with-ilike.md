# ADR-0022: Search with ILIKE and escaped input

**Status:** Accepted

## Topic

How users search books, users and forum posts.

## Decision to make

Choose the search technology: SQL pattern matching, PostgreSQL full-text search, a trigram index, or an external search engine.

## Options

1. `ILIKE '%query%'` on a few text columns, with user input sanitized (`sanitizeQuery`: null bytes removed, trimmed, capped at 100 characters, `\`, `%` and `_` escaped) (current approach).
2. PostgreSQL full-text search (`tsvector`, `to_tsquery`, GIN index).
3. `pg_trgm` trigram indexes with `ILIKE` or similarity search.
4. An external search engine (Meilisearch, Typesense, Elasticsearch).

## Decision

Option 1 for now. `globalSearch` (`lib/search.ts`) runs three `ILIKE` queries in parallel: books (title, description, ISBNs), users (username, name) and posts (title, content). Results are paged with `limit + 1` (ADR-0020). The query is sanitized before it is put into a pattern.

## Why

- The data volume is small, and a sequential scan is acceptable for now.
- `ILIKE` matches partial words, which suits names and titles better than word-based full-text search for this audience.
- No extra infrastructure. The search runs in the same database.

## Consequences

- `ILIKE '%…%'` cannot use a normal B-tree index. Search gets slower as tables grow; this is the main scaling risk of the decision.
- Search is substring-based, not ranked. Results are ordered by title or date, not relevance.
- Escaping `\`, `%` and `_` is required so user input cannot act as a wildcard. Any new search function must use the same sanitizer.
- The 100-character limit is a policy, not a database constraint.
- If search quality or speed becomes a problem, the next steps are trigram indexes (smallest change) or full-text search; a new ADR would record that.
