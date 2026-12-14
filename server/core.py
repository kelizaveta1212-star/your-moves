"""База данных, поиск по учебникам (RAG), разбор файлов и экспорт."""
import csv
import io
import json
import os
import re
import sqlite3
import time
import uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_URL = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
SQLITE_PATH = os.getenv("SQLITE_PATH") or ("/tmp/tvoyhod.db" if os.getenv("VERCEL") else os.path.join(ROOT, "tvoyhod.db"))

SCHEMA = [
    "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, role TEXT, name TEXT, grade INTEGER, parent_token TEXT, created DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS profiles (sid TEXT PRIMARY KEY, data TEXT, updated DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, sid TEXT, type TEXT, payload TEXT, created DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY, sid TEXT, topic TEXT, data TEXT, created DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, sid TEXT, version INTEGER, data TEXT, created DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, sid TEXT, share TEXT, settings TEXT, content TEXT, version INTEGER, updated DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS lesson_versions (id TEXT PRIMARY KEY, lesson_id TEXT, version INTEGER, content TEXT, created DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS materials (id TEXT PRIMARY KEY, sid TEXT, lesson_id TEXT, filename TEXT, kind TEXT, text TEXT, created DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS llm_usage (sid TEXT, day TEXT, n INTEGER, PRIMARY KEY (sid, day))",
    "CREATE TABLE IF NOT EXISTS quiz_results (id TEXT PRIMARY KEY, lesson_id TEXT, student TEXT, score INTEGER, total INTEGER, answers TEXT, created DOUBLE PRECISION)",
]


def new_id(n: int = 12) -> str:
    return uuid.uuid4().hex[:n]


class DB:
    """Postgres, если задан DATABASE_URL (Vercel + Neon), иначе SQLite-файл."""

    def __init__(self):
        self.kind = "postgres" if DB_URL else "sqlite"
        self._ready = False

    def _connect(self):
        if self.kind == "postgres":
            import psycopg
            from psycopg.rows import dict_row
            return psycopg.connect(DB_URL, autocommit=True, row_factory=dict_row)
        con = sqlite3.connect(SQLITE_PATH, timeout=10)
        con.row_factory = sqlite3.Row
        return con

    def _sql(self, sql: str) -> str:
        return sql.replace("?", "%s") if self.kind == "postgres" else sql

    def init(self):
        if self._ready:
            return
        con = self._connect()
        try:
            for stmt in SCHEMA:
                con.execute(stmt)
            if self.kind == "sqlite":
                con.commit()
        finally:
            con.close()
        self._ready = True

    def run(self, sql: str, params=(), fetch: str = "none"):
        self.init()
        con = self._connect()
        try:
            cur = con.execute(self._sql(sql), params)
            out = None
            if fetch == "one":
                row = cur.fetchone()
                out = dict(row) if row else None
            elif fetch == "all":
                out = [dict(r) for r in cur.fetchall()]
            if self.kind == "sqlite":
                con.commit()
            return out
        finally:
            con.close()


db = DB()

# ---------- RAG: поиск по фрагментам учебников и загруженным материалам ----------
with open(os.path.join(ROOT, "data", "fragments.json"), encoding="utf-8") as f:
    FRAGMENTS = json.load(f)

_WORD = re.compile(r"[а-яёa-z0-9]+")


def stems(text: str) -> set:
    """Грубый стемминг: первые 5 букв слова длиной от 3 — для русской морфологии хватает."""
    return {w[:5] for w in _WORD.findall((text or "").lower()) if len(w) > 2}


for fr in FRAGMENTS:
    fr["_title"] = stems(fr["title"] + " " + fr["subject"])
    fr["_tags"] = stems(fr["tags"])
    fr["_body"] = stems(fr["text"])


def search(query: str, chunks=None, k: int = 2):
    """Возвращает лучшие фрагменты учебника и куски загруженных материалов."""
    q = stems(query)
    scored = []
    for fr in FRAGMENTS:
        s = 3 * len(q & fr["_tags"]) + 2 * len(q & fr["_title"]) + len(q & fr["_body"])
        if s:
            scored.append((s, fr))
    scored.sort(key=lambda x: -x[0])
    found = [fr for _, fr in scored[:k]]
    mats = []
    for ch in chunks or []:
        s = len(q & stems(ch["text"]))
        if s:
            mats.append((s, ch))
    mats.sort(key=lambda x: -x[0])
    return found, [c for _, c in mats[:k]]


def public_fragment(fr: dict) -> dict:
    return {k: v for k, v in fr.items() if not k.startswith("_")}


# ---------- Разбор файлов: TXT, PDF, DOCX, PPTX ----------
ALLOWED = {".txt": "TXT", ".pdf": "PDF", ".docx": "DOCX", ".pptx": "PPTX"}
MAX_UPLOAD = 5 * 1024 * 1024


