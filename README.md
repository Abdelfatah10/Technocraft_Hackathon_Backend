# Backend

The backend is an Express API and an in-process audio-processing worker. It stores application data and queued jobs in PostgreSQL through Prisma, and stores uploaded and processed audio files on disk.

## Requirements

- Node.js 18 or newer (Node.js 20+ recommended)
- PostgreSQL
- Network access to the configured Whisper transcription service
- An LLM API key for transcription analysis

## Setup

From this directory:

```powershell
npm install
```

Create a `.env` file in this directory:

```dotenv
PORT=9000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DATABASE?schema=public
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN_ACCESS=15m
LLM_API_KEY=your-provider-api-key
# Optional model override:
# LLM_MODEL=provider-model-id
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-secure-password
```

Use your own database credentials, allowed frontend origin, and secrets. Keep `.env` private; it is excluded from version control.

Apply database migrations and generate the Prisma client:

```powershell
npx prisma migrate deploy
npx prisma generate
```

Start the development server:

```powershell
npm run dev
```

For production, use `npm start`. The API listens on port `3000` unless `PORT` is set. The process connects to PostgreSQL, seeds an administrator if the database has no users, and starts the background worker.

## API

The API is mounted at `/api/v1`. The health route does not require authentication; the other route groups use authentication.

| Route | Purpose |
| --- | --- |
| `/api/v1/health` | API health check |
| `/api/v1/auth` | Sign-in and authentication |
| `/api/v1/audios` | Upload, list, inspect, download, and delete audio |
| `/api/v1/jobs` | List and inspect processing jobs |
| `/api/v1/users` | User management |
| `/api/v1/logs` | Audit and system logs |
| `/api/v1/dashboard` | Dashboard and analytics |

Audio upload uses a multipart field named `audio`. Accepted file extensions include MP3, WAV, M4A, FLAC, OGG, and AAC. Files are limited to 200 MiB and stored under `backend/uploads/`.

The API uses cookie-based authentication, credentialed CORS, Helmet security headers, response compression, JSON request parsing, and centralized error handling. Set `FRONTEND_URL` to the exact browser origin that should be allowed.

## Audio processing

1. An authenticated upload creates an `Audio` record and a queued `FULL_PIPELINE` job.
2. The worker polls PostgreSQL for queued jobs every 10 seconds and claims work before processing it.
3. FFprobe/FFmpeg validate and normalize the recording. The worker splits it into 30-second mono, 16 kHz WAV chunks.
4. Each chunk is sent as multipart data to the transcription service at `http://172.20.10.2:8000/api/transcribe/my_model`. This endpoint is currently configured in `src/services/transcription.service.js`.
5. Chunk transcripts are joined and analyzed through the LLM `generateContent` integration. Analysis produces the summary, category and confidence, language, Wilaya/location, and client/support conversation.
6. Results are saved to the `Transcription`, `Classification`, and `Audio` records. The job and audio statuses are updated as processing progresses; failures are recorded on the job.

Local-model analysis is currently disabled. The pipeline does not send requests to a local model. The nullable `Transcription.localAnalysis` field remains in the schema for stored data compatibility.

## Data and migrations

The Prisma schema is in `prisma/schema.prisma`; ordered SQL migrations are in `prisma/migrations/`. Main models include:

- `User`: user accounts and audio ownership.
- `Audio`: file metadata, processing status, detected language, Wilaya, and location.
- `AudioChunk` and `TranscriptionChunk`: chunk metadata and per-chunk text.
- `Transcription`: full transcript, conversation JSON, and LLM analysis JSON.
- `Classification`: canonical category, confidence, and summary.
- `Job`: queued work, status, progress, attempts, and errors.
- `Log`: audit events.

The generated Prisma client is written to `src/generated/prisma/` and is regenerated with `npx prisma generate`. Do not edit generated files by hand.

## Project layout

```text
backend/
  prisma/
    migrations/
    schema.prisma
  src/
    config/       Environment and Prisma client
    jobs/         PostgreSQL-backed audio worker
    middleware/   Authentication, validation, uploads, and errors
    modules/      API routes, controllers, services, and repositories
    services/     Audio, transcription, LLM, and seed services
    server.js     Server startup
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start with Nodemon |
| `npm start` | Start the API and worker |
| `npx prisma migrate deploy` | Apply pending migrations |
| `npx prisma generate` | Generate the Prisma client |
| `npx prisma validate` | Validate the Prisma schema |

