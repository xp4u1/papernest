# ADR-0013: Tailwind CSS with shadcn/ui components owned by the repo

**Status:** Accepted

## Topic

How the UI is styled and where the UI building blocks come from.

## Decision to make

Choose a styling system and a component source: a component library installed as a dependency, a copy-in component set, or a custom design system.

## Options

1. Tailwind CSS 4 with shadcn/ui components copied into `components/ui/`, built on Radix UI primitives.
2. Tailwind CSS with a component library installed as a dependency (for example Chakra UI or Mantine).
3. CSS Modules or plain CSS with an own component set.
4. CSS-in-JS (for example styled-components or Emotion).

## Decision

Option 1: Tailwind CSS (`tailwindcss` 4.1 via `@tailwindcss/postcss`). The base components come from shadcn/ui and live in `components/ui/` (Avatar, Badge, Button, Card, Dialog, Drawer, Dropdown menu, Input, Input group, Sheet, Table, Textarea). Variants use `class-variance-authority`, class merging uses `cn()` (`clsx` + `tailwind-merge`). Interactive primitives come from the `radix-ui` package. The shadcn configuration is in `components.json`.

## Why

- shadcn components are copied into the repo, so the team can change them directly and no library upgrade can break the layout.
- Tailwind keeps styling next to the markup, and the team already uses its class names throughout the app.
- Radix gives accessible dialogs, menus and sheets without writing focus handling ourselves.

## Consequences

- The `components/ui/` folder is ours to maintain. Upstream shadcn fixes must be copied in by hand.
- Two icon libraries are used: `lucide-react` (most places) and `@remixicon/react` (for example settings and private profile icons). This is inconsistent and should be decided (see the open point below).
- Class strings are long and repeated. Shared patterns are extracted with `cva` only in the `ui` components.
- Dark mode classes exist in some components but the app is styled mainly for light mode; the decision on theming is open.
- The shadcn theme preset is kept in the team notes, not in the code; a new theme requires following the preset again.

**Open point:** pick one icon library and record the choice in a new ADR.
