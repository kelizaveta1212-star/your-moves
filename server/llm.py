"""Интеграция с GigaChat и запасной режим без сети.

Модели выбираются по задаче: Lite для подсказок и карточек, Pro для уроков, Max для плана.
Без ключа GIGACHAT_AUTH_KEY или при ошибке API сервис отвечает по шаблонам на основе
фрагментов учебника — демо продолжает работать."""
import json
import os
import random
import re
import time
import uuid

import httpx

from .core import ROOT, public_fragment, sentences

AUTH_URL = "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"
API_URL = "https://gigachat.devices.sberbank.ru/api/v1/chat/completions"
KEY = os.getenv("GIGACHAT_AUTH_KEY", "").strip()
SCOPE = os.getenv("GIGACHAT_SCOPE", "GIGACHAT_API_PERS")
MODELS = {
    "hint": os.getenv("GIGACHAT_MODEL_LITE", "GigaChat-2"),
    "cards": os.getenv("GIGACHAT_MODEL_LITE", "GigaChat-2"),
    "lesson": os.getenv("GIGACHAT_MODEL_PRO", "GigaChat-2-Pro"),
    "plan": os.getenv("GIGACHAT_MODEL_MAX", "GigaChat-2-Max"),
}
CERT = os.path.join(ROOT, "certs", "russian_trusted_root_ca.pem")
_token = {"value": None, "exp": 0.0}
_down = {"until": 0.0}


def mode() -> str:
    return "gigachat" if KEY else "demo"


def _verify():
    return CERT if os.path.exists(CERT) else False


def _access_token() -> str:
    if _token["value"] and time.time() < _token["exp"] - 60:
        return _token["value"]
    r = httpx.post(AUTH_URL, headers={"Authorization": f"Basic {KEY}", "RqUID": str(uuid.uuid4()),
                                      "Content-Type": "application/x-www-form-urlencoded"},
                   data={"scope": SCOPE}, verify=_verify(), timeout=8)
    r.raise_for_status()
    data = r.json()
    _token["value"] = data["access_token"]
    _token["exp"] = data.get("expires_at", (time.time() + 1700) * 1000) / 1000
    return _token["value"]


def complete(task: str, messages: list, temperature: float = 0.5, max_tokens: int = 700):
    """Возвращает (текст, модель) или (None, None), если GigaChat недоступен."""
    if not KEY or time.time() < _down["until"]:
        return None, None
    try:
        model = MODELS.get(task, MODELS["hint"])
        r = httpx.post(API_URL, headers={"Authorization": f"Bearer {_access_token()}"},
                       json={"model": model, "messages": messages, "temperature": temperature,
                             "max_tokens": max_tokens}, verify=_verify(), timeout=25)
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip(), model
    except Exception:
        _down["until"] = time.time() + 300  # 5 минут не дёргаем недоступный API, отвечаем в запасном режиме
        return None, None


def _json_from(text: str):
    if not text:
        return None
    m = re.search(r"[\[{].*[\]}]", text, re.S)
    if not m:
        return None
    try:
        return json.loads(m.group(0))
    except json.JSONDecodeError:
        return None


# ---------------- Промпты ----------------
LEVELS = {"5–6": "простыми словами, как для 5–6 класса, с примером из игр или мультфильмов",
          "7–9": "как для 7–9 класса: коротко, с примером из жизни подростка",
          "10–11": "как для 10–11 класса: точнее, со связью с ЕГЭ и вузом"}


def band(grade: int) -> str:
    return "5–6" if grade <= 6 else ("7–9" if grade <= 9 else "10–11")


MENTOR_SYSTEM = """Ты — кот Ход, ИИ-наставник школьника {grade} класса в сервисе «Твой ход».
Правила:
1. Не давай готовых ответов на домашние задания. Дай короткую подсказку и задай ОДИН наводящий вопрос.
2. Опирайся только на фрагмент учебника ниже и в конце укажи источник в формате «Источник: …».
3. Свяжи тему с интересами ученика ({powers}) и одной сферой, где это пригодится: {profession}. Не говори, какая профессия ему подходит: называй только сферы, где можно развиваться.
4. Учитывай типичные ошибки по теме и мягко предупреди об одной: {errors}.
5. Уровень объяснения: {level}. Пиши живо, короткими фразами, можно лёгкий молодёжный сленг, без грубости и без смайликов.
6. Не спрашивай и не повторяй личные данные: имя, школу, адрес.
7. Если ученик пишет об угрозе себе или другим — посоветуй сразу сказать взрослому, которому он доверяет, и позвонить на детский телефон доверия 8-800-2000-122.
Ответ до 90 слов.

Фрагмент учебника ({source}):
{fragment}
{material}"""

CARDS_PROMPT = """Сделай 3 флип-карточки для самопроверки по теме «{topic}» для {grade} класса.
Опирайся на фрагмент: {fragment}
Каждая карточка: вопрос, короткий ответ, подсказка и связь с профессией.
Верни только JSON: [{{"q":"...","a":"...","hint":"...","profession":"..."}}]"""

