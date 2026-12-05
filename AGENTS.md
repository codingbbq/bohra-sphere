---
description: Architecture, coding standards, and cross-stack best practices for the Bohra Sphere monorepo (Expo React Native, Next.js Web, NestJS Fastify API, Prisma PostgreSQL).
---

# AGENTS.md — Bohra Sphere Engineering & Agent Guidelines

This document is the authoritative engineering guide for AI agents (Antigravity) working in the **Bohra Sphere (Dawat App)** repository. Follow these conventions strictly across the mobile app, web app, backend API, and shared packages.

---

## 1. Project Overview & Domain Rules

**Bohra Sphere** is a cross-platform community super-app for the global Dawoodi Bohra community combining spiritual habit tracking, community events, and gamification.

### Experience Zones (UI & Tone)
Design and copy must match the target feature's zone (see `Plan/` and `claude-prd/` for full specs):
- **Sacred Zone** (*Namaz/Salat, Quran, Tasbeeh, Deedar*): Reverent, calm gradients, minimal distraction, high legibility for Arabic script with diacritics.
- **Game Zone** (*Dua Adrift / Dua Dariya, Ziarat Passport, Quiz, Noor Points*): Celebratory, tactile haptics, smooth animations, encouraging habit loops.
- **Neutral Zone** (*Events/Miqaat, Community Directory, Admin Portal*): Clean surfaces, clear hierarchy, accessible forms and filters.

### Non-Negotiable Domain & Privacy Invariants
1. **Anonymous Duas**: *Dua Adrift / Dua Dariya* submissions must **never** expose author `userId`, name, or exact coordinates in API responses or logs. Only anonymized region labels are returned to readers.
2. **Private Spiritual Records**: *Deedar* logs, voice notes, and personal *Marhum* dedications are **private by default**—never expose them in public feeds or unauthenticated routes, and store media in private/signed buckets.
3. **Sensitive Admin Actions**: Updates to *Qaiyaam Sharif* or global community alerts require strict `ADMIN` / `SUPER_ADMIN` role enforcement and audit logging (with dual-admin verification where specified).
4. **Single Location Permission**: Reuse one geolocation permission across Salat timings and Ziarat check-ins. Validate geofences server-side without persisting continuous location history.
5. **Fatemi Calendar & Salat**: Prayer calculations and Hijri dates follow Dawoodi Bohra (Fatemi/Misri) conventions (`SalatType`: `FAJR`, `SUNRISE`, `ZOHR`, `ASR`, `MAGHRIB`, `ISHA`, `NISF_AL_LAYL`).

---

## 2. Monorepo Architecture & Commands

Managed with **Turborepo** and **pnpm** workspaces (`Node >= 20`, `pnpm >= 10`).

### Workspace Map & Dependency Boundaries
```text
bohra-sphere/
├── apps/
│   ├── api/             # @bohra-sphere/api          — NestJS 11 + Fastify 5 REST API (port 4000)
│   ├── mobile/          # @bohra-sphere/mobile       — React Native 0.88 + Expo SDK 58 (iOS, Android & Web)
│   └── web/             # @bohra-sphere/web          — Next.js 15 App Router (Landing, Public Views & /admin, port 9000)
├── packages/
│   ├── database/        # @bohra-sphere/database     — Prisma 6 schema, migrations & PostgreSQL client
│   └── shared-types/    # @bohra-sphere/shared-types — Shared TypeScript interfaces, DTO shapes & enums
├── Plan/                # Product & architectural specifications
└── claude-prd/          # Versioned PRDs
```

### Strict Import Rules
- `apps/mobile` and `apps/web` **MAY** import from `@bohra-sphere/shared-types`.
- `apps/mobile` and `apps/web` **MUST NEVER** import from `@bohra-sphere/database` or `apps/api`. All data access from client apps goes through the versioned REST API (`/api/v1/...`).
- `apps/api` imports from both `@bohra-sphere/database` and `@bohra-sphere/shared-types`.
- Whenever modifying `packages/shared-types` or `packages/database`, rebuild that package (`pnpm --filter <pkg> build`) so downstream `dist/` declarations stay current.

### Common Commands
- **Run all apps in dev**: `pnpm dev`
- **Build all workspaces**: `pnpm build` (Turborepo respects `^build` topological order)
- **Typecheck / Lint all**: `pnpm lint`
- **Format repo**: `pnpm format`
- **Scoped commands**:
  - API: `pnpm --filter @bohra-sphere/api dev` (`http://localhost:4000/api/v1`, Swagger at `/api/docs`)
  - Web: `pnpm --filter @bohra-sphere/web dev` (`http://localhost:9000`)
  - Mobile: `pnpm --filter @bohra-sphere/mobile start`
  - Database generate: `pnpm --filter @bohra-sphere/database db:generate`
  - Database migrate (dev): `pnpm --filter @bohra-sphere/database db:migrate`
  - Database push (prototyping only): `pnpm --filter @bohra-sphere/database db:push`
