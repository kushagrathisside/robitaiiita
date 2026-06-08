# Robita CIR Portal — Feature Guide

> What every visitor, student, and administrator needs to know to use the portal.

---

## Who Is This Portal For?

The Robita portal has two distinct surfaces:

- **Public website** — open to anyone, no account needed. Showcases the centre, its research groups, members, and news.
- **Member portal** — requires login. Provides a private workspace for enrolled students, research group leads, and administrators.

---

## Part 1 — Public Website (No Login Required)

Everyone can access these pages without an account.

### Home
The landing page for the Centre for Intelligent Robotics. Shows an overview of the centre's work, highlights from recent research, and links to key sections.

### Research Groups (`/research-groups`)
Lists all active research groups with their domain, supervisor, current lead, member count, and research keywords. Click any group to see its full description and tag cloud. Currently 6 groups:
- Computer Vision & Perception
- Embedded Systems & Control
- Human-Robot Interaction
- Machine Learning & Robotics
- Motion Planning & Navigation
- Swarm & Multi-Robot Systems

### Research (`/research`)
Tabs for **Ongoing** and **Completed** projects, each showing a project card with acronym, full name, status badge, and description. Dataset links shown where available. Below the projects: a full list of lab equipment available in the CIR laboratory.

### Member Profiles
**Students directory** (`/members/students`) lists all enrolled members. Click any name to open their public profile showing:
- Role and research group
- Bio, skills, and academic program
- Publications list
- Achievements
- GitHub, LinkedIn, and portfolio links (if the member has set them)
- Batch year and join date

**Mentors** (`/members/mentors`) lists CIR Head and faculty advisors with department, designation, and research interests — pulled live from the API.

### News (`/news`, `/news/:id`)
All public news articles and announcements — research breakthroughs, events, competitions, publications. Articles show full body text and category tags.

### About Robita (`/robita/about`, `/robita/activities`, `/robita/committee`)
Information about the society, its history, annual activities, and the current Management Committee with photos and roles.

### Academics (`/academics`)
Details about the academic programs offered (M.Tech Robotics and Machine Intelligence, etc.), curriculum structure, and course offerings.

### Gallery (`/gallery`)
A photo gallery of lab activities, events, workshops, and competitions.

### Contact (`/contact`)
Lab address, email contacts, an embedded map showing IIIT Allahabad's location, and a contact form that sends messages to the admin via email (or silently succeeds if SMTP is not configured).

---

## Part 2 — Member Portal (Login Required)

Access the portal at `/portal/dashboard`. You must have a Robita account. Contact the admin (`admin@robita.iiita.ac.in`) if you do not have one.

### Logging In

1. Go to the portal URL and click **Sign In**
2. Enter your IIITA email and password
3. You are issued a session that lasts up to **30 days** (or until you log out)

> Your password is never stored in plain text. Sessions use a secure rotating token system.

### Dashboard (`/portal/dashboard`)

Your home screen after login. Shows:
- Your assigned research group with member count
- Number of unread notices
- Count of available resources
- Recent activity feed (latest uploads, notices, member changes)
- Upcoming events and deadlines
- Quick-action buttons: Upload Resource, View Notices, Research Group, People Directory

### Notice Board (`/portal/notices`)

All official notices posted by Management Committee members, Moderators, or the CIR Head. Features:
- **Pinned notices** always appear at the top regardless of date
- **Unread count** shown in the header
- Click **Mark as Read** on any notice to clear it from your unread count
- Notices are categorized (academic, event, meeting, deadline, etc.)

> Only Management Committee members and above can *post* notices. All logged-in members can *read* them.

### Resource Hub (`/portal/resources`)

A shared library of academic resources — lecture notes, question papers, presentations, thesis templates, research papers, lab reports.

**Browsing:**
- Search by title keyword
- Filter by category: Notes, Timetable, Question Paper, PPT, Report, Research Paper, Thesis, Other
- Filter by semester
- See uploader name and upload date on every resource card

**Downloading:**
- Click the **Download** button on any resource card
- Files are served securely — you must be logged in

**Uploading** (Research Group Lead and above):
1. Click **Upload Resource**
2. Fill in title, category, semester, year, and description
3. Select your file (PDF, DOCX, ZIP, PPTX — up to 50 MB)
4. Click **Upload Resource**

### Research Group Space (`/portal/research-group`)

Your group's private workspace. Requires you to be assigned to a research group. Divided into five tabs:

**Overview tab**
- Full group description, supervisor name, current lead and their batch year
- Research keywords / tags

**Projects tab**
- List of active, paused, and completed research projects, each with a status badge
- **Add Project** button (Research Group Lead and above): fill in name, description, and status
- **Edit** (pencil) and **Delete** (trash) buttons on each project card for authorised roles

**Members tab**
- All current members of the group with their role (Lead / Member) and batch
- Click any member's avatar to jump to their public profile
- **Invite Member** button (Research Group Lead and above): enter the email of an existing Robita account to add them to the group
- **Remove Member** button (Research Group Lead, CIR Head, and Admin): visible on each member card except the lead

**Updates tab**
- Monthly progress reports submitted by the group lead
- Each report is collapsible: click to expand summary, active projects, developments, and next-month goals
- **Submit Update** button: fill in the monthly update form (summary required) and submit

**Resources tab**
- Resources uploaded specifically to this group (filtered view)
- **Upload to Group** button: same upload flow as Resource Hub but tags the resource to the group

### People Directory (`/portal/people`)

