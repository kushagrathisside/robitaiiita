# Backend — Module Reference

## Entry Point

`backend/app/main.py` wires together the entire application:

1. **Lifespan** — on startup: calls `settings.validate_secrets()` (exits if dev secret key is set in production), then `_check_migrations()` (warns if DB is behind Alembic head).
2. **Rate limiter** — `SlowAPIMiddleware` + `_rate_limit_exceeded_handler` registered on the app.
3. **CORS** — restricted to configured origins, specific methods, and headers. `expose_headers: ["X-Total-Count"]` for pagination.
4. **Routers** — one per domain, all prefixed `/api/`.
5. **Auth-gated file serving** — `GET /api/files/{path}` for local storage; S3 uses presigned redirect URLs instead.
6. **Health** — `GET /health` (basic), `GET /health/db` (pool stats + connectivity check).

---

## Models (`app/models/`)

| Model | Table | Key Fields |
|---|---|---|
| `User` | `users` | `id` (UUID str), `email` (unique), `hashed_password`, `role` (enum), `research_group_id` FK, `is_active`, profile fields (bio, skills, publications, achievements, avatar_path, social URLs) |
| `ResearchGroup` | `research_groups` | `id`, `name` (unique), `short_name`, `domain`, `supervisor`, `lead_id`, `member_count` (denormalized), `tags` (ARRAY), `status`, `formed` |
| `Member` | `members` | `id`, `user_id` FK, `research_group_id` FK, `name`/`email`/`program`/`batch`/`role` (denormalized snapshot), unique(`user_id`, `research_group_id`) |
| `Notice` | `notices` | `id`, `title`, `body`, `posted_by`/`posted_by_id`/`posted_by_role` (denormalized), `category`, `pinned` (bool) |
| `Resource` | `resources` | `id`, `title`, `file_path` (storage key), `file_type`, `file_size_bytes`, `resource_type`, `semester`, `year`, `uploaded_by_id` FK, `research_group_id` |
| `NewsArticle` | `news_articles` | `id`, `title`, `excerpt`, `body`, `author`, `category`, `published_date` |
| `RefreshToken` | `refresh_tokens` | `id`, `user_id` FK (CASCADE), `token_hash` (SHA-256, unique), `expires_at`, `revoked_at`, `user_agent`, `ip_address` |
| `AuditLog` | `audit_log` | `id` (bigserial), `actor_id` (no FK — preserved after user deletion), `actor_name`, `action`, `target_type`, `target_id`, `detail` (JSONB), `ip_address` |

---

## Schemas (`app/schemas/`)

Pydantic models are kept separate from ORM models. All use `model_config = {"from_attributes": True}` where they accept ORM instances.

| Schema File | Key Models |
|---|---|
| `user.py` | `UserOut` (full user for `/auth/me`), `PublicProfileOut` (public fields only, no email), `ProfileUpdate` (partial patch), `PublicationItem`, `AchievementItem` |
| `auth.py` | `Token` (`access_token: str`, `token_type: str`) |
| `notice.py` | `NoticeOut`, `NoticeCreate` |
| `news.py` | `NewsOut`, `NewsCreate` |
| `resource.py` | `ResourceOut` |
| `research_group.py` | `ResearchGroupOut` |

---

## Routers (`app/routers/`)

### `auth.py` — `/api/auth`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `/login` | POST | None | OAuth2 form; sets refresh cookie; rate-limited 5/min |
| `/refresh` | POST | Cookie | Validates + rotates refresh token; returns new access token |
| `/logout` | POST | Cookie | Marks token revoked; clears cookie |
| `/me` | GET | Bearer | Returns current user |

### `research_groups.py` — `/api/research-groups`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `` | GET | None | Public; lists all groups ordered by name |
| `/{id}` | GET | None | Public; 404 if not found |

### `members.py` — `/api/members`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `` | GET | None | Public; filterable by `research_group_id`, `batch`; paginated |
| `/me` | GET | Bearer | Returns current user (same as `/auth/me`) |
| `/invite` | POST | Bearer + `MEMBER_INVITE` | RG lead only for own group; elevated roles for any group; duplicate → 409 |
| `/{id}` | DELETE | Bearer + `MEMBER_REMOVE` | `president`/`admin` only; adjusts `member_count` |

