/* Кот Ход: живой помощник. Ходит по экрану, прыгает, подсказывает по текущей странице.
   Работает отдельно от основного кода: подключается одной строкой в index.html. */
(() => {
  if (window.__buddy) return;
  window.__buddy = true;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { } }
  };

  const css = `
#buddy{position:fixed;left:0;bottom:var(--bb,6px);width:124px;z-index:40;cursor:pointer;-webkit-tap-highlight-color:transparent;will-change:transform}
#buddy .j{display:block}#buddy .f{display:block;transition:transform .25s}
#buddy.left .f{transform:scaleX(-1)}
#buddy svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 6px 5px rgba(16,32,26,.18))}
#buddy .tail{transform-origin:30px 62px;animation:bd-tail 1.7s ease-in-out infinite alternate}
#buddy .leg{transform-box:fill-box;transform-origin:50% 8%}
#buddy.walk .leg.a{animation:bd-step .42s ease-in-out infinite alternate}
#buddy.walk .leg.b{animation:bd-step .42s ease-in-out infinite alternate-reverse}
#buddy.walk .body{animation:bd-bob .21s ease-in-out infinite alternate}
#buddy .eye{transform-box:fill-box;transform-origin:50% 50%;animation:bd-blink 5s infinite}
#buddy.jump .j{animation:bd-jump .62s cubic-bezier(.3,.7,.4,1)}
#buddy.hop .j{animation:bd-hop .5s ease-in-out 2}
@keyframes bd-tail{from{transform:rotate(-9deg)}to{transform:rotate(11deg)}}
@keyframes bd-step{from{transform:rotate(-26deg)}to{transform:rotate(26deg)}}
@keyframes bd-bob{from{transform:translateY(0)}to{transform:translateY(-2.5px)}}
@keyframes bd-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes bd-jump{0%{transform:translateY(0) scale(1,1)}18%{transform:translateY(0) scale(1.06,.92)}55%{transform:translateY(-46px) scale(.96,1.05)}100%{transform:translateY(0) scale(1,1)}}
@keyframes bd-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-16px)}}
#buddy-say{position:fixed;z-index:41;width:268px;background:#fff;color:#10201A;border-radius:18px;padding:14px 16px 12px;box-shadow:0 12px 36px rgba(16,32,26,.22),0 1px 0 rgba(16,32,26,.06);font-size:15px;line-height:1.4;opacity:0;transform:translateY(8px) scale(.97);pointer-events:none;transition:opacity .2s,transform .2s;font-family:inherit}
#buddy-say.on{opacity:1;transform:none;pointer-events:auto}
#buddy-say:after{content:"";position:absolute;bottom:-8px;left:var(--ax,40px);width:16px;height:16px;background:#fff;transform:rotate(45deg);border-radius:3px;box-shadow:3px 3px 6px rgba(16,32,26,.06)}
#buddy-say b{display:block;font-size:13px;color:#0B7A32;margin-bottom:4px;font-weight:700}
#buddy-say .bx{position:absolute;right:8px;top:6px;border:0;background:none;font-size:20px;line-height:1;color:#63666E;cursor:pointer;padding:4px 8px}
#buddy-say .ra{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
#buddy-say .go{border:0;border-radius:12px;padding:8px 14px;font:600 14px/1 inherit;font-family:inherit;background:#21A038;color:#fff;cursor:pointer}
#buddy-say .go:hover{background:#0B7A32}
#buddy-say .qt{border:0;background:none;color:#63666E;font:13px/1 inherit;font-family:inherit;cursor:pointer;padding:6px 2px;text-decoration:underline}
@media (max-width:980px){#buddy{--bb:76px;width:96px}#buddy-say{width:236px;font-size:14px}}
@media print{#buddy,#buddy-say{display:none}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const SVG = `<svg viewBox="0 0 150 112" aria-hidden="true">
<g class="tail"><path d="M32 64C6 66 2 36 20 26" stroke="#F0A55B" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M14 31q2-4 6-5" stroke="#D9822B" stroke-width="10" fill="none" stroke-linecap="round"/></g>
<g class="leg a" style="--o:0"><rect x="94" y="72" width="11" height="29" rx="5.5" fill="#D9822B"/><ellipse cx="99.5" cy="101" rx="8" ry="4.4" fill="#FFF3E3"/></g>
<g class="leg b"><rect x="48" y="72" width="11" height="29" rx="5.5" fill="#D9822B"/><ellipse cx="53.5" cy="101" rx="8" ry="4.4" fill="#FFF3E3"/></g>
<g class="body">
<ellipse cx="66" cy="62" rx="42" ry="25" fill="#F0A55B"/>
<path d="M46 40q3 9 0 17M60 38q3 10 0 19M74 39q3 9 0 17" stroke="#D9822B" stroke-width="3.6" fill="none" stroke-linecap="round"/>
<ellipse cx="70" cy="76" rx="27" ry="10" fill="#FFF3E3"/>
<g class="leg b"><rect x="84" y="72" width="11" height="29" rx="5.5" fill="#F0A55B"/><ellipse cx="89.5" cy="101" rx="8" ry="4.4" fill="#FFF3E3"/></g>
<g class="leg a"><rect x="38" y="72" width="11" height="29" rx="5.5" fill="#F0A55B"/><ellipse cx="43.5" cy="101" rx="8" ry="4.4" fill="#FFF3E3"/></g>
<g>
<path d="M88 36 91 11l17 15z" fill="#F0A55B"/><path d="M130 36 127 11 111 26z" fill="#F0A55B"/>
<path d="M92 30 93.5 18l8 7zM126 30 124.5 18 117 25z" fill="#F7C9C0"/>
<circle cx="109" cy="50" r="25" fill="#F0A55B"/>
<path d="M99 30q10-4 20 0M102 35q7-3 14 0" stroke="#D9822B" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="114" cy="61" rx="13" ry="9.5" fill="#FFF3E3"/>
<ellipse class="eye" cx="102" cy="48" rx="4.2" ry="5.8" fill="#10201A"/><ellipse class="eye" cx="122" cy="48" rx="4.2" ry="5.8" fill="#10201A"/>
<circle cx="103.6" cy="45.6" r="1.7" fill="#fff"/><circle cx="123.6" cy="45.6" r="1.7" fill="#fff"/>
<path d="M110.5 57h7l-3.5 4z" fill="#E07A7A"/>
<path d="M114 61q-3 5-7 2.5M114 61q3 5 7 2.5" stroke="#10201A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<path d="M131 56l14-3M131 61l14 2M97 57 84 55" stroke="#10201A" stroke-width="1.4" stroke-linecap="round"/>
</g>
<path d="M82 62q9 17 26 12l-3 9q-20 5-30-11z" fill="#21A038"/><circle cx="96" cy="77" r="3.6" fill="#FFD24D"/>
</g></svg>`;

  const el = document.createElement('div');
  el.id = 'buddy'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Кот Ход: нажми, подскажу');
  el.innerHTML = `<span class="j"><span class="f">${SVG}</span></span>`;
  const say = document.createElement('div'); say.id = 'buddy-say'; say.setAttribute('role', 'status');
  const mount = () => { document.body.appendChild(el); document.body.appendChild(say); start(); };

  /* ---------- подсказки по страницам ---------- */
  const GENERAL = [
    'Мур! Я рядом. Нажми на меня на любой странице, подскажу, что тут делать.',
    'Каждый шаг даёт XP: вопрос коту, карточка, мероприятие. Растём вместе.',
    'Не знаешь, с чего начать? Напиши мне тему, которая сейчас непонятна.',
    'Ошибаться нормально. Главное, понять, почему так вышло.'
  ];
  function tipFor(path) {
    const p = path.split('/').filter(Boolean), sid = p[0] === 's' ? p[1] : null;
    const mentor = sid ? { cta: 'Спросить кота', go: `/s/${sid}/mentor` } : null;
    if (!p.length) return { h: 'Привет, я кот Ход', t: 'Выбери, кто ты: ученик, родитель или учитель. Дальше я всё покажу.' };
    if (p[0] === 's') {
      const v = p[2] || 'home';
      const M = {
        survey: ['Опрос', 'Свайпай карточку вправо, если это про тебя, и влево, если нет. Неправильных ответов не бывает.'],
        powers: ['Твои суперсилы', 'Они считаются по твоим ответам и растут, когда пробуешь новое. Загляни в профиль через пару дней.'],
        home: ['Что дальше', 'Выбери задание из списка. Самый быстрый старт: спроси меня про тему, которая непонятна.'],
        mentor: ['Чат со мной', 'Напиши, что проходите. Готовых ответов не даю, но подскажу, с чего начать, и покажу, где это пригодится.'],
        cards: ['Карточки', 'Переверни карточку, вспомни ответ и честно отметь, знаешь ли. Так я пойму, что повторить.'],
        professions: ['Профессии', 'Здесь План А и План Б. Профессия не на всю жизнь, выбор можно менять.'],
        afisha: ['Афиша', 'Смахни вправо мероприятие, которое хочешь посетить. За каждое дают XP.'],
        profile: ['Профиль', 'Ссылку для мамы можно скопировать. Она видит рост, а переписку со мной нет.']
      };
      const m = M[v] || M.home;
      return { h: m[0], t: m[1], ...(v !== 'mentor' && mentor ? mentor : {}) };
    }
    if (p[0] === 'p') return { h: 'Для родителя', t: 'Здесь только рост ребёнка и три вопроса для разговора. Переписка с котом скрыта.' };
    if (p[0] === 't') {
      if (p[2] === 'new') return { h: 'Новый урок', t: 'Загрузите файлы TXT, PDF, DOCX или PPTX, выберите класс и сложность. Через минуту будет готов сценарий, карточки и викторина.' };
      if (p[2] === 'lesson') return { h: 'Урок готов', t: 'Любой блок можно править прямо на странице. Каждое сохранение создаёт версию, старую можно вернуть.' };
      return { h: 'Кабинет учителя', t: 'Нажмите «Новый урок» и загрузите свои материалы. Я соберу из них урок ИИ и викторину.' };
    }
    if (p[0] === 'l') return { h: 'Викторина', t: 'Выбери ответы и нажми «Проверить». Попыток две, правильные ответы покажу после проверки.' };
    return null;
  }

  /* ---------- состояние и движение ---------- */
  let x = 16, dir = 1, timer = 0, talking = false, hideT = 0, clicks = 0, lastPath = '', gone = false;
  const W = () => innerWidth, CW = () => el.offsetWidth || 124;
  const quiet = () => store.get('th_buddy_quiet') === '1';
  const place = (px, dur) => { el.style.transition = dur ? `transform ${dur}ms linear` : 'none'; el.style.transform = `translateX(${px}px)`; x = px; };
  const face = d => { dir = d; el.classList.toggle('left', d < 0); };
  const walking = on => el.classList.toggle('walk', on);
  const jump = () => { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump'); setTimeout(() => el.classList.remove('jump'), 700); };
  const hop = () => { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); setTimeout(() => el.classList.remove('hop'), 1100); };

  function wander() {
    clearTimeout(timer);
    if (RM || talking || gone) return;
    const r = Math.random(), max = Math.max(16, W() - CW() - 12);
    if (r < .16) { jump(); timer = setTimeout(wander, 1500); return; }
    if (r < .34) { walking(false); timer = setTimeout(wander, 2500 + Math.random() * 3500); return; }
    let t = 12 + Math.random() * (max - 12);
    if (Math.abs(t - x) < 90) t = x < max / 2 ? Math.min(max, x + 220) : Math.max(12, x - 220);
    face(t > x ? 1 : -1); walking(true);
    const dur = Math.abs(t - x) / 58 * 1000; place(t, dur);
    timer = setTimeout(() => { walking(false); timer = setTimeout(wander, 1200 + Math.random() * 3200); }, dur + 30);
  }
  function freeze() {
    clearTimeout(timer);
    const cur = el.getBoundingClientRect().left; place(cur, 0); walking(false);
  }

  /* ---------- пузырь с подсказкой ---------- */
  function hide() {
    clearTimeout(hideT); say.classList.remove('on');
    if (!talking) return; talking = false;
    clearTimeout(timer); timer = setTimeout(wander, 900);
  }
  function show(o, ms) {
    if (gone) return;
    clearTimeout(hideT); freeze(); talking = true;
    const q = quiet();
    say.innerHTML = `<button class="bx" aria-label="Закрыть">×</button>${o.h ? `<b>${o.h}</b>` : ''}<div>${o.t}</div>` +
      `<div class="ra">${o.go ? `<button class="go" data-go="${o.go}">${o.cta || 'Открыть'}</button>` : ''}<button class="qt" data-q="1">${q ? 'Подсказывать снова' : 'Не подсказывать сам'}</button></div>`;
    say.classList.add('on');
    const cw = CW(), sw = say.offsetWidth, sh = say.offsetHeight;
    const cx = el.getBoundingClientRect().left + cw * (dir > 0 ? .72 : .28);
    const left = Math.min(Math.max(cx - sw / 2, 8), W() - sw - 8);
    const bottom = el.getBoundingClientRect();
    say.style.left = left + 'px';
    say.style.top = Math.max(8, bottom.top - sh - 16 + 6) + 'px';
    say.style.setProperty('--ax', Math.min(Math.max(cx - left - 8, 18), sw - 34) + 'px');
    hideT = setTimeout(hide, ms || 11000);
  }
  say.addEventListener('click', e => {
    if (e.target.closest('.bx')) return hide();
    if (e.target.closest('[data-q]')) { store.set('th_buddy_quiet', quiet() ? '0' : '1'); return hide(); }
    if (e.target.closest('[data-go]')) hide();
  });
  el.addEventListener('click', () => {
    const tip = tipFor(location.pathname);
    clicks++;
    if (clicks % 3 === 1 && tip) show(tip, 14000);
    else show({ h: 'Мур!', t: GENERAL[clicks % GENERAL.length] }, 9000);
    hop();
  });

  /* ---------- реакции на страницу ---------- */
  const seen = new Set();
  function onRoute() {
    const path = location.pathname;
    if (path === lastPath) return; lastPath = path;
    hide();
    if (quiet() || seen.has(path.replace(/^\/s\/[^/]+/, '/s'))) return;
    seen.add(path.replace(/^\/s\/[^/]+/, '/s'));
    const tip = tipFor(path); if (!tip) return;
    setTimeout(() => { if (location.pathname === path && !talking && !gone) show(tip, 7000); }, 1600);
  }
  new MutationObserver(ms => {
    if (gone) return;
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType === 1 && n.classList && n.classList.contains('toast') && n.classList.contains('xp') && !talking) { jump(); return; }
    }
  }).observe(document.body, { childList: true });
  setInterval(() => {
    onRoute();
    const hidden = !!document.getElementById('player');
    if (hidden !== gone) { gone = hidden; el.style.display = hidden ? 'none' : ''; if (hidden) hide(); else wander(); }
  }, 400);
  addEventListener('resize', () => { if (!talking) { const max = Math.max(16, W() - CW() - 12); if (x > max) place(max, 0); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });

  function start() {
    if (RM) { place(Math.max(16, W() - CW() - 16), 0); }
    else { place(Math.min(24, W() / 4), 0); setTimeout(wander, 1800); }
    setTimeout(onRoute, 600);
  }
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
})();
