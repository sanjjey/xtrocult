from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import assistant, auth, collaborations, forum, messaging, moderation, portfolios, profiles, projects, vault
from app.seed import ensure_extra_examples, ensure_forum_seed, seed_database


def _ensure_schema_columns() -> None:
    inspector = inspect(engine)
    with engine.begin() as conn:
        for table in ("portfolio_items", "forum_posts"):
            if inspector.has_table(table):
                cols = {c["name"] for c in inspector.get_columns(table)}
                if "visibility" not in cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN visibility VARCHAR(40) DEFAULT 'public'"))


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_schema_columns()
    if settings.seed_demo_data:
        db = SessionLocal()
        try:
            seed_database(db)
            ensure_forum_seed(db)
            ensure_extra_examples(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title="Xtrocult API — Creative Collaboration Platform",
    version="0.1.0",
    description="Release 1 Core MVP API for project-first creative collaboration.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=settings.cors_origin_regex or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

settings.upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

app.include_router(auth.router)
app.include_router(profiles.router)
app.include_router(portfolios.router)
app.include_router(projects.router)
app.include_router(collaborations.router)
app.include_router(messaging.router)
app.include_router(moderation.router)
app.include_router(forum.router)
app.include_router(assistant.router)
app.include_router(vault.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "xtrocult-api", "release": "core-mvp-1"}
