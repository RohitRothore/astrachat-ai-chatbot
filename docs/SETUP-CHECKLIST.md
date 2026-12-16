# Local setup and smoke test

## Setup

1. Install Node.js 20+, PNPM 9+, and Docker.
2. Copy `apps/api/.env.example` to `apps/api/.env`.
3. Copy `apps/web/.env.example` to `apps/web/.env.local`.
4. Set a long, unique `JWT_SECRET` in `apps/api/.env`.
5. Start MongoDB with `docker compose up -d mongodb`.
6. Run `pnpm install` from the repository root.
7. Run `pnpm dev`.
8. Open the web app at http://localhost:3000.
9. Add a valid Gemini API key to `apps/api/.env` for live model responses. Without a key, verify the clearly labelled demo response path.

## Admin setup

Register an account, then promote that account directly in your local MongoDB database:

```javascript
db.users.updateOne(
  { email: "your-email@example.com" },
  { $set: { role: "admin" } }
)
```

Sign out and sign back in to receive a JWT containing the updated role.

## Smoke-test checklist

- [ ] Registration succeeds and duplicate email is rejected.
- [ ] Login succeeds and incorrect credentials are rejected.
- [ ] User A cannot access User B's conversations.
- [ ] Messages persist after refreshing the chat page.
- [ ] Earlier messages in the same conversation are included in model context.
- [ ] SSE response completes and the assistant message is saved.
- [ ] A non-admin account cannot access admin endpoints.
- [ ] Admin can view dashboard metrics and manage user active status.
- [ ] No `.env` files, API keys, access tokens, or database credentials are committed.

This checklist is a manual verification guide. Record the actual test results for your development environment before describing the project as tested in a public portfolio.