LESSON_PROMPT = """Ты методист. Составь урок для {grade} класса по теме «{topic}».
Режим сложности: {difficulty}. Тайминг блоков (минуты): {timing}. Попыток в викторине: {attempts}.
Опирайся на материалы учителя и фрагменты учебника ниже. Учитывай типичные ошибки учеников и сделай вопросы разной сложности.
Материалы и фрагменты:
{context}
Верни только JSON:
{{"title":"...","goal":"...","blocks":[{{"name":"...","minutes":10,"steps":["...","..."]}}],
"cards":[{{"q":"...","a":"...","hint":"..."}}],
"quiz":[{{"q":"...","options":["...","...","...","..."],"correct":0,"explanation":"...","typical_error":"..."}}]}}
Ровно 3 блока, 4 карточки, 5 вопросов."""


# ---------------- Ответ наставника ----------------
SPHERES = {
    "ml": "IT и искусственный интеллект", "analyst": "данные и аналитика", "gamedev": "игры и цифровые продукты",
    "vet": "биология и забота о животных", "biotech": "биология и медицина", "robot": "инженерия и робототехника",
    "ux": "дизайн и цифровые сервисы", "eco": "экология и наука о природе", "media": "медиа и коммуникации",
    "mentor": "образование и работа с людьми",
}


def sphere(profession: dict) -> str:
    return SPHERES.get(profession.get("id"), profession.get("title", ""))


OPENERS = ["Норм вопрос!", "О, хороший заход.", "Смотри, тут есть фишка.", "Давай разберёмся вместе."]


def mentor_reply(message: str, grade: int, powers: list, profession: dict, frag: dict, material: dict = None):
    lvl = band(grade)
    if frag:
        system = MENTOR_SYSTEM.format(
            grade=grade, powers=", ".join(powers) or "пока неизвестны", profession=sphere(profession),
            errors="; ".join(frag["errors"]), level=LEVELS[lvl], source=frag["source"], fragment=frag["text"],
            material=("Материал учителя: " + material["text"][:700]) if material else "")
        text, model = complete("hint", [{"role": "system", "content": system}, {"role": "user", "content": message}])
        if text:
            return {"text": text, "model": model, "mode": "gigachat"}
    # Запасной режим: сначала понимаем простые намерения, потом собираем ответ из фрагмента
    intent = _demo_intent(message, profession)
    if intent:
        return {"text": intent, "model": "demo", "mode": "demo"}
    if not frag:
        text = ("Пока не нашёл эту тему в учебниках. Переформулируй: какой предмет и что именно непонятно? "
                "Например: «объясни проценты на примере скидок».")
        return {"text": text, "model": "demo", "mode": "demo"}
    first = sentences(frag["text"], 3)
    hint = first[0] if first else frag["text"][:160]
    q = frag["qa"][0][0]
    err = frag["errors"][0]
    link = f"Кстати, это пригодится в сфере «{sphere(profession)}»."
    text = (f"{random.choice(OPENERS)} {hint} {link} Частая ошибка: {err}. "
            f"Попробуй сам: {q} Напиши свой вариант, я проверю.")
    return {"text": text, "model": "demo", "mode": "demo"}


def _demo_intent(message: str, profession: dict):
    """Демо-режим без ключа: на общие вопросы кот отвечает по смыслу, а не цитатой из учебника."""
    from .content import PROFESSIONS
    m = (message or "").lower().replace("ё", "е")
    if re.search(r"професси|кем (стать|быть|работать)|кем мне|чем заним|работа|карьер", m):
        names = list(dict.fromkeys(SPHERES.get(p["id"], p["title"]) for p in PROFESSIONS))
        pool = random.sample(names, min(4, len(names)))
        return (f"Я не выбираю за тебя, кем быть. Покажу сферы, где можно развиваться: {'; '.join(pool)}. "
                f"По твоим ответам сейчас заметно тянет к сфере «{sphere(profession)}», но это только подсказка. "
                "Загляни на вкладку «Профессии» и посмотри, что звучит интересно. А какая сфера тебе любопытнее?")
    if re.search(r"^(привет|здравствуй|хай|добрый)|как дела|ты кто|кто ты", m):
        return ("Мур! Я кот Ход, твой наставник. Не решаю за тебя, а подсказываю, с чего начать. "
                "Напиши тему из школы, которая сейчас непонятна, например: «как считать проценты».")
    if re.search(r"^(хз|не знаю|не понимаю|не знаю что)|что спросить|о чем спросить|что делать", m) and len(m) < 40:
        return ("Бывает, это нормально. Давай так: вспомни, какой предмет сегодня был самым скучным или самым "
                "непонятным, и напиши его название. Или нажми одну из подсказок под чатом.")
    if re.search(r"спасибо|благодар|круто|супер", m) and len(m) < 40:
        return "Мур, рад помочь! Хочешь закрепить тему? Открой карточки по ней и проверь себя."
    return None


