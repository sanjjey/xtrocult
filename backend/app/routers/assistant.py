import json
import re
import httpx
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.models import ForumPost, Profile, Project, User
from app.schemas import (
    AssistantAction,
    AssistantChatRequest,
    AssistantChatResponse,
    ProjectPrefillRequest,
    ProjectPrefillResponse,
    ProjectRoleCreate,
)
from app.security import get_current_user_optional

router = APIRouter(prefix="/api/assistant", tags=["assistant"])

PLATFORM_MAP = [
    ("Home / Discovery", "/", "Browse featured projects and emerging Chennai creative talent."),
    ("Explore Projects", "/projects", "Filter active indie films, music videos, and open crew roles."),
    ("Publish Project", "/projects/new", "Create a project brief with transparent role compensation and terms."),
    ("Explore People", "/people", "Search directors, actors, cinematographers, editors, and musicians."),
    ("Movie Forum", "/forum", "Discuss cinema craft, film breakdowns, lighting, scripts, and screenings."),
    ("Script IP Vault", "/vault", "Timestamp scripts with SHA-256 receipts, watermarked sharing, and plagiarism scan."),
    ("Invitations & Applications", "/invitations", "Respond to invites or track your submitted applications."),
    ("Messages", "/messages", "Chat 1-on-1 or in project crew rooms."),
    ("My Profile & Portfolio", "/profile", "Edit multi-role identity, skills, availability, and upload reels."),
]

STOPWORDS = {
    "a", "an", "the", "to", "for", "of", "in", "on", "with", "and", "or", "i", "me", "my",
    "how", "do", "can", "where", "what", "is", "are", "find", "show", "go", "open", "want",
    "need", "help", "about", "this", "page", "here", "please", "tell",
}


def _extract_keywords(text: str) -> list[str]:
    tokens = re.findall(r"[a-zA-Z0-9]+", text.lower())
    return [t for t in tokens if len(t) > 2 and t not in STOPWORDS]


def _search_db(db: Session, query_text: str) -> tuple[list[Project], list[User], list[ForumPost]]:
    keywords = _extract_keywords(query_text)

    projects = (
        db.scalars(
            select(Project)
            .options(joinedload(Project.roles))
            .where(Project.status == "active", Project.visibility == "public")
            .order_by(Project.created_at.desc())
        )
        .unique()
        .all()
    )
    users = (
        db.scalars(
            select(User)
            .options(joinedload(User.profile))
            .where(User.is_active.is_(True), User.is_suspended.is_(False))
        )
        .unique()
        .all()
    )
    forum_posts = (
        db.scalars(
            select(ForumPost)
            .where(ForumPost.is_removed.is_(False), ForumPost.visibility == "public")
            .order_by(ForumPost.upvotes_count.desc(), ForumPost.created_at.desc())
        )
        .unique()
        .all()
    )

    if not keywords:
        return projects[:2], [u for u in users if u.profile and not u.is_admin][:2], forum_posts[:2]

    def score_text(text: str) -> int:
        lower = text.lower()
        return sum(1 for kw in keywords if kw in lower)

    scored_projects = sorted(
        (
            (
                score_text(
                    " ".join(
                        [
                            p.title,
                            p.logline,
                            p.category,
                            p.genre,
                            p.location,
                            p.compensation_summary,
                            *[r.role_name for r in p.roles],
                        ]
                    )
                ),
                p,
            )
            for p in projects
        ),
        key=lambda item: item[0],
        reverse=True,
    )
    matched_projects = [p for s, p in scored_projects if s > 0][:3]

    scored_users = sorted(
        (
            (
                score_text(
                    " ".join(
                        [
                            u.profile.display_name,
                            u.profile.headline,
                            u.profile.location,
                            u.profile.bio,
                            *u.profile.roles,
                            *u.profile.skills,
                            *u.profile.genres,
                        ]
                    )
                ),
                u,
            )
            for u in users
            if u.profile and not u.is_admin
        ),
        key=lambda item: item[0],
        reverse=True,
    )
    matched_users = [u for s, u in scored_users if s > 0][:3]

    scored_posts = sorted(
        (
            (
                score_text(" ".join([fp.title, fp.movie_title, fp.category, fp.body, *(fp.tags or [])])),
                fp,
            )
            for fp in forum_posts
        ),
        key=lambda item: item[0],
        reverse=True,
    )
    matched_posts = [fp for s, fp in scored_posts if s > 0][:2]

    return matched_projects, matched_users, matched_posts


