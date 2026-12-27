import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ["SEED_DEMO_DATA"] = "false"

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    db_fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(db_fd)
    test_engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    test_engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_full_collaboration_workflow(client: TestClient):
    # 1. Register director & actor
    dir_res = client.post(
        "/api/auth/register",
        json={
            "email": "director@chennai.in",
            "password": "password123",
            "display_name": "Sundar Director",
            "location": "Chennai, Tamil Nadu",
            "roles": ["Director", "Scriptwriter"],
        },
    )
    assert dir_res.status_code == 201
    dir_token = dir_res.json()["access_token"]
    dir_id = dir_res.json()["user_id"]

    act_res = client.post(
        "/api/auth/register",
        json={
            "email": "actor@chennai.in",
            "password": "password123",
            "display_name": "Priya Actor",
            "location": "Adyar, Chennai",
            "roles": ["Actor"],
        },
    )
    assert act_res.status_code == 201
    act_token = act_res.json()["access_token"]
    act_id = act_res.json()["user_id"]

    # 2. Actor adds self-produced portfolio item (no prior credits required)
    port_res = client.post(
        "/api/portfolios",
        headers=_auth_header(act_token),
        json={
            "title": "Beach Road Monologue",
            "description": "Self-taped dramatic audition",
            "media_type": "video_link",
            "external_url": "https://vimeo.com/123456",
            "role_tag": "Actor",
            "is_self_produced": True,
        },
    )
    assert port_res.status_code == 201
    portfolio_id = port_res.json()["id"]

    # 3. Director creates a project with roles
    proj_res = client.post(
        "/api/projects",
        headers=_auth_header(dir_token),
        json={
            "title": "Monsoon Frame",
            "logline": "Indie thriller set in Besant Nagar",
            "category": "Short Film",
            "genre": "Thriller",
            "location": "Chennai, Tamil Nadu",
            "stage": "pre_production",
            "compensation_summary": "negotiable",
            "roles": [
                {
                    "role_name": "Lead Actor",
                    "count_required": 1,
                    "compensation_type": "negotiable",
                    "experience_requirement": "beginner",
                    "requirements": "Tamil speaker",
                },
                {
                    "role_name": "Editor",
                    "count_required": 1,
                    "compensation_type": "unpaid",
                    "experience_requirement": "any",
                },
            ],
        },
    )
    assert proj_res.status_code == 201
    project = proj_res.json()
    project_id = project["id"]
    lead_role_id = project["roles"][0]["id"]

    # 4. Discovery search filters
    search_res = client.get("/api/projects", params={"genre": "Thriller", "location": "Chennai"})
    assert search_res.status_code == 200
    assert len(search_res.json()) == 1

    people_res = client.get("/api/profiles", params={"role": "Actor", "location": "Chennai"})
    assert people_res.status_code == 200
    assert any(p["user_id"] == act_id for p in people_res.json())

    # 5. Actor applies to Lead Actor role
    apply_res = client.post(
        f"/api/projects/{project_id}/applications",
        headers=_auth_header(act_token),
        json={
            "project_role_id": lead_role_id,
            "introduction": "Excited to audition for Monsoon Frame.",
            "why_interested": "Love Besant Nagar thriller setting.",
            "portfolio_item_ids": [portfolio_id],
            "availability_note": "Weekends free",
            "compensation_expectation": "Negotiable",
        },
    )
    assert apply_res.status_code == 201
    app_id = apply_res.json()["id"]

    # 6. Director shortlists and accepts application -> creates Collaboration
    accept_res = client.patch(
        f"/api/applications/{app_id}",
        headers=_auth_header(dir_token),
        json={"status": "accepted"},
    )
    assert accept_res.status_code == 200
    assert accept_res.json()["status"] == "accepted"

    detail_res = client.get(f"/api/projects/{project_id}")
    assert detail_res.status_code == 200
    assert len(detail_res.json()["collaborators"]) == 1
    assert detail_res.json()["collaborators"][0]["user_id"] == act_id

    # 7. Director sends direct invitation for Editor & Actor/Member messaging
    inv_res = client.post(
        "/api/invitations",
        headers=_auth_header(dir_token),
        json={
            "project_id": project_id,
            "recipient_id": act_id,
            "role_name": "Co-Writer",
            "message": "Also open to collaborating on dialogue polish?",
        },
    )
    assert inv_res.status_code == 201
    inv_id = inv_res.json()["id"]

    resp_inv = client.patch(
        f"/api/invitations/{inv_id}",
        headers=_auth_header(act_token),
        json={"status": "info_requested", "response_note": "Sure, share script draft?"},
    )
    assert resp_inv.status_code == 200
    assert resp_inv.json()["status"] == "info_requested"

    # 8. Messaging
    conv_res = client.post(
        "/api/conversations",
        headers=_auth_header(dir_token),
        json={"participant_ids": [act_id], "project_id": project_id, "title": "Monsoon Frame Crew"},
    )
    assert conv_res.status_code == 201
    conv_id = conv_res.json()["id"]

    msg_res = client.post(
        f"/api/conversations/{conv_id}/messages",
        headers=_auth_header(dir_token),
        json={"content": "Welcome aboard Priya!"},
    )
    assert msg_res.status_code == 201
    assert msg_res.json()["sender_id"] == dir_id

    # 9. Report submission
    rep_res = client.post(
        "/api/reports",
        headers=_auth_header(act_token),
        json={"target_type": "project", "target_id": project_id, "reason": "Test safety check"},
    )
    assert rep_res.status_code == 201


