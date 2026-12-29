from sqlalchemy.orm import Session

from app.models import (
    Application,
    Collaboration,
    Conversation,
    ConversationParticipant,
    ForumPost,
    ForumReply,
    Invitation,
    Message,
    Notification,
    PortfolioItem,
    Profile,
    Project,
    ProjectRole,
    Report,
    User,
    VerificationRequest,
)
from app.security import hash_password


def seed_database(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    demo_password = hash_password("xtrocult123")

    # 1. Admin / Community Moderator
    admin = User(
        email="admin@xtrocult.in",
        password_hash=demo_password,
        is_admin=True,
        email_verified=True,
        phone_verified=True,
        identity_verified=True,
    )
    # 2. Emerging Director + Scriptwriter (Chennai)
    karthik = User(
        email="karthik@xtrocult.in",
        password_hash=demo_password,
        email_verified=True,
        phone_verified=True,
        identity_verified=True,
        portfolio_reviewed=True,
    )
    # 3. Aspiring Actor (Beginner with self-produced monologue reel)
    ananya = User(
        email="ananya@xtrocult.in",
        password_hash=demo_password,
        email_verified=True,
        phone_verified=True,
    )
    # 4. Cinematographer + Photographer
    vignesh = User(
        email="vignesh@xtrocult.in",
        password_hash=demo_password,
        email_verified=True,
        identity_verified=True,
        portfolio_reviewed=True,
    )
    # 5. Experimental Music Director & Sound Designer
    meera = User(
        email="meera@xtrocult.in",
        password_hash=demo_password,
        email_verified=True,
        portfolio_reviewed=True,
    )
    # 6. Editor + Colorist
    arjun = User(
        email="arjun@xtrocult.in",
        password_hash=demo_password,
        email_verified=True,
    )

    db.add_all([admin, karthik, ananya, vignesh, meera, arjun])
    db.flush()

    db.add_all(
        [
            Profile(
                user_id=admin.id,
                display_name="Xtrocult Moderation",
                headline="Chennai Indie Film Community Trust & Safety",
                location="Chennai, Tamil Nadu",
                bio="Maintaining transparent collaboration standards for emerging filmmakers.",
                experience_level="experienced",
                roles=["Producer"],
                availability="selectively_available",
                onboarding_completed=True,
            ),
            Profile(
                user_id=karthik.id,
                display_name="Karthik Subramanian",
                headline="Independent Writer-Director · Neo-noir & Psychological Thrillers",
                location="Mylapore, Chennai",
                bio="Making grounded Tamil indie shorts shot in real Chennai neighbourhoods. Looking for committed collaborators who care about story.",
                experience_level="intermediate",
                roles=["Director", "Scriptwriter"],
                specializations=["Neo-Noir", "Dialogue-driven Thrillers", "Micro-budget Shoots"],
                skills=["Screenwriting", "Storyboarding", "Actor Direction", "Shot Listing"],
                genres=["Thriller", "Neo-Noir", "Drama"],
                collaboration_prefs=["negotiable", "passion_project", "on_location"],
                availability="available",
                social_links={"instagram": "@karthikfilms.chn", "youtube": "youtube.com/@karthiksubbu"},
                credits=[{"title": "Marina 2AM (Short)", "role": "Writer & Director", "year": "2025"}],
                onboarding_completed=True,
            ),
            Profile(
                user_id=ananya.id,
                display_name="Ananya Krishnan",
                headline="Bilingual Actor (Tamil / English) · Theatre & Indie Shorts",
                location="Adyar, Chennai",
                bio="Trained in Koothu-P-Pattarai weekend workshops. Building screen portfolio with character-first indie projects.",
                experience_level="beginner",
                roles=["Actor"],
                specializations=["Dramatic Monologues", "Naturalistic Performance"],
                skills=["Tamil Diction", "Improvisation", "Stage Movement", "Voice Modulation"],
                genres=["Thriller", "Drama", "Coming of Age"],
                collaboration_prefs=["unpaid", "negotiable", "passion_project", "on_location"],
                availability="available",
                social_links={"instagram": "@ananya.acts"},
                credits=[],
                onboarding_completed=True,
            ),
            Profile(
                user_id=vignesh.id,
                display_name="Vigneshwaran R",
                headline="Cinematographer & Still Photographer · Natural Light & Handheld",
                location="T. Nagar, Chennai",
                bio="Owns Sony FX3 + vintage prime kit. Love shooting night exteriors, monsoon textures, and guerrilla indie sets.",
                experience_level="intermediate",
                roles=["Cinematographer", "Photographer"],
                specializations=["Night Exteriors", "Handheld Camera", "Color Grading"],
                skills=["Sony FX3", "Lighting Design", "DaVinci Resolve", "Steadicam"],
                genres=["Thriller", "Documentary", "Music Video"],
                collaboration_prefs=["paid", "negotiable", "freelance", "on_location"],
                availability="selectively_available",
                social_links={"instagram": "@vignesh.dp", "youtube": "vimeo.com/vigneshdp"},
                credits=[
                    {"title": "Paper Boats (Music Video)", "role": "Director of Photography", "year": "2025"},
                    {"title": "Royapuram Dusk", "role": "Cinematographer", "year": "2024"},
                ],
                onboarding_completed=True,
            ),
            Profile(
                user_id=meera.id,
                display_name="Meera Natarajan",
                headline="Music Director & Experimental Sound Designer",
                location="Besant Nagar, Chennai",
                bio="Blending Carnatic textures, analog synths, and urban foley for indie films and sci-fi shorts.",
                experience_level="intermediate",
                roles=["Music Director", "Sound Designer"],
                specializations=["Ambient Score", "Foley Design", "Hybrid Acoustic-Synth"],
                skills=["Ableton Live", "Film Scoring", "Sound Mixing", "Vocal Arrangement"],
                genres=["Sci-Fi", "Thriller", "Experimental", "Drama"],
                collaboration_prefs=["negotiable", "remote", "long_term"],
                availability="available",
                social_links={"youtube": "youtube.com/@meerasound"},
                credits=[{"title": "Static Tide", "role": "Original Score", "year": "2025"}],
                onboarding_completed=True,
            ),
            Profile(
                user_id=arjun.id,
                display_name="Arjun Selvam",
                headline="Offline Editor & Assembly Specialist",
                location="Velachery, Chennai",
                bio="Fast, rhythm-focused narrative editing. Happy to cut passion shorts and documentary teasers.",
                experience_level="beginner",
                roles=["Editor", "Videographer"],
                specializations=["Narrative Pacing", "Trailer Cuts"],
                skills=["Premiere Pro", "DaVinci Resolve", "Sound Sync"],
                genres=["Drama", "Action", "Documentary"],
                collaboration_prefs=["unpaid", "negotiable", "remote", "passion_project"],
                availability="available",
                social_links={"instagram": "@arjuncuts"},
                credits=[],
                onboarding_completed=True,
            ),
        ]
    )

    # Portfolio Items (showing self-produced beginner reels alongside seasoned reels)
    ananya_reel = PortfolioItem(
        user_id=ananya.id,
        title="Rain at Egmore Station — Self-Taped Monologue",
        description="Two-minute single-take Tamil/English dramatic monologue shot on iPhone in natural evening light.",
        media_type="video_link",
        external_url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        role_tag="Actor",
        is_self_produced=True,
    )
    vignesh_reel = PortfolioItem(
        user_id=vignesh.id,
        title="Chennai Night Showreel 2025",
        description="Collection of sodium-vapor night scenes and handheld dramatic sequences.",
        media_type="video_link",
        external_url="https://vimeo.com/76979871",
        role_tag="Cinematographer",
        is_self_produced=False,
    )
    meera_reel = PortfolioItem(
        user_id=meera.id,
        title="Monsoon Signal — Experimental Score Sketch",
        description="4-minute eerie synth + violin cue built for a psychological short.",
        media_type="concept",
        external_url="https://soundcloud.com",
        role_tag="Music Director",
        is_self_produced=True,
    )
    karthik_script = PortfolioItem(
        user_id=karthik.id,
        title="Marina 2AM — Short Film Lookbook & Stills",
        description="Director lookbook and visual grammar test frames.",
        media_type="concept",
        external_url="https://vimeo.com/76979871",
        role_tag="Director",
        is_self_produced=True,
    )
    db.add_all([ananya_reel, vignesh_reel, meera_reel, karthik_script])
    db.flush()

    # Projects
    proj1 = Project(
        creator_id=karthik.id,
        title="Midnight Local (MRTS)",
        logline="A late-night commuter on Chennai's MRTS line finds a cassette tape that predicts the next station's incident.",
        description="18-minute Tamil/English psychological thriller shooting across Thirumayilai and Velachery MRTS stations over 4 night shifts.",
        story_concept="Minimal crew, high tension, natural ambient soundscape. Designed for festival submission (MAMI / IFFK).",
        category="Short Film",
        genre="Thriller",
        location="Chennai, Tamil Nadu",
        work_mode="on_location",
        expected_schedule="Weekends in Jan–Feb (4 night shoots)",
        stage="pre_production",
        budget_summary="Micro-budget ₹45,000 (food, travel & kit covered)",
        compensation_summary="negotiable",
        visibility="public",
        status="active",
        applications_open=True,
        terms_checklist={
            "compensation_disclosed": True,
            "credits_guaranteed": True,
            "deliverables_defined": True,
            "festival_revenue_split": "Shared festival recognition + full IMDb/end credits",
            "non_legal_notice": "Collaboration checklist only — not a legally binding contract.",
        },
    )
    proj2 = Project(
        creator_id=meera.id,
        title="Kadal (Oceanic Signal) — Indie Music Video",
        logline="An experimental Tamil alt-electronic track filmed along Kovalam cliffs at dawn.",
        description="Single-day sunrise shoot with 2 dancers/actors and minimal lighting.",
        story_concept="Visual poem about coastal memory and disappearing fishing hamlets.",
        category="Music Video",
        genre="Experimental",
        location="Kovalam / ECR, Chennai",
        work_mode="on_location",
        expected_schedule="1 weekend dawn shoot next month",
        stage="idea",
        budget_summary="Self-funded indie release",
        compensation_summary="unpaid",
        visibility="public",
        status="active",
        applications_open=True,
        terms_checklist={
            "compensation_disclosed": True,
            "credits_guaranteed": True,
            "deliverables_defined": True,
            "non_legal_notice": "Collaboration checklist only — not a legally binding contract.",
        },
    )
    proj3 = Project(
        creator_id=vignesh.id,
        title="Filter Kaapi Chronicles — Ad Spec Film",
        logline="Warm, tactile 60-second spec commercial celebrating heritage Mylapore coffee roasters.",
        description="Paid small crew for weekend tabletop + street montage shoot.",
        story_concept="Macro slow-motion visuals paired with crisp street audio.",
        category="Ad Film",
        genre="Documentary",
        location="Mylapore, Chennai",
        work_mode="on_location",
        expected_schedule="2 days · Flexible weekend",
        stage="pre_production",
        budget_summary="₹30,000 total crew honorarium",
        compensation_summary="paid",
        visibility="public",
        status="active",
        applications_open=True,
        terms_checklist={
            "compensation_disclosed": True,
            "credits_guaranteed": True,
            "deliverables_defined": True,
            "non_legal_notice": "Collaboration checklist only — not a legally binding contract.",
        },
    )
    db.add_all([proj1, proj2, proj3])
    db.flush()

    p1_actor = ProjectRole(
        project_id=proj1.id,
        role_name="Lead Actor",
        count_required=1,
        compensation_type="negotiable",
        compensation_details="Travel + meals + festival honorarium share",
        experience_requirement="beginner",
        requirements="Age 22-30, fluent Tamil, comfortable with night shoots.",
    )
    p1_dp = ProjectRole(
        project_id=proj1.id,
        role_name="Cinematographer",
        count_required=1,
        compensation_type="paid",
        compensation_details="₹12,000 flat + kit rental support",
        experience_requirement="intermediate",
        requirements="Experience with low-light handheld shooting.",
    )
    p1_editor = ProjectRole(
        project_id=proj1.id,
        role_name="Editor",
        count_required=1,
        compensation_type="unpaid",
        compensation_details="Credit + reel footage + festival pass share",
        experience_requirement="any",
        requirements="Strong thriller pacing sense.",
    )
    p2_director = ProjectRole(
        project_id=proj2.id,
        role_name="Director",
        count_required=1,
        compensation_type="unpaid",
        compensation_details="Passion project · Co-creator credit",
        experience_requirement="any",
        requirements="Loves music-driven visual storytelling.",
    )
    p2_dp = ProjectRole(
        project_id=proj2.id,
        role_name="Videographer",
        count_required=1,
        compensation_type="unpaid",
        compensation_details="Passion project · Meal & transport covered",
        experience_requirement="beginner",
        requirements="Own mirrorless camera helpful but optional.",
    )
    p3_sound = ProjectRole(
        project_id=proj3.id,
        role_name="Sound Designer",
        count_required=1,
        compensation_type="paid",
        compensation_details="₹6,000 for 60s mix + street foley",
        experience_requirement="intermediate",
        requirements="Remote audio post welcome.",
    )
    db.add_all([p1_actor, p1_dp, p1_editor, p2_director, p2_dp, p3_sound])
    db.flush()

    # Sample Application (Ananya applied to Midnight Local Lead Actor)
    app1 = Application(
        project_id=proj1.id,
        project_role_id=p1_actor.id,
        applicant_id=ananya.id,
        introduction="Hi Karthik! I've been performing Tamil theatre in Chennai and loved the MRTS cassette hook.",
        why_interested="Psychological thrillers in familiar Chennai transit spaces feel fresh and grounded.",
        portfolio_item_ids=[ananya_reel.id],
        availability_note="Available all January/February weekends for night shoots.",
        compensation_expectation="Open to negotiable/stipend + travel covered.",
        status="shortlisted",
    )
    # Sample Invitation (Karthik invited Meera to Midnight Local)
    inv1 = Invitation(
        project_id=proj1.id,
        sender_id=karthik.id,
        recipient_id=meera.id,
        role_name="Music Director",
        message="Loved your Monsoon Signal sketch! Would you like to score our 18-min MRTS psychological thriller?",
        status="pending",
    )
    db.add_all([app1, inv1])

    # Confirmed Collaboration on Filter Kaapi Chronicles
    db.add(
        Collaboration(
            project_id=proj3.id,
            user_id=karthik.id,
            role_name="Scriptwriter",
            status="active",
        )
    )

    # Conversation + Messages
    conv = Conversation(
        project_id=proj1.id,
        title="Midnight Local (MRTS) — Core Crew",
        is_group=True,
    )
    db.add(conv)
    db.flush()
    db.add_all(
        [
            ConversationParticipant(conversation_id=conv.id, user_id=karthik.id),
            ConversationParticipant(conversation_id=conv.id, user_id=ananya.id),
            ConversationParticipant(conversation_id=conv.id, user_id=vignesh.id),
        ]
    )
    db.add_all(
        [
            Message(
                conversation_id=conv.id,
                sender_id=karthik.id,
                content="Welcome! Planning a quick MRTS recce at Thirumayilai this Saturday 9 PM.",
            ),
            Message(
                conversation_id=conv.id,
                sender_id=ananya.id,
                content="Count me in — excited to read through the scene beats!",
            ),
        ]
    )

    # Notification + sample Verification Request & Report for Admin tab
    db.add(
        Notification(
            user_id=meera.id,
            kind="invitation_received",
            title="Invitation to Midnight Local (MRTS)",
            body="Karthik Subramanian invited you to collaborate as Music Director.",
            link="/invitations",
        )
    )
    db.add(
        VerificationRequest(
            user_id=ananya.id,
            verification_type="identity",
            evidence_url="https://instagram.com/ananya.acts",
            note="Theatre workshop ID & social verification.",
            status="pending",
        )
    )
    db.add(
        Report(
            reporter_id=vignesh.id,
            target_type="project",
            target_id=proj2.id,
            reason="Need clearer shoot safety details",
            details="Kovalam cliff dawn shoot should confirm safety harness / tide check.",
            status="open",
        )
    )

    db.commit()
    ensure_forum_seed(db)
    ensure_extra_examples(db)


def ensure_extra_examples(db: Session) -> None:
    if db.query(Project).count() >= 6:
        return

    demo_password = hash_password("xtrocult123")

    divya = db.query(User).filter(User.email == "divya@xtrocult.in").first()
    if not divya:
        divya = User(
            email="divya@xtrocult.in",
            password_hash=demo_password,
            email_verified=True,
            phone_verified=True,
            identity_verified=True,
            portfolio_reviewed=True,
        )
        db.add(divya)
        db.flush()
        db.add(
            Profile(
                user_id=divya.id,
                display_name="Divya Sundar",
                headline="Screenwriter & Tamil Lyricist · Character Dramas & Web Pilots",
                location="Nungambakkam, Chennai",
                bio="Writes grounded bilingual scripts and indie song lyrics. Open to writers rooms and paid/negotiable pilot collaborations.",
                experience_level="experienced",
                roles=["Scriptwriter", "Other"],
                specializations=["Tamil Dialogues", "Lyric Writing", "Pilot Bibles"],
                skills=["Final Draft", "Story Structure", "Tamil Lyricism"],
                genres=["Drama", "Comedy", "Romance"],
                collaboration_prefs=["paid", "negotiable", "remote"],
                availability="available",
                social_links={"instagram": "@divyawrites.chn"},
                credits=[{"title": "Madras Monsoon (Anthology)", "role": "Co-Writer", "year": "2025"}],
                onboarding_completed=True,
            )
        )

    pranav = db.query(User).filter(User.email == "pranav@xtrocult.in").first()
    if not pranav:
        pranav = User(
            email="pranav@xtrocult.in",
            password_hash=demo_password,
            email_verified=True,
            phone_verified=True,
        )
        db.add(pranav)
        db.flush()
        db.add(
            Profile(
                user_id=pranav.id,
                display_name="Pranav Menon",
                headline="Indie Line Producer & Assistant Director · Scheduling & Locations",
                location="Alwarpet, Chennai",
                bio="Helps first-time directors plan realistic shoot schedules, location permissions, and micro-budgets.",
                experience_level="intermediate",
                roles=["Producer", "Director"],
                specializations=["Line Production", "Location Scouting"],
                skills=["Call Sheets", "Budgeting", "Set Management"],
                genres=["Drama", "Documentary", "Action"],
                collaboration_prefs=["paid", "negotiable", "on_location"],
                availability="selectively_available",
                onboarding_completed=True,
            )
        )

    db.flush()

    proj4 = Project(
        creator_id=divya.id,
        title="Rain Over Anna Flyover",
        logline="Two estranged college friends share a stalled cab during Chennai's December floods.",
        description="Intimate 25-minute single-location drama focused on crisp dialogue and natural rain sound.",
        story_concept="Warm, bittersweet chamber piece inspired by 90s indie cinema.",
        category="Short Film",
        genre="Drama",
        location="Nungambakkam, Chennai",
        work_mode="on_location",
        expected_schedule="3 weekend evenings",
        stage="pre_production",
        budget_summary="₹60,000 indie grant + meals/travel",
        compensation_summary="paid",
        visibility="public",
        status="active",
        applications_open=True,
    )
    proj5 = Project(
        creator_id=pranav.id,
        title="Pixel & Kuthu (Comedy Web Pilot)",
        logline="A struggling wedding videographer accidentally edits a viral indie music meme.",
        description="Fast-paced 3-episode Tamil/English comedy pilot for YouTube release.",
        story_concept="Vibrant handheld mockumentary energy.",
        category="Web Series",
        genre="Comedy",
        location="Velachery, Chennai",
        work_mode="hybrid",
        expected_schedule="2 weekends next month",
        stage="idea",
        budget_summary="Passion pilot · Revenue & credit split",
        compensation_summary="unpaid",
        visibility="public",
        status="active",
        applications_open=True,
    )
    proj6 = Project(
        creator_id=pranav.id,
        title="Echoes of Royapuram",
        logline="Short documentary profiling third-generation boatbuilders in North Chennai.",
        description="Picture-locked 16-minute doc seeking remote sound & score polish before festival run.",
        story_concept="Observational verité with minimal voiceover.",
        category="Documentary",
        genre="Documentary",
        location="Royapuram, Chennai (Remote Post OK)",
        work_mode="remote",
        expected_schedule="2 weeks flexible remote",
        stage="post_production",
        budget_summary="₹18,000 post-production stipend",
        compensation_summary="paid",
        visibility="public",
        status="active",
        applications_open=True,
    )
    db.add_all([proj4, proj5, proj6])
    db.flush()

    db.add_all(
        [
            ProjectRole(
                project_id=proj4.id,
                role_name="Supporting Actor",
                count_required=2,
                compensation_type="paid",
                compensation_details="₹4,000 per actor + meals",
                experience_requirement="beginner",
                requirements="Natural Tamil-English conversational delivery.",
            ),
            ProjectRole(
                project_id=proj4.id,
                role_name="Art Director",
                count_required=1,
                compensation_type="negotiable",
                compensation_details="Kit covered + honorarium",
                experience_requirement="intermediate",
                requirements="Car interior rain dressing & props.",
            ),
            ProjectRole(
                project_id=proj5.id,
                role_name="Lead Actor",
                count_required=2,
                compensation_type="unpaid",
                compensation_details="Credit + reel clips + meals",
                experience_requirement="beginner",
                requirements="Great comic timing; beginners welcome.",
            ),
            ProjectRole(
                project_id=proj5.id,
                role_name="Editor",
                count_required=1,
                compensation_type="unpaid",
                compensation_details="Co-creator credit",
                experience_requirement="any",
                requirements="Snappy comedic pacing.",
            ),
            ProjectRole(
                project_id=proj6.id,
                role_name="Music Director",
                count_required=1,
                compensation_type="paid",
                compensation_details="₹10,000 flat remote",
                experience_requirement="intermediate",
                requirements="Subtle acoustic / coastal ambience.",
            ),
            ProjectRole(
                project_id=proj6.id,
                role_name="Sound Designer",
                count_required=1,
                compensation_type="paid",
                compensation_details="₹8,000 flat remote",
                experience_requirement="experienced",
                requirements="Dialogue cleanup + 5.1 festival mix.",
            ),
        ]
    )
    db.commit()


def ensure_forum_seed(db: Session) -> None:
    if db.query(ForumPost).count() > 0:
        return

    karthik = db.query(User).filter(User.email == "karthik@xtrocult.in").first()
    vignesh = db.query(User).filter(User.email == "vignesh@xtrocult.in").first()
    meera = db.query(User).filter(User.email == "meera@xtrocult.in").first()
    ananya = db.query(User).filter(User.email == "ananya@xtrocult.in").first()

    fallback_user = karthik or db.query(User).first()
    if not fallback_user:
        return

    p1 = ForumPost(
        author_id=(vignesh or fallback_user).id,
        title="How Vada Chennai uses natural sodium light & tight corridors for tension",
        movie_title="Vada Chennai",
        category="Cinematography & Lighting",
        body=(
            "Rewatched the carrom-club and prison sequences this week. Notice how practical bulbs and "
            "warm-cool contrast carry entire scenes without glossy fill light. For micro-budget Chennai shoots, "
            "a single 60W bi-color tube + practical streetlights gets surprisingly close."
        ),
        tags=["Tamil Cinema", "Lighting", "Indie Craft"],
        upvotes_count=14,
        is_pinned=True,
    )
    p2 = ForumPost(
        author_id=(karthik or fallback_user).id,
        title="Non-linear puzzle editing in Maharaja vs Super Deluxe — what works in 15-min shorts?",
        movie_title="Maharaja / Super Deluxe",
        category="Screenplay & Story",
        body=(
            "Nonlinear timelines only land if each cut answers an emotional question rather than hiding info for shock. "
            "How are indie writers here structuring twists inside short-film runtimes?"
        ),
        tags=["Screenwriting", "Editing", "Thriller"],
        upvotes_count=9,
    )
    p3 = ForumPost(
        author_id=(meera or fallback_user).id,
        title="Using urban Chennai foley (MRTS trains, rain, filter coffee steam) as musical motif",
        movie_title="Indie Sound Lab",
        category="Sound & Music",
        body=(
            "Instead of wall-to-wall background score, rhythmically sampling street ambience makes low-budget films "
            "feel rooted in a real place. Happy to share clean ambient stems with anyone cutting a short right now."
        ),
        tags=["Sound Design", "Foley", "Chennai"],
        upvotes_count=11,
    )
    db.add_all([p1, p2, p3])
    db.flush()

    db.add_all(
        [
            ForumReply(
                post_id=p1.id,
                author_id=(karthik or fallback_user).id,
                body="Completely agree — practical tungsten bulbs on location also save half the setup time on night shifts.",
            ),
            ForumReply(
                post_id=p2.id,
                author_id=(ananya or fallback_user).id,
                body="As an actor, knowing the true chronological emotional beat before shooting out-of-order scenes makes a huge difference.",
            ),
        ]
    )
    db.commit()
