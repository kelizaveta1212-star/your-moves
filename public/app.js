'use strict';
/* «Твой ход» — фронтенд без сборки: ученик, родитель, учитель, ссылка для класса. */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  cards: '<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 7v10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  down: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16"/>', up: '<path d="M12 21V9m0 0-4 4m4-4 4 4M4 3h16"/>',
  play: '<path d="M6 4l14 8-14 8z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
  spark: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>', expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>', arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>', back: '<path d="M19 12H5m6 6-6-6 6-6"/>',
  route: '<path d="M5 19v-7a4 4 0 0 1 4-4h9m-4-4 4 4-4 4"/>', shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  school: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>', heartp: '<path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
};
const icon = (n, cls = '') => `<svg class="${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n] || ''}</svg>`;
const CAT = (cls = 'cat') => `<svg class="${cls}" viewBox="0 0 120 120" aria-label="Кот-наставник"><circle cx="60" cy="60" r="58" fill="#E7F6EC"/><path d="M27 48 32 12l25 22z" fill="#F0A55B"/><path d="M93 48 88 12 63 34z" fill="#F0A55B"/><path d="M33 40 35 22l12 11z" fill="#F7C9C0"/><path d="M87 40 85 22 73 33z" fill="#F7C9C0"/><ellipse cx="60" cy="64" rx="38" ry="34" fill="#F0A55B"/><path d="M47 37q13-7 26 0M51 44q9-4 18 0" stroke="#D9822B" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="60" cy="79" rx="20" ry="13" fill="#FFF3E3"/><ellipse cx="45" cy="61" rx="6" ry="8" fill="#10201A"/><ellipse cx="75" cy="61" rx="6" ry="8" fill="#10201A"/><circle cx="47" cy="58" r="2.3" fill="#fff"/><circle cx="77" cy="58" r="2.3" fill="#fff"/><path d="M56 72h8l-4 4.5z" fill="#E07A7A"/><path d="M60 76.5q-4 6-9 3M60 76.5q4 6 9 3" stroke="#10201A" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M29 72 13 69M29 78l-14 3M91 72l16-3M91 78l14 3" stroke="#10201A" stroke-width="1.6" stroke-linecap="round"/><path d="M31 93q29 13 58 0l-3 11q-26 9-52 0z" fill="#21A038"/><circle cx="60" cy="101" r="4" fill="#FFD24D"/></svg>`;
const LOGO = `<i>${icon('route')}</i>`;
const POWER_TXT = { logic: 'находишь закономерности и строишь решения', creative: 'придумываешь и делаешь красиво', communication: 'объясняешь и убеждаешь', research: 'задаёшь вопросы и проверяешь гипотезы', tech: 'разбираешься, как всё устроено', care: 'помогаешь и чувствуешь других', leadership: 'ведёшь команду за собой', digital: 'уверенно чувствуешь себя в цифре' };

const S = { meta: null };
const root = document.getElementById('root');

async function api(path, { method = 'GET', body, form } = {}) {
  const opt = { method, headers: {} };
  if (form) opt.body = form;
  else if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
  const r = await fetch(path, opt);
  const data = r.headers.get('content-type')?.includes('json') ? await r.json() : null;
  if (!r.ok) { const msg = data?.detail ? (typeof data.detail === 'string' ? data.detail : 'Проверьте данные') : 'Ошибка сервера'; toast(msg); throw new Error(msg); }
  return data;
}
function toast(text, cls = '') { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = text; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
function copy(text, msg = 'Ссылка скопирована') { navigator.clipboard?.writeText(text).then(() => toast(msg), () => toast(text)); }
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const fmtTime = t => new Date(t * 1000).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const modeBadge = () => `<span class="badge-mode">${S.meta?.llm === 'gigachat' ? 'GigaChat' : 'демо-режим без ключа ИИ'}</span>`;

/* ---------------- маршруты ---------------- */
function go(path) { history.pushState({}, '', path); route(); }
window.addEventListener('popstate', route);
const ACT = {};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); return go(g.dataset.go); }
  const a = e.target.closest('[data-act]'); if (a && ACT[a.dataset.act]) { ACT[a.dataset.act](a, e); }
});
async function route() {
  if (!S.meta) S.meta = await api('/api/meta').catch(() => ({ llm: 'demo', limit: 30 }));
  const p = location.pathname.split('/').filter(Boolean);
  window.scrollTo(0, 0);
  if (p[0] === 's' && p[1]) return childApp(p[1], p[2] || 'home');
  if (p[0] === 'p' && p[1]) return parentView(p[1]);
  if (p[0] === 't' && p[1]) return teacherApp(p[1], p[2], p[3]);
  if (p[0] === 'l' && p[1]) return playView(p[1]);
  return landing();
}

function shell(nav, active, base, inner, foot = '') {
  const items = nav.map(([id, t, ic]) => `<button class="nav ${id === active ? 'on' : ''}" data-go="${base}/${id}">${icon(ic)}${t}</button>`).join('');
  root.innerHTML = `<div class="app"><aside class="side"><a class="logo" href="/" data-go="/">${LOGO}<span>Твой ход</span></a>${items}<div class="foot">${foot}</div></aside><main class="main fade">${inner}</main><nav class="tabbar">${items}</nav></div>`;
}

/* ---------------- лендинг ---------------- */
function landing() {
  const kid = store.get('th_child'), tch = store.get('th_teacher');
  root.innerHTML = `<div class="land fade"><div>
    <div class="row" style="margin-bottom:22px"><a class="logo" style="padding:0">${LOGO}<span>Твой ход</span></a><span class="chip g">прототип · ИИ для образования</span></div>
    <h1>Ребёнок находит себя с&nbsp;<span class="green">ИИ-наставником</span></h1>
    <p class="mute" style="font-size:19px;margin-top:16px;max-width:560px">Кот-наставник говорит на языке ребёнка и не решает за него. Мама видит рост, а не переписку. Учитель за 5 минут готовит урок ИИ из своих материалов.</p>
    <div class="roles">
      <button class="role" data-act="kidStart"><span class="ic">${icon('spark')}</span><b>Я ученик</b><span class="mute small">опрос, кот, карточки, профессии, афиша</span></button>
      <button class="role" data-act="parentStart"><span class="ic">${icon('eye')}</span><b>Я родитель</b><span class="mute small">рост и 3 вопроса для разговора</span></button>
      <button class="role" data-act="teacherStart"><span class="ic">${icon('school')}</span><b>Я учитель</b><span class="mute small">урок ИИ из файлов TXT, PDF, DOCX, PPTX</span></button>
    </div>
    <div id="start" style="margin-top:18px"></div>
    ${kid || tch ? `<div class="row wrap" style="margin-top:18px"><span class="mute small">Продолжить:</span>${kid ? `<button class="chip g" data-go="/s/${kid.sid}">ученик ${esc(kid.name || '')}</button>` : ''}${tch ? `<button class="chip t" data-go="/t/${tch.sid}">кабинет учителя</button>` : ''}</div>` : ''}
    <p class="mute small" style="margin-top:28px">Прототип для хакатона «ИИ для образования» · ответы ИИ: ${S.meta?.llm === 'gigachat' ? 'GigaChat' : 'демо-режим'} · данные изолированы по session ID</p>
  </div><img class="hero" src="/img/pair.webp" alt="Ника и мама — герои «Твоего хода»"></div>`;
}
ACT.kidStart = () => {
  S.grade = S.grade || 7;
  $('#start').innerHTML = `<div class="card fade"><div class="lab">Давай знакомиться</div><div class="row wrap" style="margin-top:10px"><input class="in" id="kname" placeholder="Как тебя зовут?" maxlength="20" style="max-width:260px" value="Ника"><div class="gchips" id="grades">${[5, 6, 7, 8, 9, 10, 11].map(g => `<button data-act="grade" data-g="${g}" class="${g === S.grade ? 'on' : ''}">${g}</button>`).join('')}</div><button class="btn" data-act="kidCreate">Начать ${icon('arrow')}</button></div><p class="mute small" style="margin-top:10px">Имя видишь только ты и мама. В ИИ оно не уходит.</p></div>`;
};
ACT.grade = b => { S.grade = +b.dataset.g; document.querySelectorAll('#grades button').forEach(x => x.classList.toggle('on', x === b)); };
ACT.kidCreate = async () => {
  const s = await api('/api/session', { method: 'POST', body: { role: 'child', name: $('#kname').value, grade: S.grade } });
  store.set('th_child', { sid: s.session_id, token: s.parent_token, name: s.name });
  go(`/s/${s.session_id}/survey`);
};
ACT.parentStart = () => {
  const kid = store.get('th_child');
  $('#start').innerHTML = kid ? `<div class="card fade row wrap between"><span>Ссылку присылает ребёнок из профиля. На этом устройстве есть ссылка ученика ${esc(kid.name)}.</span><button class="btn" data-go="/p/${kid.token}">Открыть отчёт ${icon('eye')}</button></div>`
    : `<div class="card fade">Родитель открывает персональную ссылку только для просмотра: её присылает ребёнок из профиля. Для демо сначала пройдите путь ученика.</div>`;
};
ACT.teacherStart = async () => {
  const t = store.get('th_teacher');
  if (t) return go(`/t/${t.sid}`);
  const s = await api('/api/session', { method: 'POST', body: { role: 'teacher', name: 'Учитель', grade: 7 } });
  store.set('th_teacher', { sid: s.session_id });
  go(`/t/${s.session_id}`);
};

