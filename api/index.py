"""API «Твой ход»: FastAPI, на Vercel работает как Python-функция. Документация: /api/docs"""
import json
import os
import random
import secrets
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, File, HTTPException, UploadFile  # noqa: E402
from fastapi.responses import Response  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

from server import llm  # noqa: E402
from server.content import EVENTS, LEVELS, POWERS, PROFESSIONS, SURVEY, level_of  # noqa: E402
from server.core import (FRAGMENTS, chunk_text, csv_bytes, db, docx_bytes, new_id, parse_file,  # noqa: E402
                         pdf_bytes, public_fragment, search)

LIMIT = int(os.getenv("LLM_DAILY_LIMIT", "30"))
app = FastAPI(title="Твой ход API", version="1.0", docs_url="/api/docs", openapi_url="/api/openapi.json",
              description="ИИ-наставник для ученика, родителя и учителя. Все данные изолированы по session ID.")
class _RestorePath:
    """На Vercel функция может увидеть путь /api/index. Настоящий путь приходит в параметре __p."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and scope.get("path") in ("/api/index", "/api/index/"):
            from urllib.parse import parse_qsl, urlencode
            qs = parse_qsl(scope.get("query_string", b"").decode(), keep_blank_values=True)
            real = next((v for k, v in qs if k == "__p"), None)
            if real is not None:
                rest = [(k, v) for k, v in qs if k != "__p"]
                path = "/api/" + real.lstrip("/")
                scope = dict(scope, path=path, raw_path=path.encode(), query_string=urlencode(rest).encode())
        await self.inner(scope, receive, send)

app.add_middleware(_RestorePath)

# ---------------- модели запросов ----------------
class SessionIn(BaseModel):
    role: str = Field(pattern="^(child|teacher)$")
    name: str = Field(default="", max_length=40)
    grade: int = Field(default=7, ge=5, le=11)


class SurveyIn(BaseModel):
    answers: dict


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=600)


class TopicIn(BaseModel):
    topic: str = Field(min_length=2, max_length=120)


class ReviewIn(BaseModel):
    known: bool


class PlanIn(BaseModel):
    a: dict
    b: dict


class ActionIn(BaseModel):
    action: str = Field(pattern="^(want|skip|went)$")


class LessonIn(BaseModel):
    grade: int = Field(default=7, ge=5, le=11)
    topic: str = Field(default="Как работает ИИ", max_length=120)
    difficulty: str = Field(default="средний", pattern="^(базовый|средний|продвинутый)$")
    timing: list = Field(default=[10, 25, 10])
    attempts: int = Field(default=2, ge=1, le=5)


class LessonSave(BaseModel):
    content: dict
    settings: dict | None = None


class QuizIn(BaseModel):
    student: str = Field(min_length=1, max_length=40)
    answers: list


# ---------------- помощники ----------------
def now() -> float:
    return time.time()


def session(sid: str, role: str = None) -> dict:
    s = db.run("SELECT * FROM sessions WHERE id=?", (sid,), "one")
    if not s or (role and s["role"] != role):
        raise HTTPException(404, "Сессия не найдена")
    return s


DEFAULT_PROFILE = {"answers": {}, "powers": {}, "top": [], "xp": 0, "skills": {}, "saved": [], "went": [],
                   "skipped": [], "chats": 0, "cards_known": 0, "cards_total": 0, "topics": []}


def load(sid: str) -> dict:
    row = db.run("SELECT data FROM profiles WHERE sid=?", (sid,), "one")
    data = dict(DEFAULT_PROFILE)
    if row:
        data.update(json.loads(row["data"]))
    return data


def save(sid: str, data: dict):
    payload = json.dumps(data, ensure_ascii=False)
    if db.run("SELECT sid FROM profiles WHERE sid=?", (sid,), "one"):
        db.run("UPDATE profiles SET data=?, updated=? WHERE sid=?", (payload, now(), sid))
    else:
        db.run("INSERT INTO profiles (sid, data, updated) VALUES (?,?,?)", (sid, payload, now()))


def log(sid: str, kind: str, payload: dict = None):
    db.run("INSERT INTO events (id, sid, type, payload, created) VALUES (?,?,?,?,?)",
           (new_id(16), sid, kind, json.dumps(payload or {}, ensure_ascii=False), now()))


def use_llm(sid: str) -> dict:
    """Дневной лимит запросов к ИИ на пользователя (session ID)."""
    day = time.strftime("%Y-%m-%d")
    row = db.run("SELECT n FROM llm_usage WHERE sid=? AND day=?", (sid, day), "one")
    used = row["n"] if row else 0
    if used >= LIMIT:
        raise HTTPException(429, f"Дневной лимит ИИ исчерпан: {LIMIT} запросов. Завтра лимит обновится.")
    if row:
        db.run("UPDATE llm_usage SET n=n+1 WHERE sid=? AND day=?", (sid, day))
    else:
        db.run("INSERT INTO llm_usage (sid, day, n) VALUES (?,?,1)", (sid, day))
    return {"used": used + 1, "limit": LIMIT}


def usage(sid: str) -> dict:
    row = db.run("SELECT n FROM llm_usage WHERE sid=? AND day=?", (sid, time.strftime("%Y-%m-%d")), "one")
    return {"used": row["n"] if row else 0, "limit": LIMIT}


def add_xp(p: dict, amount: int):
    p["xp"] = int(p.get("xp", 0)) + amount


def bump(p: dict, powers: list, amount: int):
    for pw in powers:
        p["skills"][pw] = min(100, p["skills"].get(pw, 20) + amount)


def growth(p: dict, plan: bool) -> int:
    score = (20 if p["top"] else 0) + 10 * min(p["chats"], 3) + 5 * min(p["cards_known"], 4) \
        + (15 if plan else 0) + 12 * min(len(p["went"]), 2) + 3 * min(len(p["saved"]), 3)
    return min(100, score)


def ranked_professions(p: dict) -> list:
    out = []
    for pr in PROFESSIONS:
        score = sum(p["powers"].get(pw, 0) for pw in pr["powers"]) / len(pr["powers"])
        out.append((score, pr))
    out.sort(key=lambda x: -x[0])
    top = out[0][0] or 1
    return [dict(pr, match=int(55 + 40 * s / top)) for s, pr in out]


def latest_plan(sid: str):
    row = db.run("SELECT version, data FROM plans WHERE sid=? ORDER BY version DESC LIMIT 1", (sid,), "one")
    return (json.loads(row["data"]) | {"version": row["version"]}) if row else None


def lesson_of(sid: str, lid: str) -> dict:
    row = db.run("SELECT * FROM lessons WHERE id=? AND sid=?", (lid, sid), "one")
    if not row:
        raise HTTPException(404, "Урок не найден")
    row["settings"] = json.loads(row["settings"] or "{}")
    row["content"] = json.loads(row["content"] or "{}")
    return row


def public_profile(sid: str) -> dict:
    s = session(sid)
    p = load(sid)
    plan = latest_plan(sid)
    lvl = level_of(p["xp"])
    return {"name": s["name"], "grade": s["grade"], "xp": p["xp"], "level": lvl,
            "top": [{"id": t, "title": POWERS[t], "score": p["powers"].get(t, 0)} for t in p["top"]],
            "skills": [{"id": k, "title": POWERS[k], "value": v} for k, v in sorted(p["skills"].items(), key=lambda x: -x[1])],
            "saved": [e for e in EVENTS if e["id"] in p["saved"]], "went": [e for e in EVENTS if e["id"] in p["went"]],
            "chats": p["chats"], "cards_known": p["cards_known"], "cards_total": p["cards_total"],
            "plan": plan, "growth": growth(p, bool(plan)), "topics": p["topics"][-5:]}


# ---------------- общие ----------------
@app.get("/api/health")
def health():
    return {"ok": True, "db": db.kind, "llm": llm.mode(), "limit": LIMIT}


@app.get("/api/meta")
def meta():
    subjects = sorted({f["subject"] for f in FRAGMENTS})
    return {"powers": POWERS, "levels": LEVELS, "llm": llm.mode(), "limit": LIMIT,
            "library": {"fragments": len(FRAGMENTS), "subjects": subjects},
            "models": llm.MODELS, "formats": ["TXT", "PDF", "DOCX", "PPTX"]}


@app.get("/api/library")
def library():
    return [{k: f[k] for k in ("id", "subject", "grade", "title", "source")} for f in FRAGMENTS]


@app.post("/api/session")
def create_session(body: SessionIn):
    sid = secrets.token_hex(8)
    token = secrets.token_urlsafe(12) if body.role == "child" else None
    name = body.name.strip().split(" ")[0][:20] or ("Ника" if body.role == "child" else "Учитель")
    db.run("INSERT INTO sessions (id, role, name, grade, parent_token, created) VALUES (?,?,?,?,?,?)",
           (sid, body.role, name, body.grade, token, now()))
    if body.role == "child":
        save(sid, dict(DEFAULT_PROFILE, skills={}))
    log(sid, "session_start", {"role": body.role})
    return {"session_id": sid, "parent_token": token, "role": body.role, "name": name, "grade": body.grade}


@app.get("/api/session/{sid}")
def get_session(sid: str):
    s = session(sid)
    out = {"session_id": sid, "role": s["role"], "name": s["name"], "grade": s["grade"], "usage": usage(sid)}
    if s["role"] == "child":
        out["parent_token"] = s["parent_token"]
        out["profile"] = public_profile(sid)
    return out


# ---------------- ученик ----------------
@app.get("/api/survey")
def survey_cards():
    return SURVEY


@app.post("/api/survey/{sid}")
def survey(sid: str, body: SurveyIn):
    session(sid, "child")
    p = load(sid)
    p["answers"] = {k: bool(v) for k, v in body.answers.items() if any(c["id"] == k for c in SURVEY)}
    score = {k: 0 for k in POWERS}
    seen = {k: 0 for k in POWERS}
    for card in SURVEY:
        for pw in card["powers"]:
            seen[pw] += 1
            if p["answers"].get(card["id"]):
                score[pw] += 1
    # доля «это я» среди карточек суперсилы + небольшой вес за число совпадений
    p["powers"] = {k: (min(98, round(30 + 50 * score[k] / seen[k] + 5 * score[k])) if score[k] else 20) for k in POWERS}
    p["top"] = [k for k in sorted(POWERS, key=lambda k: (-p["powers"][k], -score[k])) if score[k]][:3] or ["research", "logic", "creative"]
    p["skills"] = {k: 20 + round(0.5 * v) for k, v in p["powers"].items()}
    if not p.get("survey_xp"):
        add_xp(p, 30)
        p["survey_xp"] = True
    save(sid, p)
    log(sid, "quiz_done", {"likes": sum(p["answers"].values())})
    return public_profile(sid)


@app.get("/api/profile/{sid}")
def profile(sid: str):
    session(sid, "child")
    return public_profile(sid) | {"usage": usage(sid)}


@app.post("/api/chat/{sid}")
def chat(sid: str, body: ChatIn):
    s = session(sid, "child")
    p = load(sid)
    quota = use_llm(sid)
    frags, _ = search(body.message, k=1)
    frag = frags[0] if frags else None
    profs = ranked_professions(p)
    prof = next((pr for pr in profs if frag and pr["id"] in frag["professions"]), profs[0])
    ans = llm.mentor_reply(body.message, s["grade"], [POWERS[t] for t in p["top"]], prof, frag)
    p["chats"] += 1
    if frag:
        p["topics"].append(frag["title"])
        bump(p, prof["powers"][:1], 2)
    add_xp(p, 5)
    save(sid, p)
    log(sid, "hint_given", {"topic": frag["title"] if frag else None, "mode": ans["mode"]})
    return {"reply": ans["text"], "mode": ans["mode"], "model": ans["model"], "usage": quota,
            "source": frag["source"] if frag else None, "topic": frag["title"] if frag else None,
            "profession": {"id": prof["id"], "title": prof["title"]}, "xp": p["xp"]}


@app.post("/api/cards/{sid}")
def make_cards(sid: str, body: TopicIn):
    s = session(sid, "child")
    quota = use_llm(sid)
    frags, _ = search(body.topic, k=2)
    cards, mode = llm.make_cards(body.topic, s["grade"], frags)
    out = []
    for c in cards:
        cid = new_id()
        db.run("INSERT INTO cards (id, sid, topic, data, created) VALUES (?,?,?,?,?)",
               (cid, sid, body.topic, json.dumps(c, ensure_ascii=False), now()))
        out.append(c | {"id": cid})
    p = load(sid)
    p["cards_total"] += len(out)
    save(sid, p)
    log(sid, "cards_made", {"topic": body.topic, "n": len(out), "mode": mode})
    return {"cards": out, "mode": mode, "usage": quota}


@app.get("/api/cards/{sid}")
def list_cards(sid: str):
    session(sid, "child")
    rows = db.run("SELECT id, topic, data FROM cards WHERE sid=? ORDER BY created DESC LIMIT 40", (sid,), "all")
    return [json.loads(r["data"]) | {"id": r["id"], "topic": r["topic"]} for r in rows]


@app.post("/api/cards/{sid}/{cid}/review")
def review_card(sid: str, cid: str, body: ReviewIn):
    session(sid, "child")
    if not db.run("SELECT id FROM cards WHERE id=? AND sid=?", (cid, sid), "one"):
        raise HTTPException(404, "Карточка не найдена")
    p = load(sid)
    if body.known:
        p["cards_known"] += 1
        add_xp(p, 5)
        bump(p, p["top"][:1], 3)
    save(sid, p)
    log(sid, "card_review", {"known": body.known})
    return {"xp": p["xp"], "cards_known": p["cards_known"]}


@app.get("/api/professions/{sid}")
def professions(sid: str):
    session(sid, "child")
    p = load(sid)
    log(sid, "prof_open", {})
    return ranked_professions(p)[:3]


@app.put("/api/plan/{sid}")
def save_plan(sid: str, body: PlanIn):
    session(sid, "child")
    cur = latest_plan(sid)
    version = (cur["version"] + 1) if cur else 1
    data = {"a": body.a, "b": body.b, "saved_at": now()}
    db.run("INSERT INTO plans (id, sid, version, data, created) VALUES (?,?,?,?,?)",
           (new_id(), sid, version, json.dumps(data, ensure_ascii=False), now()))
    p = load(sid)
    if version == 1:
        add_xp(p, 20)
    save(sid, p)
    log(sid, "plan_saved", {"version": version})
    return data | {"version": version}


@app.get("/api/plan/{sid}/versions")
def plan_versions(sid: str):
    session(sid, "child")
    rows = db.run("SELECT version, data, created FROM plans WHERE sid=? ORDER BY version DESC", (sid,), "all")
    return [json.loads(r["data"]) | {"version": r["version"], "created": r["created"]} for r in rows]


@app.get("/api/events/{sid}")
def events(sid: str):
    session(sid, "child")
    p = load(sid)
    seen = set(p["saved"]) | set(p["skipped"]) | set(p["went"])
    feed = sorted([e for e in EVENTS if e["id"] not in seen],
                  key=lambda e: -sum(p["powers"].get(pw, 0) for pw in e["powers"]))
    return {"feed": feed, "saved": [e for e in EVENTS if e["id"] in p["saved"] and e["id"] not in p["went"]],
            "went": [e for e in EVENTS if e["id"] in p["went"]], "xp": p["xp"]}


@app.post("/api/events/{sid}/{eid}")
def event_action(sid: str, eid: str, body: ActionIn):
    session(sid, "child")
    ev = next((e for e in EVENTS if e["id"] == eid), None)
    if not ev:
        raise HTTPException(404, "Мероприятие не найдено")
    p = load(sid)
    key = {"want": "saved", "skip": "skipped", "went": "went"}[body.action]
    if eid not in p[key]:
        p[key].append(eid)
        if body.action == "want":
            add_xp(p, 5)
        if body.action == "went":
            add_xp(p, ev["xp"])
            bump(p, ev["powers"], 6)
    save(sid, p)
    log(sid, "event_go" if body.action == "went" else "event_" + body.action, {"event": eid})
    return {"xp": p["xp"], "level": level_of(p["xp"])}


# ---------------- родитель: только просмотр ----------------
def child_by_token(token: str) -> dict:
    s = db.run("SELECT * FROM sessions WHERE parent_token=?", (token,), "one")
    if not s:
        raise HTTPException(404, "Ссылка недействительна")
    return s


@app.get("/api/parent/{token}")
def parent_view(token: str):
    s = child_by_token(token)
    prof = public_profile(s["id"])
    p = load(s["id"])
    profs = ranked_professions(p)
    plan_title = prof["plan"]["a"].get("title") if prof["plan"] else profs[0]["title"]
    event = prof["went"][-1]["title"] if prof["went"] else (prof["saved"][-1]["title"] if prof["saved"] else "")
    week = db.run("SELECT type, created FROM events WHERE sid=? ORDER BY created DESC LIMIT 200", (s["id"],), "all")
    log(s["id"], "report_open", {})
    return prof | {"read_only": True, "questions": llm.parent_questions(p, plan_title, event),
                   "activity": {"total": len(week), "hints": sum(1 for e in week if e["type"] == "hint_given"),
                                "events": len(prof["went"])}}


@app.get("/api/parent/{token}/report.pdf")
def parent_pdf(token: str):
    data = parent_view(token)
    plan = data["plan"]
    sections = [
        ("Индекс осознанности выбора", [f"{data['growth']}% · уровень «{data['level']['name']}», {data['xp']} XP"]),
        ("Суперсилы", [f"{t['title']}: {t['score']}%" for t in data["top"]] or ["опрос ещё не пройден"]),
        ("Карта навыков", [f"{s['title']}: {s['value']} из 100" for s in data["skills"][:6]]),
        ("План", [f"План А: {plan['a'].get('title', '')}", f"План Б: {plan['b'].get('title', '')}"] if plan else ["план ещё не сохранён"]),
        ("Мероприятия", [e["title"] + " — сходил(а)" for e in data["went"]] + [e["title"] + " — в планах" for e in data["saved"]] or ["пока нет"]),
        ("3 вопроса для разговора", data["questions"]),
        ("Приватность", ["Переписка ребёнка с наставником скрыта: в отчёте только прогресс и рекомендации"]),
    ]
    body = pdf_bytes(f"Отчёт о росте: {data['name']}, {data['grade']} класс", "Ссылка только для просмотра", sections)
    return Response(body, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=tvoy-hod-report.pdf"})


# ---------------- учитель ----------------
@app.post("/api/teacher/{sid}/lessons")
def create_lesson(sid: str, body: LessonIn):
    session(sid, "teacher")
    lid, share = new_id(), secrets.token_urlsafe(8)
    timing = [max(5, min(40, int(x))) for x in (body.timing + [10, 25, 10])[:3]]
    settings = body.model_dump() | {"timing": timing}
    db.run("INSERT INTO lessons (id, sid, share, settings, content, version, updated) VALUES (?,?,?,?,?,?,?)",
           (lid, sid, share, json.dumps(settings, ensure_ascii=False), "{}", 0, now()))
    log(sid, "lesson_created", {"lesson": lid})
    return {"id": lid, "share": share, "settings": settings}


@app.get("/api/teacher/{sid}/lessons")
def lessons(sid: str):
    session(sid, "teacher")
    rows = db.run("SELECT id, share, settings, version, updated FROM lessons WHERE sid=? ORDER BY updated DESC", (sid,), "all")
    return [r | {"settings": json.loads(r["settings"])} for r in rows]


@app.get("/api/teacher/{sid}/lessons/{lid}")
def get_lesson(sid: str, lid: str):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    mats = db.run("SELECT id, filename, kind, LENGTH(text) AS chars FROM materials WHERE lesson_id=? AND sid=?", (lid, sid), "all")
    return les | {"materials": mats, "usage": usage(sid)}


@app.post("/api/teacher/{sid}/lessons/{lid}/materials")
async def upload(sid: str, lid: str, file: UploadFile = File(...)):
    session(sid, "teacher")
    lesson_of(sid, lid)
    count = db.run("SELECT COUNT(*) AS n FROM materials WHERE lesson_id=? AND sid=?", (lid, sid), "one")["n"]
    if count >= 5:
        raise HTTPException(429, "Не больше 5 файлов на урок")
    data = await file.read()
    try:
        kind, text = parse_file(file.filename or "file.txt", data)
    except ValueError as e:
        raise HTTPException(400, str(e))
    mid = new_id()
    db.run("INSERT INTO materials (id, sid, lesson_id, filename, kind, text, created) VALUES (?,?,?,?,?,?,?)",
           (mid, sid, lid, file.filename, kind, text, now()))
    chunks = chunk_text(text)
    log(sid, "material_uploaded", {"kind": kind, "chars": len(text)})
    return {"id": mid, "filename": file.filename, "kind": kind, "chars": len(text), "chunks": len(chunks),
            "preview": text[:280]}


@app.post("/api/teacher/{sid}/lessons/{lid}/generate")
def generate(sid: str, lid: str):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    quota = use_llm(sid)
    st = les["settings"]
    mats = db.run("SELECT filename, text FROM materials WHERE lesson_id=? AND sid=?", (lid, sid), "all")
    chunks = [{"filename": m["filename"], "text": c} for m in mats for c in chunk_text(m["text"])]
    frags, found = search(st["topic"] + " " + " ".join(c["text"][:200] for c in chunks[:3]), chunks, k=3)
    # урок ИИ: добираем фрагменты курса «Основы ИИ», чтобы в викторине было 5 вопросов
    for f in FRAGMENTS:
        if len(frags) >= 5:
            break
        if f["subject"] == "ИИ-грамотность" and f not in frags:
            frags.append(f)
    content = llm.make_lesson(st, frags, found or chunks[:2])
    content["sources"] = [f["source"] for f in frags] + [c["filename"] for c in (found or chunks[:2])]
    version = les["version"] + 1
    _store_version(sid, lid, content, version)
    log(sid, "lesson_generated", {"lesson": lid, "mode": content.get("mode")})
    return {"content": content, "version": version, "usage": quota}


def _store_version(sid: str, lid: str, content: dict, version: int):
    payload = json.dumps(content, ensure_ascii=False)
    db.run("UPDATE lessons SET content=?, version=?, updated=? WHERE id=? AND sid=?", (payload, version, now(), lid, sid))
    db.run("INSERT INTO lesson_versions (id, lesson_id, version, content, created) VALUES (?,?,?,?,?)",
           (new_id(), lid, version, payload, now()))


@app.put("/api/teacher/{sid}/lessons/{lid}")
def save_lesson(sid: str, lid: str, body: LessonSave):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    if body.settings:
        merged = les["settings"] | {k: v for k, v in body.settings.items() if k in ("grade", "topic", "difficulty", "timing", "attempts")}
        db.run("UPDATE lessons SET settings=? WHERE id=? AND sid=?", (json.dumps(merged, ensure_ascii=False), lid, sid))
    version = les["version"] + 1
    _store_version(sid, lid, body.content, version)
    log(sid, "lesson_edited", {"lesson": lid, "version": version})
    return {"version": version}


@app.get("/api/teacher/{sid}/lessons/{lid}/versions")
def versions(sid: str, lid: str):
    session(sid, "teacher")
    lesson_of(sid, lid)
    rows = db.run("SELECT version, content, created FROM lesson_versions WHERE lesson_id=? ORDER BY version DESC", (lid,), "all")
    return [{"version": r["version"], "created": r["created"], "title": json.loads(r["content"]).get("title", ""),
             "quiz": len(json.loads(r["content"]).get("quiz", []))} for r in rows]


@app.post("/api/teacher/{sid}/lessons/{lid}/restore/{version}")
def restore(sid: str, lid: str, version: int):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    row = db.run("SELECT content FROM lesson_versions WHERE lesson_id=? AND version=?", (lid, version), "one")
    if not row:
        raise HTTPException(404, "Версия не найдена")
    new_version = les["version"] + 1
    _store_version(sid, lid, json.loads(row["content"]), new_version)
    return {"version": new_version, "content": json.loads(row["content"])}


def _lesson_sections(les: dict) -> list:
    c, st = les["content"], les["settings"]
    out = [("Цель", [c.get("goal", "")]),
           ("Настройки", [f"Класс: {st['grade']}", f"Сложность: {st['difficulty']}",
                          f"Тайминг: {' + '.join(str(t) for t in st['timing'])} минут", f"Попыток в викторине: {st['attempts']}"])]
    for b in c.get("blocks", []):
        out.append((f"{b.get('name', '')} · {b.get('minutes', '')} минут", b.get("steps", [])))
    out.append(("Флип-карточки", [f"{x['q']} — {x['a']}" for x in c.get("cards", [])]))
    out.append(("Викторина", [f"{i + 1}. {q['q']} Ответ: {q['options'][q['correct']]}. {q.get('explanation', '')}"
                              for i, q in enumerate(c.get("quiz", []))]))
    out.append(("Источники", c.get("sources", [])))
    return out


@app.get("/api/teacher/{sid}/lessons/{lid}/export.pdf")
def export_pdf(sid: str, lid: str):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    body = pdf_bytes(les["content"].get("title", "Урок"), f"Версия {les['version']} · сценарий урока с ИИ-наставником", _lesson_sections(les))
    log(sid, "export", {"format": "pdf"})
    return Response(body, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=lesson.pdf"})


@app.get("/api/teacher/{sid}/lessons/{lid}/export.docx")
def export_docx(sid: str, lid: str):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    body = docx_bytes(les["content"].get("title", "Урок"), f"Версия {les['version']}", _lesson_sections(les))
    log(sid, "export", {"format": "docx"})
    return Response(body, media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    headers={"Content-Disposition": "attachment; filename=lesson.docx"})


def _stats(lid: str, quiz: list) -> dict:
    rows = db.run("SELECT student, score, total, answers, created FROM quiz_results WHERE lesson_id=? ORDER BY created", (lid,), "all")
    per = [{"q": q["q"], "right": 0, "wrong": {}} for q in quiz]
    for r in rows:
        for i, a in enumerate(json.loads(r["answers"])[:len(quiz)]):
            if a == quiz[i]["correct"]:
                per[i]["right"] += 1
            elif isinstance(a, int) and 0 <= a < len(quiz[i]["options"]):
                opt = quiz[i]["options"][a]
                per[i]["wrong"][opt] = per[i]["wrong"].get(opt, 0) + 1
    n = len(rows)
    for i, x in enumerate(per):
        x["rate"] = round(100 * x["right"] / n) if n else 0
        x["top_wrong"] = max(x["wrong"], key=x["wrong"].get) if x["wrong"] else ""
        x["typical_error"] = quiz[i].get("typical_error", "")
        del x["wrong"]
    avg = round(100 * sum(r["score"] for r in rows) / sum(r["total"] for r in rows)) if rows else 0
    return {"students": len({r["student"] for r in rows}), "attempts": n, "avg": avg, "questions": per,
            "results": [{"student": r["student"], "score": r["score"], "total": r["total"]} for r in rows[-40:]]}


@app.get("/api/teacher/{sid}/lessons/{lid}/stats")
def stats(sid: str, lid: str):
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    return _stats(lid, les["content"].get("quiz", []))


@app.get("/api/teacher/{sid}/lessons/{lid}/stats.csv")
def stats_csv(sid: str, lid: str):
    data = stats(sid, lid)
    body = csv_bytes(["Ученик", "Баллы", "Из"], [[r["student"], r["score"], r["total"]] for r in data["results"]])
    return Response(body, media_type="text/csv", headers={"Content-Disposition": "attachment; filename=class-stats.csv"})


@app.post("/api/teacher/{sid}/lessons/{lid}/demo-class")
def demo_class(sid: str, lid: str):
    """Заполняет статистику демо-классом из 24 учеников, чтобы показать отчёт."""
    session(sid, "teacher")
    les = lesson_of(sid, lid)
    quiz = les["content"].get("quiz", [])
    if not quiz:
        raise HTTPException(400, "Сначала сгенерируйте урок")
    rnd = random.Random(lid)
    for i in range(24):
        ans = [q["correct"] if rnd.random() < 0.72 - 0.08 * k else (q["correct"] + 1) % len(q["options"]) for k, q in enumerate(quiz)]
        score = sum(1 for k, a in enumerate(ans) if a == quiz[k]["correct"])
        db.run("INSERT INTO quiz_results (id, lesson_id, student, score, total, answers, created) VALUES (?,?,?,?,?,?,?)",
               (new_id(), lid, f"Ученик {i + 1} (демо)", score, len(quiz), json.dumps(ans), now() + i))
    return _stats(lid, quiz)


# ---------------- ссылка для класса: показ урока и викторина ----------------
def lesson_by_share(share: str) -> dict:
    row = db.run("SELECT * FROM lessons WHERE share=?", (share,), "one")
    if not row:
        raise HTTPException(404, "Ссылка недействительна")
    row["settings"] = json.loads(row["settings"])
    row["content"] = json.loads(row["content"] or "{}")
    return row


@app.get("/api/play/{share}")
def play(share: str):
    les = lesson_by_share(share)
    c = les["content"]
    return {"title": c.get("title", ""), "goal": c.get("goal", ""), "blocks": c.get("blocks", []), "cards": c.get("cards", []),
            "quiz": [{"q": q["q"], "options": q["options"]} for q in c.get("quiz", [])],
            "settings": les["settings"], "version": les["version"]}


@app.post("/api/play/{share}/quiz")
def quiz(share: str, body: QuizIn):
    les = lesson_by_share(share)
    qs = les["content"].get("quiz", [])
    student = body.student.strip()[:40]
    tries = db.run("SELECT COUNT(*) AS n FROM quiz_results WHERE lesson_id=? AND student=?", (les["id"], student), "one")["n"]
    if tries >= int(les["settings"].get("attempts", 2)):
        raise HTTPException(429, "Попытки закончились")
    answers = [int(a) if isinstance(a, int) else -1 for a in body.answers][:len(qs)]
    answers += [-1] * (len(qs) - len(answers))
    detail = [{"correct": qs[i]["correct"], "ok": a == qs[i]["correct"], "explanation": qs[i].get("explanation", "")} for i, a in enumerate(answers)]
    score = sum(1 for d in detail if d["ok"])
    db.run("INSERT INTO quiz_results (id, lesson_id, student, score, total, answers, created) VALUES (?,?,?,?,?,?,?)",
           (new_id(), les["id"], student, score, len(qs), json.dumps(answers), now()))
    return {"score": score, "total": len(qs), "detail": detail, "attempts_left": int(les["settings"].get("attempts", 2)) - tries - 1}
