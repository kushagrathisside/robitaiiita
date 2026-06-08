# Security

## Authentication Flow

### Login
1. `POST /api/auth/login` (form-encoded, rate-limited 5/min)
2. Backend verifies bcrypt hash — only for `auth_provider = 'local'` accounts; ERP accounts are rejected with an explanation message
3. Issues a short-lived **access token** (JWT HS256, 15 min) in the response body
4. Issues a long-lived **refresh token** (UUID, 30 days) as an `httponly`, `samesite=strict` cookie scoped to `/api/auth`. The `secure` flag is controlled by `COOKIE_SECURE` (default `false` for HTTP dev, set `true` in production HTTPS).
5. Frontend stores the access token in a module-level variable (not localStorage — inaccessible to XSS)

### Token refresh
- The Axios client sets `withCredentials: true` so the HttpOnly refresh-token cookie is sent on every same-origin request.
- A response interceptor in `api.js` catches 401 responses. If the failing request is not itself a `/api/auth/refresh` call, the interceptor:
  1. Calls `POST /api/auth/refresh` (sends the cookie automatically).
  2. On success: updates the in-memory access token, drains a queue of concurrent failed requests (retrying them with the new token).
  3. On failure: clears state and fires `auth:expired` — the app shows a "session expired" state.
- `POST /api/auth/refresh` reads the HttpOnly cookie, validates it, **rotates** (revokes old token, issues new), returns a new access token and sets a new cookie.

### Logout
`POST /api/auth/logout` revokes the refresh token row and clears the cookie. The frontend calls this endpoint (fire-and-forget) before clearing local state — even if it fails the local session is cleared.

### Password reset flow (local accounts only)
1. `POST /api/auth/forgot-password` — generates a 48-byte urlsafe token, stores its SHA-256 hash in `password_reset_tokens` with a 1-hour TTL, sends an email via SMTP
2. Returns 204 regardless of whether the email exists (prevents email enumeration)
3. `POST /api/auth/reset-password?token=<raw>` — hashes the raw token, looks up the record, checks expiry + unused, updates password, revokes all refresh tokens for that user, marks token as used
4. Frontend: `/reset-password?token=<raw>` page reads the token from URL params

### Password change (logged-in, local accounts only)
`POST /api/auth/change-password` — verifies current bcrypt hash, hashes new password, revokes all other refresh tokens (forces re-login on other devices).

### ERP / external auth providers
`users.auth_provider` controls which credential system owns the account:
- `'local'` — Robita-managed bcrypt password (all current accounts)
- `'erp'` — IIITA ERP integration (future); login, change-password, and forgot-password are disabled for these accounts
- `'sso'` — SAML/OAuth (future)

When a non-local account attempts to change their password, the API returns `403` with a message explaining which provider manages their credentials. The frontend Settings page shows a banner instead of the password form.

---

## RBAC Matrix

Nine roles, ordered by ascending privilege. A role has a **fixed permission set** — no permission inheritance.