/* ---------------- ученик ---------------- */
const KID_NAV = [['home', 'Главная', 'home'], ['mentor', 'Кот-наставник', 'chat'], ['cards', 'Карточки', 'cards'], ['professions', 'Профессии', 'brief'], ['afisha', 'Афиша', 'ticket'], ['profile', 'Профиль', 'user']];
async function childApp(sid, view) {
  S.sid = sid;
  const s = await api(`/api/session/${sid}`).catch(() => null);
  if (!s || s.role !== 'child') { root.innerHTML = `<div class="land"><div class="card">Сессия не найдена. <a href="/" data-go="/">На главную</a></div></div>`; return; }
  S.kid = s; S.p = s.profile;
  store.set('th_child', { sid, token: s.parent_token, name: s.name });
  if (view === 'survey') return surveyView();
  if (view === 'powers') return powersView();
  if (!S.p.top.length) return go(`/s/${sid}/survey`);
  const views = { home: homeView, mentor: mentorView, cards: cardsView, professions: profView, afisha: afishaView, profile: profileView };
  return (views[view] || homeView)();
}
function kidFoot() { const p = S.p, l = p.level; const pct = l.next ? Math.round(100 * (p.xp - l.from) / (l.next - l.from)) : 100; return `<div class="row between"><b>${esc(l.name)}</b><span class="mute">${p.xp} XP</span></div><div class="bar" style="margin-top:8px"><i style="width:${pct}%"></i></div><div class="mute" style="margin-top:6px">${l.next ? `до следующего уровня ${l.next - p.xp} XP` : 'максимальный уровень'}</div>`; }
const kidShell = (active, inner) => shell(KID_NAV, active, `/s/${S.sid}`, inner, kidFoot());
async function refreshProfile() { S.p = await api(`/api/profile/${S.sid}`); return S.p; }
function xpToast(before, after) { if (after > before) toast(`+${after - before} XP`, 'xp'); }

/* свайп-колода: используется в опросе и в афише */
function deck(el, onDecide) {
  let x0 = 0, dx = 0, drag = false;
  const top = el.querySelector('.sw:not(.back)'); if (!top) return;
  const yes = top.querySelector('.stamp.yes'), no = top.querySelector('.stamp.no');
  top.addEventListener('pointerdown', e => { drag = true; x0 = e.clientX; top.setPointerCapture(e.pointerId); top.style.transition = 'none'; });
  top.addEventListener('pointermove', e => { if (!drag) return; dx = e.clientX - x0; top.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; if (yes) yes.style.opacity = Math.max(0, dx / 120); if (no) no.style.opacity = Math.max(0, -dx / 120); });
  const end = () => { if (!drag) return; drag = false; top.style.transition = ''; if (Math.abs(dx) > 110) fling(top, dx > 0, onDecide); else { top.style.transform = ''; if (yes) yes.style.opacity = 0; if (no) no.style.opacity = 0; } dx = 0; };
  top.addEventListener('pointerup', end); top.addEventListener('pointercancel', end);
}
function fling(card, yes, cb) { card.style.transform = `translateX(${yes ? 640 : -640}px) rotate(${yes ? 24 : -24}deg)`; card.style.opacity = 0; setTimeout(() => cb(yes), 260); }
function decideTop(yes, cb) { const top = document.querySelector('.stack .sw:not(.back)'); if (top) fling(top, yes, cb); }
document.addEventListener('keydown', e => { if (!document.querySelector('.stack')) return; if (e.key === 'ArrowRight') $('[data-act$="Yes"]')?.click(); if (e.key === 'ArrowLeft') $('[data-act$="No"]')?.click(); });

async function surveyView() {
  S.cards14 = S.cards14 || await api('/api/survey');
  S.ans = {}; S.si = 0; renderSurvey();
}
function renderSurvey() {
  const c = S.cards14[S.si], n = S.cards14[S.si + 1];
  const card = (x, back) => `<div class="sw ${back ? 'back' : ''}"><span class="chip g tag">${S.si + (back ? 2 : 1)} из ${S.cards14.length}</span><span class="stamp yes">ЭТО Я</span><span class="stamp no">МИМО</span><div class="emo">${x.icon}</div><h3>${esc(x.text)}</h3></div>`;
  root.innerHTML = `<div class="main fade" style="margin:0 auto;max-width:720px"><div class="row between"><a class="logo" style="padding:0">${LOGO}<span>Твой ход</span></a><span class="mute small">свайп вправо: «это я», влево: «мимо»</span></div>
    <div style="text-align:center;margin:26px 0 10px"><h2>Какие у тебя суперсилы?</h2><p class="mute" style="margin-top:6px">${esc(S.kid.name)}, отвечай честно: здесь нет правильных ответов</p></div>
    <div class="bar" style="max-width:420px;margin:0 auto 16px"><i style="width:${Math.round(100 * S.si / S.cards14.length)}%"></i></div>
    <div class="swipe-wrap"><div class="stack">${n ? card(n, true) : ''}${card(c)}</div>
    <div class="swbtns"><button class="round no" data-act="svNo" aria-label="Мимо">${icon('x')}</button><button class="round yes" data-act="svYes" aria-label="Это я">${icon('heart')}</button></div></div></div>`;
  deck($('.stack'), surveyAnswer);
}
ACT.svYes = () => decideTop(true, surveyAnswer);
ACT.svNo = () => decideTop(false, surveyAnswer);
async function surveyAnswer(yes) {
  S.ans[S.cards14[S.si].id] = yes; S.si++;
  if (S.si < S.cards14.length) return renderSurvey();
  S.p = await api(`/api/survey/${S.sid}`, { method: 'POST', body: { answers: S.ans } });
  toast('+30 XP за опрос', 'xp');
  go(`/s/${S.sid}/powers`);
}
function powersView() {
  const top = S.p.top;
  root.innerHTML = `<div class="main fade" style="margin:0 auto;max-width:980px"><a class="logo" style="padding:0">${LOGO}<span>Твой ход</span></a>
    <div class="row" style="margin:34px 0 26px;align-items:flex-end">${CAT('cat lg')}<div class="say" style="font-size:20px">${esc(S.kid.name)}, вот твои суперсилы! Дальше я помогу найти, где они пригодятся.</div></div>
    <div class="grid g3">${top.map((t, i) => `<div class="card ${i ? '' : 'soft'}"><div class="lab">суперсила ${i + 1}</div><div class="big" style="margin:12px 0 6px">${t.score}%</div><h3>${esc(t.title)}</h3><p class="mute" style="margin-top:6px">ты ${POWER_TXT[t.id]}</p></div>`).join('')}</div>
    <div class="row wrap" style="margin-top:26px"><button class="btn" data-go="/s/${S.sid}/mentor">Познакомиться с котом-наставником ${icon('arrow')}</button><button class="btn ghost" data-go="/s/${S.sid}/home">На главную</button><span class="chip g">+30 XP · уровень «${esc(S.p.level.name)}»</span></div></div>`;
}

