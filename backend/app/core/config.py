from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "InterviewIQ API"
    app_env: str = "development"
    database_path: str = str(BACKEND_DIR / "interviewiq.db")
    question_bank_path: str = str(BASE_DIR / "data" / "question_bank" / "questions.json")
    prompts_path: str = str(BACKEND_DIR / "app" / "prompts" / "agent_prompts.json")
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-5-sonnet-latest"
    openai_api_key: str = ""

    rubric_version: str = "rubric-v1.0"
    prompt_version: str = "prompts-v1.0"
    audio_retention_days: int = 0


@lru_cache
def get_settings() -> Settings:
    return Settings()
