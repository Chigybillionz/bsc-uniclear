# UniClear

UniClear is a multi-tenant university clearance platform. Students submit clearance documents, officers review assigned stages, and university administrators manage campaigns, requirements, users, reports, and branding.

## Project layout

| Path | Purpose |
| --- | --- |
| `uniclear-frontend/` | Next.js 15 and React frontend |
| `uniclear-backend/` | Express API, Prisma ORM, PostgreSQL schema and migrations |
| `docker-compose.yml` | Local PostgreSQL and Mailpit services |
| `render.yaml` | Render Blueprint for the API service |

The frontend sends API requests through its same-origin Next.js proxy. In production, the frontend can run on Vercel while the API runs on Render.

## Requirements

- Node.js 20.19+, 22.12+, or 24+
- npm
- Docker Desktop with Docker Compose for the local database and Mailpit

Prisma 7 Node.js requirements: [Prisma system requirements](https://www.prisma.io/docs/orm/v7/reference/system-requirements).

## Run locally

### 1. Create local environment files

Copy the example files if you do not already have local environment files. Keep `.env` and `.env.local` private.

PowerShell:

```powershell
if (-not (Test-Path uniclear-backend/.env)) { Copy-Item uniclear-backend/.env.example uniclear-backend/.env }
if (-not (Test-Path uniclear-frontend/.env.local)) { Copy-Item uniclear-frontend/.env.example uniclear-frontend/.env.local }
```

macOS/Linux:

```sh
test -f uniclear-backend/.env || cp uniclear-backend/.env.example uniclear-backend/.env
test -f uniclear-frontend/.env.local || cp uniclear-frontend/.env.example uniclear-frontend/.env.local
```

The backend example matches the local PostgreSQL credentials in the root Compose file and uses Mailpit for development email.

### 2. Start PostgreSQL and Mailpit

From the repository root:

```sh
docker compose up -d db mailpit
```

PostgreSQL is available on `localhost:5432`. Mailpit SMTP is on `localhost:1025`, and its inbox UI is at [http://localhost:8025](http://localhost:8025).

### 3. Install dependencies, migrate, and seed the local database

In one terminal:

```sh
cd uniclear-backend
npm ci
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

`prisma:seed` creates local demo users and records. Do not run it against production; the seed script uses fixed demo passwords.

The API starts at [http://localhost:5000](http://localhost:5000). Health check: [http://localhost:5000/health](http://localhost:5000/health). API docs: [http://localhost:5000/api/docs](http://localhost:5000/api/docs).

### 4. Start the frontend

In another terminal from the repository root:

```sh
cd uniclear-frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Optional root startup scripts are `start_all.bat` on Windows and `./start_all.sh` on macOS/Linux.

On Windows PowerShell, if the `npm` command is blocked by the PowerShell execution policy, use `npm.cmd` for the same commands (for example, `npm.cmd ci` and `npm.cmd run dev`).

## Environment variables

Frontend: set server-side `API_URL` to the backend origin, with no trailing slash or `/api/v1` suffix. The example is in [`uniclear-frontend/.env.example`](uniclear-frontend/.env.example). Do not rename it to `NEXT_PUBLIC_API_URL`.

Backend: see [`uniclear-backend/.env.example`](uniclear-backend/.env.example). The main settings are:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Token signing secrets, each at least 32 characters |
| `CLIENT_URL` | Frontend origin allowed by the API |
| `APP_URL` | Public app URL used in email links |
| `STORAGE_PROVIDER` | `local`, `supabase`, or `cloudinary` |
| `EMAIL_PROVIDER` | `mailpit`, `gmail`, or `resend` |

Local defaults use filesystem uploads and Mailpit. For a deployed API, use persistent object storage such as Supabase S3 or Cloudinary; files on a Render service local filesystem can disappear when the service is replaced.

## Deploy

Deploy the frontend and API as separate services. You also need a reachable PostgreSQL database plus credentials for the chosen storage and email providers.

### Render API

1. Create or select a PostgreSQL database reachable from the Render web service and set its connection string as `DATABASE_URL`.
2. In Render, create a Blueprint from this repository using the root `render.yaml`.
3. Set every Blueprint variable marked `sync: false`. Set `CLIENT_URL` and `APP_URL` to the Vercel site origin, such as `https://your-project.vercel.app`.
4. The service builds with `npm ci && npm run build`, starts with `npm start`, and checks `/health`. The start script applies the checked-in Prisma migrations before starting the API.
5. The Blueprint uses Supabase S3 storage. Set `SUPABASE_S3_ACCESS_KEY_ID`, `SUPABASE_S3_SECRET_ACCESS_KEY`, `SUPABASE_S3_ENDPOINT`, `SUPABASE_S3_REGION`, and `SUPABASE_STORAGE_BUCKET`. To use another provider, change `STORAGE_PROVIDER` and add its credentials.
6. The Blueprint uses Gmail delivery. Supply `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN`. To use Resend, set `EMAIL_PROVIDER=resend` and `RESEND_API_KEY`. `mailpit` is for local development.

After the first API deploy, create the first platform owner by running `npm run setup` from `uniclear-backend` against the production `DATABASE_URL` in a trusted terminal or service shell. Do not seed production with demo users.

### Vercel frontend

1. Import the repository into Vercel.
2. Set Root Directory to `uniclear-frontend` and use the Next.js framework preset.
3. Add the server-side environment variable `API_URL` with the Render API origin, such as `https://your-api.onrender.com`.
4. Deploy the frontend, then set Render `CLIENT_URL` and `APP_URL` to the deployed Vercel origin and redeploy the API if needed.

Verify the API at `https://your-api.onrender.com/health`, then open the Vercel site and check sign-in and document uploads.

## Useful commands

| Location | Command | Description |
| --- | --- | --- |
| `uniclear-frontend/` | `npm run dev` | Start Next.js in development |
| `uniclear-frontend/` | `npm run build` | Build the frontend |
| `uniclear-backend/` | `npm run dev` | Start the API in development |
| `uniclear-backend/` | `npm run build` | Compile the API |
| `uniclear-backend/` | `npm run prisma:migrate` | Apply/create local development migrations |
| `uniclear-backend/` | `npm run prisma:seed` | Add local demo data |