function homeView() {
  const p = S.p, done = { chat: p.chats > 0, cards: p.cards_known > 0, event: p.saved.length + p.went.length > 0, plan: !!p.plan };
  const tasks = [['chat', 'Спроси кота о теме, которая непонятна', 'mentor'], ['cards', 'Пройди флип-карточки и отметь, что знаешь', 'cards'], ['event', 'Выбери мероприятие недели в афише', 'afisha'], ['plan', 'Собери План А и План Б', 'professions']];
  const lv = S.meta.levels || [[0, 'Искатель'], [100, 'Практик'], [250, 'Новатор'], [500, 'Резидент']];
  kidShell('home', `<div class="head"><div><h1>Привет, ${esc(S.kid.name)}!</h1><p class="mute">Каждую неделю: один шаг в учёбе и один шаг в деле</p></div>${modeBadge()}</div>
  <div class="grid g2"><div class="card"><div class="row between"><div class="lab">Шаг недели</div><span class="chip g">${Object.values(done).filter(Boolean).length} из 4</span></div>
    ${tasks.map(([k, t, v]) => `<div class="task"><span class="tick ${done[k] ? 'on' : ''}">${done[k] ? icon('check') : ''}</span><span class="grow">${t}</span><button class="btn sm ghost" data-go="/s/${S.sid}/${v}">${done[k] ? 'ещё' : 'начать'}</button></div>`).join('')}</div>
  <div class="col"><div class="card dark"><div class="row between"><div><div class="lab" style="color:#9FB3A8">уровень</div><h2 style="margin-top:6px">${esc(p.level.name)}</h2></div><div class="big">${p.xp}<span style="font-size:18px"> XP</span></div></div>
    <div class="lvl" style="margin-top:16px">${lv.map(([x, n]) => `<span class="${n === p.level.name ? 'on' : p.xp >= x ? 'done' : ''}">${n}</span>`).join('')}</div><p class="small" style="color:#9FB3A8;margin-top:10px">На «Новаторе» открываются закрытые практики, на «Резиденте» — наставничество</p></div>
    <div class="card row"><img src="/img/nika_ok.webp" alt="" style="height:120px"><div class="col"><div class="lab">суперсилы</div><div class="row wrap">${p.top.map(t => `<span class="chip g">${esc(t.title)} ${t.score}%</span>`).join('')}</div><p class="mute small">${p.plan ? `План А: <b>${esc(p.plan.a.title)}</b>` : 'План А ещё не выбран'}</p></div></div></div></div>`);
}

/* наставник */
const PROMPTS = ['Зачем мне биология, если я хочу в IT?', 'Объясни логику И / ИЛИ на примере игры', 'Почему ИИ может уверенно ошибаться?', 'Как посчитать скидку 10%?', 'Почему в чашке Петри ничего не выросло?'];
function mentorView() {
  S.msgs = S.msgs || [{ me: false, text: `Привет, ${S.kid.name}! Я кот Ход. Готовых ответов не даю, зато помогу дойти до решения самому и покажу, где тема пригодится в профессии. Что сейчас проходите?` }];
  kidShell('mentor', `<div class="head"><div class="row">${CAT()}<div><h2>Кот-наставник</h2><p class="mute">отвечает по учебникам ФГОС, подсказывает, а не решает</p></div></div><div class="row">${modeBadge()}<span class="chip" id="quota">ИИ сегодня: ${S.p.usage?.used ?? 0} из ${S.p.usage?.limit ?? S.meta.limit}</span></div></div>
  <div class="card"><div class="chat" id="chat">${S.msgs.map(msgHtml).join('')}</div>
  <div class="row wrap" style="margin-top:10px">${PROMPTS.map(t => `<button class="chip" data-act="prompt">${esc(t)}</button>`).join('')}</div>
  <form class="composer" id="cf"><input class="in" id="ci" placeholder="Спроси про тему из школы…" maxlength="600" autocomplete="off"><button class="btn">${icon('send')}</button></form></div>`);
  $('#cf').onsubmit = e => { e.preventDefault(); sendMsg($('#ci').value); };
  scrollChat();
}
function msgHtml(m) {
  if (m.me) return `<div class="msg me"><div class="bub">${esc(m.text)}</div></div>`;
  const meta = m.source ? `<div class="meta"><span class="chip t">${icon('book')}${esc(m.source)}</span>${m.profession ? `<span class="chip g">профессия: ${esc(m.profession)}</span>` : ''}<button class="chip a" data-act="mkcards" data-topic="${esc(m.topic)}">карточки по теме</button></div>` : '';
  return `<div class="msg">${CAT()}<div><div class="bub">${m.typing ? '<span class="typing"><i></i><i></i><i></i></span>' : esc(m.text)}</div>${meta}</div></div>`;
}
const scrollChat = () => { const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight; };
ACT.prompt = b => sendMsg(b.textContent);
async function sendMsg(text) {
  text = (text || '').trim(); if (!text) return;
  S.msgs.push({ me: true, text }); const typing = { typing: true }; S.msgs.push(typing);
  $('#chat').innerHTML = S.msgs.map(msgHtml).join(''); $('#ci').value = ''; scrollChat();
  const before = S.p.xp;
  try {
    const r = await api(`/api/chat/${S.sid}`, { method: 'POST', body: { message: text } });
    S.msgs.splice(S.msgs.indexOf(typing), 1, { text: r.reply, source: r.source, topic: r.topic || text, profession: r.profession?.title });
    S.p.xp = r.xp; S.p.chats++; S.p.usage = r.usage; xpToast(before, r.xp);
    $('#quota').textContent = `ИИ сегодня: ${r.usage.used} из ${r.usage.limit}`;
  } catch { S.msgs.splice(S.msgs.indexOf(typing), 1); }
  $('#chat').innerHTML = S.msgs.map(msgHtml).join(''); scrollChat();
}
ACT.mkcards = async b => { S.cardTopic = b.dataset.topic; go(`/s/${S.sid}/cards`); };

/* карточки */
async function cardsView() {
  const list = await api(`/api/cards/${S.sid}`);
  kidShell('cards', `<div class="head"><div><h2>Флип-карточки</h2><p class="mute">Нажми на карточку, чтобы перевернуть. Знаешь ответ: +5 XP</p></div>
  <form class="row" id="cardf" style="min-width:min(460px,100%)"><input class="in" id="topic" placeholder="Тема, например «проценты»" value="${esc(S.cardTopic || '')}"><button class="btn">${icon('spark')}Сделать</button></form></div>
  <div class="grid g3" id="cgrid">${list.length ? list.map(cardHtml).join('') : `<div class="card soft">Пока карточек нет. Впиши тему или спроси кота и нажми «карточки по теме».</div>`}</div>`);
  $('#cardf').onsubmit = async e => { e.preventDefault(); const t = $('#topic').value.trim(); if (t.length < 2) return toast('Впиши тему'); $('#cardf button').disabled = true; await api(`/api/cards/${S.sid}`, { method: 'POST', body: { topic: t } }); S.cardTopic = ''; cardsView(); };
  if (S.cardTopic && !list.some(c => c.topic === S.cardTopic)) { $('#cardf').requestSubmit(); }
}
const cardHtml = c => `<div class="flip" data-act="flip"><div class="in3"><div class="face"><span class="chip t" style="align-self:flex-start">${esc(c.topic || 'тема')}</span><p>${esc(c.q)}</p><span class="mute small" style="margin-top:auto">нажми, чтобы увидеть ответ</span></div>
  <div class="face back"><p>${esc(c.a)}</p>${c.hint ? `<span class="small mute">Подсказка: ${esc(c.hint)}</span>` : ''}<span class="small mute">${esc(c.source || '')}</span><div class="row" style="margin-top:auto"><button class="btn sm" data-act="known" data-id="${c.id}">${icon('check')}Знаю</button><button class="btn sm ghost" data-act="again" data-id="${c.id}">Повторить</button></div></div></div></div>`;
