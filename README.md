# Papernest

## Quickstart

```bash
# Install dependencies
$ pnpm install

# Start development server
$ pnpm dev
```

## Environment Variables

Copy the example file and fill in values:

```bash
$ cp .env.example .env.local
```

Required and supported variables:

- `BETTER_AUTH_URL` (default local value: `http://localhost:3000`)
- `BETTER_AUTH_SECRET` (required, strong random value, at least 32 characters)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
