# Backend — Module Reference

## Entry Point

`app/main.py` — wires together the entire application. Registers all 16 routers, attaches SlowAPI middleware, CORS, the auth-gated `/api/files/` file server, and health endpoints. On startup it checks that `SECRET_KEY` is not the dev default and warns if DB migrations are behind.

---

## Core Modules

| File | Purpose |
|---|---|
| `config.py` | `Settings(BaseSettings)` — all env vars with defaults. Properties: `cors_origins_list`, `email_configured`. `validate_secrets()` hard-fails if `SECRET_KEY` is the dev default in production mode. |
| `database.py` | Async SQLAlchemy engine (pool_size=10, max_overflow=20). `get_db()` FastAPI dependency. `async_session_factory` for background jobs. |
| `dependencies.py` | `hash_password()`, `verify_password()` (direct bcrypt), `create_access_token()`, `get_current_user()`, `ActiveUser` type alias, `require(Permission)` factory. |
| `rbac.py` | `Permission(StrEnum)` enum (17 permissions), `ROLE_PERMISSIONS` dict (8 roles), `ELEVATED_ROLES`, `assert_group_scope()`, `assert_owner_or_elevated()`. |
| `audit.py` | `log_action(db, *, actor_id, actor_name, action, ...)` — inserts to `audit_log` atomically within the caller's transaction. |
| `storage.py` | `LocalStorage`/`S3Storage` with `.put()`, `.get()`, `.delete()`, `.url()`. Backend selected at import time based on `S3_ENDPOINT`. |
| `email.py` | `send_email(to, subject, html, text)` — async SMTP via aiosmtplib. Logs to stdout if `SMTP_HOST` is empty. `send_password_reset()` and `send_invite_notification()` template helpers. |
| `jobs.py` | arq job functions: `send_email_job`, `cleanup_expired_tokens_job`, `reconcile_member_counts_job`. |
| `worker.py` | `WorkerSettings` — arq `redis_settings`, `functions`, `cron_jobs` (03:00 cleanup, 03:15 reconcile). |
| `limiter.py` | Shared `slowapi.Limiter` instance. |

---

## Models (15 files, `app/models/`)

| Model | Table |
|---|---|
| `User` | `users` |
| `ResearchGroup` | `research_groups` |
| `Member` | `members` |
| `Notice` | `notices` |
| `NoticeRead` | `notice_reads` |
| `Resource` | `resources` |
| `NewsArticle` | `news_articles` |
| `Publication` | `publications` |
| `Achievement` | `achievements` |
| `Project` + `ProjectMember` | `projects` + `project_members` |
| `GroupUpdate` | `group_updates` |
| `Event` | `events` |
| `PageContent` | `page_content` |
| `FacultyProfile` | `faculty_profiles` |
| `AlumniProfile` | `alumni_profiles` |
| `PasswordResetToken` | `password_reset_tokens` |
| `RefreshToken` | `refresh_tokens` |
| `AuditLog` | `audit_log` |

---

## Routers (16 files, `app/routers/`)

| Router | Prefix | Key behaviour |
|---|---|---|
| `auth` | `/api/auth` | Login (rate-limited), refresh/rotation, logout, change-password, forgot-password (rate-limited), reset-password. ERP accounts blocked from password ops. |
| `profile` | `/api/profile` | Public profile (with pubs+achievements), own update, avatar upload, admin edit any. Faculty + alumni extension endpoints. |
| `publications` | `/api/publications` | CRUD + `GET /import-doi` (CrossRef lookup). Owner or elevated for write. |
| `achievements` | `/api/achievements` | CRUD. Owner or elevated for write. |
| `members` | `/api/members` | List (JOIN with users), invite, remove. `GET /me`. |
| `research_groups` | `/api/research-groups` | List, get, PATCH (GROUP_UPDATE, scope-checked). |
| `projects` | `/api/projects` | CRUD + member add/remove. PROJECT_MANAGE, scope-checked. |
| `group_updates` | `/api/group-updates` | List, submit, edit. GROUP_UPDATE, scope-checked. |
| `notices` | `/api/notices` | CRUD, mark read/unread. Returns `is_read` per notice for the calling user. |
| `resources` | `/api/resources` | Upload, list (filters: type/semester/group/uploader/search), download, delete. |
| `news` | `/api/news` | Public CRUD. |
| `events` | `/api/events` | List (upcoming_only=true), CRUD. MC+ to create. |
| `page_content` | `/api/page-content` | Public GET. PATCH requires CONTENT_EDIT (CIR Head or Admin). |
| `search` | `/api/search` | Full-text across members, resources, notices, news. `websearch_to_tsquery` inline. |
| `admin` | `/api/admin` | User CRUD + password reset. USER_MANAGE (Admin only). |

---

## RBAC in practice

```python
# Gate a route by permission
@router.post("")
async def create_notice(
    body: NoticeCreate,
    current_user: Annotated[User, require(Permission.NOTICE_CREATE)],
):
    ...

# Scope check (elevated roles bypass, RG Lead limited to own group)
assert_group_scope(current_user, group_id)

# Owner or elevated check
assert_owner_or_elevated(current_user, resource.uploaded_by_id)
```

`ELEVATED_ROLES = {Moderator, CIR Head, Admin}` — bypass all scope restrictions.

---

## Schemas (`app/schemas/`)

| File | Key schemas |
|---|---|
| `user.py` | `UserOut` (includes `auth_provider`), `PublicProfileOut` (includes pubs+achievements), `ProfileUpdate`, `PublicationCreate/Update/Out`, `AchievementCreate/Update/Out`, `FacultyProfileOut/Update`, `AlumniProfileOut/Update`, `UserUpdate` |
| `auth.py` | `Token` |
| `notice.py` | `NoticeOut` (includes `is_read`), `NoticeCreate` |
| `resource.py` | `ResourceOut` |
| `research_group.py` | `ResearchGroupOut`, `ResearchGroupCreate` |
| `project.py` | `ProjectCreate/Update/Out` |
| `group_update.py` | `GroupUpdateCreate/Out` (validates month format) |
| `event.py` | `EventCreate/Update/Out` |
| `page_content.py` | `PageContentOut`, `PageContentUpdate` |
| `news.py` | `NewsOut`, `NewsCreate` |