ACT.flip = (el, e) => { if (e.target.closest('button')) return; el.classList.toggle('on'); };
ACT.known = async b => { const before = S.p.xp; const r = await api(`/api/cards/${S.sid}/${b.dataset.id}/review`, { method: 'POST', body: { known: true } }); S.p.xp = r.xp; xpToast(before, r.xp); b.closest('.flip').style.opacity = .55; };
ACT.again = async b => { await api(`/api/cards/${S.sid}/${b.dataset.id}/review`, { method: 'POST', body: { known: false } }); b.closest('.flip').classList.remove('on'); toast('Вернёмся к ней позже'); };

/* профессии и план */
async function profView() {
  S.profs = await api(`/api/professions/${S.sid}`);
  S.plan = S.p.plan ? { a: S.p.plan.a, b: S.p.plan.b } : { a: null, b: null };
  S.psel = S.psel && S.profs.some(p => p.id === S.psel) ? S.psel : S.profs[0].id;
  renderProf();
}
function renderProf() {
  const pr = S.profs.find(p => p.id === S.psel);
  const planBox = (k, title) => { const x = S.plan[k]; return `<div class="plan ${k}"><div class="row between"><div class="lab">${title}</div>${x ? `<button class="xbtn" data-act="planClear" data-k="${k}">${icon('x')}</button>` : ''}</div>${x ? `<h3 style="margin-top:6px" contenteditable data-plan="${k}.title">${esc(x.title)}</h3><ol class="steps">${x.steps.map((s, i) => `<li contenteditable data-plan="${k}.steps.${i}">${esc(s)}</li>`).join('')}</ol><button class="chip" data-act="planStep" data-k="${k}">${icon('plus')} шаг</button>` : '<p class="mute small" style="margin-top:8px">Выбери профессию и нажми «В план»</p>'}</div>`; };
  kidShell('professions', `<div class="head"><div><h2>Профессии под твои суперсилы</h2><p class="mute">Подбор по опросу и разговорам с котом. Цифры рынка — демо-данные прототипа</p></div></div>
  <div class="grid g3">${S.profs.map(p => `<div class="card prof ${p.id === S.psel ? 'on' : ''}" data-act="psel" data-id="${p.id}"><div class="row between"><h3>${esc(p.title)}</h3><span class="match">${p.match}%</span></div><p class="mute small" style="margin-top:6px">${p.powers.map(x => S.meta.powers?.[x] || x).join(' · ')}</p></div>`).join('')}</div>
  <div class="grid g2" style="margin-top:18px;grid-template-columns:1.3fr 1fr"><div class="card col"><div class="row between"><h2>${esc(pr.title)}</h2><div class="row"><button class="btn sm" data-act="toPlan" data-k="a">В План А</button><button class="btn sm ghost" data-act="toPlan" data-k="b">В План Б</button></div></div>
    <div class="kv"><div><span class="mute small">доход</span><b>${esc(pr.salary)}</b></div><div><span class="mute small">вакансий</span><b>${esc(pr.vacancies)}</b></div><div><span class="mute small">спрос</span><b>${esc(pr.growth)}</b></div><div><span class="mute small">ИИ</span><b>${esc(pr.ai)}</b></div></div>
    <div class="lab" style="margin-top:6px">как проходит день</div><ul class="steps">${pr.day.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
    <div class="lab">миф или правда</div><div class="myth"><div style="background:#FCEDEA"><span class="small bold" style="color:var(--red)">МИФ</span><p>${esc(pr.myth)}</p></div><div style="background:var(--g3)"><span class="small bold green">ПРАВДА</span><p>${esc(pr.truth)}</p></div></div>
    <div class="lab">шаги на год</div><div class="row wrap">${pr.subjects.map(s => `<span class="chip t">${esc(s)}</span>`).join('')}${pr.steps.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div></div>
  <div class="card col"><div class="row between"><h3>Мой путь</h3><button class="btn sm" data-act="planSave">${icon('check')}Сохранить</button></div>${planBox('a', 'План А')}${planBox('b', 'План Б')}<div id="pv" class="small mute"></div></div></div>`);
  api(`/api/plan/${S.sid}/versions`).then(v => { const el = $('#pv'); if (el) el.innerHTML = v.length ? `${icon('hist', 'x')}<b>История:</b> ` + v.slice(0, 4).map(x => `версия ${x.version} · ${fmtTime(x.created)}`).join(' · ') : 'Изменения плана сохраняются по версиям'; });
}
ACT.psel = el => { S.psel = el.dataset.id; renderProf(); };
ACT.toPlan = b => { const pr = S.profs.find(p => p.id === S.psel); S.plan[b.dataset.k] = { id: pr.id, title: pr.title, steps: [...pr.steps] }; renderProf(); };
ACT.planClear = b => { S.plan[b.dataset.k] = null; renderProf(); };
ACT.planStep = b => { readPlan(); S.plan[b.dataset.k].steps.push('новый шаг'); renderProf(); };
function readPlan() { document.querySelectorAll('[data-plan]').forEach(el => { const [k, f, i] = el.dataset.plan.split('.'); if (!S.plan[k]) return; if (f === 'title') S.plan[k].title = el.textContent.trim(); else S.plan[k].steps[+i] = el.textContent.trim(); }); for (const k of ['a', 'b']) if (S.plan[k]) S.plan[k].steps = S.plan[k].steps.filter(Boolean); }
ACT.planSave = async () => { readPlan(); if (!S.plan.a) return toast('Сначала выбери План А'); const before = S.p.xp; const r = await api(`/api/plan/${S.sid}`, { method: 'PUT', body: { a: S.plan.a, b: S.plan.b || { title: '', steps: [] } } }); await refreshProfile(); xpToast(before, S.p.xp); toast(`План сохранён: версия ${r.version}`); renderProf(); };

/* афиша */
async function afishaView() {
  S.ev = await api(`/api/events/${S.sid}`);
  const f = S.ev.feed, card = (e, back) => `<div class="sw ${back ? 'back' : ''}"><span class="chip ${e.format === 'Онлайн' ? 't' : 'a'} tag">${e.format}</span><span class="chip g xp">+${e.xp} XP</span><span class="stamp yes">ХОЧУ</span><span class="stamp no">МИМО</span><div class="emo">${e.icon}</div><h3>${esc(e.title)}</h3><p class="mute" style="margin-top:10px">${esc(e.kind)} · ${esc(e.when)}</p></div>`;
  kidShell('afisha', `<div class="head"><div><h2>Афиша: попробуй себя в деле</h2><p class="mute">Свайп вправо — в «Моё пространство». Сходил — получаешь XP и растёшь в навыках</p></div></div>
  <div class="grid g2"><div>${f.length ? `<div class="swipe-wrap"><div class="stack">${f[1] ? card(f[1], true) : ''}${card(f[0])}</div><div class="swbtns"><button class="round no" data-act="evNo">${icon('x')}</button><button class="round yes" data-act="evYes">${icon('heart')}</button></div></div>` : '<div class="card soft">Ты посмотрел все мероприятия недели. Новые появятся в понедельник.</div>'}</div>
  <div class="col"><div class="card"><div class="row between"><h3>Моё пространство</h3><span class="chip g">${S.ev.saved.length}</span></div>${S.ev.saved.length ? S.ev.saved.map(e => `<div class="task"><span style="font-size:26px">${e.icon}</span><div class="grow"><b>${esc(e.title)}</b><div class="mute small">${e.format} · ${esc(e.when)}</div></div><button class="btn sm" data-act="evWent" data-id="${e.id}">Я сходил(а) +${e.xp}</button></div>`).join('') : '<p class="mute small" style="margin-top:8px">Свайпни понравившееся вправо</p>'}</div>
  <div class="card"><h3>Уже попробовал(а)</h3>${S.ev.went.length ? S.ev.went.map(e => `<div class="task"><span class="tick on">${icon('check')}</span><span class="grow">${esc(e.title)}</span><span class="chip g">+${e.xp}</span></div>`).join('') : '<p class="mute small" style="margin-top:8px">Здесь появятся пройденные мероприятия: их видит мама в отчёте</p>'}</div></div></div>`);
  deck($('.stack'), evDecide);
}
async function evDecide(yes) { const e = S.ev.feed[0]; const before = S.p.xp; const r = await api(`/api/events/${S.sid}/${e.id}`, { method: 'POST', body: { action: yes ? 'want' : 'skip' } }); S.p.xp = r.xp; if (yes) toast('Добавлено в «Моё пространство» · +5 XP', 'xp'); afishaView(); }
ACT.evYes = () => decideTop(true, evDecide);
ACT.evNo = () => decideTop(false, evDecide);
ACT.evWent = async b => { const before = S.p.xp; const r = await api(`/api/events/${S.sid}/${b.dataset.id}`, { method: 'POST', body: { action: 'went' } }); S.p.xp = r.xp; xpToast(before, r.xp); afishaView(); };

