# Figma Design Brief — Robita CIR Portal

> Paste the block below (everything after the horizontal rule) directly into Claude on claude.ai with the Figma connector active.
> Ask Claude to work through the screens in the order listed: component library first, then layouts, then pages.

---

## Prompt to paste into Claude (browser + Figma connector)

---

I need you to design a complete UI in Figma for a professional academic web portal called **Robita CIR** — the Centre for Intelligent Robotics at IIIT-Allahabad, India. This is both a public-facing website and a private member portal for enrolled students, research group leads, and administrators.

Please create every screen described below. Start with the **design system / component library**, then the **layout templates**, then the **pages** in the order given.

---

### 1. Design System

Create a Figma page called **"Design System"** containing the following tokens and components.

#### Colour Palette

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#0A0F1E` | Page backgrounds, deepest layer |
| `surface` | `#111827` | Cards, panels, modals, sidebar |
| `border` | `#1F2937` | All dividers, card outlines |
| `accent` | `#00C9A7` | Primary CTA, active states, links, highlights |
| `accent-blue` | `#0EA5E9` | Secondary accent (gradient partner) |
| `light` | `#F9FAFB` | Primary text, headings |
| `muted` | `#6B7280` | Secondary text, labels, captions |
| `red` | `#F87171` | Errors, destructive actions |
| `amber` | `#FBBF24` | Warnings, pending states |

**Special effects:**
- Teal glow: `box-shadow: 0 0 20px rgba(0,201,167,0.30)` — used on primary CTAs
- Teal glow large: `box-shadow: 0 0 40px rgba(0,201,167,0.20)` — hero sections
- Text gradient: linear-gradient(135deg, `#00C9A7`, `#0EA5E9`) on key headings
- Dot grid pattern: radial dots at `rgba(0,201,167,0.08)` on 40×40px grid — used in hero sections
- Line grid pattern: `rgba(0,201,167,0.05)` 1px lines on 50×50px grid — section backgrounds

#### Typography

| Role | Font | Weight | Size |
|---|---|---|---|
| Display / Hero | Space Grotesk | 700 | 48–64px |
| H1 | Space Grotesk | 700 | 36px |
| H2 | Space Grotesk | 600 | 28px |
| H3 | Space Grotesk | 600 | 22px |
| H4 | Space Grotesk | 600 | 18px |
| Body | Inter | 400 | 14–16px |
| Body semibold | Inter | 600 | 14–16px |
| Caption / Label | Inter | 400 | 12px |
| Caption semibold | Inter | 600 | 11–12px |

#### Component Inventory

Build these as reusable Figma components with variants:

**Buttons**
- Primary: filled `accent` bg, `primary` text, rounded-lg, teal glow shadow
- Secondary: `surface` bg, `light` text, `border` outline
- Ghost: transparent bg, `muted` text → `light` on hover
- Danger: `red/10` bg, `red` text, `red/20` border
- All buttons: 4 sizes (xs/sm/md/lg), states: default / hover / disabled / loading

**Badges / Chips**
- Variants: teal, blue, amber, red, gray, green
- Each: background at 10% opacity, text at full, border at 20% opacity
- Sizes: sm (chip-style) and md (pill)
- Special: role badge for Student / RG Lead / MC / Moderator / President / Admin

**Cards**
- Base card: `surface` bg, `border` border, 12px rounded, 20–24px padding
- Interactive card: adds `hover:border-accent/50` and subtle translate-y on hover
- Stat card (for dashboard): icon in top-left, large number, subtitle, colour accent left border

**Avatar**
- Sizes: xs (24px), sm (32px), md (40px), lg (56px), xl (80px)
- States: with photo, without photo (shows initials)
- Initials background: derived from role — teal for RG Lead, blue for MC/Mod/Pres, amber for Admin, gray for Student

**Input / Form**
- Text input: `primary` bg, `border` border, `light` text, `accent` focus ring
- Textarea: same, resizable
- Select dropdown: same style
- File drop zone: dashed border, upload icon, hover state with teal border

**Modal**
- Overlay: `primary` at 70% opacity with backdrop blur
- Container: `surface` bg, 400px width (default) / 640px (large variant), close ✕ button top-right
- Header: title in Space Grotesk semibold

**Toast notifications**
- 4 variants: success (teal), error (red), info (blue), warning (amber)
- Left accent border, icon, message text, auto-dismiss indicator

**Navigation items**
- Nav link: default (`muted`) → active (`accent` with underline bar below)
- Dropdown item: hover = `white/5` bg + `light` text
- Sidebar item: icon + label, active = `accent/10` bg + `accent` text + `accent/40` border

