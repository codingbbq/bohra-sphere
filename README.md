# Bohra Sphere (Dawat App)

The community super-app for the global Dawoodi Bohra community.

## Monorepo Architecture

This project is configured as a **Turborepo** monorepo managed with **pnpm**:

```text
bohra-sphere/
├── apps/
│   ├── api/             # NestJS Backend API (Fastify adapter + Swagger)
│   ├── mobile/          # React Native + Expo Mobile App (iOS & Android)
│   └── web/             # Next.js Web App (Landing page & Admin portal)
├── packages/
│   ├── database/        # Prisma schema and client for PostgreSQL
│   └── shared-types/    # Shared TypeScript DTOs, enums, and interfaces
├── Plan/                # Product roadmaps and specifications
├── claude-prd/          # Comprehensive PRD documents & generator
└── excalidraw/          # UI Wireframes
```

## Quick Start

### 1. Prerequisites
- Node.js >= 20
- pnpm >= 10
- PostgreSQL database

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Environment Setup
Copy the example environment file:
```bash
cp .env.example .env
```

### 4. Database Setup
Generate Prisma client:
```bash
pnpm --filter @bohra-sphere/database db:generate
```

Push schema to your PostgreSQL database:
```bash
pnpm --filter @bohra-sphere/database db:push
```

### 5. Running in Development
Start all applications concurrently via Turborepo:
```bash
pnpm dev
```

Or run individual apps:
- **Backend API (NestJS)**: `pnpm --filter @bohra-sphere/api dev` (runs on http://localhost:4000/api/v1, Swagger at `/api/docs`)
- **Web App (Next.js)**: `pnpm --filter @bohra-sphere/web dev` (runs on http://localhost:3000)
- **Mobile App (Expo)**: `pnpm --filter @bohra-sphere/mobile start` (opens Expo Metro bundler)