/* профиль */
async function profileView() {
  const p = await refreshProfile(), link = `${location.origin}/p/${S.kid.parent_token}`, me = `${location.origin}/s/${S.sid}`;
  kidShell('profile', `<div class="head"><div><h2>Профиль</h2><p class="mute">${esc(S.kid.name)}, ${S.kid.grade} класс · ${esc(p.level.name)} · ${p.xp} XP</p></div><a class="btn ghost" href="/api/parent/${S.kid.parent_token}/report.pdf">${icon('down')}PDF-отчёт</a></div>
  <div class="grid g2"><div class="card"><h3>Карта навыков</h3><div class="col" style="margin-top:12px">${p.skills.map(s => `<div><div class="row between small"><b>${esc(s.title)}</b><span class="mute">${s.value}</span></div><div class="bar"><i style="width:${s.value}%"></i></div></div>`).join('')}</div></div>
  <div class="col"><div class="card soft"><div class="row">${icon('eye')}<h3>Ссылка для мамы</h3></div><p class="small" style="margin:8px 0 12px">Только просмотр: мама видит рост, план и мероприятия. Переписка с котом скрыта.</p><div class="row wrap"><button class="btn sm" data-act="copy" data-v="${link}">${icon('link')}Скопировать</button><a class="btn sm ghost" href="/p/${S.kid.parent_token}" data-go="/p/${S.kid.parent_token}">Открыть</a></div></div>
  <div class="card"><h3>Моя персональная ссылка</h3><p class="small mute" style="margin:8px 0 12px">Вход в прогресс по session ID без пароля. Не публикуй её.</p><button class="btn sm ghost" data-act="copy" data-v="${me}">${icon('link')}Скопировать</button></div>
  <div class="card"><h3>Активность</h3><div class="grid g3" style="margin-top:10px"><div><div class="big">${p.chats}</div><span class="small mute">вопросов коту</span></div><div><div class="big">${p.cards_known}</div><span class="small mute">карточек знаю</span></div><div><div class="big">${p.went.length}</div><span class="small mute">мероприятий</span></div></div></div></div></div>`);
}
ACT.copy = b => copy(b.dataset.v);

/* ---------------- родитель ---------------- */
function radar(skills) {
  const n = skills.length, R = 110, c = 140, pt = (i, v) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return [c + Math.cos(a) * R * v / 100, c + Math.sin(a) * R * v / 100]; };
  const grid = [25, 50, 75, 100].map(v => `<polygon points="${skills.map((_, i) => pt(i, v).join(',')).join(' ')}" fill="none" stroke="#E3E6E8"/>`).join('');
  const poly = skills.map((s, i) => pt(i, s.value).join(',')).join(' ');
  const labels = skills.map((s, i) => { const [x, y] = pt(i, 128); return `<text x="${x}" y="${y}" font-size="11" text-anchor="middle" dominant-baseline="middle" fill="#63666E" font-family="Onest">${esc(s.title)}</text>`; }).join('');
  return `<svg viewBox="-40 -16 360 312" style="width:100%;max-width:380px">${grid}<polygon points="${poly}" fill="rgba(33,160,56,.22)" stroke="#21A038" stroke-width="2.5"/>${labels}</svg>`;
}
const ring = v => `<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#E7F6EC" stroke-width="12"/><circle cx="60" cy="60" r="50" fill="none" stroke="#21A038" stroke-width="12" stroke-linecap="round" stroke-dasharray="${3.1416 * v} 314" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" font-size="26" font-weight="800" fill="#10201A" font-family="Onest">${v}%</text></svg>`;
async function parentView(token) {
  const d = await api(`/api/parent/${token}`).catch(() => null);
  if (!d) { root.innerHTML = `<div class="land"><div class="card">Ссылка недействительна</div></div>`; return; }
  root.innerHTML = `<div class="main fade" style="margin:0 auto"><div class="row between wrap" style="margin-bottom:18px"><a class="logo" style="padding:0" data-go="/">${LOGO}<span>Твой ход</span></a><a class="btn" href="/api/parent/${token}/report.pdf">${icon('down')}Скачать PDF-отчёт</a></div>
  <div class="ro">${icon('shield')}<div><b>Только просмотр (Read-Only)</b><div class="small" style="color:#B8C9BF">Вы видите рост и рекомендации. Переписка ребёнка с наставником скрыта, выбор и ответы — за ребёнком.</div></div></div>
  <div class="head" style="margin-top:24px"><div class="row"><img src="/img/mama_ok.webp" alt="" style="height:110px"><div><h1>${esc(d.name)}, ${d.grade} класс</h1><p class="mute">уровень «${esc(d.level.name)}» · ${d.xp} XP · ${d.activity.total} действий в продукте</p></div></div></div>
  <div class="grid g3"><div class="card col" style="align-items:center;text-align:center"><div class="lab">индекс осознанности выбора</div>${ring(d.growth)}<p class="small mute">растёт, когда ребёнок пробует себя: опрос, вопросы коту, карточки, мероприятия, план</p></div>
  <div class="card"><div class="lab">карта навыков</div>${d.skills.length ? radar(d.skills.slice(0, 8)) : '<p class="mute">появится после опроса</p>'}</div>
  <div class="card col"><div class="lab">3 вопроса для разговора</div>${d.questions.map((q, i) => `<div class="task"><span class="tick on">${i + 1}</span><span>${esc(q)}</span></div>`).join('')}</div></div>
  <div class="grid g3" style="margin-top:18px"><div class="card"><div class="lab">суперсилы</div><div class="row wrap" style="margin-top:10px">${d.top.map(t => `<span class="chip g">${esc(t.title)} ${t.score}%</span>`).join('') || '<span class="mute">опрос не пройден</span>'}</div></div>
  <div class="card"><div class="lab">план</div>${d.plan ? `<p style="margin-top:8px">А: <b>${esc(d.plan.a.title)}</b></p><p>Б: <b>${esc(d.plan.b.title || '—')}</b></p><p class="small mute">версия ${d.plan.version}</p>` : '<p class="mute" style="margin-top:8px">ещё не собран</p>'}</div>
  <div class="card"><div class="lab">мероприятия</div>${[...d.went.map(e => `<p style="margin-top:8px">${icon('check', '')}${esc(e.title)}</p>`), ...d.saved.map(e => `<p class="mute" style="margin-top:8px">в планах: ${esc(e.title)}</p>`)].join('') || '<p class="mute" style="margin-top:8px">пока нет</p>'}</div></div>
  <p class="mute small" style="margin-top:22px">Данные прототипа. Ссылка работает только для этого ребёнка и не даёт менять ответы.</p></div>`;
  root.querySelectorAll('.card p svg').forEach(s => { s.style.width = '16px'; s.style.height = '16px'; s.style.verticalAlign = '-3px'; s.style.marginRight = '6px'; s.style.color = '#21A038'; });
}

