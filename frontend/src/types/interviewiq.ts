export type UserRole = 'student' | 'faculty' | 'admin';
export type SessionMode = 'practice' | 'mock' | 'communication';
export type TargetRole = 'hr_round' | 'software' | 'core_engineering' | 'communication_round';
export type ScoreLevel = 'Needs work' | 'Developing' | 'Good' | 'Excellent';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  college: string;
  department: string;
  course: string;
  batch: string;
  target_role: TargetRole;
  language_comfort: string;
  streak_days: number;
}

export interface QuestionItem {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  type: string;
  prompt: string;
  visual_scene?: string;
  follow_up_cues: string[];
  expected_elements: string[];
}

export interface ConsentPayload {
  accepted_notice: boolean;
  audio_only_mode: boolean;
  allow_short_audio_replay: boolean;
  share_with_faculty: boolean;
}

export interface CreateSessionRequest {
  user_id: string;
  mode: SessionMode;
  target_role: TargetRole;
  question_count: number;
  consent: ConsentPayload;
}

export interface TurnSubmission {
  question_id: string;
  question_text: string;
  transcript: string;
  duration_seconds: number;
  pause_count?: number;
  longest_pause_sec?: number;
  volume_variation?: number;
  pitch_variation?: number;
  low_confidence_words?: string[];
  body_metrics?: BodyLandmarkSummary;
}

export interface BodyLandmarkSummary {
  eye_contact_pct: number;
  head_tilt_avg_deg: number;
  nodding_count: number;
  shoulder_alignment_pct: number;
  smile_frequency_pct: number;
  fidget_events: number;
  expression_stability_pct: number;
  camera_enabled: boolean;
}

export interface SessionRecord {
  session_id: string;
  user_id: string;
  mode: SessionMode;
  target_role: TargetRole;
  state: string;
  audio_only: boolean;
  questions: QuestionItem[];
  current_question_index: number;
  turns_completed: number;
  created_at: string;
}

export interface InterviewerNextResponse {
  action: 'follow_up' | 'next_question' | 'complete';
  tone: 'friendly' | 'neutral' | 'challenging';
  message: string;
  hint?: string | null;
  question_id?: string | null;
}

export interface WeightedAreaScore {
  area: string;
  weight_pct: number;
  score: number;
  level: ScoreLevel;
  measured_by: string;
  evidence_line: string;
}

export interface TimestampedMoment {
  timestamp_label: string;
  turn_index: number;
  category: 'strength' | 'delivery' | 'language' | 'content' | 'body';
  observation: string;
  suggestion: string;
}

export interface PracticePlanDay {
  day: number;
  focus: string;
  exercise: string;
  duration_min: number;
}

export interface SpeechAnalysisResult {
  word_count: number;
  wpm: number;
  ideal_wpm_range: [number, number];
  filler_count: number;
  filler_breakdown: Record<string, number>;
  pause_count: number;
  longest_pause_sec: number;
  speaking_time_ratio: number;
  volume_variation: number;
  pitch_variation: number;
  low_confidence_words: string[];
  score: number;
  level: ScoreLevel;
  evidence_line: string;
}

export interface GrammarCorrection {
  original: string;
  corrected: string;
  reason: string;
}

export interface LanguageAnalysisResult {
  grammar_corrections: GrammarCorrection[];
  vocabulary_level: string;
  sentence_variety_score: number;
  stronger_phrases: string[];
  repeated_words: string[];
  score: number;
  level: ScoreLevel;
  evidence_line: string;
}

export interface ContentAnalysisResult {
  answered_prompt: boolean;
  star_breakdown: Record<string, boolean>;
  has_specifics_or_numbers: boolean;
  length_assessment: 'too_short' | 'well_paced' | 'too_long';
  rewritten_sample_answer: string;
  score: number;
  level: ScoreLevel;
  evidence_line: string;
}

export interface BodyLanguageCoachingResult {
  camera_enabled: boolean;
  eye_contact_pct: number;
  posture_score: number;
  expression_stability_pct: number;
  coaching_hints: string[];
  score: number;
  level: ScoreLevel;
  evidence_line: string;
}

export interface CoachReport {
  report_id: string;
  session_id: string;
  user_id: string;
  mode: SessionMode;
  target_role: TargetRole;
  created_at: string;
  overall_score: number;
  overall_level: ScoreLevel;
  rubric_version: string;
  prompt_version: string;
  area_scores: WeightedAreaScore[];
  top_strengths: string[];
  top_fixes: string[];
  timestamped_moments: TimestampedMoment[];
  rewritten_sample_answer: string;
  seven_day_plan: PracticePlanDay[];
  encouraging_line: string;
  speech_summary: SpeechAnalysisResult;
  language_summary: LanguageAnalysisResult;
  content_summary: ContentAnalysisResult;
  body_summary: BodyLanguageCoachingResult;
  flagged: boolean;
  flag_reason?: string | null;
}

export interface FacultyAnalytics {
  summary: {
    total_students: number;
    total_sessions: number;
    batch_avg_score: number;
    flagged_count: number;
    adoption_rate_pct: number;
  };
  area_averages: { area: string; avg_score: number }[];
  students: {
    user_id: string;
    name: string;
    email: string;
    department: string;
    batch: string;
    sessions_completed: number;
    latest_score: number;
    latest_level: ScoreLevel;
    weakest_area: string;
    streak_days: number;
    latest_report_id: string;
  }[];
  students_needing_help: any[];
  flagged_reports: {
    report_id: string;
    student_name: string;
    overall_score: number;
    flag_reason: string;
    created_at: string;
  }[];
  batches: {
    id: string;
    college: string;
    department: string;
    batch_name: string;
    student_count: number;
  }[];
  rubrics: {
    department: string;
    content_weight: number;
    english_weight: number;
    delivery_weight: number;
    body_weight: number;
    confidence_weight: number;
  }[];
}
