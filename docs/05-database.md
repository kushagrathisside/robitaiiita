# Database Schema

**Engine:** PostgreSQL 16 · **Migrations:** Alembic (head = `0006`) · **Driver:** asyncpg (runtime), psycopg2 (Alembic)

---

## Tables (24 total)

### `users`
Central identity table. `auth_provider` controls which credential system owns the account.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | UUID string |
| name | VARCHAR(128) | Display name |
| email | VARCHAR(256) UNIQUE | Login identifier |
| hashed_password | VARCHAR(256) | bcrypt hash (only used when auth_provider = 'local') |
| role | userrole ENUM | Student · Alumni · Faculty · Research Group Lead · Management Committee · Lab Assistant · Moderator · CIR Head · Admin |
| auth_provider | VARCHAR(16) | 'local' (default) · 'erp' · 'sso' |
| position_title | VARCHAR(128) NULL | Human-readable role/portfolio title set by Admin/CIR Head. e.g. "President", "Events & Academic Activities Lead", "Head of CIR". |
| batch | VARCHAR(10) | Admission year e.g. "2023" |
| program | VARCHAR(256) | e.g. "M.Tech Robotics and Machine Intelligence" |
| research_group_id | VARCHAR(36) FK→research_groups | |
| is_active | BOOLEAN | Soft-disable without deleting |
| joined_date | TIMESTAMPTZ | |
| bio | TEXT | Up to 600 chars |
| avatar_path | VARCHAR(512) | Storage key (MinIO key or local path) |
| skills | VARCHAR[] | Array of skill tags |
| github_url | VARCHAR(256) | |
| linkedin_url | VARCHAR(256) | |
| portfolio_url | VARCHAR(256) | |

**CIR Head vs President:** The `cir_head` role belongs to the faculty member who heads the Centre (Prof. G.C. Nandi). The President (elected M.Tech student, operational head of Robita) has role `management_committee` with `position_title = "President"` and leads the IRR research group.

### `research_groups`
Includes the Institutional Research Registry (IRR, id `rg-irr`) as a permanent group led by the President.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| name | VARCHAR(128) UNIQUE | |
| short_name | VARCHAR(16) | e.g. "HRI" |
| domain | VARCHAR(128) | |
| description | TEXT | |
| supervisor | VARCHAR(128) | Faculty name (denorm text) |
| supervisor_id | VARCHAR(36) NULL | FK (no DB constraint) to users.id — links to the supervisor's user record for profile fetching |
| lead_id | VARCHAR(36) FK→users (nullable) | |
| lead_name | VARCHAR(128) | Synced on user name update |
| lead_batch | VARCHAR(10) | |
| member_count | INTEGER | Maintained by router; reconciled nightly by arq cron |
| tags | VARCHAR[] | Research keywords |
| status | VARCHAR(32) | "active" |
| formed | VARCHAR(10) | Year string e.g. "2021" |

### `members`
Lightweight group membership record (no denorm columns since migration 0003).

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| user_id | VARCHAR(36) FK→users SET NULL | |
| research_group_id | VARCHAR(36) FK→research_groups CASCADE | |
| role_in_group | VARCHAR(16) | "lead" or "member" |
| joined_date | TIMESTAMPTZ | |

Unique: `(user_id, research_group_id)`.

### `publications`
Normalised — replaced `users.publications` JSON column (migration 0003).

| Column | Type |
|---|---|
| id | VARCHAR(36) PK |
| user_id | VARCHAR(36) FK→users CASCADE |
| title | VARCHAR(512) |
| venue | VARCHAR(256) |
| year | INTEGER |
| url | VARCHAR(512) |
| authors | TEXT |

### `achievements`
Normalised — replaced `users.achievements` JSON column (migration 0003).

| Column | Type |
|---|---|
| id | VARCHAR(36) PK |
| user_id | VARCHAR(36) FK→users CASCADE |
| title | VARCHAR(256) |
| date | DATE |
| description | TEXT |

### `projects`
| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| research_group_id | VARCHAR(36) FK→research_groups CASCADE | |
| name | VARCHAR(256) | |
| description | TEXT | |
| status | VARCHAR(32) | "active" / "paused" / "completed" |
| created_by_id | VARCHAR(36) FK→users SET NULL | |

### `project_members`
| Column | Type |
|---|---|
| project_id | VARCHAR(36) FK→projects CASCADE PK |
| user_id | VARCHAR(36) FK→users CASCADE PK |

### `group_updates`
Monthly progress reports. Unique `(research_group_id, month)`.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| research_group_id | VARCHAR(36) FK→research_groups CASCADE | |
| submitted_by_id | VARCHAR(36) FK→users SET NULL | |
| month | VARCHAR(7) | "YYYY-MM" |
| summary | TEXT NOT NULL | |
| projects_text | TEXT | |
| developments | TEXT | |
| goals | TEXT | |