/* ---------------- учитель ---------------- */
const T_NAV = sid => [['', 'Мои уроки', 'school']];
async function teacherApp(sid, lid, tab) {
  S.tsid = sid;
  const s = await api(`/api/session/${sid}`).catch(() => null);
  if (!s || s.role !== 'teacher') { root.innerHTML = `<div class="land"><div class="card">Сессия не найдена. <a href="/" data-go="/">На главную</a></div></div>`; return; }
  store.set('th_teacher', { sid });
  S.tusage = s.usage;
  if (lid === 'new') return lessonSetup(null);
  if (lid) return lessonEditor(lid, tab || 'scenario');
  const list = await api(`/api/teacher/${sid}/lessons`);
  if (!list.length) return lessonSetup(null);
  tShell(`<div class="head"><div><h2>Мои уроки</h2><p class="mute">Урок ИИ на 45 минут по вашим материалам</p></div><button class="btn" data-go="/t/${sid}/new">${icon('plus')}Новый урок</button></div>
  <div class="grid g3">${list.map(l => `<div class="card col" style="cursor:pointer" data-go="/t/${sid}/${l.id}"><span class="chip t" style="align-self:flex-start">${l.settings.grade} класс · ${esc(l.settings.difficulty)}</span><h3>${esc(l.settings.topic)}</h3><p class="mute small">версия ${l.version} · ${fmtTime(l.updated)}</p></div>`).join('')}</div>`);
}
function tShell(inner) {
  shell([['', 'Мои уроки', 'school'], ['new', 'Новый урок', 'plus']], location.pathname.endsWith('/new') ? 'new' : '', `/t/${S.tsid}`, inner,
    `<div class="row">${CAT()}<div><b>Кот-ассистент</b><div class="mute">ИИ сегодня: ${S.tusage?.used ?? 0} из ${S.tusage?.limit ?? 30}</div></div></div>`);
  root.querySelectorAll('.side .nav').forEach(n => { if (n.dataset.go.endsWith('/')) n.dataset.go = `/t/${S.tsid}`; });
}
function lessonSetup() {
  S.ls = S.ls || { grade: 7, topic: 'Как работает ИИ', difficulty: 'средний', timing: [10, 25, 10], attempts: 2 };
  S.les = null; S.files = [];
  tShell(`<div class="head"><div><h2>Новый урок ИИ</h2><p class="mute">Загрузите свои материалы: кот соберёт сценарий, карточки и викторину. Всё можно править</p></div>${modeBadge()}</div>
  <div class="grid g2" style="grid-template-columns:1.2fr .8fr"><div class="card col">
    <div class="lab">класс</div><div class="gchips" id="lg">${[5, 6, 7, 8, 9, 10, 11].map(g => `<button data-act="lsGrade" data-g="${g}" class="${g === S.ls.grade ? 'on' : ''}">${g}</button>`).join('')}</div>
    <div class="lab">тема урока</div><input class="in" id="ltopic" value="${esc(S.ls.topic)}" maxlength="120">
    <div class="lab">сложность</div><div class="seg" id="ld">${['базовый', 'средний', 'продвинутый'].map(d => `<button data-act="lsDiff" data-d="${d}" class="${d === S.ls.difficulty ? 'on' : ''}">${d}</button>`).join('')}</div>
    <div class="row wrap"><div class="col"><div class="lab">тайминг блоков, мин</div><div class="row">${S.ls.timing.map((t, i) => `<input class="in" type="number" min="5" max="40" value="${t}" data-tim="${i}" style="width:86px">`).join('')}</div></div>
    <div class="col"><div class="lab">попыток в викторине</div><input class="in" type="number" min="1" max="5" id="latt" value="${S.ls.attempts}" style="width:100px"></div></div>
    <div class="lab">материалы учителя</div><label class="drop" id="drop">${icon('up')}<div style="margin-top:8px"><b>Перетащите файлы</b> или нажмите, чтобы выбрать</div><div class="mute small">TXT, PDF, DOCX, PPTX · до 5 МБ · до 5 файлов</div><input type="file" id="fin" multiple accept=".txt,.pdf,.docx,.pptx" hidden></label>
    <div id="flist"></div>
    <button class="btn" data-act="lsGen" id="gen" style="align-self:flex-start">${icon('spark')}Сгенерировать урок</button></div>
  <div class="col"><div class="card soft"><img src="/img/teacher_ok.webp" alt="" style="height:150px;float:right;margin-left:10px"><h3>Как это работает</h3><ol class="steps small"><li>Файлы разбираются на фрагменты и попадают в поиск вместе с базой учебников (${S.meta.library?.fragments ?? 20} фрагментов, ${S.meta.library?.subjects?.length ?? 9} предметов)</li><li>GigaChat собирает урок с учётом класса, сложности и типичных ошибок</li><li>Вы правите текст, сохраняются версии</li><li>Показ на весь экран, ссылка для класса, PDF и DOCX</li></ol></div>
  <div class="card"><div class="row">${icon('shield')}<h3>Безопасность</h3></div><p class="small mute" style="margin-top:8px">Материалы видны только в вашей сессии. В ИИ уходит текст материала без имён. Лимит: ${S.meta.limit} запросов к ИИ в день.</p></div></div></div>`);
  const drop = $('#drop'), fin = $('#fin');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); uploadFiles(e.dataTransfer.files); };
  fin.onchange = () => uploadFiles(fin.files);
}
ACT.lsGrade = b => { S.ls.grade = +b.dataset.g; document.querySelectorAll('#lg button').forEach(x => x.classList.toggle('on', x === b)); };
ACT.lsDiff = b => { S.ls.difficulty = b.dataset.d; document.querySelectorAll('#ld button').forEach(x => x.classList.toggle('on', x === b)); };
function readSetup() { S.ls.topic = $('#ltopic').value.trim() || 'Как работает ИИ'; S.ls.timing = [...document.querySelectorAll('[data-tim]')].map(x => +x.value || 10); S.ls.attempts = +$('#latt').value || 2; }
async function ensureLesson() { if (S.les) return S.les; readSetup(); S.les = await api(`/api/teacher/${S.tsid}/lessons`, { method: 'POST', body: S.ls }); return S.les; }
async function uploadFiles(files) {
  const les = await ensureLesson();
  for (const f of files) {
    const row = document.createElement('div'); row.className = 'file'; row.innerHTML = `<span class="spin" style="border-color:#ccc;border-top-color:var(--g)"></span><span class="grow">${esc(f.name)}</span>`; $('#flist').appendChild(row);
    const fd = new FormData(); fd.append('file', f);
    try { const r = await api(`/api/teacher/${S.tsid}/lessons/${les.id}/materials`, { method: 'POST', form: fd }); row.innerHTML = `<span class="chip g">${r.kind}</span><div class="grow"><b>${esc(r.filename)}</b><div class="mute small">${r.chars.toLocaleString('ru')} символов · ${r.chunks} фрагментов · «${esc(r.preview.slice(0, 90))}…»</div></div>${icon('check')}`; }
    catch (e) { row.innerHTML = `<span class="chip a">ошибка</span><span class="grow">${esc(f.name)}: ${esc(e.message)}</span>`; }
  }
}
ACT.lsGen = async b => {
  b.disabled = true; b.innerHTML = '<span class="spin"></span>Кот собирает урок…';
  try { const les = await ensureLesson(); await api(`/api/teacher/${S.tsid}/lessons/${les.id}/generate`, { method: 'POST' }); go(`/t/${S.tsid}/${les.id}`); }
  catch { b.disabled = false; b.innerHTML = `${icon('spark')}Сгенерировать урок`; }
};