def test_seed_data_and_admin_moderation(client: TestClient):
    from app.seed import seed_database
    from app.database import get_db

    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        seed_database(db)
    finally:
        try:
            next(db_gen)
        except StopIteration:
            pass

    # Verify seeded public projects & profiles load
    projs = client.get("/api/projects")
    assert projs.status_code == 200
    assert len(projs.json()) >= 3

    people = client.get("/api/profiles", params={"location": "Chennai"})
    assert people.status_code == 200
    assert len(people.json()) >= 5

    # Login as admin and check moderation overview
    login_res = client.post(
        "/api/auth/login",
        json={"email": "admin@xtrocult.in", "password": "xtrocult123"},
    )
    assert login_res.status_code == 200
    admin_token = login_res.json()["access_token"]

    ov_res = client.get("/api/admin/overview", headers=_auth_header(admin_token))
    assert ov_res.status_code == 200
    assert ov_res.json()["active_projects"] >= 3
    assert ov_res.json()["open_reports"] >= 1


def test_movie_forum_and_ai_assistant(client: TestClient):
    from app.seed import seed_database
    from app.database import get_db

    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        seed_database(db)
    finally:
        try:
            next(db_gen)
        except StopIteration:
            pass

    # Seeded forum posts load
    posts_res = client.get("/api/forum/posts")
    assert posts_res.status_code == 200
    assert len(posts_res.json()) >= 3

    # Login as Karthik to create post, upvote, and reply
    login_res = client.post(
        "/api/auth/login",
        json={"email": "karthik@xtrocult.in", "password": "xtrocult123"},
    )
    token = login_res.json()["access_token"]

    create_res = client.post(
        "/api/forum/posts",
        headers=_auth_header(token),
        json={
            "title": "Staging long takes in busy Chennai markets",
            "movie_title": "Kaithi",
            "category": "Cinematography & Lighting",
            "body": "Blocking extras and hiding crew reflections on wet asphalt.",
            "tags": ["Action", "Staging"],
        },
    )
    assert create_res.status_code == 201
    post_id = create_res.json()["id"]

    upvote_res = client.post(f"/api/forum/posts/{post_id}/upvote", headers=_auth_header(token))
    assert upvote_res.status_code == 200
    assert upvote_res.json()["upvotes_count"] == 1
    assert upvote_res.json()["viewer_has_upvoted"] is True

    reply_res = client.post(
        f"/api/forum/posts/{post_id}/replies",
        headers=_auth_header(token),
        json={"body": "Wide 24mm lenses help keep foreground tension tight."},
    )
    assert reply_res.status_code == 201

    detail_res = client.get(f"/api/forum/posts/{post_id}")
    assert detail_res.status_code == 200
    assert len(detail_res.json()["replies"]) == 1

    # AI Assistant guidance + DB matching
    ai_proj = client.post(
        "/api/assistant/chat",
        json={"message": "Find thriller projects in Chennai", "current_path": "/"},
    )
    assert ai_proj.status_code == 200
    data = ai_proj.json()
    assert "Midnight Local" in data["reply"]
    assert any(a["href"].startswith("/projects/") for a in data["actions"])

    ai_forum = client.post(
        "/api/assistant/chat",
        json={"message": "Take me to the movie discussion forum", "current_path": "/projects"},
    )
    assert ai_forum.status_code == 200
    assert any(a["href"] == "/forum" for a in ai_forum.json()["actions"])

