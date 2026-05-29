"""
Seed the database with placeholder data.
Run with: python seed.py

Requires DATABASE_URL_SYNC to be set, or falls back to alembic.ini URL.

Role structure (per Robita constitution):
  CIR Head  = Head of Centre for Intelligent Robotics (faculty, ultimate authority)
  Faculty   = CIR faculty supervisors
  Moderator = PhD student / faculty, oversees all research groups
  Management Committee = President + portfolio leads (operational authority)
  Research Group Lead  = student lead of a specific group
  Student   = active IIIT-A student member
  Alumni    = graduated / external collaborator
  Admin     = technical portal administrator
"""
import os
from datetime import datetime, date
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models.user import User, UserRole
from app.models.research_group import ResearchGroup
from app.models.member import Member
from app.models.notice import Notice
from app.models.news import NewsArticle
from app.models.page_content import PageContent
from app.models.faculty_profile import FacultyProfile
from app.models.alumni_profile import AlumniProfile
from app.models.publication import Publication
from app.dependencies import hash_password

DATABASE_URL = os.getenv(
    "DATABASE_URL_SYNC",
    "postgresql+psycopg2://robita:robita_dev_pw@localhost:5433/robita_db",
)

engine = create_engine(DATABASE_URL)
Session = sessionmaker(engine)


