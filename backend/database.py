import os
import sys
import shutil
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

def get_database_url():
    # 1. Check environment variable
    env_db = os.getenv("DATABASE_URL")
    if env_db and not env_db.startswith("sqlite:///./"):
        return env_db
    
    # 2. LocalAppData persistent path
    appdata = os.environ.get("LOCALAPPDATA", os.path.expanduser("~"))
    app_dir = os.path.join(appdata, "HIGDSS")
    os.makedirs(app_dir, exist_ok=True)
    target_db = os.path.join(app_dir, "higdss.db")

    # Candidate seed databases with shapefiles
    candidates = []
    if getattr(sys, "frozen", False):
        candidates.append(os.path.join(sys._MEIPASS, "backend", "higdss.db"))
        candidates.append(os.path.join(sys._MEIPASS, "higdss.db"))
        candidates.append(os.path.join(os.path.dirname(sys.executable), "_internal", "backend", "higdss.db"))
        candidates.append(os.path.join(os.path.dirname(sys.executable), "_internal", "higdss.db"))
        candidates.append(os.path.join(os.path.dirname(sys.executable), "higdss.db"))
    
    curr_dir = os.path.dirname(os.path.abspath(__file__))
    candidates.append(os.path.join(curr_dir, "higdss.db"))
    candidates.append(os.path.join(os.path.dirname(curr_dir), "higdss.db"))
    candidates.append(os.path.join(os.path.dirname(curr_dir), "backend", "higdss.db"))

    # If target DB doesn't exist or is too small (< 7MB), copy seed DB containing shapefiles
    needs_copy = not os.path.exists(target_db) or os.path.getsize(target_db) < 7000000
    if needs_copy:
        for cand in candidates:
            if os.path.exists(cand) and os.path.getsize(cand) > 7000000:
                try:
                    shutil.copy2(cand, target_db)
                    break
                except Exception:
                    pass

    if os.path.exists(target_db):
        return f"sqlite:///{os.path.abspath(target_db)}"
    
    # Fallback to candidate directly
    for cand in candidates:
        if os.path.exists(cand):
            return f"sqlite:///{os.path.abspath(cand)}"

    return "sqlite:///./higdss.db"

DATABASE_URL = get_database_url()

# Disable same_thread check for SQLite to allow WebSocket threads to write
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

