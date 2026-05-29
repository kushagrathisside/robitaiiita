# API Reference

Base URL: `/api`  
Interactive docs: `http://localhost:8000/api/docs` (Swagger UI)  
OpenAPI JSON: `http://localhost:8000/api/openapi.json`

**Authentication:** `Authorization: Bearer <access_token>` on all portal endpoints.  
**Errors:** `{"detail": "..."}` with appropriate HTTP status code.

---

## Auth `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/login` | Public | Form-encoded `username` + `password`. Returns `{access_token}`, sets refresh cookie. Rate-limited 5/min. |
| POST | `/refresh` | Cookie | Rotate refresh token, return new access token. |
| POST | `/logout` | Cookie | Revoke refresh token. |
| GET | `/me` | Bearer | Current user (`UserOut`). |
| POST | `/change-password` | Bearer | `{current_password, new_password}`. Local accounts only. Revokes all other sessions. |
| POST | `/forgot-password` | Public | `{email}`. Rate-limited 3/min. Always returns 204 (prevents enumeration). |
| POST | `/reset-password` | Public | `{token, new_password}`. Verifies token, updates hash, revokes all sessions. |

---

## Public (no auth) `/api/public`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/mentors` | Public | All CIR Head + Faculty users with faculty profiles (department, designation, research interests). CIR Head first. |
| GET | `/committee` | Public | All Management Committee users with position_title. President first, then portfolio leads. |
| POST | `/contact` | Public | `{name, email, subject, message}`. Contact form submission — forwards to admin via SMTP if configured, silently succeeds otherwise. Returns 204. |

---

## Members `/api/members`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Public | List members. Query: `research_group_id`, `batch`, `role`, `skip`, `limit`. Returns joined user data including `position_title`. |
| GET | `/me` | Bearer | Current user's `UserOut`. |
| POST | `/invite` | MEMBER_INVITE | `{email, research_group_id?}`. Scope-checked (RG Lead: own group only). |
| DELETE | `/{id}` | MEMBER_REMOVE | Remove membership row. Adjusts member_count. Scope-checked (RG Lead: own group only; CIR Head/Admin: any group). |

---

## Profile `/api/profile`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/{user_id}` | Public | `PublicProfileOut` including `position_title`, publications + achievements. |
| PATCH | `/me` | Bearer | Update own bio, skills, links, name. `ProfileUpdate`. |
| POST | `/me/avatar` | Bearer | Multipart. JPEG/PNG/WebP/GIF, max 5 MB. |
| PATCH | `/{user_id}` | PROFILE_EDIT_ANY | Admin/CIR Head edit any profile. |
| GET | `/{user_id}/faculty` | Public | `FacultyProfileOut` (404 if user has no faculty profile). |
| PUT | `/me/faculty` | Bearer (Faculty or CIR Head) | Upsert faculty extension fields. |
| GET | `/{user_id}/alumni` | Public | `AlumniProfileOut` (404 if user has no alumni profile). |
| PUT | `/me/alumni` | Bearer (Alumni) | Upsert alumni extension fields. |

---

## Publications `/api/publications`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Public | `?user_id=<id>`. List publications for a user. |
| GET | `/import-doi` | Bearer | `?doi=<doi>`. CrossRef lookup — returns pre-filled `PublicationCreate` (not saved). |
| POST | `` | Bearer | Create publication for self. |
| PATCH | `/{id}` | Bearer | Owner or elevated. |
| DELETE | `/{id}` | Bearer | Owner or elevated. |

---

## Achievements `/api/achievements`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Public | `?user_id=<id>`. |
| POST | `` | Bearer | Create for self. |
| PATCH | `/{id}` | Bearer | Owner or elevated. |
| DELETE | `/{id}` | Bearer | Owner or elevated. |

---

## Research Groups `/api/research-groups`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Public | All groups ordered by name. |
| GET | `/{id}` | Public | Single group. |
| PATCH | `/{id}` | GROUP_UPDATE | Update description, domain, tags, supervisor, status. Scope-checked. |

---

## Projects `/api/projects`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Bearer | `?research_group_id=<id>`. |
| POST | `` | PROJECT_MANAGE | `{name, description, status, research_group_id?}`. Scope-checked. |
| PATCH | `/{id}` | PROJECT_MANAGE | Scope-checked. |
| DELETE | `/{id}` | PROJECT_MANAGE | Scope-checked. |
| POST | `/{id}/members/{user_id}` | PROJECT_MANAGE | Add member to project. |
| DELETE | `/{id}/members/{user_id}` | PROJECT_MANAGE | Remove member from project. |

---

## Group Updates `/api/group-updates`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Bearer | `?research_group_id=<id>`. Ordered newest first. |
| POST | `` | GROUP_UPDATE | `{month: "YYYY-MM", summary, ...}`. Unique per (group, month). |
| PATCH | `/{id}` | GROUP_UPDATE | Edit existing update. Scope-checked. |

