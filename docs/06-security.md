# Security

## Authentication Flow

### Login

```
POST /api/auth/login
Content-Type: application/x-www-form-urlencoded
username=<email>&password=<password>

1. Rate-limited: 5 requests/minute per IP (slowapi)
2. Lookup user by email, verify bcrypt hash
3. Create refresh_token row:
   - raw = uuid.uuid4()
   - token_hash = SHA-256(raw) → stored in DB
   - expires_at = now + 30 days
   - user_agent and ip_address recorded
4. Set cookie: refresh_token=<raw>
   - HttpOnly=true (JS cannot read it)
   - Secure=true (HTTPS only)
   - SameSite=Strict (no cross-site requests)
   - Path=/api/auth (cookie only sent to auth endpoints)
   - Max-Age=2592000 (30 days)
5. Return { access_token: "eyJ...", token_type: "bearer" }
```

### Access Token

JWT HS256, 15-minute TTL. Payload: `{ sub: user_id, exp: timestamp }`.
- Never stored in browser storage — lives in a JS module variable only
- Attached as `Authorization: Bearer <token>` by the Axios interceptor
- On 401 response: token cleared, `auth:expired` event fired, user sent to login

### Token Refresh

```
POST /api/auth/refresh    (cookie sent automatically by browser)

1. SHA-256 cookie value → look up token_hash in refresh_tokens
2. Check: not revoked, not expired
3. Revoke old row (rotation — each /refresh issues a brand-new token)
4. Verify user.is_active
5. Create new refresh_token row + set new cookie
6. Return new access_token
```

Token rotation means a leaked refresh token is usable at most once before it's revoked.

### Logout

```
POST /api/auth/logout    (cookie sent automatically)

1. Look up token by hash
2. Set revoked_at = now()
3. Clear cookie (delete_cookie)
```

---

## RBAC — Permission Matrix

```
Permission              Student  RG Lead  MC   Mod  Pres  Admin
─────────────────────────────────────────────────────────────────
NOTICE_READ               ✓        ✓       ✓    ✓    ✓     ✓
NOTICE_CREATE                              ✓    ✓    ✓     ✓
NOTICE_UPDATE (own)                        ✓*   ✓    ✓     ✓
NOTICE_DELETE                                   ✓    ✓     ✓
NEWS_CREATE                                ✓    ✓    ✓     ✓
NEWS_UPDATE                                ✓    ✓    ✓     ✓
NEWS_DELETE                                     ✓    ✓     ✓
GROUP_UPDATE                      ✓*            ✓    ✓     ✓
MEMBER_INVITE                     ✓*                 ✓     ✓
MEMBER_REMOVE                                        ✓     ✓
MEMBER_PROMOTE                                       ✓     ✓
RESOURCE_UPLOAD                   ✓        ✓    ✓    ✓     ✓
RESOURCE_DELETE (own)             ✓*       ✓*   ✓    ✓     ✓
PROFILE_EDIT_ANY                                          ✓
USER_MANAGE                                               ✓

* = scope-checked in the router (own group / own record only)
```

### Elevated roles

`ELEVATED_ROLES = {moderator, president, admin}`. These bypass all scope checks — they can edit any notice, delete any resource, manage members in any group, etc.

### Scope check functions

- `assert_group_scope(user, group_id)` — elevated passes always; RG lead only if `user.research_group_id == group_id`
- `assert_owner_or_elevated(user, owner_id)` — elevated passes always; others only if `user.id == owner_id`

---

## Rate Limiting

Implemented with **slowapi** (starlette-native, wraps the `limits` library).

- Shared `Limiter` instance in `app/limiter.py` — prevents duplicate state errors
- Default limit: 200 requests/minute per IP (applied globally)
- Strict limit: 5 requests/minute on `POST /api/auth/login`
- Rate limiting can be disabled via `RATE_LIMIT_ENABLED=false` (used in tests and dev)
- 429 responses use `_rate_limit_exceeded_handler` from slowapi

---

## Password Hashing

Direct `bcrypt` library usage:

```python
import bcrypt as _bcrypt

def hash_password(plain: str) -> str:
    return _bcrypt.hashpw(plain.encode(), _bcrypt.gensalt()).decode()

def verify_password(plain: str, hashed: str) -> bool:
    return _bcrypt.checkpw(plain.encode(), hashed.encode())
```

Why not passlib? `passlib 1.7.4` accesses `bcrypt.__about__.__version__`, removed in bcrypt 5.x. This caused silent hash failures with no clear error. Direct bcrypt avoids the compatibility layer entirely.

---

## CORS Policy

```python
allow_origins = settings.cors_origins_list    # from CORS_ORIGINS env var
allow_methods = ["GET", "POST", "PATCH", "DELETE", "OPTIONS"]
allow_headers = ["Authorization", "Content-Type", "X-Requested-With"]
allow_credentials = True
expose_headers = ["X-Total-Count"]
```

In production with nginx, the frontend and API share the same origin (`/api/*` proxied), so CORS is not exercised at all — the header is present for direct API access and future mobile clients.

---

## File Serving Security

Local storage files (`/api/files/{path}`):
- Require authentication (Bearer token)
- Path traversal protection: `full.resolve().relative_to(storage._root.resolve())` — raises 400 if the resolved path escapes the upload root

S3/MinIO:
- Download endpoint generates a 1-hour presigned GET URL and returns a 302 redirect
- Bucket is not public; all access goes through the presigned URL

---

## Startup Secret Key Guard

`settings.validate_secrets()` is called in the lifespan hook:

```python
if self.secret_key == _DEV_SECRET and self.rate_limit_enabled:
    print("[FATAL] SECRET_KEY is the insecure development default...", file=sys.stderr)
    sys.exit(1)
```

`rate_limit_enabled=False` is the dev/test escape hatch — it also disables the secret key guard, since tests use a known test secret.

---

## Audit Trail

All sensitive mutations are logged to `audit_log`:

| Action | Trigger |
|---|---|
| `member.invite` | Any successful `POST /api/members/invite` |
| `member.remove` | Any successful `DELETE /api/members/:id` |
| `profile.admin_edit` | Admin editing another user's profile via `PATCH /api/profile/:id` |

The audit log has no FK on `actor_id` so records are preserved after account deletion. The `detail` JSONB field carries action-specific context (e.g., which fields were changed, which group was affected).

---

## Production Hardening Checklist

- [ ] Set `SECRET_KEY` to a random 32-byte hex: `python -c "import secrets; print(secrets.token_hex(32))"`
- [ ] Set `S3_SECRET_KEY` to a strong password (not the default `minioadmin`)
- [ ] Set `POSTGRES_PASSWORD` to a strong password
- [ ] Set `CORS_ORIGINS` to your actual domain(s) only
- [ ] Enable TLS (nginx + Let's Encrypt — see `docker-compose.prod.yml`)
- [ ] Set `RATE_LIMIT_ENABLED=true` (the default)
- [ ] Confirm `MINIO_ROOT_PASSWORD` is changed from the default
- [ ] Set up automatic DB backups (`pg_dump` cron or managed service)
- [ ] Configure log aggregation (uvicorn logs → stdout → Docker logging driver)
