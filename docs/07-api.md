# API Reference

Base URL: `/api`  
Interactive docs: `http://localhost:8000/api/docs` (Swagger UI)  
OpenAPI JSON: `http://localhost:8000/api/openapi.json`

Auth convention: `Authorization: Bearer <access_token>` header for protected routes.

---

## Health

### `GET /health`
Returns `{"status": "ok"}`. Always 200.

### `GET /health/db`
Tests DB connectivity and returns connection pool stats.

```json
{
  "status": "ok",
  "pool_size": 10,
  "checked_in": 10,
  "checked_out": 0,
  "overflow": 0
}
```

---

## Auth — `/api/auth`

### `POST /api/auth/login`
Rate-limited: 5/minute per IP.

**Request**: `application/x-www-form-urlencoded`
```
username=admin@robita.iiita.ac.in&password=<password>
```

**Response 200**:
```json
{ "access_token": "eyJ...", "token_type": "bearer" }
```
Also sets `refresh_token` HttpOnly cookie.

**Errors**: `401` (bad credentials), `429` (rate limited)

---

### `POST /api/auth/refresh`
Uses `refresh_token` cookie. No body needed.

**Response 200**: Same as login. Issues new cookie (rotation).

**Errors**: `401` (missing/expired/revoked token)

---

### `POST /api/auth/logout`
Uses `refresh_token` cookie. No body needed.

**Response 204**. Clears cookie, marks token revoked.

---

### `GET /api/auth/me`
Requires Bearer token.

**Response 200**:
```json
{
  "id": "u001",
  "name": "Kushagra Srivastava",
  "email": "kushagra@iiita.ac.in",
  "role": "Research Group Lead",
  "batch": "2023",
  "program": "M.Tech Robotics and Machine Intelligence",
  "research_group_id": "rg003",
  "is_active": true,
  "joined_date": "2023-08-01T00:00:00Z"
}
```

---

## Research Groups — `/api/research-groups`

### `GET /api/research-groups`
Public. Returns all groups ordered by name.

**Response 200**: Array of group objects.
```json
[
  {
    "id": "rg001",
    "name": "Computer Vision & Perception",
    "short_name": "CVP",
    "domain": "Computer Vision",
    "description": "...",
    "supervisor": "Prof. Name",
    "lead_id": "u002",
    "lead_name": "...",
    "member_count": 6,
    "tags": ["vision", "deep-learning"],
    "status": "active",
    "formed": "2020"
  }
]
```

---

### `GET /api/research-groups/{id}`
Public. **Errors**: `404` if not found.

---

## Members — `/api/members`

### `GET /api/members`
Public.

**Query params**:
- `research_group_id` — filter by group
- `batch` — filter by batch year
- `skip` (default 0), `limit` (default 50, max 200)

**Response 200**: Array of member objects.
```json
[
  {
    "id": "m001",
    "user_id": "u001",
    "name": "Kushagra Srivastava",
    "email": "kushagra@iiita.ac.in",
    "program": "M.Tech RMI",
    "batch": "2023",
    "research_group_id": "rg003",
    "role": "Research Group Lead",
    "joined_date": "2023-08-01T00:00:00Z"
  }
]
```

---

### `GET /api/members/me`
Requires Bearer. Same as `/api/auth/me`.

---

### `POST /api/members/invite`
Requires Bearer + `MEMBER_INVITE` permission.

**Body**:
```json
{
  "email": "student@iiita.ac.in",
  "research_group_id": "rg001"   // optional; defaults to caller's group
}
```

**Response 201**: Created member object.

**Errors**: `400` (no group), `403` (wrong group for RG lead), `404` (email not found), `409` (already a member), `422` (invalid email)

---

### `DELETE /api/members/{id}`
Requires Bearer + `MEMBER_REMOVE` (president or admin only).

**Response 204**.

**Errors**: `403`, `404`

---

## Notices — `/api/notices`

### `GET /api/notices`
Requires Bearer (any authenticated role with `NOTICE_READ`). Pinned notices always appear first.

**Query params**: `skip` (default 0), `limit` (default 50, max 200)

**Response 200**:
```json
[
  {
    "id": "n001",
    "title": "Seminar Next Week",
    "body": "...",
    "posted_by": "Admin",
    "posted_by_id": "u000",
    "posted_by_role": "Admin",
    "category": "academic",
    "pinned": true,
    "created_at": "2026-05-01T10:00:00Z",
    "updated_at": "2026-05-01T10:00:00Z"
  }
]
```

---

### `POST /api/notices`
Requires `NOTICE_CREATE` (MC, mod, pres, admin).

**Body**:
```json
{
  "title": "Meeting Tomorrow",
  "body": "Please attend...",
  "category": "meeting",
  "pinned": false
}
```
**Response 201**.

---

### `PATCH /api/notices/{id}`
Requires `NOTICE_UPDATE`. MC can only edit their own; mod/pres/admin can edit any.

**Body**: Same shape as create (all fields). **Response 200** updated notice.

**Errors**: `403`, `404`

---

