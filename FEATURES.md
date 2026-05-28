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
An overview of the centre's research areas, ongoing projects, and publications. Navigates between the broad research agenda and the specific group pages.

### Member Profiles
**Students directory** (`/members/students`) lists all enrolled members. Click any name to open their public profile showing:
- Role and research group
- Bio, skills, and academic program
- Publications list
- Achievements
- GitHub, LinkedIn, and portfolio links (if the member has set them)
- Batch year and join date

**Mentors** (`/members/mentors`) lists faculty advisors and their areas of expertise.

### News (`/news`, `/news/:id`)
All public news articles and announcements — research breakthroughs, events, competitions, publications. Articles show full body text and category tags.

### About Robita (`/robita/about`, `/robita/activities`, `/robita/committee`)
Information about the society, its history, annual activities, and the current Management Committee with photos and roles.

### Academics (`/academics`)
Details about the academic programs offered (M.Tech Robotics and Machine Intelligence, etc.), curriculum structure, and course offerings.

### Gallery (`/gallery`)
A photo gallery of lab activities, events, workshops, and competitions.

### Contact (`/contact`)
Lab address, email contacts, and a contact form.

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

All official notices posted by the Management Committee, Moderator, or President. Features:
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
- List of active and paused research projects in the group, each with a status badge and member count
- *Add Project* button (coming in next release)

**Members tab**
- All current members of the group with their role (Lead / Member) and batch
- Click any member's avatar to jump to their public profile
- **Invite Member** button (Research Group Lead and above): enter the email of an existing Robita account to add them to the group
- **Remove Member** button (President and Admin only): visible on each member card except the lead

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

View and edit your own profile. Sections:
- **Display name** — shown on all public pages
- **Bio** — up to 600 characters, shown on your public profile
- **Skills** — a list of keywords (Python, ROS2, OpenCV, etc.)
- **Avatar** — upload a photo (JPEG, PNG, WebP, or GIF, max 5 MB). The old photo is deleted automatically when you upload a new one.
- **Social links** — GitHub, LinkedIn, and portfolio URL
- **Publications** — structured entries with title, venue, year, URL, and authors
- **Achievements** — entries with title, date, and description

> Changes to your display name are automatically reflected in your research group's member roster.

### My Repository (`/portal/repository`)

A personal view showing all resources you have personally uploaded to the portal.

### Settings (`/portal/settings`)

Account settings page. Currently shows your account information. Password change functionality is in progress.

---

## Part 3 — Role Reference

Every account has exactly one role. Your role determines what actions you can take in the portal.

| Role | Who | What they can do (in addition to the role above) |
|---|---|---|
| **Student** | Enrolled M.Tech / research scholars | Read notices, browse and download resources, view group space, edit own profile |
| **Research Group Lead** | Elected group representative | Upload resources, invite members to own group, submit monthly updates |
| **Management Committee** | Elected MC members | Create and edit own notices, create and edit news articles, upload/delete own resources |
| **Moderator** | Appointed content moderator | Edit or delete *any* notice or news article, manage resources across all groups |
| **President** | Elected president | Invite or remove members in *any* group; all Moderator capabilities |
| **Admin** | Technical administrator | All capabilities including editing any member's profile and user management |

> **Professors/Supervisors** do not have a separate login role. Faculty advisors are listed publicly on the Mentors page. A supervisor who also manages a group would be given the Research Group Lead role.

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
| Forget your password | Contact admin: `admin@robita.iiita.ac.in` |
