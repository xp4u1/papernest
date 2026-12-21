# Papernest

**Papernest** is a community platform for book lovers. Keep track of what you read, talk about books with others, review them, and see what your friends are reading. It is built with Next.js and PostgreSQL and signs users in with Discord.

Book data comes from [OpenLibrary](https://openlibrary.org): look up a book by its ISBN, and the app fills in the title, authors, cover and metadata. Community members can then improve the data, and moderators approve the changes.

- **Bookshelf:** Add books as want to read, reading or completed. Track your current page while you read.
- **Discovery:** Search books, users and forum posts from one search box. Every book has its own page with cover, description, authors and series position.
- **Forum:** Start discussions, write reviews with a rating, and organize reading nights and other events. Comments can be nested into threads.
- **Spoiler protection:** Reviews can be marked as containing spoilers, and their text is hidden until the reader reveals it.
- **Friends and activity:** Add friends, see their recent activity, and control who can see your profile and reading progress (everyone or friends only).
- **Progress:** Earn experience points for adding books, reading pages, posting and commenting. Levels and a reading streak show your progress.
- **Community editing:** Suggest corrections to books and authors. Every change is logged in a changelog, and moderators can approve or revert it.

## Quickstart

You need [Node.js](https://nodejs.org/) 24 or newer, [pnpm](https://pnpm.io/) and [Docker](https://www.docker.com/).

```bash
# Install dependencies
$ pnpm install

# Create the environment file and fill in the values (see Configuration)
$ cp .env.template .env

# Start PostgreSQL
$ docker compose up -d

# Create the tables
$ pnpm exec drizzle-kit migrate

# Optional: fill the database with sample books, users and posts
$ pnpm db:seed

# Start the development server
$ pnpm dev
```

Open <http://localhost:3000> in your browser.

> [!NOTE]
> Sign-in uses Discord. Add `http://localhost:3000/api/auth/callback/discord` as a redirect URL in your Discord application, and put its client ID and secret in `.env`.

> [!CAUTION]
> `pnpm db:seed` deletes the previous seed data on every run and refuses to run when `NODE_ENV` is `production`. Seed users have no Discord account and cannot sign in. Only run it against a development database.

## Configuration

Copy `.env.template` to `.env` and set these values:

```bash
# PostgreSQL connection
DATABASE_URL="postgres://postgres:your_password@127.0.0.1:5432/papernest"

# Used by docker compose to create the database account
POSTGRES_PASSWORD="your_password"

# Authentication
BETTER_AUTH_SECRET="your_random_secret"
DISCORD_CLIENT_ID="your_discord_client_id"
DISCORD_CLIENT_SECRET="your_discord_client_secret"
```

Generate the secret with `openssl rand -hex 32`. The app refuses to start without `BETTER_AUTH_SECRET`.

To put your own account on the seeded shelf and friend list, set `SEED_USERNAME` to your Discord username after you have signed in once.

## Docker

The [Dockerfile](./Dockerfile) builds a standalone image. Migrations run when the container starts, so the database schema is always up to date with the image.

## Architecture

The decisions behind the stack are recorded as ADRs in [`docs/adr/`](docs/adr/). The most important ones:

- [TypeScript](docs/adr/0001-typescript.md) for the whole codebase
- [Next.js App Router](docs/adr/0002-nextjs-app-router-monolith.md) as one full-stack application
- [Server actions](docs/adr/0003-server-actions-as-write-path.md) as the write path
- [PostgreSQL](docs/adr/0005-postgresql.md) with [Drizzle ORM](docs/adr/0006-drizzle-orm.md)
- [better-auth with Discord](docs/adr/0011-authentication-better-auth-discord.md) for sign-in

The UI is in German. Code, comments and documentation are in English ([ADR-0028](docs/adr/0028-language-german-ui-english-code.md)).

## Development

The [contributing guide](CONTRIBUTING.md) has more details on development, including commands, the database workflow, code style and how to submit changes.