- **Installing packages**:
  - Always use `pnpm` (never `npm` or `yarn`).
  - For **Expo / React Native** dependencies in `apps/mobile`, prefer `npx expo install <package>` inside `apps/mobile` (or verify Expo SDK 58 compatibility) so native module versions match `expo@~58.1.x` and `react-native@0.88.x`.

---

## 3. TypeScript & Shared Contract Standards

- **Strict Typing**: Never use `any` or `@ts-ignore`. Prefer `unknown` with type narrowing when parsing external inputs.
- **Contract-First Development**:
  1. Define/update shared enums, request payloads, and response interfaces in `packages/shared-types/src/`.
  2. Keep enum values in `@bohra-sphere/shared-types` aligned 1:1 with Prisma enums in `packages/database/prisma/schema.prisma`.
  3. Implement matching validated DTO classes in `apps/api` and typed API client hooks in `apps/mobile` and `apps/web`.
- **Wire Conventions**:
  - All primary keys are **UUID v4** strings (`@id @default(uuid())`).
  - All dates/timestamps over JSON APIs use **ISO-8601** strings (`YYYY-MM-DD` for calendar dates, full UTC ISO strings for timestamps). Never assume server local timezone equals user local timezone—pass explicit `latitude`/`longitude`, `timezone`, or local `YYYY-MM-DD` where daily streaks/prayers are evaluated.
- **Naming**:
  - Directories & files: `kebab-case` for NestJS modules/files (`prayer-times.service.ts`) and Next.js route folders; `PascalCase` for React/React Native component files (`PrayerHeroCard.tsx`), `camelCase` with `use` prefix for hooks (`usePrayerTimes.ts`).

---

## 4. Mobile App Best Practices (`apps/mobile` — React Native + Expo)

### Directory & Code Organization
As features grow beyond `App.tsx`, organize `apps/mobile/src/` by domain feature and shared layers:
```text
apps/mobile/src/
├── app/ or navigation/  # Screen routing, bottom tab config, deep link linking map
├── features/            # Feature modules (prayer, tasbeeh, dua-adrift, ziarat, events, profile)
│   └── <feature>/       # components/, hooks/, screens/, api.ts, types.ts
├── components/ui/       # Reusable design-system primitives (Button, Card, Badge, Typography)
├── services/            # HTTP client, auth token storage, notifications, location wrapper
├── store/               # Lightweight client/UI state & offline persistence queues
└── theme/               # Color tokens, spacing scale, typography, Experience Zone themes
```

### UI, UX & Styling Guidelines
- **Design Tokens**: Centralize colors (`Sacred Green #1B4D3E / #2D6A4F`, `Dark Navy #0F172A`, `Warm Amber #F59E0B`, `Cyan/Teal #0E7490`, `Neutral #F6F7F6`) and spacing in `src/theme/` rather than hardcoding hex strings across components.
- **Safe Areas & Viewports**: Use `react-native-safe-area-context` (`SafeAreaProvider` + `useSafeAreaInsets`) instead of React Native's deprecated built-in `SafeAreaView` when building multi-screen layouts, notches, and custom bottom tab bars.
- **Touch & Haptics**:
  - Prefer `Pressable` (with `hitSlop` >= 8px on small icons and clear pressed visual states) over `TouchableOpacity` for new components.
  - Wrap `expo-haptics` calls in a safe helper with `try/catch` (simulators and web targets may not support hardware haptics).
- **Arabic & Multilingual Rendering**: Ensure Arabic Quran/Tasbeeh text uses generous `lineHeight` (at least `1.6x`–`1.8x` font size) so harakat/diacritics are never clipped on Android or iOS, and set explicit `writingDirection: 'rtl'` on Arabic text blocks.
- **Forms & Keyboards**: Wrap text inputs (e.g., *Cast a Bottle*, *Deedar Notes*) in `KeyboardAvoidingView` (`behavior={Platform.OS === 'ios' ? 'padding' : 'height'}`) and support keyboard dismissal.

