# AstraChat architecture

## Components

- **Web:** Next.js App Router frontend for authentication, chat, conversation history, and admin UI.
- **API:** NestJS application exposing REST endpoints and an SSE chat response endpoint.
- **Database:** MongoDB accessed through Mongoose models.
- **AI provider:** Gemini streaming API called from the backend AI service. When no key is configured, the service emits a demo response.

## Modules

- `auth`: registration, login, bcrypt password hashing, JWT issuance.
- `chat`: conversation CRUD, message persistence, ownership checks, recent-message context, SSE response.
- `admin`: role-protected dashboard counts, user listing/status changes, usage aggregation.
- `common`: JWT and admin guards plus shared decorators.

## Message flow

1. Browser submits a message with its bearer token.
2. NestJS verifies the token and conversation ownership.
3. User message is stored in MongoDB.
4. Recent messages from the same conversation are loaded, up to `MAX_CONTEXT_MESSAGES`.
5. Gemini response chunks are streamed as SSE `data` events.
6. Assistant response and request outcome are stored.

## Current implementation boundaries

This version implements conversation-scoped recent-message context. A rolling summary is not yet part of the active chat prompt flow. Cross-chat personal memory, RAG/vector retrieval, and multi-agent orchestration are future enhancements rather than current features.
