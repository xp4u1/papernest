# ADR-0028: German user interface, English code and documentation

**Status:** Accepted

## Topic

Which language is used for the user-facing text and which for code, comments and documentation.

## Decision to make

Choose the language of the UI text, validation messages, identifiers, comments and project documents, and whether to prepare for translation.

## Options

1. German for all user-facing text (pages, buttons, validation and error messages, changelog labels); English for identifiers, code comments, docstrings and documentation (current approach).
2. English for everything.
3. Full internationalization (i18n library with message catalogs for German and English).
4. German for everything, including code.

## Decision

Option 1. Examples: validation errors in `parse*` functions (`"Bitte gib einen Titel ein."`), action errors (`"Nicht eingeloggt"`), UI labels (`LABELS` in the editor forms), and the field labels used in the changelog (`FIELD_LABELS`). Identifiers, types, comments and docstrings are in English. The `<html lang>` attribute is `"de"` in `app/layout.tsx`, matching the UI language.

## Why

- The community and the product are German-speaking; the UI is for them.
- English is the usual language for code, libraries and open-source contributors.
- Full i18n is not needed yet and would add a catalog to maintain for every new string.

## Consequences

- Text is not translatable without a refactor: strings live inside components and parsers. A future i18n effort would touch many files.
- Contributors who are not German speakers cannot change UI text reliably.
- Error messages are part of the parser code, so they are tested together with the rules.
