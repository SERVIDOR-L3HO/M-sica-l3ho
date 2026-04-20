# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a professional music streaming web app (SoundWave) with a React + Vite frontend and Express 5 backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + Framer Motion + shadcn/ui

## Artifacts

### SoundWave Music (`artifacts/soundwave`)
A professional Spotify-style music streaming web app with:
- Dark theme with vibrant purple accents
- Persistent bottom music player with play/pause, seek, volume, shuffle/repeat
- Player context managing queue and playback state
- Pages: Home/Discover, Search, Library, Albums, Artists, Playlists
- Album and Artist detail pages
- Playlist management (create, edit, delete, add/remove songs)
- Like/unlike songs
- Multi-source data integration: soundfly.es (Spotify catalog SSR) + musica.com (lyrics/artist search)
- YouTube audio playback via IFrame API (yt:VIDEO_ID format in audioUrl)
- Smart search: prioritizes title matches, auto-imports from soundfly/musica.com, YouTube ID from YT search
- Auto-seed on startup if DB has < 30 real songs

### API Server (`artifacts/api-server`)
Express 5 REST API with endpoints for:
- Songs (CRUD, like/unlike, liked songs list)
- Albums (list, detail with tracks)
- Artists (list, detail with top songs + discography)
- Playlists (full CRUD + add/remove songs)
- Search (songs, albums, artists)
- Stats (featured content, trending, genres, new releases)

## Database Schema
- `artists` - Artist profiles
- `albums` - Album info with artist FK
- `songs` - Song tracks with artist + album FKs
- `playlists` - User playlists
- `playlist_songs` - Junction table for playlist-song many-to-many

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Vercel builds SoundWave with `pnpm --filter @workspace/soundwave run build` and serves `artifacts/soundwave/dist/public`; API requests are handled by the serverless wrapper in `api/[...path].ts`
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec (also patches lib/api-zod/src/index.ts)
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