---

## Notices `/api/notices`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | NOTICE_READ | `skip`, `limit`. Returns `is_read` per notice for current user. Pinned first. |
| POST | `` | NOTICE_CREATE | `{title, body, category, pinned}`. |
| PATCH | `/{id}` | NOTICE_UPDATE | Owner or elevated. |
| DELETE | `/{id}` | NOTICE_DELETE | |
| POST | `/{id}/read` | Bearer | Mark notice read. |
| DELETE | `/{id}/read` | Bearer | Mark notice unread. |

---

## Resources `/api/resources`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Bearer | `resource_type`, `semester`, `research_group_id`, `uploaded_by_id`, `search`, `skip`, `limit`. |
| POST | `` | RESOURCE_UPLOAD | Multipart: `file` + form fields (`title`, `resource_type`, `description`, `semester`, `year`, `research_group_id`). |
| GET | `/{id}/download` | Bearer | Returns `DownloadInfo` JSON `{url, filename, local}`. `local=true` → url is `/api/files/…` (fetch via Axios with auth header). `local=false` → url is a presigned S3 URL (open directly in browser). Never issues a 302 redirect. |
| DELETE | `/{id}` | RESOURCE_DELETE | Owner or elevated. |

---

## News `/api/news`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Public | `skip`, `limit`, `category`. |
| GET | `/{id}` | Public | Single article. |
| POST | `` | NEWS_CREATE | `{title, excerpt, body, author, category, published_date}`. |
| PATCH | `/{id}` | NEWS_UPDATE | Owner or elevated. |
| DELETE | `/{id}` | NEWS_DELETE | |

---

## Events `/api/events`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Bearer | `upcoming_only` (default true), `limit`. Ordered by date asc. |
| POST | `` | NOTICE_CREATE (MC+) | `{title, event_type, event_date, end_date?, description?, location?}`. |
| PATCH | `/{id}` | NOTICE_CREATE | Update event. |
| DELETE | `/{id}` | NOTICE_DELETE | |

---

## Page Content `/api/page-content`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Public | `?section=home` (optional). All content blocks or filtered by section. |
| GET | `/{slug}` | Public | Single block e.g. `home.hero.heading`. |
| PATCH | `/{slug}` | CONTENT_EDIT | CIR Head or Admin. `{title?, body?}`. |

---

## Search `/api/search`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `` | Bearer | `?q=<term>&types=member,resource,notice,news&limit=20`. Returns `[{type, id, title, subtitle, url}]`. Uses `websearch_to_tsquery` inline (no stored tsvector required). |

---

## Admin `/api/admin`

All routes require `USER_MANAGE` permission (Admin or CIR Head).

| Method | Path | Description |
|---|---|---|
| GET | `/users` | List users. `?role=`, `?is_active=`, `skip`, `limit`. |
| POST | `/users` | Create user. `{name, email, password, role, batch?, program?, research_group_id?, position_title?}`. |
| PATCH | `/users/{id}` | Update role, is_active, name, batch, program, research_group_id, position_title. |
| POST | `/users/{id}/reset-password` | Body `{new_password}`. Force password reset (not a query param — never logged in access logs). |

---

## Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | `{"status": "ok"}` |
| GET | `/health/db` | DB connectivity + connection pool stats |

---

## Files

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/files/{path}` | Bearer | Auth-gated file serving (local storage only). MinIO deployments use presigned URLs via the download endpoint instead. |

---

## Response Schemas (key types)

**`UserOut`**
```json
{
  "id": "u001",
  "name": "Kushagra Srivastava",
  "email": "kushagra@iiita.ac.in",
  "role": "Research Group Lead",
  "auth_provider": "local",
  "batch": "2023",
  "program": "M.Tech Robotics and Machine Intelligence",
  "research_group_id": "rg001",
  "is_active": true,
  "joined_date": "2023-08-01T00:00:00Z"
}
```

**`PublicProfileOut`** — includes `publications: [...]` and `achievements: [...]` arrays.

**`DownloadInfo`**
```json
{
  "url": "/api/files/resources/abc.pdf",
  "filename": "Lecture Notes.pdf",
  "local": true
}
```
`local: true` — fetch via Axios (sends the Bearer header, then create a blob URL).  
`local: false` — S3 presigned URL; open directly (`<a href=url download=filename>`), no auth header needed.

**`MemberOut`** — includes `role_in_group` ("lead"/"member"), `system_role`, `avatar_path` from JOIN.

**`SearchResult`**
```json
{
  "type": "member",
  "id": "u001",
  "title": "Kushagra Srivastava",
  "subtitle": "Research Group Lead · Batch 2023",
  "url": "/members/students/u001"
}
```