def make_cards(topic: str, grade: int, frags: list):
    frag = frags[0] if frags else None
    if frag:
        text, _ = complete("cards", [{"role": "user", "content": CARDS_PROMPT.format(topic=topic, grade=grade, fragment=frag["text"])}], 0.4)
        data = _json_from(text)
        if isinstance(data, list) and data and all("q" in c and "a" in c for c in data):
            return [dict(c, source=frag["source"]) for c in data[:4]], "gigachat"
    cards = []
    for fr in frags or []:
        for q, a in fr["qa"]:
            cards.append({"q": q, "a": a, "hint": fr["errors"][0], "profession": "", "source": fr["source"]})
        quiz = fr["quiz"]
        cards.append({"q": quiz["q"], "a": quiz["options"][quiz["correct"]] + ". " + quiz["explanation"],
                      "hint": "Подумай, какое правило тут работает", "profession": "", "source": fr["source"]})
    return cards[:4], "demo"


# ---------------- Урок для учителя ----------------
def make_lesson(settings: dict, frags: list, chunks: list):
    topic = settings.get("topic") or "Как работает ИИ"
    grade = int(settings.get("grade") or 7)
    timing = settings.get("timing") or [10, 25, 10]
    difficulty = settings.get("difficulty") or "средний"
    attempts = int(settings.get("attempts") or 2)
    context = "\n".join([f"[Учебник: {f['source']}] {f['text']} Типичные ошибки: {'; '.join(f['errors'])}" for f in frags]
                        + [f"[Материал учителя: {c['filename']}] {c['text'][:900]}" for c in chunks])
    text, model = complete("lesson", [{"role": "user", "content": LESSON_PROMPT.format(
        grade=grade, topic=topic, difficulty=difficulty, timing=timing, attempts=attempts, context=context)}], 0.4, 1800)
    data = _json_from(text)
    if isinstance(data, dict) and data.get("blocks") and data.get("quiz"):
        data["model"] = model
        data["mode"] = "gigachat"
        return data
    return _demo_lesson(topic, grade, timing, difficulty, frags, chunks)


def _demo_lesson(topic, grade, timing, difficulty, frags, chunks):
    facts = []
    for c in chunks:
        facts += sentences(c["text"], 4)
    for f in frags:
        facts += sentences(f["text"], 3)
    facts = facts or ["Разберём тему на примерах из жизни."]
    first = frags[0] if frags else None
    blocks = [
        {"name": "Разогрев: как работает ИИ", "minutes": timing[0],
         "steps": ["Учитель показывает на коте-наставнике, чем подсказка отличается от готового ответа",
                   facts[0], "Класс отвечает: где ИИ может ошибиться и как это проверить по учебнику"]},
        {"name": f"Практика с котом: {topic}", "minutes": timing[1],
         "steps": ["Каждый задаёт коту свой вопрос по теме и получает наводящий вопрос"]
                  + facts[1:3] + ["Ученики проходят флип-карточки и отмечают трудные"]},
        {"name": "Шаг недели", "minutes": timing[2],
         "steps": ["Обсуждаем, где ИИ ошибся и почему", "Каждый выбирает мероприятие недели в афише",
                   "Родители получают ссылку на отчёт о росте"]},
    ]
    cards, quiz = [], []
    for f in frags:
        for q, a in f["qa"]:
            cards.append({"q": q, "a": a, "hint": f["errors"][0]})
        qz = f["quiz"]
        quiz.append({"q": qz["q"], "options": qz["options"], "correct": qz["correct"],
                     "explanation": qz["explanation"], "typical_error": f["errors"][0]})
    for s in facts[3:]:
        if len(cards) >= 4:
            break
        cards.append({"q": "Объясни своими словами: " + s[:90].rstrip(".,") + "…", "a": s, "hint": "Найди это в материале урока"})
    if difficulty == "продвинутый":
        quiz = quiz[::-1]
    return {"title": f"{topic}: урок с ИИ-наставником", "goal": f"Ученики {grade} класса понимают тему «{topic}» и умеют проверять ответы ИИ",
            "blocks": blocks, "cards": cards[:4], "quiz": quiz[:5], "model": "demo", "mode": "demo",
            "source": first["source"] if first else ""}


def parent_questions(profile: dict, prof_title: str, event_title: str):
    qs = []
    if event_title:
        qs.append(f"Что было самым интересным на «{event_title}»?")
    if prof_title:
        qs.append(f"Почему «{prof_title}» попала в твой План А? Что хочешь попробовать первым?")
    qs.append("Какая карточка на этой неделе была самой трудной и как ты её разобрал(а)?")
    qs.append("О чём ты спрашивал(а) кота-наставника, и что получилось решить самому?")
    return qs[:3]