### `notices.py` — `/api/notices`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `` | GET | Bearer + `NOTICE_READ` | All authenticated; pinned notices first |
| `` | POST | Bearer + `NOTICE_CREATE` | MC, mod, pres, admin |
| `/{id}` | PATCH | Bearer + `NOTICE_UPDATE` | MC can only edit own; mod/pres/admin any |
| `/{id}` | DELETE | Bearer + `NOTICE_DELETE` | Mod, pres, admin only |
| `/{id}/read` | POST | Bearer | No-op stub (client-side only currently) |

### `resources.py` — `/api/resources`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `` | GET | Bearer | Filterable by type, semester, group; paginated |
| `` | POST | Bearer + `RESOURCE_UPLOAD` | Multipart form; enforces `MAX_UPLOAD_MB`; writes via storage abstraction |
| `/{id}/download` | GET | Bearer | LocalStorage → FileResponse; S3 → 302 presigned redirect |
| `/{id}` | DELETE | Bearer + `RESOURCE_DELETE` | Owner or elevated role; removes from storage + DB |

### `news.py` — `/api/news`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `` | GET | None | Public; paginated, newest first |
| `/{id}` | GET | None | Public; 404 if not found |
| `` | POST | Bearer + `NEWS_CREATE` | MC, mod, pres, admin |
| `/{id}` | PATCH | Bearer + `NEWS_UPDATE` | MC/mod/pres/admin |
| `/{id}` | DELETE | Bearer + `NEWS_DELETE` | Mod, pres, admin |

### `profile.py` — `/api/profile`

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `/{id}` | GET | None | Public profile (no email exposed) |
| `/me` | PATCH | Bearer | Self-update; syncs `members.name` if name changes |
| `/me/avatar` | POST | Bearer | Multipart; 5 MB limit; JPEG/PNG/WebP/GIF only |
| `/{id}` | PATCH | Bearer + `PROFILE_EDIT_ANY` | Admin-only; audit-logged |

---

## RBAC (`app/rbac.py`)

See [06-security.md](06-security.md) for the full permission matrix.

Helper functions:
- `has_permission(role, perm)` — pure predicate
- `assert_permission(role, perm)` — raises HTTP 403 if denied
- `assert_group_scope(user, group_id)` — elevated roles always pass; RG lead only if their group
- `assert_owner_or_elevated(user, owner_id)` — elevated roles always pass; others only if `user.id == owner_id`

---

## Dependencies (`app/dependencies.py`)

- `hash_password(plain)` / `verify_password(plain, hashed)` — direct `bcrypt` calls (not passlib)
- `create_access_token(user_id)` — HS256 JWT, 15-minute TTL
- `get_current_user(token, db)` — decodes JWT, looks up active user
- `ActiveUser = Annotated[User, Depends(get_current_user)]` — convenience alias
- `DB = Annotated[AsyncSession, Depends(get_db)]` — convenience alias
- `require(Permission)` — returns a `Depends` that asserts the permission before yielding the user

---

## Storage (`app/storage.py`)

```
storage = LocalStorage()   # if S3_ENDPOINT is empty
       or S3Storage()      # if S3_ENDPOINT is set
```

Both implement the same interface:

```python
await storage.put(key, bytes, content_type)  # store
await storage.delete(key)                    # remove
storage.url(key)                             # URL for client access
storage.full_path(key)                       # Path on disk (LocalStorage only)
```

`S3Storage.url()` generates a 1-hour presigned GET URL. It uses `S3_PUBLIC_ENDPOINT` if configured (so the browser-accessible URL differs from the Docker-internal `S3_ENDPOINT`).

---

## Audit Log (`app/audit.py`)

`log_action(db, *, actor_id, actor_name, action, ...)` adds an `AuditLog` row to the current session. It commits when the caller's `await db.commit()` fires — meaning the audit entry is written atomically with the business operation. No FK on `actor_id` so records survive user deletion.

Current audit points:
- `member.invite` — who invited whom into which group
- `member.remove` — who removed whom from which group
- `profile.admin_edit` — which fields an admin edited on another user's profile