### Performance & Native Stability
- **Virtualized Lists**: Never render dynamic or unbounded arrays with `.map()` inside a `ScrollView`. Always use `FlatList` or `@shopify/flash-list` with stable `keyExtractor`, `React.memo` row components, and `useCallback` handlers.
- **60fps Animations & Counters**: Keep high-frequency interactions (such as rapid *Tasbeeh* taps, *Dua* globe animations, and countdown timers) lightweight. Avoid triggering full-screen parent re-renders on every tick/tap; isolate timer/counter state to leaf components and use `useNativeDriver: true` or `react-native-reanimated`.
- **Images & Assets**: Use `expo-image` for remote avatars, Ziarat photos, and Mubarak cards to get disk/memory caching and blurhash placeholders.
- **Metro & Monorepo Config**: Preserve `apps/mobile/metro.config.js` (`watchFolders` and `nodeModulesPaths` pointing to `monorepoRoot` with symlink resolution enabled). Do not break monorepo package resolution.

### Offline Resilience, Security & Networking
- **Offline-First Core Loop**: Daily Salat times, active Tasbeeh count, and today's Quran verse must degrade gracefully offline using cached data and queue completion logs to sync idempotently when connectivity returns.
- **Secure Credentials**: Store JWTs and refresh tokens in `expo-secure-store`—**never** in unencrypted `AsyncStorage`.
- **Environment & Local API URLs**:
  - Client env vars must be prefixed with `EXPO_PUBLIC_` (`EXPO_PUBLIC_API_URL`). Never put private API keys in `apps/mobile`.
  - Remember `localhost` on an **Android Emulator** points to the emulator itself (`10.0.2.2:4000` reaches host NestJS), and **physical devices** require the host machine's LAN IP. Centralize base URL resolution in `src/services/api-client.ts`.

---

## 5. Web App Best Practices (`apps/web` — Next.js 15 App Router)

### Server-First Architecture (RSC)
- **Default to Server Components**: Keep `layout.tsx`, `page.tsx`, and data-fetching views as React Server Components. Add `'use client'` **only** at the lowest interactive leaf component (e.g., RSVP buttons, interactive filters, admin moderation modals, charts).
- **Next.js 15 Async Request APIs**: In Next.js 15, route `params`, `searchParams`, `cookies()`, and `headers()` are **Promises**—always `await` them (`const { id } = await params;`).
- **Explicit Caching**: `fetch()` in Next.js 15 is **uncached by default**. Explicitly pass `{ next: { revalidate: 60 } }` or `{ cache: 'force-cache' }` for cacheable public content (e.g., static Ziarat directory, public Mubarak card templates), and keep dynamic user/admin routes uncached.

### Public Web vs. Admin Portal (`/admin`)
- **Public Sharing Surfaces** (*Event RSVPs, Mubarak Cards, Public Profiles*): Prioritize fast SSR, semantic HTML, responsive mobile-web layout, and rich `generateMetadata` (OpenGraph / WhatsApp link preview cards, since community sharing happens heavily via WhatsApp).
- **Admin Portal (`/admin`)**:
  - Enforce authentication and role checks (`ADMIN` / `SUPER_ADMIN`) **on the server** (Next.js Middleware + Server Component session checks + NestJS API Guards). Never rely on client-side route hiding for security.
  - Display clear confirmation dialogs and audit trails for destructive or high-visibility moderation actions (e.g., Qaiyaam Sharif updates, Dua moderation, quiz publishing).

### Styling, Accessibility & Env Vars
- Semantic HTML (`<main>`, `<nav>`, `<section>`, `<button>`), keyboard focus rings, ARIA labels on icon buttons, and WCAG AA contrast ratios.
- Only expose public browser variables via `NEXT_PUBLIC_*` (`NEXT_PUBLIC_API_URL`). Keep server-only secrets unprefixed and import `server-only` in server utility modules if needed.
- Web dev server runs on **port 9000** (`pnpm --filter @bohra-sphere/web dev`).

---

## 6. Backend API Best Practices (`apps/api` — NestJS 11 + Fastify + Prisma)

### Fastify Platform Rules (Critical)
`apps/api` runs on `@nestjs/platform-fastify` (`FastifyAdapter`), **NOT Express**:
- **Never** import `Request` or `Response` from `express`, and never install Express-only middleware (`helmet`, `compression`, `cookie-parser`, `@nestjs/platform-express` `FileInterceptor`).
- **Always** import `FastifyRequest` and `FastifyReply` from `fastify`, and use `@fastify/*` ecosystem packages (`@fastify/static`, `@fastify/multipart`, `@fastify/helmet`, `@fastify/cookie`, `@fastify/rate-limit`).
- Keep server listening on `'0.0.0.0'` (as configured in `src/main.ts`) so mobile emulators, LAN devices, and Docker containers can connect.

