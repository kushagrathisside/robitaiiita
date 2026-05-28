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
from app.dependencies import hash_password

DATABASE_URL = os.getenv(
    "DATABASE_URL_SYNC",
    "postgresql+psycopg2://robita:robita_dev_pw@localhost:5432/robita_db",
)

engine = create_engine(DATABASE_URL)
Session = sessionmaker(engine)


def seed():
    with Session() as session:
        # ── Research Groups ────────────────────────────────────────────────────
        groups_data = [
            ("rg001", "Human-Robot Interaction", "HRI", "Human-Robot Interaction",
             "Investigates gesture recognition, social robotics, and emotion-aware systems.",
             "Prof. G.C. Nandi", "Arjun Sharma", "2023", 8,
             ["HRI", "Gesture Recognition", "Social Robotics"], "2021"),
            ("rg002", "Mobile Robotics & Navigation", "MRN", "Mobile Robotics",
             "Focuses on SLAM, path planning, and autonomous navigation in unstructured environments.",
             "Dr. Rahul Kala", "Priya Mehta", "2022", 7,
             ["SLAM", "Path Planning", "ROS"], "2020"),
            ("rg003", "Computer Vision & Perception", "CVP", "Computer Vision",
             "Develops vision-based perception for robots: detection, segmentation, depth estimation.",
             "Prof. G.C. Nandi", "Sneha Gupta", "2023", 6,
             ["Object Detection", "Deep Learning", "OpenCV"], "2022"),
            ("rg004", "Embedded Systems & Control", "ESC", "Embedded Systems",
             "Low-level hardware-software integration: motor control, RTOS, sensor fusion.",
             "Dr. Rahul Kala", "Vikram Patel", "2022", 5,
             ["RTOS", "Sensor Fusion", "Motor Control"], "2021"),
            ("rg005", "Machine Learning for Robotics", "MLR", "Machine Learning",
             "Applies RL, deep learning, and sim-to-real transfer to robot decision-making.",
             "Prof. G.C. Nandi", "Tanvi Reddy", "2023", 9,
             ["Reinforcement Learning", "PyTorch", "Sim-to-Real"], "2022"),
            ("rg006", "Natural Language & Multimodal Interaction", "NLM", "Natural Language Processing",
             "Language grounding, speech-based robot control, and LLM interfaces for social robots.",
             "Prof. G.C. Nandi", "Ishaan Roy", "2023", 6,
             ["NLP", "Speech Recognition", "LLMs for Robotics"], "2023"),
        ]
        for gid, name, short, domain, desc, sup, lead_name, lead_batch, mc, tags, formed in groups_data:
            if not session.get(ResearchGroup, gid):
                session.add(ResearchGroup(
                    id=gid, name=name, short_name=short, domain=domain, description=desc,
                    supervisor=sup, lead_name=lead_name, lead_batch=lead_batch,
                    member_count=mc, tags=tags, status="active", formed=formed,
                ))

        # ── Users & Members ────────────────────────────────────────────────────
        # Covers every role: student, rg_lead × 6, management_committee × 2,
        # president, moderator, admin — for full RBAC testing.
        users_data = [
            # RG Leads (one per group)
            ("u001", "Kushagra Srivastava", "kushagra@iiita.ac.in", "password123",
             UserRole.research_group_lead, "2023", "M.Tech Robotics and Machine Intelligence", "rg001"),
            ("u002", "Arjun Sharma", "arjun.sharma@iiita.ac.in", "password123",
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
            # President
            ("u004", "Meera Bose", "meera.bose@iiita.ac.in", "password123",
             UserRole.president, "2023", "M.Tech Robotics and Machine Intelligence", "rg005"),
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
        ]
        for uid, name, email, pw, role, batch, program, gid in users_data:
            if not session.get(User, uid):
                session.add(User(
                    id=uid, name=name, email=email, hashed_password=hash_password(pw),
                    role=role, batch=batch, program=program, research_group_id=gid,
                    joined_date=datetime(2023, 8, 1),
                ))
            if gid and not session.query(Member).filter_by(user_id=uid).first():
                session.add(Member(
                    id=f"m-{uid}", user_id=uid, name=name, email=email,
                    program=program, batch=batch, research_group_id=gid,
                    role=role.value, joined_date=datetime(2023, 8, 1),
                ))

        # ── Notices ────────────────────────────────────────────────────────────
        notices_data = [
            ("n001", "Monthly Progress Update Due — February 2025",
             "All research group leads must submit monthly progress reports by February 5, 2025.",
             "Rohan Mishra", "u005", "Moderator", "Deadline", True),
            ("n002", "CIR Annual Research Showcase — Registration Open",
             "Register for the Annual Robita Research Showcase (March 15, 2025) by February 10.",
             "Meera Bose", "u004", "President", "Event", False),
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

        session.commit()
        print("✓ Seed complete")


if __name__ == "__main__":
    seed()
