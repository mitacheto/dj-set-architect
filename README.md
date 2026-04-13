# DJ Set Architect

Plan intelligent DJ sets using harmonic mixing (Camelot wheel), dynamic BPM matching, energy arcs, and controller-specific transition suggestions.

## Tech Stack

- **Next.js 16** (App Router, TypeScript, strict mode)
- **Tailwind CSS v4** (CSS-first config)
- **shadcn/ui** (zinc base color)
- **Supabase** (Postgres + Auth)
- **Drizzle ORM**
- **Vitest** for testing

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 10+

### Setup

```bash
# Clone the repo
git clone <repo-url>
cd dj-set

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env.local
# Fill in your Supabase keys and API keys

# Run the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Scripts

| Command             | Description                     |
| ------------------- | ------------------------------- |
| `pnpm dev`          | Start dev server with Turbopack |
| `pnpm build`        | Production build                |
| `pnpm start`        | Start production server         |
| `pnpm lint`         | Run ESLint                      |
| `pnpm format`       | Format code with Prettier       |
| `pnpm format:check` | Check formatting                |
| `pnpm test`         | Run tests in watch mode         |
| `pnpm test:run`     | Run tests once                  |

## Project Structure

```
app/
  (auth)/          # Auth-related pages (future)
  (dashboard)/     # Main app pages (future)
  (dev)/           # Dev-only pages (Camelot demo, etc.)
  api/             # API routes (future)
components/
  ui/              # shadcn/ui components
  camelot-wheel/   # Interactive Camelot wheel SVG
lib/
  camelot/         # Camelot wheel engine (graph, types, utils)
  audio/           # Audio analysis (future)
  api/             # API client helpers (future)
  controllers/     # DJ controller mappings (future)
  db/              # Drizzle schema & client (future)
  utils/           # Shared utilities
workers/           # Web Workers (future)
```

## Deployment

Deploy on [Vercel](https://vercel.com). The project is configured for seamless Vercel deployment.