**Table / List rows**
- Alternating subtle row style
- Action column with icon buttons (edit, delete)

---

### 2. Layout Templates

Create a Figma page called **"Layouts"** with these two master templates:

#### Public Layout
- Fixed top navbar (64px height, `primary/95` bg + backdrop blur)
  - Left: Robot icon in teal-bordered square + "IIIT-A **Robotics**" (accent on Robotics)
  - Centre: Nav links with dropdowns (Research, Members, Robita dropdowns)
  - Right: "Member Login" button (outlined accent)
  - Logged-in state: Avatar + name replaces login button, user dropdown on click
- Content area: full width, `primary` bg, 64px top padding for fixed nav
- Footer: `surface` bg, 3-column layout: logo+tagline / links / social icons

#### Portal Layout
- Fixed left sidebar (240px wide, `surface` bg, full height)
  - Top: "IIIT-A Robotics" logo + user's name + role badge
  - Navigation items with icons: Dashboard, Notice Board, Resource Hub, Research Group, People, My Repository, My Profile, Settings
  - Bottom: Logout button (red ghost)
- Main content area: `primary` bg, padding 32px, scrollable
- Top bar inside content: page title (H2) + optional breadcrumb
- The sidebar collapses to icon-only on medium screens, disappears on mobile (hamburger)

---

### 3. Page Designs

Create a separate Figma page for each screen. Design at **1440px desktop width** and also provide a **375px mobile** variant for the most important screens (Home, Dashboard, Research Groups).

---

#### PUBLIC PAGES

**P1 — Home (`/`)**
Full-page hero + multiple sections. Content:
- Hero: full-width, dot-grid background, centred layout
  - Small tag: "Centre for Intelligent Robotics · IIIT-Allahabad"
  - H1 display text (gradient): "Advancing Human-Robot Interaction" or "Building the Future of Intelligent Robotics"
  - Subtitle (muted): 2-line description of the centre's mission
  - Two CTA buttons: "Explore Research" (primary) + "Meet the Team" (ghost)
  - Decorative: abstract robot/circuit line art or geometric pattern (right side, ~40% width)
- Stats strip: 4 numbers with labels — Active Researchers, Research Groups, Publications, Years Active
- Research Groups preview: horizontal card row showing 3 featured groups with domain and member count
- Recent News: 3 article cards (image placeholder, category badge, title, excerpt, date)
- About section: two-column — text about CIR's mission + photo/illustration placeholder
- CTA footer strip: "Join the Centre · Apply for M.Tech RMI" with accent background

**P2 — Research Groups (`/research-groups`)**
- Page hero (shorter, 300px): title "Research Groups" + subtitle
- 6 group cards in a 2-column grid. Each card:
  - Left: coloured icon/letter avatar for the group domain
  - Group name (H4) + short domain tag
  - Supervisor name
  - Description (2 lines, truncated)
  - Tags row (blue chips: "vision", "deep-learning", etc.)
  - Footer row: member count + "Formed 20XX" + arrow link

**P3 — Student / Member Profile (`/members/students/:id`)**
Two-column layout:
- Left column (300px): sticky sidebar
  - Large avatar (80px)
  - Name (H2), role badge, program text
  - Research group tag (teal chip, clickable)
  - Social links row: GitHub, LinkedIn, Portfolio icons
  - Joined date
- Right column: tabbed sections — About (bio + skills chips), Publications (list with year, venue, optional DOI link), Achievements (timeline-style list)

**P4 — News Listing (`/news`)**
- Hero strip
- Filter chips: All, Achievement, Event, Workshop, Publication, Other
- Article cards in 3-column grid. Each: image placeholder (16:9), category badge, title, excerpt (3 lines), author + date, "Read more" link

**P5 — News Article Detail (`/news/:id`)**
Single-column reading layout (700px centred):
- Large hero image placeholder
- Category + date metadata row
- H1 title
- Author chip with avatar
- Body text (Inter 16px, generous line-height)
- Back to News link

---

#### PORTAL PAGES (inside Portal Layout)

**A1 — Dashboard (`/portal/dashboard`)**
- Greeting: "Welcome back, Kushagra 👋" with role badge
- Metric row: 4 stat cards — My Research Group (group short code), Resources Available, Unread Notices, Group Members
- Below: 2/3 + 1/3 split
  - Activity feed (left): list of timestamped events with icon chips — uploads, notices, new members
  - Upcoming events (right): 3 event cards with type badge (Deadline=red, Event=teal, Workshop=blue), title, date
- Quick actions strip: 4 rounded buttons with icons — Upload Resource, View Notices, Research Group, People Directory

