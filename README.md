# Xtrocult — Creative Collaboration Platform (Release 1 Core MVP)

Project-first collaboration platform where emerging creative minds find the people they need to bring their ideas to life — seeded for the Chennai independent filmmaking community.

## Architecture
- `backend/` — FastAPI + SQLAlchemy 2.0 + Pydantic v2 + JWT Auth + WebSockets (SQLite local dev default, PostgreSQL + `pgvector` ready via Docker Compose)
- `frontend/` — Next.js (App Router, TypeScript, Tailwind CSS)
- `docker-compose.yml` — PostgreSQL (`pgvector/pgvector:pg16`) for local Postgres parity

## Quick Start

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

On startup, if the database is empty and `SEED_DEMO_DATA=true` (default in dev), demo Chennai indie film creators, talent profiles, projects, applications, and conversations are seeded automatically.

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
App: `http://localhost:3000`

### 3. Optional PostgreSQL (Docker)
```powershell
docker compose up -d
# Set DATABASE_URL=postgresql+psycopg://xtrocult:xtrocult@localhost:5432/xtrocult in backend/.env
```
