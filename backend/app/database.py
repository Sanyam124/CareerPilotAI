import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()

raw_url = os.getenv("DATABASE_URL", "")
if not raw_url or "user:password@host" in raw_url:
    # Local SQLite fallback so the app works immediately; swap to Neon/Supabase PostgreSQL anytime
    DATABASE_URL = "sqlite:///./careerpilot.db"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    DATABASE_URL = raw_url
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
