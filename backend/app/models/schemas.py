from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


UserRole = Literal["student", "faculty", "admin"]
SessionMode = Literal["practice", "mock", "communication"]
TargetRole = Literal["hr_round", "software", "core_engineering", "communication_round"]
ScoreLevel = Literal["Needs work", "Developing", "Good", "Excellent"]


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=160)
    name: Optional[str] = Field(default=None, max_length=120)
    role: UserRole = "student"
    course: Optional[str] = "B.Tech CSE"
    batch: Optional[str] = "2027"
    target_role: TargetRole = "hr_round"
    language_comfort: Optional[str] = "comfortable_with_hints"


class OnboardingUpdate(BaseModel):
    name: Optional[str] = None
    course: str
    department: Optional[str] = "Computer Science"
    batch: str = "2027"
    target_role: TargetRole
    language_comfort: str = "comfortable_with_hints"


class UserProfile(BaseModel):
    id: str
    email: str
    name: str
    role: UserRole
    college: str
    department: str
    course: str
    batch: str
    target_role: TargetRole
    language_comfort: str
    streak_days: int = 0


class ConsentPayload(BaseModel):
    accepted_notice: bool
    audio_only_mode: bool = False
    allow_short_audio_replay: bool = False
    share_with_faculty: bool = True


class BodyLandmarkSummary(BaseModel):
    eye_contact_pct: float = Field(default=72.0, ge=0, le=100)
    head_tilt_avg_deg: float = Field(default=4.0, ge=0, le=45)
    nodding_count: int = Field(default=3, ge=0)
    shoulder_alignment_pct: float = Field(default=80.0, ge=0, le=100)
    smile_frequency_pct: float = Field(default=35.0, ge=0, le=100)
    fidget_events: int = Field(default=1, ge=0)
    expression_stability_pct: float = Field(default=78.0, ge=0, le=100)
    camera_enabled: bool = True


class TurnSubmission(BaseModel):
    question_id: str
    question_text: str
    transcript: str
    duration_seconds: float = Field(..., gt=0.5, le=900)
    pause_count: int = Field(default=2, ge=0)
    longest_pause_sec: float = Field(default=1.4, ge=0)
    volume_variation: float = Field(default=0.62, ge=0, le=1)
    pitch_variation: float = Field(default=0.58, ge=0, le=1)
    low_confidence_words: list[str] = Field(default_factory=list)
    body_metrics: BodyLandmarkSummary = Field(default_factory=BodyLandmarkSummary)


class InterviewerNextResponse(BaseModel):
    action: Literal["follow_up", "next_question", "complete"]
    tone: Literal["friendly", "neutral", "challenging"]
    message: str
    hint: Optional[str] = None
    question_id: Optional[str] = None


class SpeechAnalysisResult(BaseModel):
    word_count: int
    wpm: float
    ideal_wpm_range: tuple[int, int] = (110, 150)
    filler_count: int
    filler_breakdown: dict[str, int]
    pause_count: int
    longest_pause_sec: float
    speaking_time_ratio: float
    volume_variation: float
    pitch_variation: float
    low_confidence_words: list[str]
    score: float
    level: ScoreLevel
    evidence_line: str


class GrammarCorrection(BaseModel):
    original: str
    corrected: str
    reason: str


class LanguageAnalysisResult(BaseModel):
    grammar_corrections: list[GrammarCorrection]
    vocabulary_level: str
    sentence_variety_score: float
    stronger_phrases: list[str]
    repeated_words: list[str]
    score: float
    level: ScoreLevel
    evidence_line: str


class ContentAnalysisResult(BaseModel):
    answered_prompt: bool
    star_breakdown: dict[str, bool]
    has_specifics_or_numbers: bool
    length_assessment: Literal["too_short", "well_paced", "too_long"]
    rewritten_sample_answer: str
    score: float
    level: ScoreLevel
    evidence_line: str


class BodyLanguageCoachingResult(BaseModel):
    camera_enabled: bool
    eye_contact_pct: float
    posture_score: float
    expression_stability_pct: float
    coaching_hints: list[str]
    score: float
    level: ScoreLevel
    evidence_line: str


class WeightedAreaScore(BaseModel):
    area: str
    weight_pct: int
    score: float
    level: ScoreLevel
    measured_by: str
    evidence_line: str


class TimestampedMoment(BaseModel):
    timestamp_label: str
    turn_index: int
    category: Literal["strength", "delivery", "language", "content", "body"]
    observation: str
    suggestion: str


class PracticePlanDay(BaseModel):
    day: int
    focus: str
    exercise: str
    duration_min: int


class CoachReport(BaseModel):
    report_id: str
    session_id: str
    user_id: str
    mode: SessionMode
    target_role: TargetRole
    created_at: str
    overall_score: float
    overall_level: ScoreLevel
    rubric_version: str
    prompt_version: str
    area_scores: list[WeightedAreaScore]
    top_strengths: list[str]
    top_fixes: list[str]
    timestamped_moments: list[TimestampedMoment]
    rewritten_sample_answer: str
    seven_day_plan: list[PracticePlanDay]
    encouraging_line: str
    speech_summary: SpeechAnalysisResult
    language_summary: LanguageAnalysisResult
    content_summary: ContentAnalysisResult
    body_summary: BodyLanguageCoachingResult
    flagged: bool = False
    flag_reason: Optional[str] = None


class CreateSessionRequest(BaseModel):
    user_id: str
    mode: SessionMode = "practice"
    target_role: TargetRole = "hr_round"
    question_count: int = Field(default=3, ge=1, le=15)
    consent: ConsentPayload


class SessionRecord(BaseModel):
    session_id: str
    user_id: str
    mode: SessionMode
    target_role: TargetRole
    state: str
    audio_only: bool
    questions: list[dict]
    current_question_index: int
    turns_completed: int
    created_at: str


class FlagReportRequest(BaseModel):
    reason: str = Field(..., min_length=5, max_length=400)
    flagged_by: str = "faculty"


class RubricWeightsUpdate(BaseModel):
    department: str
    content_weight: int = Field(..., ge=5, le=60)
    english_weight: int = Field(..., ge=5, le=60)
    delivery_weight: int = Field(..., ge=5, le=60)
    body_weight: int = Field(..., ge=5, le=60)
    confidence_weight: int = Field(..., ge=5, le=60)


class QuestionCreateRequest(BaseModel):
    role: TargetRole
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    type: str = "behavioural"
    prompt: str = Field(..., min_length=12, max_length=500)
    follow_up_cues: list[str] = Field(default_factory=list)


class AdminBatchCreate(BaseModel):
    college: str
    department: str
    batch_name: str
    student_count: int = Field(default=60, ge=1, le=2000)