const TTABS = [['scenario', 'Сценарий'], ['cards', 'Карточки'], ['quiz', 'Викторина'], ['versions', 'Версии'], ['stats', 'Статистика']];
async function lessonEditor(lid, tab) {
  if (!S.L || S.L.id !== lid || !S.dirty) { S.L = await api(`/api/teacher/${S.tsid}/lessons/${lid}`); S.dirty = false; }
  S.tab = tab;
  const L = S.L, c = L.content, link = `${location.origin}/l/${L.share}`;
  let body = '';
  if (!c.blocks) body = `<div class="card soft">Урок ещё не сгенерирован. <button class="btn sm" data-act="regen">Сгенерировать</button></div>`;
  else if (tab === 'scenario') body = `<div class="card col"><div class="lab">цель урока</div><p contenteditable data-path="goal" style="font-size:18px">${esc(c.goal)}</p></div>` + c.blocks.map((b, i) => `<div class="card col block" style="margin-top:14px"><div class="row between"><h3 contenteditable data-path="blocks.${i}.name">${esc(b.name)}</h3><div class="row small"><input class="in" type="number" min="1" max="60" value="${b.minutes}" data-path="blocks.${i}.minutes" style="width:80px">мин</div></div><ol class="steps">${b.steps.map((s, j) => `<li><div class="row"><span class="grow" contenteditable data-path="blocks.${i}.steps.${j}">${esc(s)}</span><button class="xbtn" data-act="del" data-path="blocks.${i}.steps.${j}">${icon('x')}</button></div></li>`).join('')}</ol><button class="chip" data-act="add" data-path="blocks.${i}.steps" style="align-self:flex-start">${icon('plus')} шаг</button></div>`).join('');
  else if (tab === 'cards') body = `<div class="grid g2">${c.cards.map((x, i) => `<div class="card col"><div class="row between"><span class="lab">карточка ${i + 1}</span><button class="xbtn" data-act="del" data-path="cards.${i}">${icon('trash')}</button></div><b contenteditable data-path="cards.${i}.q">${esc(x.q)}</b><p contenteditable data-path="cards.${i}.a">${esc(x.a)}</p><p class="small mute" contenteditable data-path="cards.${i}.hint">${esc(x.hint || 'подсказка')}</p></div>`).join('')}</div><button class="btn ghost" data-act="add" data-path="cards" style="margin-top:14px">${icon('plus')}Карточка</button>`;
  else if (tab === 'quiz') body = c.quiz.map((q, i) => `<div class="card col" style="margin-bottom:14px"><div class="row between"><span class="lab">вопрос ${i + 1}</span><button class="xbtn" data-act="del" data-path="quiz.${i}">${icon('trash')}</button></div><b contenteditable data-path="quiz.${i}.q" style="font-size:17px">${esc(q.q)}</b>${q.options.map((o, j) => `<label class="qopt"><input type="radio" name="q${i}" data-path="quiz.${i}.correct" value="${j}" ${j === q.correct ? 'checked' : ''}><span class="grow" contenteditable data-path="quiz.${i}.options.${j}">${esc(o)}</span></label>`).join('')}<p class="small"><b>Пояснение:</b> <span contenteditable data-path="quiz.${i}.explanation">${esc(q.explanation || '')}</span></p>${q.typical_error ? `<p class="small mute"><b>Типичная ошибка:</b> <span contenteditable data-path="quiz.${i}.typical_error">${esc(q.typical_error)}</span></p>` : ''}</div>`).join('') + `<button class="btn ghost" data-act="add" data-path="quiz">${icon('plus')}Вопрос</button>`;
  else if (tab === 'versions') { const v = await api(`/api/teacher/${S.tsid}/lessons/${lid}/versions`); body = `<div class="card">${v.map(x => `<div class="task"><span class="chip ${x.version === L.version ? 'g' : ''}">v${x.version}</span><div class="grow"><b>${esc(x.title)}</b><div class="small mute">${fmtTime(x.created)} · вопросов: ${x.quiz}</div></div>${x.version === L.version ? '<span class="small mute">текущая</span>' : `<button class="btn sm ghost" data-act="restore" data-v="${x.version}">${icon('hist')}Вернуть</button>`}</div>`).join('')}</div>`; }
  else if (tab === 'stats') { const st = await api(`/api/teacher/${S.tsid}/lessons/${lid}/stats`); body = statsHtml(st, lid); }
  tShell(`<div class="head"><div><span class="chip t">${L.settings.grade} класс · ${esc(L.settings.difficulty)} · ${L.settings.timing.join(' + ')} мин · попыток: ${L.settings.attempts}</span><h2 style="margin-top:10px" ${c.title ? `contenteditable data-path="title"` : ''}>${esc(c.title || L.settings.topic)}</h2><p class="mute small" style="margin-top:6px">версия ${L.version} · ${c.mode === 'gigachat' ? 'сгенерировано GigaChat' : 'демо-генерация по учебникам и файлам'} · материалы: ${L.materials.map(m => esc(m.filename)).join(', ') || 'нет'}</p></div>
    <div class="row wrap"><button class="btn" data-act="lsave" id="lsave">${icon('check')}Сохранить</button><button class="btn dark" data-act="play">${icon('expand')}Провести</button><a class="btn ghost sm" href="/api/teacher/${S.tsid}/lessons/${lid}/export.pdf">PDF</a><a class="btn ghost sm" href="/api/teacher/${S.tsid}/lessons/${lid}/export.docx">DOCX</a><button class="btn ghost sm" data-act="copy" data-v="${link}">${icon('link')}Ссылка для класса</button></div></div>
  <div class="tabs">${TTABS.map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-act="ttab" data-t="${k}">${t}</button>`).join('')}</div><div class="fade">${body}</div>`);
  bindEdits();
}
function statsHtml(st, lid) {
  if (!st.attempts) return `<div class="card soft col"><h3>Пока никто не прошёл викторину</h3><p class="mute">Отправьте классу ссылку: ученики пройдут викторину с телефона, результаты появятся здесь.</p><div class="row"><button class="btn" data-act="demoClass">${icon('chart')}Показать на демо-классе (24 ученика)</button></div></div>`;
  return `<div class="grid g4"><div class="card"><div class="big">${st.students}</div><span class="mute small">учеников</span></div><div class="card"><div class="big">${st.attempts}</div><span class="mute small">попыток</span></div><div class="card"><div class="big green">${st.avg}%</div><span class="mute small">средний результат</span></div><div class="card col"><a class="btn ghost sm" href="/api/teacher/${S.tsid}/lessons/${lid}/stats.csv">${icon('down')}CSV</a></div></div>
  <div class="card col" style="margin-top:14px"><h3>Где класс ошибается</h3>${st.questions.map((q, i) => `<div class="col" style="gap:6px;padding:10px 0;border-top:1px solid var(--line)"><div class="qbar"><b class="small">${i + 1}. ${esc(q.q)}</b><b class="${q.rate < 60 ? '' : 'green'}">${q.rate}%</b></div><div class="bar"><i style="width:${q.rate}%;background:${q.rate < 60 ? 'var(--amb)' : 'var(--g)'}"></i></div>${q.top_wrong ? `<span class="small mute">Частый неверный ответ: «${esc(q.top_wrong)}»${q.typical_error ? ` · ${esc(q.typical_error)}` : ''}</span>` : ''}</div>`).join('')}</div>
  <div class="card" style="margin-top:14px"><h3>Результаты</h3><table class="t"><tr><th>Ученик</th><th>Баллы</th></tr>${st.results.slice(-12).reverse().map(r => `<tr><td>${esc(r.student)}</td><td>${r.score} из ${r.total}</td></tr>`).join('')}</table></div>`;
}
function setPath(obj, path, val) { const k = path.split('.'); let o = obj; for (let i = 0; i < k.length - 1; i++) o = o[k[i]]; o[k[k.length - 1]] = val; }
function getPath(obj, path) { return path.split('.').reduce((o, k) => o?.[k], obj); }
function bindEdits() {
  root.querySelectorAll('[contenteditable][data-path]').forEach(el => el.addEventListener('input', () => { setPath(S.L.content, el.dataset.path, el.textContent); dirty(); }));
  root.querySelectorAll('input[data-path]').forEach(el => el.addEventListener('change', () => { const v = el.type === 'radio' ? +el.value : Math.max(1, +el.value || 1); setPath(S.L.content, el.dataset.path, v); dirty(); }));
}
function dirty() { S.dirty = true; const b = $('#lsave'); if (b) b.innerHTML = `${icon('check')}Сохранить*`; }
ACT.ttab = b => { history.replaceState({}, '', `/t/${S.tsid}/${S.L.id}/${b.dataset.t}`); lessonEditor(S.L.id, b.dataset.t); };
ACT.add = b => { const arr = getPath(S.L.content, b.dataset.path); const p = b.dataset.path; arr.push(p === 'cards' ? { q: 'Новый вопрос', a: 'Ответ', hint: '' } : p === 'quiz' ? { q: 'Новый вопрос', options: ['Вариант 1', 'Вариант 2', 'Вариант 3', 'Вариант 4'], correct: 0, explanation: '' } : 'Новый шаг'); dirty(); lessonEditor(S.L.id, S.tab); };
ACT.del = b => { const k = b.dataset.path.split('.'); const idx = +k.pop(); getPath(S.L.content, k.join('.')).splice(idx, 1); dirty(); lessonEditor(S.L.id, S.tab); };
ACT.lsave = async () => { const r = await api(`/api/teacher/${S.tsid}/lessons/${S.L.id}`, { method: 'PUT', body: { content: S.L.content } }); S.dirty = false; S.L = null; toast(`Сохранено: версия ${r.version}`); lessonEditor(location.pathname.split('/')[3], S.tab); };
ACT.restore = async b => { const r = await api(`/api/teacher/${S.tsid}/lessons/${S.L.id}/restore/${b.dataset.v}`, { method: 'POST' }); toast(`Возвращена версия ${b.dataset.v}: сохранено как v${r.version}`); const id = S.L.id; S.L = null; lessonEditor(id, 'versions'); };
ACT.regen = async b => { b.disabled = true; await api(`/api/teacher/${S.tsid}/lessons/${S.L.id}/generate`, { method: 'POST' }); const id = S.L.id; S.L = null; lessonEditor(id, 'scenario'); };
ACT.demoClass = async () => { await api(`/api/teacher/${S.tsid}/lessons/${S.L.id}/demo-class`, { method: 'POST' }); lessonEditor(S.L.id, 'stats'); };

/* показ урока на весь экран */
function slidesOf(c, s) {
  const out = [{ k: 'title', h: c.title, p: c.goal }];
  c.blocks.forEach((b, i) => out.push({ k: 'block', h: `${i + 1}. ${b.name}`, list: b.steps, min: b.minutes }));
  c.cards.forEach(x => out.push({ k: 'card', h: x.q, a: x.a }));
  c.quiz.forEach((q, i) => out.push({ k: 'quiz', h: `Вопрос ${i + 1}. ${q.q}`, opts: q.options, correct: q.correct, ex: q.explanation }));
  out.push({ k: 'end', h: 'Шаг недели', p: 'Выберите мероприятие в афише и расскажите дома, что получилось' });
  return out;
}
ACT.play = () => { S.sl = slidesOf(S.L.content); S.si2 = 0; const pl = document.createElement('div'); pl.className = 'player'; pl.id = 'player'; document.body.appendChild(pl); pl.requestFullscreen?.().catch(() => { }); renderSlide(); };
function renderSlide() {
  const s = S.sl[S.si2], pl = $('#player'); clearInterval(S.tm);
  let inner = '';
  if (s.k === 'title' || s.k === 'end') inner = `<div class="row">${CAT('cat lg')}</div><h1>${esc(s.h)}</h1><p style="font-size:24px;color:#B8C9BF">${esc(s.p)}</p>`;
  if (s.k === 'block') inner = `<div class="row between"><span class="chip g">${s.min} минут</span><span class="timer" id="tm">${s.min}:00</span></div><h1>${esc(s.h)}</h1><ul>${s.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div><button class="btn" data-act="tmr">${icon('play')}Таймер</button></div>`;
  if (s.k === 'card') inner = `<span class="chip t" style="align-self:flex-start">флип-карточка</span><h1>${esc(s.h)}</h1><div><button class="btn ghost" data-act="reveal">Показать ответ</button></div><p id="ans" style="font-size:28px;display:none;color:#9EE2AE">${esc(s.a)}</p>`;
  if (s.k === 'quiz') inner = `<h1 style="font-size:clamp(28px,3.6vw,52px)">${esc(s.h)}</h1><div>${s.opts.map((o, j) => `<div class="opt" data-j="${j}" style="color:var(--ink);font-size:22px">${String.fromCharCode(65 + j)}. ${esc(o)}</div>`).join('')}</div><div><button class="btn ghost" data-act="revealQ">Показать ответ</button></div><p id="ans" style="font-size:22px;display:none;color:#9EE2AE">${esc(s.ex || '')}</p>`;
  pl.innerHTML = `<div class="top"><a class="logo" style="color:#fff;padding:0">${LOGO}<span>Твой ход</span></a><span>${S.si2 + 1} / ${S.sl.length}</span><button class="btn ghost sm" data-act="closePlay">${icon('x')}Выйти</button></div><div class="slide fade">${inner}</div><div class="nav2"><button class="btn ghost" data-act="prevS">${icon('back')}</button><button class="btn" data-act="nextS">${icon('arrow')}</button></div>`;
}
ACT.nextS = () => { if (S.si2 < S.sl.length - 1) { S.si2++; renderSlide(); } };
ACT.prevS = () => { if (S.si2 > 0) { S.si2--; renderSlide(); } };
ACT.closePlay = () => { clearInterval(S.tm); document.exitFullscreen?.().catch(() => { }); $('#player')?.remove(); };
ACT.reveal = () => { $('#ans').style.display = 'block'; };
ACT.revealQ = () => { const s = S.sl[S.si2]; document.querySelectorAll('.player .opt').forEach(o => o.classList.add(+o.dataset.j === s.correct ? 'ok' : 'x')); $('#ans').style.display = 'block'; };
ACT.tmr = () => { const s = S.sl[S.si2]; let left = s.min * 60; clearInterval(S.tm); S.tm = setInterval(() => { left--; const el = $('#tm'); if (!el || left < 0) return clearInterval(S.tm); el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; }, 1000); };
document.addEventListener('keydown', e => { if (!$('#player')) return; if (e.key === 'ArrowRight' || e.key === ' ') ACT.nextS(); if (e.key === 'ArrowLeft') ACT.prevS(); if (e.key === 'Escape') ACT.closePlay(); });

/* ---------------- ссылка для класса ---------------- */
async function playView(share) {
  const d = await api(`/api/play/${share}`).catch(() => null);
  if (!d) { root.innerHTML = `<div class="land"><div class="card">Ссылка недействительна</div></div>`; return; }
  S.pq = d; S.pa = {};
  root.innerHTML = `<div class="main fade" style="margin:0 auto;max-width:820px"><a class="logo" style="padding:0">${LOGO}<span>Твой ход</span></a>
  <h1 style="margin-top:20px">${esc(d.title)}</h1><p class="mute" style="margin-top:8px">${esc(d.goal)}</p>
  <div class="grid g2" style="margin-top:20px">${d.cards.map(c => cardHtml({ ...c, id: '', topic: 'карточка' }).replace(/<div class="row" style="margin-top:auto">.*?<\/div>/, '')).join('')}</div>
  <div class="card col" style="margin-top:20px" id="qz"><h2>Викторина</h2><p class="mute small">Попыток: ${d.settings.attempts}. Результат увидит учитель.</p><input class="in" id="sname" placeholder="Имя или номер в журнале" maxlength="40">
  ${d.quiz.map((q, i) => `<div style="margin-top:12px"><b>${i + 1}. ${esc(q.q)}</b>${q.options.map((o, j) => `<button class="opt" data-act="pick" data-i="${i}" data-j="${j}">${esc(o)}</button>`).join('')}<p class="small" id="ex${i}"></p></div>`).join('')}
  <button class="btn" data-act="submitQ" style="align-self:flex-start;margin-top:10px">Проверить</button><div id="qres"></div></div></div>`;
}
ACT.pick = b => { const i = b.dataset.i; S.pa[i] = +b.dataset.j; document.querySelectorAll(`[data-act="pick"][data-i="${i}"]`).forEach(x => x.classList.toggle('on', x === b)); };
ACT.submitQ = async () => {
  const name = $('#sname').value.trim(); if (!name) return toast('Впиши имя');
  const answers = S.pq.quiz.map((_, i) => S.pa[i] ?? -1);
  const r = await api(`/api/play/${location.pathname.split('/')[2]}/quiz`, { method: 'POST', body: { student: name, answers } });
  r.detail.forEach((d, i) => { document.querySelectorAll(`[data-act="pick"][data-i="${i}"]`).forEach(x => { const j = +x.dataset.j; x.classList.remove('on'); if (j === d.correct) x.classList.add('ok'); else if (j === answers[i]) x.classList.add('bad'); }); $('#ex' + i).textContent = d.explanation; });
  $('#qres').innerHTML = `<div class="card soft" style="margin-top:14px"><h3>${r.score} из ${r.total}</h3><p class="small">Осталось попыток: ${r.attempts_left}</p></div>`;
};

route();
