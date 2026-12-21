# Contributing

Thank you for your interest in contributing to the Papernest! Feel free to open issues or PRs.

## Prerequisites

- [Node.js](https://nodejs.org/) (version >=24)
- [pnpm](https://pnpm.io/)
- [Docker](https://www.docker.com/)

## Getting Started

1. Clone the repository:

   ```bash
   git clone https://github.com/xp4u1/papernest
   cd papernest
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Configure database connection:

   ```bash
   cp .env.template .env
   ```

   Generate a strong password (for example `openssl rand -hex 32`), update the `your_password` entries in `.env`, then start the database and create the tables:

   ```bash
   docker compose up -d
   pnpm exec drizzle-kit migrate
   ```

4. Configure OAuth:

   Create a better-auth secret (for example `openssl rand -hex 32`) and add it to your `.env` file.
   To use the Discord social provider you need to follow the setup steps from the [better-auth documentation](https://better-auth.com/docs/authentication/discord) and add the client id and client secret to your `.env` file.

5. Start the development server:

   ```bash
   pnpm dev
   ```

## Development

### Common Commands

```bash
pnpm install   # Install dependencies
pnpm dev       # Start live server for development
pnpm lint      # Run ESLint
pnpm format    # Format code with Prettier
pnpm test      # Run tests
```

### Running the Server

1. Start the development server (`pnpm dev`)
2. Open <http://localhost:3000> in your browser

### Database

Database interactions are handled by [Drizzle ORM](https://orm.drizzle.team/docs/overview). If you modify the schema (`db/schema.ts`), ensure your development database has the latest migrations applied and generate new migrations for your changes.

To fill the development database with sample books, authors, users and posts, run `pnpm db:seed`. It replaces the previous seed data on every run. Set `SEED_USERNAME` to your own Discord username to make your account a friend of a seed user with a book on its shelf.

```bash
pnpm exec drizzle-kit generate   # Generate migrations
pnpm exec drizzle-kit migrate    # Migrate database
pnpm exec drizzle-kit studio     # Interactive editor
```

## Code Style

- Code is formatted with Prettier (run `pnpm format` before committing)
- Linting is enforced with ESLint (run `pnpm lint` to check)

## Architecture Overview

Architecture decisions are recorded as ADRs in [`docs/adr/`](docs/adr/).

## Submitting Changes

1. Fork the repository and create a branch for your changes
2. Make your changes and ensure tests pass (`pnpm test`)
3. Commit early and often: Use small, focused commits that make reviewing easier
4. Use [Conventional Commits](https://www.conventionalcommits.org) for commit messages. Examples:
   - feat(auth): add login endpoint
   - fix(api): handle null response
   - docs(readme): update usage
5. Run `pnpm lint` and `pnpm format` to ensure code style compliance
6. Rebase your branch onto the branch you want to merge into
7. Submit a pull request with a clear description of your changes

For bug fixes, please include a test case that demonstrates the fix when possible.
