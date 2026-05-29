"""
Seed the database with placeholder data.
Run with: python seed.py

Requires DATABASE_URL_SYNC to be set, or falls back to alembic.ini URL.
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
        groups_data = [
            ("rg001", "Human-Robot Interaction", "HRI", "Human-Robot Interaction",
             "Investigates gesture recognition, social robotics, and emotion-aware systems.",
             "Prof. G.C. Nandi", "u001", "Kushagra Srivastava", "2023", 8,
             ["HRI", "Gesture Recognition", "Social Robotics"], "2021"),
            ("rg002", "Mobile Robotics & Navigation", "MRN", "Mobile Robotics",
             "Focuses on SLAM, path planning, and autonomous navigation in unstructured environments.",
             "Dr. Rahul Kala", "u003", "Priya Mehta", "2022", 7,
             ["SLAM", "Path Planning", "ROS"], "2020"),
            ("rg003", "Computer Vision & Perception", "CVP", "Computer Vision",
             "Develops vision-based perception for robots: detection, segmentation, depth estimation.",
             "Prof. G.C. Nandi", "u006", "Sneha Gupta", "2023", 6,
             ["Object Detection", "Deep Learning", "OpenCV"], "2022"),
            ("rg004", "Embedded Systems & Control", "ESC", "Embedded Systems",
             "Low-level hardware-software integration: motor control, RTOS, sensor fusion.",
             "Dr. Rahul Kala", "u007", "Vikram Patel", "2022", 5,
             ["RTOS", "Sensor Fusion", "Motor Control"], "2021"),
            ("rg005", "Machine Learning for Robotics", "MLR", "Machine Learning",
             "Applies RL, deep learning, and sim-to-real transfer to robot decision-making.",
             "Prof. G.C. Nandi", "u008", "Tanvi Reddy", "2023", 9,
             ["Reinforcement Learning", "PyTorch", "Sim-to-Real"], "2022"),
            ("rg006", "Natural Language & Multimodal Interaction", "NLM", "Natural Language Processing",
             "Language grounding, speech-based robot control, and LLM interfaces for social robots.",
             "Prof. G.C. Nandi", "u009", "Ishaan Roy", "2023", 6,
             ["NLP", "Speech Recognition", "LLMs for Robotics"], "2023"),
        ]
        for gid, name, short, domain, desc, sup, lead_id, lead_name, lead_batch, mc, tags, formed in groups_data:
            if not session.get(ResearchGroup, gid):
                session.add(ResearchGroup(
                    id=gid, name=name, short_name=short, domain=domain, description=desc,
                    supervisor=sup, lead_id=lead_id, lead_name=lead_name, lead_batch=lead_batch,
                    member_count=mc, tags=tags, status="active", formed=formed,
                ))

        # ── Users ──────────────────────────────────────────────────────────────
        users_data = [
            # (id, name, email, password, role, batch, program, group_id)
            # RG Leads
            ("u001", "Kushagra Srivastava", "kushagra@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg001"),
            ("u003", "Priya Mehta", "priya.mehta@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2022", "M.Tech Robotics and Machine Intelligence", "rg002"),
            ("u006", "Sneha Gupta", "sneha.gupta@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg003"),
            ("u007", "Vikram Patel", "vikram.patel@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2022", "M.Tech Robotics and Machine Intelligence", "rg004"),
            ("u008", "Tanvi Reddy", "tanvi.reddy@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg005"),
            ("u009", "Ishaan Roy", "ishaan.roy@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg006"),
            # CIR Head (renamed from President)
            ("u004", "Meera Bose", "meera.bose@iiita.ac.in", "password123",
             UserRole.cir_head, "2023", "M.Tech Robotics and Machine Intelligence", "rg005"),
            # Moderator
            ("u005", "Rohan Mishra", "rohan.mishra@iiita.ac.in", "password123",
             UserRole.moderator, "2023", "M.Tech Robotics and Machine Intelligence", "rg006"),
            # Management Committee
            ("u010", "Aisha Khan", "aisha.khan@iiita.ac.in", "password123",
             UserRole.management_committee, "2023", "M.Tech Robotics and Machine Intelligence", None),
            ("u011", "Dev Sharma", "dev.sharma@iiita.ac.in", "password123",
             UserRole.management_committee, "2022", "M.Tech Robotics and Machine Intelligence", None),
            # Admin
            ("u015", "Admin", "admin@robita.iiita.ac.in", "admin@robita123",
             UserRole.admin, None, None, None),
            # Students
            ("u012", "Kavya Iyer", "kavya.iyer@iiita.ac.in", "password123",
             UserRole.student, "2024", "M.Tech Robotics and Machine Intelligence", "rg001"),
            ("u013", "Rajan Nair", "rajan.nair@iiita.ac.in", "password123",
             UserRole.student, "2024", "M.Tech Robotics and Machine Intelligence", "rg002"),
            ("u014", "Preet Singh", "preet.singh@iiita.ac.in", "password123",
             UserRole.student, "2024", "M.Tech Robotics and Machine Intelligence", "rg003"),
            # Faculty
            ("u016", "Prof. G.C. Nandi", "gcnandi@iiita.ac.in", "faculty123",
             UserRole.faculty, None, None, None),
            ("u017", "Dr. Rahul Kala", "rahulkala@iiita.ac.in", "faculty123",
             UserRole.faculty, None, None, None),
            # Alumni (email distinct from the RG-lead Arjun in old seeds)
            ("u018", "Arjun Sharma", "arjun.s.alumni@iiita.ac.in", "alumni123",
             UserRole.alumni, "2022", "M.Tech Robotics and Machine Intelligence", None),
        ]
        for uid, name, email, pw, role, batch, program, gid in users_data:
            if not session.get(User, uid):
                session.add(User(
                    id=uid, name=name, email=email, hashed_password=hash_password(pw),
                    role=role, batch=batch, program=program, research_group_id=gid,
                    joined_date=datetime(2023, 8, 1),
                ))

        # ── Research group memberships ─────────────────────────────────────────
        members_data = [
            ("m-u001", "u001", "rg001", "lead"),
            ("m-u003", "u003", "rg002", "lead"),
            ("m-u006", "u006", "rg003", "lead"),
            ("m-u007", "u007", "rg004", "lead"),
            ("m-u008", "u008", "rg005", "lead"),
            ("m-u009", "u009", "rg006", "lead"),
            ("m-u004", "u004", "rg005", "member"),
            ("m-u005", "u005", "rg006", "member"),
            ("m-u012", "u012", "rg001", "member"),
            ("m-u013", "u013", "rg002", "member"),
            ("m-u014", "u014", "rg003", "member"),
        ]
        for mid, uid, gid, rig in members_data:
            if not session.get(Member, mid):
                session.add(Member(
                    id=mid, user_id=uid, research_group_id=gid,
                    role_in_group=rig, joined_date=datetime(2023, 8, 1),
                ))

        # ── Faculty profiles ───────────────────────────────────────────────────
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
             "Meera Bose", "u004", "CIR Head", "Event", False),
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
             "Robita is the student robotics society of IIIT-Allahabad, founded in 2016. "
             "We organise workshops, inter-college competitions, guest lectures, and the annual "
             "Research Showcase to foster a culture of applied robotics research."),
            ("society.history",    "Society History",     "society",
             "Robita was founded by a group of M.Tech students passionate about bridging the "
             "gap between academic robotics research and real-world implementation. "
             "Since then the society has grown to over 60 active members across six research groups."),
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


if __name__ == "__main__":
    seed()