def parse_file(filename: str, data: bytes) -> tuple:
    ext = os.path.splitext(filename.lower())[1]
    if ext not in ALLOWED:
        raise ValueError("Поддерживаются TXT, PDF, DOCX и PPTX")
    if len(data) > MAX_UPLOAD:
        raise ValueError("Файл больше 5 МБ")
    kind = ALLOWED[ext]
    if kind == "TXT":
        for enc in ("utf-8-sig", "cp1251"):
            try:
                text = data.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        else:
            text = data.decode("utf-8", "ignore")
    elif kind == "PDF":
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(data))
        text = "\n".join((p.extract_text() or "") for p in reader.pages[:60])
        if not text.strip():
            raise ValueError("В PDF нет текстового слоя: загрузите текстовую версию или DOCX")
    elif kind == "DOCX":
        from docx import Document
        doc = Document(io.BytesIO(data))
        parts = [p.text for p in doc.paragraphs]
        for t in doc.tables:
            for row in t.rows:
                parts.append(" | ".join(c.text for c in row.cells))
        text = "\n".join(parts)
    else:
        from pptx import Presentation
        prs = Presentation(io.BytesIO(data))
        parts = []
        for i, slide in enumerate(prs.slides, 1):
            parts.append(f"Слайд {i}.")
            for shape in slide.shapes:
                if shape.has_text_frame:
                    parts.append(shape.text_frame.text)
            if slide.has_notes_slide:
                parts.append(slide.notes_slide.notes_text_frame.text)
        text = "\n".join(parts)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return kind, text[:60000]


def chunk_text(text: str, size: int = 600) -> list:
    chunks, buf = [], ""
    for para in re.split(r"\n\s*\n|\n", text):
        para = para.strip()
        if not para:
            continue
        if len(buf) + len(para) > size and buf:
            chunks.append(buf.strip())
            buf = ""
        buf += para + " "
    if buf.strip():
        chunks.append(buf.strip())
    return chunks


def sentences(text: str, limit: int = 8) -> list:
    out = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if 30 < len(s.strip()) < 220]
    return out[:limit]


# ---------- Экспорт: PDF, DOCX, CSV ----------
FONT_DIR = os.path.join(ROOT, "fonts")


def pdf_bytes(title: str, subtitle: str, sections: list) -> bytes:
    """sections: [(заголовок, [строки])]."""
    from fpdf import FPDF

    pdf = FPDF(format="A4")
    pdf.set_auto_page_break(True, margin=16)
    pdf.add_font("DejaVu", "", os.path.join(FONT_DIR, "DejaVuSans.ttf"))
    pdf.add_font("DejaVu", "B", os.path.join(FONT_DIR, "DejaVuSans-Bold.ttf"))
    pdf.add_page()
    pdf.set_fill_color(33, 160, 56)
    pdf.rect(0, 0, 210, 14, "F")
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("DejaVu", "B", 11)
    pdf.set_xy(12, 4)
    pdf.cell(0, 6, "Твой ход · ИИ-наставник для семьи и школы")
    pdf.set_text_color(16, 32, 26)
    pdf.set_xy(12, 22)
    pdf.set_font("DejaVu", "B", 18)
    pdf.multi_cell(186, 8, title)
    pdf.set_font("DejaVu", "", 10)
    pdf.set_text_color(99, 102, 110)
    pdf.set_x(12)
    pdf.multi_cell(186, 6, subtitle)
    for head, lines in sections:
        pdf.ln(3)
        pdf.set_x(12)
        pdf.set_text_color(11, 122, 50)
        pdf.set_font("DejaVu", "B", 12)
        pdf.multi_cell(186, 7, head)
        pdf.set_text_color(16, 32, 26)
        pdf.set_font("DejaVu", "", 10.5)
        for line in lines:
            pdf.set_x(14)
            pdf.multi_cell(182, 5.6, "• " + str(line))
    pdf.set_y(-14)
    pdf.set_font("DejaVu", "", 8)
    pdf.set_text_color(140, 148, 143)
    pdf.cell(0, 5, time.strftime("Сформировано %d.%m.%Y %H:%M · данные прототипа"))
    return bytes(pdf.output())


def docx_bytes(title: str, subtitle: str, sections: list) -> bytes:
    from docx import Document
    from docx.shared import Pt, RGBColor

    doc = Document()
    h = doc.add_heading(title, level=1)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x10, 0x20, 0x1A)
    p = doc.add_paragraph(subtitle)
    p.runs[0].font.size = Pt(10)
    for head, lines in sections:
        hh = doc.add_heading(head, level=2)
        for run in hh.runs:
            run.font.color.rgb = RGBColor(0x0B, 0x7A, 0x32)
        for line in lines:
            doc.add_paragraph(str(line), style="List Bullet")
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def csv_bytes(header: list, rows: list) -> bytes:
    buf = io.StringIO()
    w = csv.writer(buf, delimiter=";")
    w.writerow(header)
    w.writerows(rows)
    return buf.getvalue().encode("utf-8-sig")
