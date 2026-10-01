import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.exc import OperationalError
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

PRIMARY_URL = os.getenv("DATABASE_URL")
FALLBACK_URL = os.getenv("DATABASE_URL_FALLBACK", "").strip() or None

if not PRIMARY_URL:
    raise RuntimeError(f"DATABASE_URL no está definido. Busqué en: {ENV_PATH}")

def build_engine(url: str):
    return create_engine(
        url,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=5,
        pool_timeout=30,
        pool_recycle=1800,
        future=True,
    )

try:
    engine = build_engine(PRIMARY_URL)
    active_url = PRIMARY_URL
except OperationalError:
    if not FALLBACK_URL:
        raise
    engine = build_engine(FALLBACK_URL)
    active_url = FALLBACK_URL
    print("[DB] WARNING: usando FALLBACK_URL (5432) por fallo en pooler.")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