| Permission | Alumni | Student | Faculty | RG Lead | MC | Lab Asst | Moderator | CIR Head | Admin |
|---|---|---|---|---|---|---|---|---|---|
| NOTICE_READ | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| NOTICE_CREATE | — | — | — | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| NOTICE_UPDATE | — | — | — | — | own | own | ✓ | ✓ | ✓ |
| NOTICE_DELETE | — | — | — | — | — | — | ✓ | ✓ | ✓ |
| NEWS_CREATE | — | — | ✓ | — | ✓ | — | ✓ | ✓ | ✓ |
| NEWS_UPDATE | — | — | own | — | own | — | ✓ | ✓ | ✓ |
| NEWS_DELETE | — | — | — | — | — | — | ✓ | ✓ | ✓ |
| GROUP_UPDATE | — | — | — | own | — | — | ✓ | ✓ | ✓ |
| MEMBER_INVITE | — | — | — | own group | — | — | — | ✓ | ✓ |
| MEMBER_REMOVE | — | — | — | own group | — | — | — | ✓ | ✓ |
| MEMBER_PROMOTE | — | — | — | — | — | — | — | ✓ | ✓ |
| RESOURCE_UPLOAD | — | — | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ |
| RESOURCE_DELETE | — | — | own | own | own | — | ✓ | ✓ | ✓ |
| PROJECT_MANAGE | — | — | — | own group | — | — | ✓ | ✓ | ✓ |
| CONTENT_EDIT | — | — | — | — | — | — | — | ✓ | ✓ |
| PROFILE_EDIT_ANY | — | — | — | — | — | — | — | ✓ | ✓ |
| USER_MANAGE | — | — | — | — | — | — | — | — | ✓ |
| ASSET_MANAGE | — | — | — | — | — | ✓ | — | ✓ | ✓ |
| DOCUMENT_UPLOAD | — | — | — | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| DOCUMENT_DELETE | — | — | — | — | — | ✓ | ✓ | ✓ | ✓ |
| HOT_TOPIC_POST | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| HOT_TOPIC_MODERATE | — | — | — | — | — | — | ✓ | ✓ | ✓ |

**"own"** = scope-checked in the router (owner or elevated role passes, others get 403).

**`ELEVATED_ROLES`** = `{Moderator, CIR Head, Admin}` — bypass scope checks for group/owner restrictions.

**`CONTENT_ADMIN_ROLES`** = `{CIR Head, Admin}` — can edit CMS page content blocks.

---

## Rate Limiting

| Endpoint | Limit |
|---|---|
| `POST /api/auth/login` | 5 / minute / IP |
| `POST /api/auth/forgot-password` | 3 / minute / IP |

Implemented with `slowapi`. Disabled entirely when `RATE_LIMIT_ENABLED=false` (tests and local dev).

---

## Password Hashing

**bcrypt** (direct, not passlib). Cost factor: default (~12 rounds). The `bcrypt==5.0.0` package is used directly to avoid passlib's deprecated bcrypt shim in Python 3.12.

---

## File Serving Security

Uploaded files (avatars, resources) are served through `GET /api/files/{path}` — a FastAPI route that requires a valid JWT before streaming the file. No unauthenticated direct file URLs.

For MinIO/S3 deployments, `GET /api/resources/{id}/download` returns a JSON body `{url, filename, local: false}` containing a pre-signed URL (1-hour TTL). The frontend opens this URL directly in the browser — the pre-signed URL is self-authenticating and requires no Authorization header. The backend never issues a 302 redirect to avoid cross-origin XHR issues.

---

## CORS Policy

Allowed origins are set via `CORS_ORIGINS` env var (comma-separated). In development: `http://localhost,http://localhost:5173`. Credentials are allowed.

---

## Audit Trail

Every significant write action (member invite/remove, resource upload/delete, profile admin edit, notice/news create/delete, password change/reset, user management) calls `log_action()`, which inserts a row into `audit_log` with actor identity, action name, target type/id, and a JSONB detail blob. The audit table has no FK on actor_id so logs are preserved even if the acting user is later deleted.

---

## Production Hardening Checklist

- [ ] Generate a strong `SECRET_KEY` (`python -c "import secrets; print(secrets.token_hex(32))"`)
- [ ] Set strong `POSTGRES_PASSWORD` and `S3_SECRET_KEY`
- [ ] Set `CORS_ORIGINS` to your production domain only
- [ ] Set `FRONTEND_BASE_URL=https://robita.iiita.ac.in` (used in password-reset emails)
- [ ] Set `COOKIE_SECURE=true` (requires HTTPS — ensures the refresh-token cookie is only sent over TLS)
- [ ] Configure `SMTP_*` variables for transactional email
- [ ] Confirm nginx TLS (`docker compose -f docker-compose.yml -f docker-compose.prod.yml up`)
- [ ] Verify backup container is running and files appear in the backup volume
- [ ] Set `RATE_LIMIT_ENABLED=true`
- [ ] Check `docker compose logs worker` — arq cron jobs should start