**A2 — Notice Board (`/portal/notices`)**
- Header: unread count chip + total count text
- Pinned section: notices with a teal pin icon header, accent left-border on card
- All notices section: regular notice cards, newest first. Each card:
  - Title (H4), category badge, posted-by text, date
  - Body text (2 lines)
  - "Mark as Read" text button (only if unread, disappears after click)

**A3 — Resource Hub (`/portal/resources`)**
- Toolbar: search input + Category dropdown + Semester dropdown + "Upload Resource" CTA button (right-aligned)
- Result count ("14 resources found")
- Resource cards list (not grid — full width). Each card:
  - File icon in teal square
  - Title (H4) + category badge
  - Meta row: uploaded by, date, semester, file size
  - Description (1 line)
  - Actions: "Download" (teal link) | "View" (muted)
- Upload modal (see component — file dropzone + form fields)

**A4 — Research Group Space (`/portal/research-group`)**
- Group header card: short name badge + Active badge, group name (H2), supervisor, member count + formed year
- 5 tabs: Overview / Projects / Members / Updates / Resources
- Overview tab:
  - "About" card: description text
  - 3 info cards in row: Group Lead (name + batch), Supervisor, Domain + formed date
  - Research keywords: teal pill tags
- Projects tab:
  - "Add Project" button (top right)
  - Project cards: name + status badge (Active=teal, Paused=amber, Completed=gray) + description + member count
- Members tab:
  - "Invite Member" button (top right, only for leads+)
  - 3-column avatar grid: each cell = avatar + name + batch + Lead/Member badge + optional remove ✕
- Updates tab:
  - "Submit Update" button (top right)
  - Accordion list: each entry = month title + submitted date, expands to show summary text
- Resources tab:
  - Same resource card list as Resource Hub, filtered to this group
  - Empty state: dashed border card with upload icon

**A5 — People Directory (`/portal/people`)**
- Search input (full width)
- Member cards in 3-column grid. Each: avatar + name + role badge + batch + group tag

**A6 — My Profile (`/portal/profile`)**
Two-column layout (similar to public profile but editable):
- Left: avatar with "Change Photo" overlay on hover, name, role, program, group
- Right: edit form sections
  - Display Name + Bio (textarea, 600 char counter)
  - Skills: tag input — type a skill, press Enter to add as chip, × to remove
  - Social links: 3 URL inputs with GitHub / LinkedIn / Portfolio icons
  - Publications: expandable list + "Add Publication" button → inline form row (title, venue, year, URL)
  - Achievements: same pattern

**A7 — Login Modal**
Centred modal overlay:
- Title: "Member Login"
- Subtitle: "Access restricted to IIIT-A Robita members"
- Email input + Password input
- "Login" button (full width, primary, teal glow)
- Error state: red error box below button
- Footer text: "Forgot password? Contact your Research Group Lead"

---

### 4. Design Principles and Tone

- **Dark-first, always**: Every surface is dark. Never use white backgrounds anywhere.
- **Professional but alive**: This is an academic institution, but robotics is exciting — use the teal accent liberally to convey energy and precision.
- **Information density**: Portal pages should be information-rich (academic users don't mind density). Public pages should breathe more.
- **Teal = interaction**: The accent colour `#00C9A7` is used exclusively for interactive or highlighted elements. Don't use it decoratively for non-interactive content.
- **Cards as atoms**: Almost everything lives in a card. Cards on `primary` background use `surface` fill. Cards nested inside panels use `primary` fill.
- **Hierarchy through weight, not colour**: Use font weight and size to create hierarchy. Don't use multiple colours for text — only `light`, `muted`, `accent`, and `red` for text.
- **Icons**: Use Lucide icons throughout (they are already used in the implementation). Keep icon size consistent: 14px inline, 16–18px in nav, 20–24px in feature illustrations.

---

### 5. Deliverable Order

Please work in this order so early screens are available first:

1. Design System page (colours, typography, all components)
2. Public Layout template + Portal Layout template
3. Home page (P1) — desktop + mobile
4. Dashboard (A1) — desktop + mobile
5. Research Group Space (A4) — desktop
6. Notice Board (A2) + Resource Hub (A3)
7. My Profile (A6) + Login Modal (A7)
8. Research Groups listing (P2) + Member Profile (P3)
9. News pages (P4, P5)
10. People Directory (A5)

Once the Design System and first 2–3 screens are done, export each completed page as PNG or HTML from Figma so I can hand it to the developer for implementation.

---

*This portal already has a fully working React + FastAPI backend. The developer will use these designs as pixel-perfect reference to replace the current implementation. Accuracy of spacing, colour tokens, and component states matters more than decorative flourish.*
