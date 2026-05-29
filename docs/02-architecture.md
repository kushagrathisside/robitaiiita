# Architecture

## Service Topology

```
Browser / Client
       │
       ▼
  ┌─────────┐
  │  nginx  │  :80 (dev) / :443 (prod)
  │  alpine │  serves React SPA, proxies /api/* and /api/files/*
  └────┬────┘
       │ HTTP proxy
       ▼
  ┌──────────┐      ┌────────────────┐
  │ FastAPI  │◄────►│ PostgreSQL 16  │  :5433 (host), :5432 (internal)
  │ :8000    │      └────────────────┘
  │          │
  │          │      ┌────────────────┐
  │          │◄────►│ MinIO / S3     │  :9000 API, :9001 console
  │          │      └────────────────┘
  │          │
  │          │      ┌────────────────┐
  │          │◄────►│ Redis 7        │  internal only (arq broker)
  └──────────┘      └────────────────┘
                            │
                     ┌──────┴──────┐
                     │ arq worker  │  same image as backend
                     │             │  nightly cron + queued jobs
                     └─────────────┘

  ┌────────────────────────────────────┐
  │ pg_dump backup (postgres:16-alpine)│  daily cron, /backups volume
  └────────────────────────────────────┘
```

All services share `robita_net` bridge network. In production, only nginx has a public port binding.

---

## Request Flow — Authenticated Portal Request

```
1. Browser → nginx (port 80)
2. nginx proxies /api/* → FastAPI backend:8000
3. FastAPI extracts Bearer token from Authorization header
4. get_current_user() → JWT decode → SELECT users WHERE id=sub AND is_active
5. require(Permission.X) → assert_permission(user.role, perm)
6. Router logic: SQLAlchemy async query → response model
7. FastAPI → nginx → Browser (JSON)
```

---

## Request Flow — File Upload

```
1. Browser → POST /api/resources (multipart)
2. FastAPI validates JWT + RESOURCE_UPLOAD permission
3. Read file bytes, check size limit
4. storage.put(key, content, mime_type)
   ├── LocalStorage: write to /data/uploads/<key>
   └── S3Storage: MinIO.put_object(bucket, key, content)
5. INSERT INTO resources(...)
6. Return ResourceOut
```

---

## Request Flow — Password Reset

```
1. Browser → POST /api/auth/forgot-password {email}
2. Lookup user (no error if not found — prevents email enumeration)
3. Generate 48-byte urlsafe token, store SHA-256 hash in password_reset_tokens
4. send_email_job (either inline or queued to arq)
   ├── SMTP configured: send email with reset URL
   └── Not configured: log token to stdout (dev mode)
5. Return 204 always

6. User clicks reset link → /reset-password?token=<raw>
7. Browser → POST /api/auth/reset-password {token, new_password}
8. Hash token, look up record, check expiry + unused
9. Update hashed_password, mark token used, revoke all refresh tokens
10. Return 204
```

---

## Auth Provider Design

`users.auth_provider` determines which credential system owns the account:

```
auth_provider = 'local'    Current default. Robita manages bcrypt hash.
                           change-password, forgot-password, login all work.

auth_provider = 'erp'      Future IIITA ERP integration.
                           Login: ERP validates credentials, Robita issues JWT.
                           change-password / forgot-password: blocked (403).
                           Profile fields (bio, skills, publications): always editable.
                           Sync job updates name/batch/program from ERP.

auth_provider = 'sso'      Future SAML/OAuth.
                           Same rules as 'erp'.
```

The portal is designed so the `auth_provider` field is the only thing that needs to change to flip a user between credential systems without affecting their Robita-specific profile data.

---

## Background Jobs (arq)

```
FastAPI ──enqueue──► Redis ◄──poll── arq Worker
         (optional)                  │
                                     ├── send_email_job
                                     │     └── aiosmtplib → SMTP server
                                     ├── cleanup_expired_tokens_job (nightly 03:00)
                                     │     └── DELETE FROM refresh_tokens WHERE expires_at < now()-7d
                                     └── reconcile_member_counts_job (nightly 03:15)
                                           └── UPDATE research_groups SET member_count = COUNT(members)
```

---

## RBAC Design

Permissions are a flat `frozenset[Permission]` per role — no inheritance. A route `require(Permission.X)` calls `assert_permission(user.role, perm)` which checks `ROLE_PERMISSIONS[role]`.

Scope checks (own-group, own-resource) are separate from permission checks:
- `assert_group_scope(user, group_id)` — passes for ELEVATED_ROLES, fails for others unless it's their own group
- `assert_owner_or_elevated(user, owner_id)` — passes if user.id == owner_id OR user.role in ELEVATED_ROLES

`ELEVATED_ROLES = {Moderator, CIR Head, Admin}` — roles that bypass scope restrictions.

---

## Key Design Decisions

**Refresh token rotation** — every `/refresh` call revokes the old token and issues a new one. A leaked token can only be used once before it's invalid. Future: token family tracking (detect stolen tokens by seeing a revoked token re-used).

**No static data in frontend** — all portal pages call the live API. Public pages that still use static files (`mentors.js`, `managementCommittee.js`, `gallery.js`) are editorial content without a DB model yet.

**`member_count` denorm** — maintained synchronously on invite/remove and reconciled nightly by an arq cron job. A live DB VIEW would be more reliable; tracked as future work.

**Inline `tsvector` search** — search uses `to_tsvector(...)` inline in the WHERE clause (not stored generated columns). Works without schema changes, suitable for the current dataset size. Can be improved with stored GIN-indexed columns as data grows.

**Publications/achievements normalised** — moved from JSON blobs in `users` (migration 0003) to dedicated tables. Enables per-item CRUD, CrossRef DOI import, and future full-text indexing.