def _build_guided_response(
    req: AssistantChatRequest,
    current_user: User | None,
    matched_projects: list[Project],
    matched_users: list[User],
    matched_posts: list[ForumPost],
) -> AssistantChatResponse:
    msg = req.message.lower()
    path = req.current_path or "/"
    actions: list[AssistantAction] = []
    lines: list[str] = []

    # Intent routing
    if any(w in msg for w in ("forum", "movie", "cinema", "film breakdown", "discuss", "review", "thread")):
        lines.append(
            "Head to the **Movie Discussion Forum** (`/forum`) to break down films, debate cinematography or screenwriting, and join Chennai indie screening threads."
        )
        actions.append(AssistantAction(label="Open Movie Forum", href="/forum", description="Browse & post movie discussions"))
    elif any(w in msg for w in ("create project", "publish", "post project", "hire", "looking for crew", "casting")):
        lines.append(
            "Use **Create Project** (`/projects/new`) to publish your logline, shoot schedule, open roles, and paid/unpaid/negotiable terms clearly."
        )
        actions.append(AssistantAction(label="Publish a Project", href="/projects/new", description="Create project & required roles"))
        actions.append(AssistantAction(label="Explore Talent", href="/people", description="Find & invite collaborators directly"))
    elif any(w in msg for w in ("portfolio", "reel", "upload", "profile", "verify", "verification", "badge", "beginner")):
        lines.append(
            "In **My Profile & Portfolio** (`/profile`), you can add multiple creative roles, upload images/videos or YouTube/Vimeo showreel links (self-produced work is welcome — no studio credits needed), and request verification. Identity badges are kept separate from work-review badges."
        )
        actions.append(AssistantAction(label="Open My Profile", href="/profile", description="Edit roles, skills & upload reels"))
    elif any(w in msg for w in ("apply", "application", "invite", "invitation", "shortlist")):
        lines.append(
            "Open any listing on **Explore Projects** (`/projects`) to apply to a specific role with attached portfolio items, or visit **Invitations & Applications** (`/invitations`) to accept/decline invites and track application statuses (`pending -> shortlisted -> accepted`)."
        )
        actions.append(AssistantAction(label="Invitations & Applications", href="/invitations", description="Manage invites & track applications"))
        actions.append(AssistantAction(label="Explore Projects", href="/projects", description="Find open roles to apply"))
    elif any(w in msg for w in ("message", "chat", "dm", "crew chat")):
        lines.append(
            "Use **Messages** (`/messages`) for 1-on-1 DMs and project-specific crew chat rooms — all kept inside Xtrocult for safety."
        )
        actions.append(AssistantAction(label="Open Messages", href="/messages", description="View 1-on-1 and crew threads"))
    elif any(w in msg for w in ("plagiarism", "copy", "steal", "copyright", "vault", "watermark", "nda", "script")):
        lines.append(
            "Use the **Script IP Vault** (`/vault`) to timestamp your script with a cryptographic **SHA-256 receipt**, share privately with **per-viewer watermarking + confidentiality acknowledgment**, and scan public projects for overlapping text."
        )
        actions.append(AssistantAction(label="Open Script IP Vault", href="/vault", description="Timestamp & protect scripts"))
    elif any(w in msg for w in ("report", "fake", "scam", "safe", "trust", "unpaid", "paid", "payment", "contract")):
        lines.append(
            "Every project displays a **Collaboration Transparency Checklist** (compensation type, guaranteed screen credits, deliverables) — note it's a clarity checklist, not a legal contract. You can report suspicious projects or users directly from their detail page."
        )
        actions.append(AssistantAction(label="Explore Projects", href="/projects", description="Check project terms & safety"))
    elif any(w in msg for w in ("login", "sign in", "register", "demo", "account", "start")):
        if current_user:
            name = current_user.profile.display_name if current_user.profile else current_user.email
            lines.append(f"You're signed in as **{name}**. You can edit your portfolio, apply to projects, post in the Movie Forum, or publish your own project.")
            actions.append(AssistantAction(label="My Profile", href="/profile", description="Manage roles & portfolio"))
        else:
            lines.append(
                "Sign in on `/login` (instant Chennai indie demo accounts are available with password `xtrocult123`) or create a free multi-role profile on `/register`."
            )
            actions.append(AssistantAction(label="Sign In / Demo Accounts", href="/login", description="Quick access with demo creators"))
            actions.append(AssistantAction(label="Join Community", href="/register", description="Create free creative profile"))

    # Add live matched items from DB
    if matched_projects:
        lines.append("Matching active projects:")
        for p in matched_projects:
            roles_str = ", ".join(r.role_name for r in p.roles[:3])
            lines.append(f"• **{p.title}** ({p.genre} · {p.location} · {p.compensation_summary}) — needs: {roles_str or 'Open crew'}")
            actions.append(AssistantAction(label=f"Project: {p.title}", href=f"/projects/{p.id}", description=f"{p.category} · {p.genre}"))

    if matched_users:
        lines.append("Matching creators on Xtrocult:")
        for u in matched_users:
            prof: Profile = u.profile
            roles_str = ", ".join(prof.roles[:3])
            lines.append(f"• **{prof.display_name}** ({roles_str} · {prof.location})")
            actions.append(AssistantAction(label=f"Talent: {prof.display_name}", href=f"/people/{u.id}", description=roles_str))

    if matched_posts:
        lines.append("Relevant Movie Forum threads:")
        for fp in matched_posts:
            movie_tag = f" [{fp.movie_title}]" if fp.movie_title else ""
            lines.append(f"• **{fp.title}**{movie_tag} ({fp.upvotes_count} upvotes)")
            actions.append(AssistantAction(label=f"Forum: {fp.title[:34]}", href=f"/forum/{fp.id}", description=fp.category))

    # Page-aware fallback if nothing matched strongly
    if not lines:
        context_tip = {
            "/": "You're on **Discovery** — browse featured Chennai productions or ask me to find projects/talent by role or genre.",
            "/projects": "You're on **Explore Projects** — filter by category, genre, role, stage, or compensation, or click any card to apply.",
            "/projects/new": "You're creating a **Project** — specify exact roles, count needed, paid/unpaid/negotiable terms, and shoot schedule.",
            "/people": "You're on **Explore People** — filter creators by role, skills, location, or availability, then open a profile to invite or message.",
            "/forum": "You're in the **Movie Discussion Forum** — filter by craft category, search a movie title, or start a new breakdown thread.",
            "/profile": "You're on **My Profile** — select multiple creative roles, list skills, and upload self-produced reels.",
        }.get(path, "Here's where you can jump next across Xtrocult:")
        lines.append(context_tip)
        actions.extend(
            [
                AssistantAction(label="Explore Projects", href="/projects", description="Find shoots & apply"),
                AssistantAction(label="Explore Talent", href="/people", description="Find actors & crew"),
                AssistantAction(label="Movie Forum", href="/forum", description="Discuss films & craft"),
                AssistantAction(label="Publish Project", href="/projects/new", description="Post your idea"),
            ]
        )

    # Deduplicate actions by href
    seen_hrefs: set[str] = set()
    unique_actions: list[AssistantAction] = []
    for act in actions:
        if act.href not in seen_hrefs:
            seen_hrefs.add(act.href)
            unique_actions.append(act)

    suggested_prompts = [
        "Find thriller projects in Chennai",
        "Find a cinematographer or music director",
        "Where do I upload my audition reel?",
        "Show me movie forum discussions",
    ]
    return AssistantChatResponse(
        reply="\n".join(lines),
        actions=unique_actions[:5],
        suggested_prompts=suggested_prompts,
        mode="guided",
    )


