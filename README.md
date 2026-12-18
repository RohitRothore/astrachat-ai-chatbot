# ✨ AstraChat — Full-Stack AI Chatbot

AstraChat is a full-stack AI-powered chat application built with **Next.js, TypeScript, NestJS, MongoDB, and the Google Gemini API**. It provides secure user authentication, persistent conversations, streamed AI responses, and an admin dashboard for application and user management.

> A full-stack Generative AI portfolio project.

## Live Demo

Try AstraChat here: **[https://astrachat-ai-chatbot.vercel.app/](https://astrachat-ai-chatbot.vercel.app/)**

## Screenshots

### Chat Interface

Users can create conversations, revisit recent chats, and interact with the AI assistant through a clean chat interface.

![AstraChat chat interface](docs/screenshots/chat-interface.webp)

### Authentication

A simple sign-in experience for registered users.

![AstraChat login page](docs/screenshots/authentication.webp)

### Admin Dashboard

Administrators can view application metrics and manage registered users.

![AstraChat admin dashboard](docs/screenshots/admin-dashboard.webp)

> Add the three screenshot files to `docs/screenshots/` using the filenames shown above. The images should be genuine captures of the running application.

## Features

- **User authentication:** Email/password registration and login with bcrypt password hashing and JWT-protected API routes.
- **AI-powered conversations:** Integrates with the Google Gemini API through the backend.
- **Streaming responses:** Streams assistant responses to the browser using Server-Sent Events (SSE).
- **Conversation management:** Create, list, open, rename, and delete conversations.
- **Conversation context:** Uses recent messages from the active conversation to provide context for the next response.
- **Document Q&A (RAG):** Upload PDF, TXT, or Markdown documents, retrieve relevant passages with Gemini embeddings, and receive answers with persisted source citations.
- **Per-conversation knowledge base:** Stores document text and embeddings in MongoDB; each document is searchable only in the conversation where it was uploaded.
- **Admin dashboard:** Displays application metrics and supports paginated user listing and account activation/deactivation.
- **Usage tracking:** Stores request outcomes and usage metadata.
- **Persistent storage:** Uses MongoDB collections for users, conversations, messages, conversation-scoped knowledge documents and chunks, and usage logs.
- **Monorepo setup:** Organizes the frontend and backend with PNPM workspaces and Turborepo.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | NestJS, Node.js |
| Database | MongoDB, Mongoose |
| Generative AI | Google Gemini API |
| Authentication | JWT, bcrypt |
| Streaming | Server-Sent Events (SSE) |
| Validation | class-validator, class-transformer |
| Monorepo | PNPM Workspaces, Turborepo |
| Local database | Docker Compose |

## Architecture

```mermaid
flowchart TB
    U[Browser / User] --> WEB[Next.js Web App]
    WEB -->|REST + Bearer JWT| API[NestJS API]
    WEB <-->|SSE response stream| API
    API --> AUTH[Auth Module]
    API --> CHAT[Chat Module]
    API --> ADMIN[Admin Module]
    AUTH --> DB[(MongoDB)]
    CHAT --> DB
    ADMIN --> DB
    CHAT --> AI[Gemini API Service]
    AI --> GEM[Google Gemini API]
```

### Chat Request Lifecycle

1. The user submits a message from the Next.js chat interface.
2. The API validates the JWT and verifies conversation ownership.
3. The user's message is saved and the API embeds the query with the configured Gemini embedding model.
4. The API compares the query with only the active conversation's document embeddings and selects relevant passages.
5. Gemini streams an answer with source excerpts and instructions to cite them.
6. Response chunks and source citations are sent to the browser as SSE events.
7. The completed assistant response, citations, and usage outcome are stored.

Uploads are limited to 10 documents per conversation, 5 MB per file, and 100 text passages per document. Uploading with no active conversation creates one automatically. PDF extraction works with text-based PDFs; scanned PDFs require OCR, which is not included. Gemini embedding and generation requests use your Gemini API quota, which may have free-tier limits and can change. MongoDB stores the vectors, so no separate paid vector database is required.

## Project Structure

```text
astrachat-ai-chatbot/
├── apps/
│   ├── api/                       # NestJS backend
│   │   ├── src/
│   │   │   ├── auth/               # Registration and login
│   │   │   ├── admin/              # Admin APIs and metrics
│   │   │   ├── chat/               # Conversations and AI streaming
│   │   │   ├── common/             # Guards and decorators
│   │   │   ├── users/              # User schema
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   └── .env.example
│   └── web/                       # Next.js frontend
│       ├── app/
│       │   ├── admin/
│       │   ├── chat/
│       │   ├── globals.css
│       │   ├── layout.tsx
│       │   └── page.tsx
│       ├── lib/
│       └── .env.example
├── docs/
│   ├── screenshots/
│   ├── ARCHITECTURE.md
│   ├── RESUME.md
│   └── SETUP-CHECKLIST.md
├── docker-compose.yml
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── turbo.json
```

## Getting Started

### Prerequisites

- Node.js 20.16+ (20.x) or 22.3+ (Node.js 21 is not supported by the PDF parser)
- PNPM 9 or newer (Corepack recommended)
- Docker Desktop / Docker Engine, or an accessible MongoDB instance
- Google Gemini API key for live AI responses (optional when using demo mode)

### 1. Clone the repository

```bash
git clone https://github.com/<your-github-username>/astrachat-ai-chatbot.git
cd astrachat-ai-chatbot
```

### 2. Enable PNPM

```bash
corepack enable
corepack prepare pnpm@9.15.0 --activate
```

### 3. Configure environment variables

Copy the example environment files:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Configure `apps/api/.env`:

```dotenv
PORT=4000
MONGODB_URI=mongodb://localhost:27017/ai_chatbot
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d
WEB_ORIGIN=http://localhost:3000
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
MAX_CONTEXT_MESSAGES=16
```

Configure `apps/web/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Use a strong, unique JWT secret. Never commit `.env` or `.env.local` files or expose API keys in frontend code.

### 4. Start MongoDB

Start the local MongoDB service with Docker Compose:

```bash
docker compose up -d mongodb
```

Alternatively, use MongoDB Atlas or another MongoDB instance and update `MONGODB_URI` accordingly.

### 5. Install dependencies

```bash
pnpm install
```

### 6. Run the application

```bash
pnpm dev
```

The application is available at:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:4000/api

Add a valid `GEMINI_API_KEY` to `apps/api/.env` and restart the backend to enable live Gemini responses and document embeddings. Without a key, the application can use its configured demo chat response, but document upload and retrieval require Gemini access.

## Admin Access

Newly registered accounts receive the regular `user` role. To promote an account for local development, connect to the application's MongoDB database and run:

```javascript
db.users.updateOne(
  { email: "your-email@example.com" },
  { $set: { role: "admin" } }
)
```

Sign out and sign in again so the newly issued JWT includes the updated role. Do not expose a public role-promotion endpoint. For a deployed application, use a controlled administrative provisioning process.

## API Overview

All API endpoints are prefixed with `/api`. Protected endpoints require a bearer token:

```http
Authorization: Bearer <access-token>
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a new account |
| `POST` | `/auth/login` | Authenticate an account |

### Chat and Conversations

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/chat/conversations` | List the authenticated user's conversations |
| `POST` | `/chat/conversations` | Create a conversation |
| `GET` | `/chat/conversations/:id` | Retrieve a conversation and its messages |
| `PATCH` | `/chat/conversations/:id` | Rename a conversation |
| `DELETE` | `/chat/conversations/:id` | Delete a conversation and its messages |
| `POST` | `/chat/conversations/:id/messages` | Send a message and receive an SSE stream |
| `GET` | `/chat/conversations/:id/documents` | List documents attached to a conversation |
| `POST` | `/chat/conversations/:id/documents` | Upload and index a document for a conversation (`multipart/form-data`, field `file`) |
| `DELETE` | `/chat/conversations/:id/documents/:documentId` | Delete a conversation's document and indexed passages |

### Admin

Admin endpoints require a valid JWT with the `admin` role.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/admin/dashboard` | Retrieve dashboard metrics |
| `GET` | `/admin/users?page=1` | Retrieve a paginated user list |
| `PATCH` | `/admin/users/:id/status` | Activate or deactivate a user |
| `GET` | `/admin/usage` | Retrieve usage counts grouped by request status |

## Data Model

| Collection | Purpose |
|---|---|
| `users` | User identity, password hash, role, and active status |
| `conversations` | Conversation owner, title, summary field, and timestamps |
| `messages` | User and assistant messages linked to a conversation and user |
| `knowledgedocuments` | Uploaded document metadata scoped to a user and conversation |
| `knowledgechunks` | Document passages and Gemini embedding vectors scoped to a user and conversation |
| `usagelogs` | Model name, request status, response time, and usage metadata |

Conversation context is based on a bounded number of recent messages from the current conversation. Document retrieval searches only documents attached to that authenticated user's current conversation. Vector similarity is calculated in the API, which is suitable for this project's small per-conversation document limit.

## Security Notes

- Passwords are hashed with bcrypt before storage.
- Protected API routes validate JWTs.
- Admin routes use role-based authorization.
- Conversation reads and mutations verify conversation ownership.
- The Gemini API key is accessed by the backend and must not be exposed in client-side code.
- Uploaded documents are private to their owner and conversation; the text and embeddings are sent to Gemini for embedding and relevant excerpts are sent to Gemini when answering.
- Uploaded files are processed in memory and are not written to the API server's filesystem.
- Request DTOs validate chat message and conversation title lengths.
- The API configures CORS for the configured web origin.

Before using the project as a public production service, consider additional hardening for token storage and refresh, email verification, password reset, rate limiting, quotas, CSRF/XSS protections, logging, data retention, backups, monitoring, and the AI provider's data-handling terms.

## Development Commands

```bash
pnpm dev
pnpm build
pnpm lint
```

Run an individual workspace application:

```bash
pnpm --filter @chatbot/web dev
pnpm --filter @chatbot/api dev
```

## Roadmap

Potential future improvements include:

- Automated unit, integration, and end-to-end tests
- Refresh-token rotation and password reset
- Rolling conversation summaries for longer chats
- User-controlled cross-conversation memory
- Retrieval quality evaluation and relevance-threshold tuning
- OCR for scanned PDFs
- Local model provider option for offline inference
- Provider selection and per-user usage quotas
- Improved observability and production deployment configuration

## License

No license is currently specified. Add a license file before publishing if you want to define how others may use, modify, and distribute this project. Without a license, default copyright restrictions apply.

---

**Built with Next.js, NestJS, MongoDB, and Google Gemini.**