A searchable directory of all registered members across all groups. Useful for finding contact info and seeing who works on what.

### My Profile (`/portal/profile`)

View and edit your own profile. Sections vary by role:

**All members:**
- **Display name** — shown on all public pages
- **Bio** — up to 600 characters, shown on your public profile
- **Skills** — a list of keywords (Python, ROS2, OpenCV, etc.)
- **Avatar** — upload a photo (JPEG, PNG, WebP, or GIF, max 5 MB). The old photo is deleted automatically when you upload a new one.
- **Social links** — GitHub, LinkedIn, and portfolio URL
- **Publications** — structured entries with title, venue, year, URL, and authors. Paste a DOI to auto-fill fields from CrossRef.
- **Achievements** — entries with title, date, and description

**Faculty members (additional tab):**
- Department, designation, office location, joining year
- Research interests paragraph
- Displayed on the public Mentors page

**Alumni members (additional tab):**
- Graduation year, organisation/company, current role/position
- Displayed on their public member profile

> Changes to your display name are automatically reflected in your research group's member roster.

### My Repository (`/portal/repository`)

A personal view showing all resources you have personally uploaded to the portal.

### Settings (`/portal/settings`)

Account settings and security page. Features:
- **Display name** update (takes effect site-wide immediately)
- **Change password** — current password required; invalidates all other active sessions on success. Only available for local (`@iiita.ac.in`) accounts. ERP/SSO accounts see a banner explaining they must change their password through their institution's portal.
- **Notification preferences** — three toggles (New Notices, Monthly Reminders, Group Activity) saved in browser localStorage. Email notifications will take effect once SMTP is configured on the server.

---

## Part 3 — Role Reference

Every account has exactly one role. Your role determines what actions you can take in the portal.

| Role | Who | What they can do |
|---|---|---|
| **Alumni** | Former members | Portal access, edit own profile only |
| **Student** | Enrolled M.Tech / research scholars | Read notices, browse and download resources, view group space, edit own profile |
| **Faculty** | Faculty advisors / supervisors | Upload/delete own resources, post and edit own news articles, read notices. Profile appears on the public Mentors page. |
| **Research Group Lead** | Active IIIT-A student elected or appointed to lead a Research Group | Everything Student can do, plus: upload resources, invite/remove members in own group, manage own group's projects, submit monthly updates |
| **Management Committee** | Heads of operational portfolios (logistics, events, documentation, communications, corporate relations, open-source infra, publications, treasurer) | Create and edit own notices, post and edit own news articles, upload/delete own resources, upload documents to Document Registry, post to Hot Topics |
| **President** *(position)* | Elected head of Robita Society; leads the Management Committee | Assigned `Management Committee` role + `position_title = "President"`. Powers per the Society Constitution (§7.5, §3.9). The API orders their card first on the Committee page. |
| **Lab Assistant** | Designated person responsible for maintaining lab equipment and institutional records | Post and edit own notices, full CRUD on Asset Registry, upload/delete documents in Document Registry, post to Hot Topics |
| **Moderator** | Appointed content moderator | Edit or delete *any* notice, news article, or resource; manage groups and projects across all groups |
| **CIR Head** | Faculty head of CIR | All Moderator capabilities plus: invite/remove members in *any* group, edit any profile, edit CMS page content, force-reset any password |
| **Admin** | Technical administrator | All permissions including user account management (create, role change, deactivate) |

---

## Part 4 — Profile Tips

### Setting up your public profile (recommended for all members)

1. Log in → **My Profile**
2. Click **Edit Profile** — fill in your bio, add your skills as comma-separated tags
3. Add your GitHub and LinkedIn URLs — these become clickable links on your public profile
4. Upload an avatar photo
5. Add publications (each gets a structured entry — title, venue, year, optional URL)
6. Save

Your profile at `/members/students/<your-id>` is publicly visible to anyone on the internet.

### Keeping publications accurate

Publications are stored as structured entries — not free text — so they display consistently across the site. Fill in at least the **title** and **year**. The **URL** field should be a DOI or paper link if available.

---

## Part 5 — Security Notes for Users

- **Passwords**: A minimum-security password is enforced on account creation. Choose something not used elsewhere.
- **Sessions**: Your login session is valid for 30 days. The session cookie is **HttpOnly** — no browser extension can read it.
- **Rate limits**: Login attempts are limited to 5 per minute from your IP. If you are locked out, wait 1 minute.
- **Logout**: Always log out when using a shared or public computer. The logout button revokes your session immediately.
- **Profile visibility**: Your email address is never shown on public profile pages. Only logged-in users with access to `/api/auth/me` can see their own email.

---

## Quick Reference

| What you want to do | Where to go |
|---|---|
| See all research groups | `/research-groups` (public) |
| Read latest news | `/news` (public) |
| See a student's profile | `/members/students/:id` (public) |
| Read notices | `/portal/notices` (login required) |
| Download lecture notes | `/portal/resources` (login required) |
| Upload a file | `/portal/resources` → Upload Resource |
| Invite someone to your group | `/portal/research-group` → Members tab → Invite Member |
| Submit monthly update | `/portal/research-group` → Updates tab → Submit Update |
| Edit your bio or publications | `/portal/profile` |
| Upload your avatar | `/portal/profile` → Upload Photo |
| Forgot your password | Click **Forgot password?** on the login form — a reset link is emailed to you |
| Can't access email | Contact admin: `admin@robita.iiita.ac.in` |