### Modular Domain Architecture
Place every domain under `apps/api/src/modules/<domain>/`:
```text
apps/api/src/modules/<domain>/
├── dto/                 # Request & response DTOs (class-validator + @nestjs/swagger)
├── <domain>.controller.ts
├── <domain>.service.ts
├── <domain>.module.ts
└── <domain>.service.spec.ts
```
- **Thin Controllers**: Controllers handle routing (`@Controller('...')` under global `/api/v1`), HTTP status codes, Guards, and Swagger decorators—nothing else.
- **Rich Services**: Business rules, geofence math, streak calculations, authorization ownership checks, and Prisma transactions belong in `<domain>.service.ts`.
- **Cross-Module Boundaries**: Inject another module's exported Service rather than reaching directly into domain tables owned by a complex module (e.g., award Noor Points through `GamificationService` so ledger entries and totals never drift).

### Validation, Serialization & Swagger
- Global `ValidationPipe` enforces `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`. Any undecorated property on a DTO will be **rejected with HTTP 400**!
- Every input DTO property **must** carry both `class-validator` decorators (`@IsString()`, `@IsUUID()`, `@IsInt()`, `@Min()`, `@Max()`, `@IsEnum()`, `@IsOptional()`) and `@nestjs/swagger` decorators (`@ApiProperty()` / `@ApiPropertyOptional()`).
- Decorate controllers with `@ApiTags('<Domain>')`, protected endpoints with `@ApiBearerAuth()`, and document response shapes (`@ApiOkResponse`, `@ApiCreatedResponse`) so `/api/docs` stays accurate.
- Use NestJS `HttpException` subclasses (`NotFoundException`, `BadRequestException`, `ForbiddenException`, `ConflictException`)—never throw raw `Error` objects from controllers/services for expected client errors.

### Auth, RBAC & Security
- Extract the authenticated user (`userId`, `role`) exclusively from the verified JWT request context via a custom `@CurrentUser()` param decorator—**never** accept `userId` in request bodies or query params for user-scoped mutations (prevents IDOR vulnerabilities).
- Enforce RBAC with `@Roles(Role.ADMIN, Role.SUPER_ADMIN)` + `RolesGuard` alongside `JwtAuthGuard`.
- Rate-limit sensitive endpoints (OTP requests, login, anonymous Dua submission, Ziarat check-in).

### Database & Prisma (`@bohra-sphere/database`)
- **Single PrismaService**: Inject the shared `PrismaService` (`apps/api/src/prisma/prisma.service.ts`); never instantiate `new PrismaClient()` inside feature services.
- **Atomic Transactions**: Wrap multi-step state mutations in `this.prisma.$transaction(async (tx) => { ... })`. Example: logging a prayer or tasbeeh session, inserting a `NoorPointsLedger` row, and incrementing `User.noorPoints` + `currentStreak` **must** succeed or roll back together.
- **Idempotency for Mobile Retries**: Mobile clients on spotty networks will retry requests. Use composite unique constraints (e.g., `@@unique([userId, salat, date])` on `PrayerLog`) + `upsert` or conflict handling so retries never duplicate logs or double-credit Noor Points.
- **Query Hygiene**:
  - Paginate all collection endpoints (`take` capped at e.g. 50, with `cursor` or `skip`).
  - Use `select` to avoid fetching/returning sensitive columns and avoid N+1 loops.
  - Add `@@index(...)` in `schema.prisma` for every foreign key and frequent filter/sort combination (`[userId, date]`, `[role]`, `[isCurrent]`).
- **Schema Workflow**:
  1. Edit `packages/database/prisma/schema.prisma`.
  2. Run `pnpm --filter @bohra-sphere/database db:generate` and `pnpm --filter @bohra-sphere/database build`.
  3. Create migrations via `db:migrate` for persistent changes. **Never** run `prisma migrate reset` or destructive `--accept-data-loss` flags without explicit user approval.

---

## 7. Agent Execution Checklist (Definition of Done)

Before finishing any multi-file or cross-stack task, Antigravity must verify:
1. **Shared Contracts Synced**: If API payloads or enums changed, `packages/shared-types` and `packages/database` (if schema changed) were updated and rebuilt (`pnpm --filter @bohra-sphere/shared-types build`).
2. **DTO & Swagger Complete**: Every new/updated NestJS endpoint has `class-validator` + `@nestjs/swagger` decorators and proper auth/role guards.
3. **Fastify Compatibility**: No Express-specific imports or middleware introduced in `apps/api`.
4. **Platform Safety**: Mobile code handles safe areas, simulator haptic fallbacks, virtualized lists, and `EXPO_PUBLIC_` env conventions; Next.js 15 code `await`s dynamic `params`/`searchParams` and keeps `'use client'` at leaf boundaries.
5. **Typecheck & Build Pass**: Run `pnpm lint` (and `pnpm build` when touching shared packages or build configs) and resolve all TypeScript errors before reporting completion.
6. **Secrets & Git Hygiene**: Never hardcode credentials or commit `.env` files; update `.env.example` whenever introducing a new required environment variable.