### `notices`
| Column | Type |
|---|---|
| id | VARCHAR(36) PK |
| title | VARCHAR(256) |
| body | TEXT |
| posted_by | VARCHAR(128) |
| posted_by_id | VARCHAR(36) FK→users SET NULL |
| posted_by_role | VARCHAR(64) |
| category | VARCHAR(32) |
| pinned | BOOLEAN |

### `notice_reads`
Composite PK — one row per (notice, user) read event.

| Column | Type |
|---|---|
| notice_id | VARCHAR(36) FK→notices CASCADE PK |
| user_id | VARCHAR(36) FK→users CASCADE PK |
| read_at | TIMESTAMPTZ |

### `resources`
| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| title | VARCHAR(256) | |
| description | TEXT | |
| resource_type | VARCHAR(32) | Notes / Timetable / Question Paper / PPT / Report / Research Paper / Thesis / Other |
| file_type | VARCHAR(16) | Extension e.g. "pdf" |
| file_path | VARCHAR(512) | Storage key |
| file_size_bytes | INTEGER | |
| semester | VARCHAR(10) | |
| year | VARCHAR(10) | |
| uploaded_by_id | VARCHAR(36) FK→users RESTRICT | |
| uploaded_by_name | VARCHAR(128) | Denorm |
| research_group_id | VARCHAR(36) FK→research_groups | |

### `news_articles`
| Column | Type |
|---|---|
| id | VARCHAR(36) PK |
| title | VARCHAR(512) |
| excerpt | TEXT |
| body | TEXT |
| author | VARCHAR(128) |
| category | VARCHAR(64) |
| published_date | DATE |

### `events`
Portal events / seminar calendar.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| title | VARCHAR(256) | |
| event_type | VARCHAR(32) | Event / Deadline / Workshop / Seminar |
| event_date | TIMESTAMPTZ | Indexed |
| end_date | TIMESTAMPTZ | Optional |
| description | TEXT | |
| location | VARCHAR(256) | |
| created_by_id | VARCHAR(36) FK→users SET NULL | |

### `page_content`
CMS content blocks editable by CIR Head and Admin.

| Column | Type | Notes |
|---|---|---|
| slug | VARCHAR(128) PK | e.g. "home.hero.heading" |
| title | VARCHAR(256) | Human label |
| body | TEXT | The editable content |
| section | VARCHAR(64) | "home" / "research" / "society" / "academics" |
| updated_by_id | VARCHAR(36) FK→users SET NULL | |

### `faculty_profiles`
1-to-1 extension for `role = 'Faculty'` users.

| Column | Type |
|---|---|
| user_id | VARCHAR(36) FK→users CASCADE PK |
| department | VARCHAR(256) |
| designation | VARCHAR(128) |
| office | VARCHAR(128) |
| research_interests | TEXT |
| joining_year | VARCHAR(10) |

### `alumni_profiles`
1-to-1 extension for `role = 'Alumni'` users.

| Column | Type |
|---|---|
| user_id | VARCHAR(36) FK→users CASCADE PK |
| graduation_year | VARCHAR(10) |
| current_position | VARCHAR(256) |
| company | VARCHAR(256) |

### `password_reset_tokens`
| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | |
| user_id | VARCHAR(36) FK→users CASCADE | |
| token_hash | VARCHAR(64) UNIQUE | SHA-256 of the raw 48-byte urlsafe token |
| expires_at | TIMESTAMPTZ | 1 hour TTL |
| used_at | TIMESTAMPTZ | Null = unused; set on use to prevent re-use |

### `refresh_tokens`
| Column | Type |
|---|---|
| id | VARCHAR(36) PK |
| user_id | VARCHAR(36) FK→users CASCADE |
| token_hash | VARCHAR(64) UNIQUE |
| expires_at | TIMESTAMPTZ |
| revoked_at | TIMESTAMPTZ |
| user_agent | VARCHAR(512) |
| ip_address | VARCHAR(45) |

