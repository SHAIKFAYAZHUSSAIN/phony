from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from app.core.config import get_settings
from app.services.scoring import DEFAULT_DEPARTMENT_WEIGHTS


def get_connection() -> sqlite3.Connection:
    settings = get_settings()
    db_path = Path(settings.database_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS batches (
            id TEXT PRIMARY KEY,
            college TEXT NOT NULL,
            department TEXT NOT NULL,
            batch_name TEXT NOT NULL,
            student_count INTEGER NOT NULL DEFAULT 60
        );

        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            college TEXT NOT NULL,
            department TEXT NOT NULL,
            course TEXT NOT NULL,
            batch TEXT NOT NULL,
            target_role TEXT NOT NULL,
            language_comfort TEXT NOT NULL,
            streak_days INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS rubric_weights (
            department TEXT PRIMARY KEY,
            content_weight INTEGER NOT NULL,
            english_weight INTEGER NOT NULL,
            delivery_weight INTEGER NOT NULL,
            body_weight INTEGER NOT NULL,
            confidence_weight INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            mode TEXT NOT NULL,
            target_role TEXT NOT NULL,
            state TEXT NOT NULL,
            audio_only INTEGER NOT NULL DEFAULT 0,
            consent_json TEXT NOT NULL,
            questions_json TEXT NOT NULL,
            current_question_index INTEGER NOT NULL DEFAULT 0,
            followups_used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS turns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            question_id TEXT NOT NULL,
            question_text TEXT NOT NULL,
            transcript TEXT NOT NULL,
            duration_seconds REAL NOT NULL,
            payload_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reports (
            report_id TEXT PRIMARY KEY,
            session_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            mode TEXT NOT NULL,
            target_role TEXT NOT NULL,
            overall_score REAL NOT NULL,
            overall_level TEXT NOT NULL,
            report_json TEXT NOT NULL,
            flagged INTEGER NOT NULL DEFAULT 0,
            flag_reason TEXT,
            created_at TEXT NOT NULL
        );
        """
    )

    # Seed department rubric weights
    for dept, weights in DEFAULT_DEPARTMENT_WEIGHTS.items():
        cur.execute(
            """
            INSERT OR IGNORE INTO rubric_weights
            (department, content_weight, english_weight, delivery_weight, body_weight, confidence_weight)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                dept,
                weights["content_weight"],
                weights["english_weight"],
                weights["delivery_weight"],
                weights["body_weight"],
                weights["confidence_weight"],
            ),
        )

    # Seed batches
    seed_batches = [
        ("batch-cse-2027", "RV Institute of Technology", "Computer Science", "CSE 2027 (Final Year)", 180),
        ("batch-ece-2027", "RV Institute of Technology", "Electronics & ECE", "ECE 2027 (Final Year)", 140),
        ("batch-mech-2027", "RV Institute of Technology", "Mechanical Engineering", "MECH 2027 (Final Year)", 110),
    ]
    for b in seed_batches:
        cur.execute(
            "INSERT OR IGNORE INTO batches (id, college, department, batch_name, student_count) VALUES (?, ?, ?, ?, ?)",
            b,
        )

    # Seed users
    seed_users = [
        ("stu-ananya", "ananya.sharma@rvit.edu.in", "Ananya Sharma", "student", "RV Institute of Technology", "Computer Science", "B.Tech CSE", "CSE 2027 (Final Year)", "software", "comfortable_with_hints", 5),
        ("stu-rohan", "rohan.verma@rvit.edu.in", "Rohan Verma", "student", "RV Institute of Technology", "Computer Science", "B.Tech CSE", "CSE 2027 (Final Year)", "hr_round", "needs_gentle_pace", 2),
        ("stu-priya", "priya.nair@rvit.edu.in", "Priya Nair", "student", "RV Institute of Technology", "Electronics & ECE", "B.Tech ECE", "ECE 2027 (Final Year)", "core_engineering", "comfortable_with_hints", 4),
        ("stu-karthik", "karthik.r@rvit.edu.in", "Karthik Reddy", "student", "RV Institute of Technology", "Computer Science", "B.Tech CSE", "CSE 2027 (Final Year)", "communication_round", "needs_gentle_pace", 1),
        ("fac-meera", "prof.meera@rvit.edu.in", "Prof. Meera Deshmukh", "faculty", "RV Institute of Technology", "Computer Science", "Placement Cell", "All Final Year", "hr_round", "fluent", 0),
        ("adm-campus", "admin@rvit.edu.in", "Campus Placement Admin", "admin", "RV Institute of Technology", "Computer Science", "Administration", "All Batches", "hr_round", "fluent", 0),
    ]
    for u in seed_users:
        cur.execute(
            """
            INSERT OR IGNORE INTO users
            (id, email, name, role, college, department, course, batch, target_role, language_comfort, streak_days)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            u,
        )

    # Seed realistic historical reports for progress & faculty analytics if empty
    existing_reports = cur.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
    if existing_reports == 0:
        from app.agents.coach import generate_coach_report
        from app.models.schemas import BodyLandmarkSummary, TurnSubmission

        sample_sets = [
            (
                "ses-seed-1", "stu-ananya", "practice", "hr_round", "2026-11-12T10:15:00+00:00",
                [
                    TurnSubmission(
                        question_id="hr-01",
                        question_text="Tell me about yourself and what sparked your interest in your current degree.",
                        transcript="Hello, myself Ananya and I am studying computer science. Basically I like coding and um I built a library web app in third semester.",
                        duration_seconds=34,
                        pause_count=4,
                        longest_pause_sec=2.3,
                        body_metrics=BodyLandmarkSummary(eye_contact_pct=54, shoulder_alignment_pct=76, fidget_events=3),
                    )
                ],
            ),
            (
                "ses-seed-2", "stu-ananya", "mock", "software", "2026-11-19T14:20:00+00:00",
                [
                    TurnSubmission(
                        question_id="swe-01",
                        question_text="Walk me through the most challenging software project on your resume.",
                        transcript="During my sixth semester project, our team built a campus bus tracker for 600 students. When the map updates slowed down, I indexed the PostgreSQL location table and cut response time by 45 percent.",
                        duration_seconds=46,
                        pause_count=2,
                        longest_pause_sec=1.2,
                        body_metrics=BodyLandmarkSummary(eye_contact_pct=69, shoulder_alignment_pct=84, fidget_events=1),
                    )
                ],
            ),
            (
                "ses-seed-3", "stu-ananya", "mock", "software", "2026-11-28T16:10:00+00:00",
                [
                    TurnSubmission(
                        question_id="swe-03",
                        question_text="Imagine your college web portal becomes slow at 10 AM when 400 students log in.",
                        transcript="First I would measure API latency and database query logs at 10 AM. Then I would isolate whether connection pooling or missing indexes caused the spike, add Redis caching for static notices, and verify load testing results.",
                        duration_seconds=50,
                        pause_count=1,
                        longest_pause_sec=1.0,
                        body_metrics=BodyLandmarkSummary(eye_contact_pct=78, shoulder_alignment_pct=88, fidget_events=0),
                    )
                ],
            ),
            (
                "ses-seed-4", "stu-rohan", "practice", "hr_round", "2026-11-24T11:00:00+00:00",
                [
                    TurnSubmission(
                        question_id="hr-02",
                        question_text="Tell me about a time you worked in a college team where members disagreed.",
                        transcript="Um actually in our mini project we had a disagreement. Like I wanted Python and my friend wanted Java. Basically we discussed about it and finally we went with Python.",
                        duration_seconds=32,
                        pause_count=5,
                        longest_pause_sec=3.1,
                        body_metrics=BodyLandmarkSummary(eye_contact_pct=46, shoulder_alignment_pct=68, fidget_events=4),
                    )
                ],
            ),
            (
                "ses-seed-5", "stu-karthik", "communication", "communication_round", "2026-12-01T09:30:00+00:00",
                [
                    TurnSubmission(
                        question_id="comm-01",
                        question_text="Give a crisp 60-second self-introduction.",
                        transcript="Good morning, I am Karthik from CSE. I am having interest in data analytics and I completed one internship project on student attendance.",
                        duration_seconds=28,
                        pause_count=4,
                        longest_pause_sec=2.8,
                        body_metrics=BodyLandmarkSummary(eye_contact_pct=51, shoulder_alignment_pct=72, fidget_events=2),
                    )
                ],
            ),
            (
                "ses-seed-6", "stu-priya", "mock", "core_engineering", "2026-12-03T15:00:00+00:00",
                [
                    TurnSubmission(
                        question_id="core-01",
                        question_text="Describe your final-year or mini-project in simple terms.",
                        transcript="During our solar inverter mini-project, efficiency was our main constraint because rural microgrids lose power during cloud cover. I tuned the MPPT duty-cycle controller and tested it across five load steps, improving conversion efficiency by 11 percent.",
                        duration_seconds=48,
                        pause_count=2,
                        longest_pause_sec=1.1,
                        body_metrics=BodyLandmarkSummary(eye_contact_pct=74, shoulder_alignment_pct=85, fidget_events=1),
                    )
                ],
            ),
        ]

        for ses_id, uid, mode, role, ts, turns in sample_sets:
            cur.execute(
                """
                INSERT OR IGNORE INTO sessions
                (session_id, user_id, mode, target_role, state, audio_only, consent_json, questions_json, current_question_index, followups_used, created_at)
                VALUES (?, ?, ?, ?, 'reported', 0, ?, ?, 1, 0, ?)
                """,
                (ses_id, uid, mode, role, json.dumps({"accepted_notice": True}), json.dumps([]), ts),
            )
            rep = generate_coach_report(ses_id, uid, mode, role, turns)
            rep.created_at = ts
            cur.execute(
                """
                INSERT OR IGNORE INTO reports
                (report_id, session_id, user_id, mode, target_role, overall_score, overall_level, report_json, flagged, flag_reason, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
                """,
                (rep.report_id, ses_id, uid, mode, role, rep.overall_score, rep.overall_level, rep.model_dump_json(), ts),
            )

    conn.commit()
    conn.close()
