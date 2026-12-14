"""Автотесты полного сценария: ученик, родитель, учитель. Запуск: pytest -q"""
import io
import os
import sys
import tempfile

os.environ["SQLITE_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ.pop("GIGACHAT_AUTH_KEY", None)
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from api.index import app  # noqa: E402

c = TestClient(app)


@pytest.fixture(scope="module")
def child():
    r = c.post("/api/session", json={"role": "child", "name": "Ника", "grade": 7})
    assert r.status_code == 200
    return r.json()


@pytest.fixture(scope="module")
def teacher():
    return c.post("/api/session", json={"role": "teacher", "name": "Анна", "grade": 7}).json()


def test_health():
    r = c.get("/api/health").json()
    assert r["ok"] and r["db"] == "sqlite" and r["llm"] == "demo"


def test_meta_and_library():
    m = c.get("/api/meta").json()
    assert m["library"]["fragments"] >= 20 and "PPTX" in m["formats"]
    assert len(c.get("/api/library").json()) == m["library"]["fragments"]


def test_session_validation():
    assert c.post("/api/session", json={"role": "admin"}).status_code == 422
    assert c.post("/api/session", json={"role": "child", "grade": 3}).status_code == 422


def test_survey(child):
    cards = c.get("/api/survey").json()
    assert len(cards) == 14
    answers = {x["id"]: x["id"] in ("s5", "s9", "s12", "s13") for x in cards}
    p = c.post(f"/api/survey/{child['session_id']}", json={"answers": answers}).json()
    assert p["top"][0]["id"] in ("logic", "digital") and p["xp"] == 30


def test_survey_xp_once(child):
    p = c.post(f"/api/survey/{child['session_id']}", json={"answers": {"s5": True}}).json()
    assert p["xp"] == 30


def test_chat_demo_mode(child):
    r = c.post(f"/api/chat/{child['session_id']}", json={"message": "зачем мне логика и условия если в игре"}).json()
    assert r["mode"] == "demo" and r["source"] and "?" in r["reply"]
    assert r["usage"]["used"] == 1


def test_chat_unknown_topic(child):
    r = c.post(f"/api/chat/{child['session_id']}", json={"message": "ыыы"}).json()
    assert r["source"] is None


def test_cards_and_review(child):
    sid = child["session_id"]
    r = c.post(f"/api/cards/{sid}", json={"topic": "проценты и скидки"}).json()
    assert r["cards"] and all("q" in x and "a" in x for x in r["cards"])
    cid = r["cards"][0]["id"]
    assert c.post(f"/api/cards/{sid}/{cid}/review", json={"known": True}).json()["cards_known"] == 1
    assert c.post(f"/api/cards/{sid}/nope/review", json={"known": True}).status_code == 404


def test_professions_and_plan_versions(child):
    sid = child["session_id"]
    profs = c.get(f"/api/professions/{sid}").json()
    assert len(profs) == 3 and profs[0]["match"] >= profs[2]["match"]
    a = {"title": profs[0]["title"], "steps": profs[0]["steps"]}
    b = {"title": profs[1]["title"], "steps": profs[1]["steps"]}
    assert c.put(f"/api/plan/{sid}", json={"a": a, "b": b}).json()["version"] == 1
    assert c.put(f"/api/plan/{sid}", json={"a": b, "b": a}).json()["version"] == 2
    assert [v["version"] for v in c.get(f"/api/plan/{sid}/versions").json()] == [2, 1]


def test_events(child):
    sid = child["session_id"]
    feed = c.get(f"/api/events/{sid}").json()["feed"]
    eid = feed[0]["id"]
    c.post(f"/api/events/{sid}/{eid}", json={"action": "want"})
    r = c.post(f"/api/events/{sid}/{eid}", json={"action": "went"}).json()
    assert r["xp"] > 30
    assert c.post(f"/api/events/{sid}/{eid}", json={"action": "fly"}).status_code == 422


def test_parent_read_only(child):
    token = child["parent_token"]
    v = c.get(f"/api/parent/{token}").json()
    assert v["read_only"] and len(v["questions"]) == 3 and v["growth"] > 0
    assert "reply" not in str(v)
    pdf = c.get(f"/api/parent/{token}/report.pdf")
    assert pdf.status_code == 200 and pdf.content[:4] == b"%PDF"
    assert c.get("/api/parent/wrong-token").status_code == 404


def test_isolation(child, teacher):
    assert c.get(f"/api/profile/{teacher['session_id']}").status_code == 404
    assert c.post(f"/api/teacher/{child['session_id']}/lessons", json={}).status_code == 404


def _files():
    from docx import Document
    from fpdf import FPDF
    from pptx import Presentation

    d = Document()
    d.add_paragraph("Нейросеть учится на примерах и может ошибаться. Ответ ИИ нужно проверять по учебнику.")
    bd = io.BytesIO()
    d.save(bd)
    prs = Presentation()
    s = prs.slides.add_slide(prs.slide_layouts[1])
    s.shapes.title.text = "Как работает ИИ"
    s.placeholders[1].text = "Модель предсказывает следующее слово и может звучать уверенно, даже когда ошибается."
    bp = io.BytesIO()
    prs.save(bp)
    pdf = FPDF()
    pdf.add_page()
    pdf.add_font("DejaVu", "", os.path.join(os.path.dirname(os.path.dirname(__file__)), "fonts", "DejaVuSans.ttf"))
    pdf.set_font("DejaVu", size=12)
    pdf.multi_cell(0, 8, "Данные собирают, очищают и ищут закономерности. Графики помогают увидеть тренд.")
    return {"t.txt": "Алгоритм — это точная последовательность шагов.".encode(), "d.docx": bd.getvalue(),
            "p.pptx": bp.getvalue(), "f.pdf": bytes(pdf.output())}


def test_teacher_full_pipeline(teacher):
    sid = teacher["session_id"]
    les = c.post(f"/api/teacher/{sid}/lessons", json={"grade": 7, "topic": "Как работает ИИ", "difficulty": "средний",
                                                      "timing": [10, 25, 10], "attempts": 2}).json()
    lid = les["id"]
    for name, data in _files().items():
        r = c.post(f"/api/teacher/{sid}/lessons/{lid}/materials", files={"file": (name, data)})
        assert r.status_code == 200, r.text
        assert r.json()["chars"] > 20
    bad = c.post(f"/api/teacher/{sid}/lessons/{lid}/materials", files={"file": ("x.exe", b"MZ")})
    assert bad.status_code in (400, 429)
    g = c.post(f"/api/teacher/{sid}/lessons/{lid}/generate").json()
    content = g["content"]
    assert len(content["blocks"]) == 3 and content["quiz"] and content["cards"]
    content["title"] = "Как работает ИИ: правка учителя"
    content["cards"].append({"q": "Новый вопрос", "a": "Новый ответ", "hint": ""})
    assert c.put(f"/api/teacher/{sid}/lessons/{lid}", json={"content": content, "settings": {"attempts": 3}}).json()["version"] == 2
    vers = c.get(f"/api/teacher/{sid}/lessons/{lid}/versions").json()
    assert [v["version"] for v in vers] == [2, 1]
    assert c.post(f"/api/teacher/{sid}/lessons/{lid}/restore/1").json()["version"] == 3
    assert c.get(f"/api/teacher/{sid}/lessons/{lid}/export.pdf").content[:4] == b"%PDF"
    assert c.get(f"/api/teacher/{sid}/lessons/{lid}/export.docx").content[:2] == b"PK"
    play = c.get(f"/api/play/{les['share']}").json()
    assert "correct" not in str(play["quiz"])
    q = c.post(f"/api/play/{les['share']}/quiz", json={"student": "Ника", "answers": [0] * len(play["quiz"])}).json()
    assert q["total"] == len(play["quiz"])
    st = c.get(f"/api/teacher/{sid}/lessons/{lid}/stats").json()
    assert st["attempts"] == 1
    demo = c.post(f"/api/teacher/{sid}/lessons/{lid}/demo-class").json()
    assert demo["students"] >= 24
    assert c.get(f"/api/teacher/{sid}/lessons/{lid}/stats.csv").content.startswith("﻿".encode())


def test_attempts_limit(teacher):
    sid = teacher["session_id"]
    les = c.post(f"/api/teacher/{sid}/lessons", json={"attempts": 1}).json()
    c.post(f"/api/teacher/{sid}/lessons/{les['id']}/generate")
    assert c.post(f"/api/play/{les['share']}/quiz", json={"student": "Саша", "answers": []}).status_code == 200
    assert c.post(f"/api/play/{les['share']}/quiz", json={"student": "Саша", "answers": []}).status_code == 429


def test_llm_daily_limit(monkeypatch):
    import api.index as m
    monkeypatch.setattr(m, "LIMIT", 2)
    sid = c.post("/api/session", json={"role": "child", "grade": 9}).json()["session_id"]
    for _ in range(2):
        assert c.post(f"/api/chat/{sid}", json={"message": "проценты"}).status_code == 200
    assert c.post(f"/api/chat/{sid}", json={"message": "проценты"}).status_code == 429
