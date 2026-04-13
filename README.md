# DJ Set Architect

Plan intelligent DJ sets using harmonic mixing (Camelot wheel), dynamic BPM matching, energy arcs, and controller-specific transition suggestions.

## Tech Stack

- **Next.js 16** (App Router, TypeScript, strict mode)
- **Tailwind CSS v4** (CSS-first config)
- **shadcn/ui** (zinc base color)
- **Supabase** (Postgres + Auth + Storage)
- **Drizzle ORM**
- **Essentia.js** (WebAssembly audio analysis — BPM + key detection)
- **Vitest** for testing

## Local Development

### Prerequisites

- Node.js 20+
- pnpm 10+
- Docker Desktop (for local Supabase stack)

### Setup

```bash
# Clone the repo
git clone <repo-url>
cd dj-set

# Install dependencies
pnpm install

# Start the local Supabase stack (first run pulls ~2.5GB of Docker images)
pnpm db:start

# Copy the printed anon key into .env.local
cp .env.example .env.local
# Edit .env.local — paste the ANON_KEY from the supabase start output

# Apply database migrations
pnpm db:reset

# Start the dev server
pnpm dev
```

Open [http://localhost:3001](http://localhost:3001) to see the app.

### Auth in Local Dev

Magic link emails don't go to real inboxes locally. Instead, they land in **Inbucket** (a local mail catcher):

1. Enter your email on the login page
2. Open [http://127.0.0.1:54344](http://127.0.0.1:54344) (Inbucket)
3. Find the magic link email and click the link

### Local Supabase URLs

| Service  | URL                                                     |
| -------- | ------------------------------------------------------- |
| API      | http://127.0.0.1:54341                                  |
| Database | postgresql://postgres:postgres@127.0.0.1:54342/postgres |
| Studio   | http://127.0.0.1:54343                                  |
| Inbucket | http://127.0.0.1:54344                                  |

### Scripts

| Command             | Description                         |
| ------------------- | ----------------------------------- |
| `pnpm dev`          | Start dev server on port 3001       |
| `pnpm build`        | Production build                    |
| `pnpm start`        | Start production server             |
| `pnpm lint`         | Run ESLint                          |
| `pnpm format`       | Format code with Prettier           |
| `pnpm format:check` | Check formatting                    |
| `pnpm test`         | Run tests in watch mode             |
| `pnpm test:run`     | Run tests once                      |
| `pnpm db:start`     | Start local Supabase stack          |
| `pnpm db:stop`      | Stop local Supabase stack           |
| `pnpm db:reset`     | Reset DB and reapply all migrations |
| `pnpm db:studio`    | Open Supabase Studio in browser     |
| `pnpm db:generate`  | Generate Drizzle migration SQL      |
| `pnpm db:migrate`   | Apply Drizzle migrations            |

## Project Structure

```
app/
  (auth)/          # Login page, auth callback
  (dashboard)/     # Protected: library, upload
  (dev)/           # Dev-only pages (Camelot demo)
  api/tracks/      # Track CRUD + dedup API routes
components/
  ui/              # shadcn/ui components
  camelot-wheel/   # Interactive Camelot wheel SVG
lib/
  camelot/         # Camelot wheel engine (graph, types, utils)
  audio/           # Audio decoding + Essentia.js worker client
  db/              # Drizzle schema, client
  supabase/        # Supabase SSR clients (server, client, middleware)
  stubs/           # Empty stubs for Emscripten Node.js builtins
workers/           # Essentia.js Web Worker for BPM + key detection
supabase/
  config.toml      # Local Supabase configuration
  migrations/      # SQL migrations (Drizzle + RLS + Storage)
```

## Deployment

Deploy on [Vercel](https://vercel.com). When deploying:

1. Create a hosted Supabase project
2. Replace `.env.local` values with hosted project credentials
3. Run `pnpm supabase db push` to apply migrations to hosted DB
4. Deploy to Vercel with the hosted env vars