### `DELETE /api/notices/{id}`
Requires `NOTICE_DELETE` (mod, pres, admin). **Response 204**.

---

### `POST /api/notices/{id}/read`
Requires Bearer. No-op stub — marks a notice as read (client-side only for now). **Response 204**.

---

## Resources — `/api/resources`

### `GET /api/resources`
Requires Bearer.

**Query params**:
- `resource_type` — lecture, paper, lab, other
- `semester` — e.g. "Odd 2025"
- `research_group_id`
- `skip`, `limit`

**Response 200**: Array of resource objects.
```json
[
  {
    "id": "r001",
    "title": "Lecture 1 Notes",
    "description": "...",
    "resource_type": "lecture",
    "file_type": "pdf",
    "file_path": "resources/r001.pdf",
    "file_size_bytes": 204800,
    "semester": "Odd 2025",
    "year": "2025",
    "uploaded_by_id": "u001",
    "uploaded_by_name": "Kushagra Srivastava",
    "research_group_id": "rg003",
    "created_at": "2026-01-15T09:00:00Z"
  }
]
```

---

### `POST /api/resources`
Requires `RESOURCE_UPLOAD` (RG lead, MC, mod, pres, admin). Multipart form data.

**Fields**:
- `file` (required, binary)
- `title` (required)
- `resource_type` (default "other")
- `description`, `semester`, `year`, `research_group_id` (optional)

Max file size: `MAX_UPLOAD_MB` (default 50 MB).

**Response 201**. **Errors**: `413` (too large)

---

### `GET /api/resources/{id}/download`
Requires Bearer.
- Local storage: returns the file directly as `FileResponse`
- S3/MinIO: returns `302` redirect to a 1-hour presigned URL

**Errors**: `404`

---

### `DELETE /api/resources/{id}`
Requires `RESOURCE_DELETE`. Owner or elevated role.

**Response 204**. **Errors**: `403`, `404`

---

## News — `/api/news`

### `GET /api/news`
Public. Newest first.

**Query params**: `skip`, `limit`

**Response 200**:
```json
[
  {
    "id": "a001",
    "title": "CIR wins national robotics championship",
    "excerpt": "Short summary...",
    "body": "Full article...",
    "author": "Admin",
    "category": "achievement",
    "published_date": "2026-04-20",
    "created_at": "...",
    "updated_at": "..."
  }
]
```

---

### `GET /api/news/{id}`
Public. **Errors**: `404`

---

### `POST /api/news`
Requires `NEWS_CREATE` (MC, mod, pres, admin).

**Body**:
```json
{
  "title": "...",
  "excerpt": "...",
  "body": "...",
  "author": "...",
  "category": "...",
  "published_date": "2026-05-28"
}
```
**Response 201**.

---

### `PATCH /api/news/{id}`
Requires `NEWS_UPDATE`. **Response 200**. **Errors**: `403`, `404`

---

### `DELETE /api/news/{id}`
Requires `NEWS_DELETE` (mod, pres, admin). **Response 204**. **Errors**: `403`, `404`

---

## Profile — `/api/profile`

### `GET /api/profile/{user_id}`
Public. Returns non-sensitive fields only (no email).

**Response 200**:
```json
{
  "id": "u001",
  "name": "Kushagra Srivastava",
  "role": "Research Group Lead",
  "batch": "2023",
  "program": "M.Tech Robotics and Machine Intelligence",
  "research_group_id": "rg003",
  "joined_date": "2023-08-01T00:00:00Z",
  "bio": "...",
  "avatar_path": "avatars/u001.jpg",
  "skills": ["Python", "ROS2"],
  "github_url": "...",
  "linkedin_url": "...",
  "portfolio_url": "...",
  "publications": [],
  "achievements": []
}
```

---

### `PATCH /api/profile/me`
Requires Bearer. Partial update (only provided fields change).

**Body** (all optional):
```json
{
  "name": "...",
  "bio": "...",              // max 600 chars
  "skills": ["Python"],
  "github_url": "...",
  "linkedin_url": "...",
  "portfolio_url": "...",
  "publications": [{ "title": "...", "venue": "...", "year": "2025", "url": "...", "authors": "..." }],
  "achievements": [{ "title": "...", "date": "2025-01", "description": "..." }]
}
```

**Response 200** updated profile. Name changes are synced to `members.name`.

---

### `POST /api/profile/me/avatar`
Requires Bearer. Multipart form.

**Field**: `file` — JPEG, PNG, WebP, or GIF. Max 5 MB.

**Response 200** updated profile. Old avatar deleted from storage.

---

### `PATCH /api/profile/{user_id}`
Requires `PROFILE_EDIT_ANY` (admin only). Same body as `/profile/me`. Audit-logged.

**Response 200**. **Errors**: `403`, `404`

---

## Files — `/api/files`

### `GET /api/files/{path}`
Requires Bearer. Only active in local storage mode. Returns the file directly.

Path traversal protection: any path escaping the upload root returns `400`.

**Errors**: `400` (traversal), `404` (not found), `404` (not local storage)