def seed():
    with Session() as session:
        # ── Research Groups ────────────────────────────────────────────────────
        # supervisor_id links to the faculty user record for profile look-ups.
        # u016 = Prof. G.C. Nandi (CIR Head)  u017 = Dr. Rahul Kala (Faculty)
        groups = [
            dict(id="rg001", name="Human-Robot Interaction", short_name="HRI",
                 domain="Human-Robot Interaction",
                 description="Investigates gesture recognition, social robotics, and emotion-aware systems.",
                 supervisor="Prof. G.C. Nandi", supervisor_id="u016",
                 lead_id="u001", lead_name="Kushagra Srivastava", lead_batch="2023",
                 member_count=8, tags=["HRI", "Gesture Recognition", "Social Robotics"],
                 status="active", formed="2021"),
            dict(id="rg002", name="Mobile Robotics & Navigation", short_name="MRN",
                 domain="Mobile Robotics",
                 description="Focuses on SLAM, path planning, and autonomous navigation in unstructured environments.",
                 supervisor="Dr. Rahul Kala", supervisor_id="u017",
                 lead_id="u003", lead_name="Priya Mehta", lead_batch="2022",
                 member_count=7, tags=["SLAM", "Path Planning", "ROS"],
                 status="active", formed="2020"),
            dict(id="rg003", name="Computer Vision & Perception", short_name="CVP",
                 domain="Computer Vision",
                 description="Develops vision-based perception for robots: detection, segmentation, depth estimation.",
                 supervisor="Prof. G.C. Nandi", supervisor_id="u016",
                 lead_id="u006", lead_name="Sneha Gupta", lead_batch="2023",
                 member_count=6, tags=["Object Detection", "Deep Learning", "OpenCV"],
                 status="active", formed="2022"),
            dict(id="rg004", name="Embedded Systems & Control", short_name="ESC",
                 domain="Embedded Systems",
                 description="Low-level hardware-software integration: motor control, RTOS, sensor fusion.",
                 supervisor="Dr. Rahul Kala", supervisor_id="u017",
                 lead_id="u007", lead_name="Vikram Patel", lead_batch="2022",
                 member_count=5, tags=["RTOS", "Sensor Fusion", "Motor Control"],
                 status="active", formed="2021"),
            dict(id="rg005", name="Machine Learning for Robotics", short_name="MLR",
                 domain="Machine Learning",
                 description="Applies RL, deep learning, and sim-to-real transfer to robot decision-making.",
                 supervisor="Prof. G.C. Nandi", supervisor_id="u016",
                 lead_id="u008", lead_name="Tanvi Reddy", lead_batch="2023",
                 member_count=9, tags=["Reinforcement Learning", "PyTorch", "Sim-to-Real"],
                 status="active", formed="2022"),
            dict(id="rg006", name="Natural Language & Multimodal Interaction", short_name="NLM",
                 domain="Natural Language Processing",
                 description="Language grounding, speech-based robot control, and LLM interfaces for social robots.",
                 supervisor="Prof. G.C. Nandi", supervisor_id="u016",
                 lead_id="u009", lead_name="Ishaan Roy", lead_batch="2023",
                 member_count=6, tags=["NLP", "Speech Recognition", "LLMs for Robotics"],
                 status="active", formed="2023"),
            # IRR — led by the President, supervised by CIR Head
            dict(id="rg-irr", name="Institutional Research Registry", short_name="IRR",
                 domain="Institutional Memory",
                 description="Documents the history, decisions, project timelines, and leadership records of all Robita research groups. Ensures institutional continuity across student generations.",
                 supervisor="Prof. G.C. Nandi", supervisor_id="u016",
                 lead_id="u004", lead_name="Meera Bose", lead_batch="2023",
                 member_count=1, tags=["Archival", "Governance", "Documentation"],
                 status="active", formed="2021"),
        ]
        for g in groups:
            if not session.get(ResearchGroup, g["id"]):
                session.add(ResearchGroup(**g))

        # ── Users ──────────────────────────────────────────────────────────────
        # Fields: id, name, email, password, role, batch, program, group_id, position_title
        users = [
            # ── CIR Head (Prof. G.C. Nandi) — faculty, ultimate institutional authority ──
            ("u016", "Prof. G.C. Nandi", "gcnandi@iiita.ac.in", "faculty123",
             UserRole.cir_head, None, None, None,
             "Head, Centre for Intelligent Robotics"),

            # ── Faculty (CIR supervisors) ──
            ("u017", "Dr. Rahul Kala", "rahulkala@iiita.ac.in", "faculty123",
             UserRole.faculty, None, None, None,
             "Associate Professor"),

            # ── Moderator ──
            ("u005", "Rohan Mishra", "rohan.mishra@iiita.ac.in", "password123",
             UserRole.moderator, "2023", "Ph.D. Computer Science and Engineering", "rg006",
             "Moderator"),

            # ── Research Group Leads ──
            ("u001", "Kushagra Srivastava", "kushagra@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg001",
             "Research Group Lead — HRI"),
            ("u003", "Priya Mehta", "priya.mehta@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2022", "M.Tech Robotics and Machine Intelligence", "rg002",
             "Research Group Lead — MRN"),
            ("u006", "Sneha Gupta", "sneha.gupta@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg003",
             "Research Group Lead — CVP"),
            ("u007", "Vikram Patel", "vikram.patel@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2022", "M.Tech Robotics and Machine Intelligence", "rg004",
             "Research Group Lead — ESC"),
            ("u008", "Tanvi Reddy", "tanvi.reddy@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg005",
             "Research Group Lead — MLR"),
            ("u009", "Ishaan Roy", "ishaan.roy@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg006",
             "Research Group Lead — NLM"),

            # ── Management Committee ──
            # President — leads IRR, elected M.Tech student, operational head of Robita
            ("u004", "Meera Bose", "meera.bose@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", "rg-irr",
             "President"),
            # Portfolio leads
            ("u010", "Aisha Khan", "aisha.khan@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", None,
             "Events & Academic Activities Lead"),
            ("u011", "Dev Sharma", "dev.sharma@iiita.ac.in", "password123",
             UserRole.management_committee, "2022", "M.Tech Robotics and Machine Intelligence", None,
             "Operations & Logistics Lead"),
            ("u019", "Nisha Verma", "nisha.verma@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", None,
             "Documentation & Institutional Records Lead"),
            ("u020", "Aryan Dubey", "aryan.dubey@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", None,
             "Social Media & Corporate Relations Lead"),
            ("u021", "Sanya Kapoor", "sanya.kapoor@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", None,
             "Open Source & Technical Infrastructure Lead"),
            ("u022", "Rahul Joshi", "rahul.joshi@iiita.ac.in", "password123",
             UserRole.management_committee, "2022", "M.Tech Robotics and Machine Intelligence", None,
             "Publications Lead"),
            ("u023", "Divya Singh", "divya.singh@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", None,
             "Treasurer"),

            # ── Students ──
            ("u012", "Kavya Iyer", "kavya.iyer@iiita.ac.in", "password123",
             UserRole.student, "2024", "M.Tech Robotics and Machine Intelligence", "rg001", None),
            ("u013", "Rajan Nair", "rajan.nair@iiita.ac.in", "password123",
             UserRole.student, "2024", "M.Tech Robotics and Machine Intelligence", "rg002", None),
            ("u014", "Preet Singh", "preet.singh@iiita.ac.in", "password123",
             UserRole.student, "2024", "M.Tech Robotics and Machine Intelligence", "rg003", None),

            # ── Alumni ──
            ("u018", "Arjun Sharma", "arjun.s.alumni@iiita.ac.in", "alumni123",
             UserRole.alumni, "2022", "M.Tech Robotics and Machine Intelligence", None, None),

            # ── Admin ──
            ("u015", "Admin", "admin@robita.iiita.ac.in", "admin@robita123",
             UserRole.admin, None, None, None, None),
        ]
        for uid, name, email, pw, role, batch, program, gid, pos_title in users:
            if not session.get(User, uid):
                session.add(User(
                    id=uid, name=name, email=email, hashed_password=hash_password(pw),
                    role=role, batch=batch, program=program, research_group_id=gid,
                    position_title=pos_title, joined_date=datetime(2023, 8, 1),
                ))

        # ── Research group memberships ─────────────────────────────────────────
        memberships = [
            # RG Leads in their groups
            ("m-u001", "u001", "rg001", "lead"),
            ("m-u003", "u003", "rg002", "lead"),
            ("m-u006", "u006", "rg003", "lead"),
            ("m-u007", "u007", "rg004", "lead"),
            ("m-u008", "u008", "rg005", "lead"),
            ("m-u009", "u009", "rg006", "lead"),
            # President leads IRR
            ("m-u004", "u004", "rg-irr", "lead"),
            # Moderator in NLM group
            ("m-u005", "u005", "rg006", "member"),
            # Students
            ("m-u012", "u012", "rg001", "member"),
            ("m-u013", "u013", "rg002", "member"),
            ("m-u014", "u014", "rg003", "member"),
        ]
        for mid, uid, gid, rig in memberships:
            if not session.get(Member, mid):
                session.add(Member(
                    id=mid, user_id=uid, research_group_id=gid,
                    role_in_group=rig, joined_date=datetime(2023, 8, 1),
                ))

        # ── Faculty profiles ───────────────────────────────────────────────────
        # u016 is now CIR Head — faculty profile still applies
        if not session.get(FacultyProfile, "u016"):
            session.add(FacultyProfile(
                user_id="u016",
                department="Computer Science and Engineering",
                designation="Professor",
                office="CSE Block, Room 205",
                research_interests="Human-Robot Interaction, Computer Vision, Machine Learning, Social Robotics",
                joining_year="2005",
            ))
        if not session.get(FacultyProfile, "u017"):
            session.add(FacultyProfile(
                user_id="u017",
                department="Computer Science and Engineering",
                designation="Associate Professor",
                office="CSE Block, Room 112",
                research_interests="Mobile Robotics, Motion Planning, Autonomous Vehicles, Path Planning",
                joining_year="2012",
            ))

        # ── Alumni profiles ────────────────────────────────────────────────────
        if not session.get(AlumniProfile, "u018"):
            session.add(AlumniProfile(
                user_id="u018",
                graduation_year="2024",
                current_position="Research Engineer",
                company="Tata Consultancy Services",
            ))

        # ── Sample publications ────────────────────────────────────────────────
        if not session.query(Publication).filter_by(id="pub001").first():
            session.add(Publication(
                id="pub001", user_id="u001",
                title="Gesture-Based Robot Control Using MediaPipe and LSTM Networks",
                venue="IEEE ICRA 2024", year=2024,
                authors="Kushagra Srivastava, G.C. Nandi",
                url="https://doi.org/10.1109/example",
            ))

        # ── Notices ────────────────────────────────────────────────────────────
        notices_data = [
            ("n001", "Monthly Progress Update Due — February 2025",
             "All research group leads must submit monthly progress reports by February 5, 2025.",
             "Rohan Mishra", "u005", "Moderator", "Deadline", True),
            ("n002", "CIR Annual Research Showcase — Registration Open",
             "Register for the Annual Robita Research Showcase (March 15, 2025) by February 10.",
             "Meera Bose", "u004", "Management Committee", "Event", False),
            ("n003", "Research Internship Opportunity — IIT Kanpur Robotics Lab",
             "IIT Kanpur's Robotics lab is offering a 6-week summer research internship. Apply by Jan 31.",
             "Aisha Khan", "u010", "Management Committee", "Opportunity", False),
        ]
        for nid, title, body, posted_by, posted_by_id, role, category, pinned in notices_data:
            if not session.get(Notice, nid):
                session.add(Notice(
                    id=nid, title=title, body=body, posted_by=posted_by,
                    posted_by_id=posted_by_id, posted_by_role=role,
                    category=category, pinned=pinned,
                ))

        # ── News ───────────────────────────────────────────────────────────────
        news_data = [
            ("news001",
             "Guest Lecture by Prof. Siddhartha Mukhopadhyay on Bio-Inspired Robotics",
             "Prof. Mukhopadhyay from IIT Kharagpur delivered a lecture on bio-inspired locomotion strategies.",
             "IIIT-A Robotics Web Team", "Guest Lecture", date(2018, 4, 13)),
            ("news002",
             "Robita Team Wins Second Place at Inter-IIT Robotics Challenge 2018",
             "The Robita team secured second position at Inter-IIT Robotics Challenge held at IIT Bombay.",
             "IIIT-A Robotics Web Team", "Competition", date(2018, 3, 22)),
            ("news003",
             "Annual Robita Research Showcase — Presenting 2024 Progress",
             "All six research groups presented their 2024 progress, key results, and goals for 2025.",
             "IIIT-A Robotics Web Team", "Announcement", date(2024, 12, 5)),
        ]
        for aid, title, excerpt, author, category, pub_date in news_data:
            if not session.get(NewsArticle, aid):
                session.add(NewsArticle(
                    id=aid, title=title, excerpt=excerpt,
                    body=excerpt + "\n\nFull article coming soon.",
                    author=author, category=category, published_date=pub_date,
                ))

        # ── Page content (CMS) ─────────────────────────────────────────────────
        content_blocks = [
            ("home.hero.tag",      "Hero Tag",            "home",
             "Centre for Intelligent Robotics · IIIT-Allahabad"),
            ("home.hero.heading",  "Hero Heading",        "home",
             "Building the Future of Intelligent Robotics"),
            ("home.hero.subtitle", "Hero Subtitle",       "home",
             "We research, build, and deploy intelligent robotic systems. "
             "Our work spans human-robot interaction, autonomous navigation, "
             "computer vision, and machine learning."),
            ("home.about.body",    "About Section",       "home",
             "The Centre for Intelligent Robotics (CIR) at IIIT-Allahabad was established "
             "to advance research at the intersection of robotics and artificial intelligence. "
             "Our students work on cutting-edge problems in perception, planning, and interaction, "
             "publishing at top venues and collaborating with industry partners."),
            ("research.overview",  "Research Overview",   "research",
             "Our research spans six active groups covering the full robotics stack — "
             "from hardware and embedded systems to high-level reasoning and natural language interaction."),
            ("society.about",      "About Robita",        "society",
             "Robita is the official student-led research organisation of IIIT-Allahabad, "
             "operating under the Centre for Intelligent Robotics (CIR). "
             "We organise workshops, inter-college competitions, guest lectures, and the annual "
             "Research Showcase to foster a culture of applied robotics research."),
            ("society.history",    "Society History",     "society",
             "Robita was founded by a group of M.Tech students passionate about bridging the "
             "gap between academic robotics research and real-world implementation. "
             "Since then the organisation has grown to over 60 active members across six research groups, "
             "all operating under CIR's academic and administrative umbrella."),
            ("academics.overview", "Academics Overview",  "academics",
             "IIIT-Allahabad offers an M.Tech programme in Robotics and Machine Intelligence (RMI) "
             "— a two-year full-time research-oriented degree. The programme combines coursework "
             "in robotics, machine learning, and control systems with a thesis component."),
        ]
        for slug, title, section, body in content_blocks:
            if not session.get(PageContent, slug):
                session.add(PageContent(slug=slug, title=title, section=section, body=body))

        session.commit()
        print("✓ Seed complete")
        print("  Demo accounts:")
        print("    Admin          admin@robita.iiita.ac.in    / admin@robita123")
        print("    CIR Head       gcnandi@iiita.ac.in         / faculty123")
        print("    Faculty        rahulkala@iiita.ac.in       / faculty123")
        print("    Moderator      rohan.mishra@iiita.ac.in    / password123")
        print("    President (MC) meera.bose@iiita.ac.in      / password123")
        print("    MC Lead        aisha.khan@iiita.ac.in      / password123")
        print("    RG Lead        kushagra@iiita.ac.in        / password123")
        print("    Student        kavya.iyer@iiita.ac.in      / password123")
        print("    Alumni         arjun.s.alumni@iiita.ac.in  / alumni123")


if __name__ == "__main__":
    seed()