async def _maybe_enhance_with_gemini(
    req: AssistantChatRequest,
    guided: AssistantChatResponse,
    matched_projects: list[Project],
    matched_users: list[User],
    matched_posts: list[ForumPost],
) -> AssistantChatResponse:
    if not settings.gemini_api_key:
        return guided

    routes_summary = "\n".join(f"- {name} ({href}): {desc}" for name, href, desc in PLATFORM_MAP)
    db_summary_parts = []
    if matched_projects:
        db_summary_parts.append(
            "Projects: " + "; ".join(f"{p.title} (/projects/{p.id}, {p.genre}, {p.location})" for p in matched_projects)
        )
    if matched_users:
        db_summary_parts.append(
            "People: " + "; ".join(f"{u.profile.display_name} (/people/{u.id}, {', '.join(u.profile.roles)})" for u in matched_users if u.profile)
        )
    if matched_posts:
        db_summary_parts.append(
            "Forum: " + "; ".join(f"{fp.title} (/forum/{fp.id})" for fp in matched_posts)
        )

    system_prompt = (
        "You are Xtrocult Guide, a concise, helpful navigation and filmmaking collaboration assistant for Xtrocult "
        "(a project-first creative collaboration & movie discussion platform).\n"
        f"Current page: {req.current_path}\n"
        f"Valid app routes:\n{routes_summary}\n"
        f"Live database matches:\n{chr(10).join(db_summary_parts) or 'None'}\n"
        "Answer the user directly in 2-5 concise sentences or bullets, referencing only verified routes/matches above."
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": req.message}]}],
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 320},
    }

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(url, params={"key": settings.gemini_api_key}, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if text:
                    return AssistantChatResponse(
                        reply=text,
                        actions=guided.actions,
                        suggested_prompts=guided.suggested_prompts,
                        mode="gemini",
                    )
    except Exception:
        pass

    return guided


@router.post("/chat", response_model=AssistantChatResponse)
async def assistant_chat(
    payload: AssistantChatRequest,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    matched_projects, matched_users, matched_posts = _search_db(db, payload.message)
    guided = _build_guided_response(payload, current_user, matched_projects, matched_users, matched_posts)
    return await _maybe_enhance_with_gemini(payload, guided, matched_projects, matched_users, matched_posts)


def _heuristic_prefill_project(idea_text: str) -> ProjectPrefillResponse:
    raw = idea_text.strip()
    lower = raw.lower()

    # Category detection
    category = "Short Film"
    for keywords, cat in [
        (("music video", "song", "track", "album"), "Music Video"),
        (("ad film", "commercial", "spec ad", "brand"), "Ad Film"),
        (("feature", "full length", "90 min", "feature film"), "Feature Indie"),
        (("documentary", "docu", "non-fiction"), "Documentary"),
        (("web series", "episode", "pilot"), "Web Series"),
        (("theatre", "stage play", "drama play"), "Theatre"),
        (("photo", "photoshoot", "editorial shoot"), "Photography"),
    ]:
        if any(k in lower for k in keywords):
            category = cat
            break

    # Genre detection
    genre = "Drama"
    for keywords, g in [
        (("thriller", "suspense", "mystery", "psychological"), "Thriller"),
        (("sci-fi", "scifi", "science fiction", "futuristic", "space", "time"), "Sci-Fi"),
        (("neo-noir", "noir", "crime"), "Neo-Noir"),
        (("horror", "ghost", "supernatural"), "Thriller"),
        (("comedy", "satire", "funny"), "Comedy"),
        (("action", "fight", "stunt", "chase"), "Action"),
        (("romance", "love", "romantic"), "Romance"),
        (("experimental", "abstract", "poetic", "avant"), "Experimental"),
        (("documentary", "real story"), "Documentary"),
    ]:
        if any(k in lower for k in keywords):
            genre = g
            break

    # Stage detection
    stage = "idea"
    if any(k in lower for k in ("script ready", "locked script", "pre-production", "casting", "next month", "shooting soon")):
        stage = "pre_production"
    elif any(k in lower for k in ("already shot", "post-production", "editing", "color grading", "sound mix")):
        stage = "post_production"
    elif any(k in lower for k in ("currently shooting", "on set", "in production")):
        stage = "production"

    # Work mode & Location
    work_mode = "on_location"
    if "remote" in lower and ("only" in lower or "online" in lower or "post" in lower):
        work_mode = "remote"
    elif "hybrid" in lower or ("remote" in lower and "shoot" in lower):
        work_mode = "hybrid"

    location = "Chennai, Tamil Nadu"
    for city in ("Pondicherry", "Puducherry", "Mylapore", "Adyar", "Velachery", "Besant Nagar", "Coimbatore", "Madurai", "Bengaluru", "Mumbai", "Kochi", "Hyderabad", "Chennai"):
        if city.lower() in lower:
            location = f"{city}, Tamil Nadu" if city in {"Mylapore", "Adyar", "Velachery", "Besant Nagar"} else city
            break

    # Compensation detection
    comp_summary = "negotiable"
    if any(k in lower for k in ("unpaid", "passion project", "no budget", "credit only", "student film")):
        comp_summary = "unpaid"
    elif any(k in lower for k in ("paid", "stipend", "budget", "₹", "rs", "inr", "honorarium")):
        comp_summary = "paid"

    budget_match = re.search(r"(?:₹|rs\.?|inr)\s?[\d,]+k?", raw, flags=re.IGNORECASE)
    budget_summary = (
        f"Estimated budget / honorarium: {budget_match.group(0)}"
        if budget_match
        else ("Meals, travel & credits covered" if comp_summary == "unpaid" else "Flexible indie crew support")
    )

    # Schedule extraction
    schedule_match = re.search(r"((?:\d+\s*(?:days?|nights?|weeks?|weekends?))|(?:next\s+(?:month|week))|(?:weekends?))", raw, flags=re.IGNORECASE)
    expected_schedule = schedule_match.group(0).strip().capitalize() if schedule_match else "Flexible weekend shoot"

    # Title extraction (quoted or synthesized)
    quoted = re.search(r'["\u201c]([^"\u201d]{3,60})["\u201d]', raw)
    if quoted:
        title = quoted.group(1).strip()
    else:
        title = f"Untitled {genre} {category}"

    # Roles extraction
    role_patterns = [
        (("lead actor", "actor", "actress", "cast", "performer"), "Lead Actor"),
        (("supporting actor", "supporting"), "Supporting Actor"),
        (("director",), "Director"),
        (("dop", "cinematographer", "camera"), "Cinematographer"),
        (("editor", "editing", "cut"), "Editor"),
        (("music director", "composer", "score", "bgm"), "Music Director"),
        (("sound designer", "sound", "foley", "audio"), "Sound Designer"),
        (("scriptwriter", "writer", "screenwriter", "dialogue", "lyricist"), "Scriptwriter"),
        (("photographer", "stills"), "Photographer"),
        (("videographer",), "Videographer"),
        (("art director", "production design"), "Art Director"),
    ]
    roles: list[ProjectRoleCreate] = []
    seen_roles: set[str] = set()
    for keys, role_name in role_patterns:
        for kw in keys:
            if kw in lower and role_name not in seen_roles:
                # Check if a count precedes keyword like "2 actors"
                cnt_match = re.search(rf"(\d+)\s+{re.escape(kw)}", lower)
                cnt = int(cnt_match.group(1)) if cnt_match else 1
                cnt = max(1, min(cnt, 10))
                exp_req = "beginner" if "beginner" in lower or "newcomer" in lower else "any"
                roles.append(
                    ProjectRoleCreate(
                        role_name=role_name,
                        count_required=cnt,
                        compensation_type=comp_summary,
                        compensation_details=(
                            "Credit + reel footage" if comp_summary == "unpaid" else "Discussed per role"
                        ),
                        experience_requirement=exp_req,
                        requirements=f"Looking for {role_name.lower()} aligned with {genre.lower()} tone.",
                    )
                )
                seen_roles.add(role_name)
                break

    if not roles:
        roles.append(
            ProjectRoleCreate(
                role_name="Cinematographer",
                count_required=1,
                compensation_type=comp_summary,
                experience_requirement="any",
                requirements="Share relevant showreel or sample work.",
            )
        )

    first_sentence = re.split(r"[.!?]", raw)[0].strip()
    logline = first_sentence[:240]

    return ProjectPrefillResponse(
        title=title,
        logline=logline,
        description=raw,
        story_concept=f"Tone & Vision: {genre} {category.lower()} based around {location}.",
        category=category,
        genre=genre,
        location=location,
        work_mode=work_mode,
        expected_schedule=expected_schedule,
        stage=stage,
        budget_summary=budget_summary,
        compensation_summary=comp_summary,
        roles=roles,
        mode="guided",
    )


@router.post("/prefill-project", response_model=ProjectPrefillResponse)
async def prefill_project_from_idea(payload: ProjectPrefillRequest):
    heuristic = _heuristic_prefill_project(payload.idea)
    if not settings.gemini_api_key:
        return heuristic

    prompt = (
        "Extract structured project fields as strict JSON from this creator's idea:\n"
        f"{payload.idea}\n\n"
        "Return ONLY valid JSON with keys: title, logline, description, story_concept, "
        "category (one of Short Film, Feature Indie, Music Video, Ad Film, Documentary, Web Series, Photography, Theatre), "
        "genre (one of Thriller, Drama, Sci-Fi, Experimental, Comedy, Action, Romance, Documentary, Neo-Noir), "
        "location, work_mode (on_location, remote, hybrid), expected_schedule, "
        "stage (idea, pre_production, production, post_production), budget_summary, "
        "compensation_summary (paid, unpaid, negotiable), and roles (array of {role_name, count_required, compensation_type, compensation_details, experience_requirement, requirements})."
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
    }
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(url, params={"key": settings.gemini_api_key}, json=body)
            if resp.status_code == 200:
                text = (
                    resp.json()
                    .get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                parsed = json.loads(text)
                parsed["mode"] = "gemini"
                return ProjectPrefillResponse(**parsed)
    except Exception:
        pass
    return heuristic