### `assets`
Lab hardware, equipment, and institutional assets managed via the Asset Registry.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | UUID |
| name | VARCHAR(256) | Required |
| category | VARCHAR(64) | Robot / Computer / Component / Sensor / Tool / Other |
| description | TEXT | |
| model_number | VARCHAR(128) | |
| serial_number | VARCHAR(128) | |
| location | VARCHAR(256) | e.g. "Lab Room 205" |
| condition | VARCHAR(32) | Good / Fair / Needs Repair / Retired |
| acquired_on | DATE | |
| assigned_to_id | VARCHAR(36) | FK (soft, no constraint) |
| assigned_to_name | VARCHAR(128) | |
| notes | TEXT | |
| created_by_id | VARCHAR(36) | |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### `documents`
Institutional documents (SOPs, policies, meeting minutes, MOUs, etc.).

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | UUID |
| title | VARCHAR(256) | Required |
| doc_type | VARCHAR(64) | Constitution / Policy / SOP / Minutes / MOU / Report / Other |
| description | TEXT | |
| version | VARCHAR(32) | e.g. "1.2" |
| responsible_person | VARCHAR(128) | Name or role |
| file_path | VARCHAR(512) | Storage key; NULL = metadata-only |
| file_type | VARCHAR(16) | e.g. "pdf" |
| file_size_bytes | INTEGER | |
| created_by_id | VARCHAR(36) | Required |
| created_by_name | VARCHAR(128) | Denorm |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### `hot_topics`
Social feed posts for ideas, proposals, and community discussions.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | UUID |
| title | VARCHAR(256) | |
| body | TEXT | |
| author_id | VARCHAR(36) | Indexed |
| author_name | VARCHAR(128) | Denorm |
| author_role | VARCHAR(64) | Denorm |
| links | JSONB | Array of `{label, url}` objects; default `[]` |
| tags | VARCHAR[] | Array; default `{}` |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### `hot_topic_reactions`
Per-user reactions on hot topic posts. Composite PK prevents duplicate reactions.

| Column | Type | Notes |
|---|---|---|
| topic_id | VARCHAR(36) FK→hot_topics CASCADE PK | |
| user_id | VARCHAR(36) PK | |
| reaction_type | VARCHAR(32) | "support" / "collaborate" / "interesting" |
| created_at | TIMESTAMPTZ | |

### `hot_topic_comments`
Comment threads on hot topic posts.

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) PK | UUID |
| topic_id | VARCHAR(36) FK→hot_topics CASCADE | Indexed |
| author_id | VARCHAR(36) | |
| author_name | VARCHAR(128) | Denorm |
| body | TEXT | |
| created_at | TIMESTAMPTZ | |

### `audit_log`
Append-only. No FK on actor_id (rows preserved even if user is deleted).

| Column | Type |
|---|---|
| id | BIGSERIAL PK |
| actor_id | VARCHAR(36) |
| actor_name | VARCHAR(128) |
| action | VARCHAR(64) |
| target_type | VARCHAR(32) |
| target_id | VARCHAR(36) |
| detail | JSONB |
| created_at | TIMESTAMPTZ |

---

## Migration History

| Revision | Date | Summary |
|---|---|---|
| `0001` | 2026-05-27 | Initial: users, research_groups, members (denorm), notices, resources, news_articles; `userrole` enum with 6 values |
| `0002` | 2026-05-27 | FK constraints on members; unique `(user_id, research_group_id)`; refresh_tokens; audit_log |
| `0003` | 2026-05-28 | Add Faculty / Alumni / CIR Head to enum; rename President → CIR Head; members restructure (add role_in_group, drop denorm cols); publications + achievements as normalised tables; projects, project_members, group_updates, notice_reads, page_content, faculty_profiles, alumni_profiles |
| `0004` | 2026-05-29 | Add `users.auth_provider`; create password_reset_tokens; create events |
| `0005` | 2026-05-30 | Events table, public mentors/committee API |
| `0006` | 2026-06-06 | Add `Lab Assistant` to userrole enum; create assets, documents, hot_topics, hot_topic_reactions, hot_topic_comments; seed `conduct` page_content block |

### Alembic commands

```bash
# Apply all pending migrations
docker compose exec backend alembic upgrade head

# Roll back one step
docker compose exec backend alembic downgrade -1

# Show current revision
docker compose exec backend alembic current

# Show full history
docker compose exec backend alembic history --verbose
```

---

## Design Decisions

**`VARCHAR(36)` primary keys** — UUID strings. PostgreSQL's native UUID type would be slightly more efficient — tracked in upgradations.md §6.2 as a future migration.

**Normalised publications/achievements** — Originally JSON blobs in `users`. Migration 0003 moved them to dedicated tables enabling per-item CRUD, CrossRef DOI import, and proper indexing.

**`members.role_in_group`** — Group-specific role (`lead`/`member`) distinct from `users.role`. Allows a Faculty member or CIR Head to be in a group without holding a group-lead system role.

**`auth_provider`** — Designed for future IIITA ERP integration. All current accounts are `local`. When ERP sync is built, a job sets `auth_provider = 'erp'`; the portal then disables Robita-managed password operations for those accounts. Profile fields (bio, skills, publications) are always editable regardless of provider.

**`member_count` denorm** — Maintained by `_adjust_member_count()` on every invite/remove, reconciled nightly by an arq cron job. A live VIEW would be more reliable; tracked in upgradations.md §6.1.
