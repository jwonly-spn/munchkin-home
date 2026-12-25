// 주요공지(2026-12-19 지원 님 "우리 무무스튜디오 프로그램에 주요공지 메뉴 하나 만들고 그곳에서 공지사항 볼 수 있게 해 공지사항 올릴 때 마다 업데이트 할 순 없으니까."): 무무 본 창(bbang/index.html — bbang/ui/major-notices.js 가 이 게시판을 그대로 쓴다)과 옛 송출 창(index.html).
//  윗줄 해·달(theme-quick.js) 단추 왼쪽에 [주요공지] 단추 하나 — 안 읽은 공지가 있으면 수(보라 딱지). 그림은 게시판(종이 + 줄) — 확성기는 옆 소리 단추와 헷갈려서 안 쓴다.
//  누르면 창 전체가 "주요공지 게시판"으로 넘어간다(같은 날 지원 님 "아니 주요공지는 게시판 처럼해 공지사항 버튼 누르면 공지 게시판으로 가는거야."):
//   목록 표(번호 · 제목 · 날짜 — 중요 글은 번호 자리에 "중요"로 맨 위, 안 읽은 글은 "새 글") → 누르면 글 보기(윗글·아랫글 · [목록]) → [← 방송 화면으로] · Esc 로 돌아간다.
//   방송·시청 화면은 뒤에서 그대로 돈다(게시판은 위에 덮은 화면일 뿐).
//  글은 본체(desktop/major-notices.cjs)가 먼치킨.com 의 공지 파일에서 받아 둔 것만 보여 준다(앱 업데이트 없이 새 공지). 글은 textContent 로만 넣는다(HTML 아님).
//  인터넷이 안 되면 마지막으로 받은 목록 + 짧은 안내, 받은 적도 없으면 안내 한 줄과 [다시 불러오기]. 저절로 뜨는 창은 없다(방송을 가리지 않게).
//  사진(12/19 "ㄱㄱ" — 시안 "그냥 게시판 형식"): 본체가 다듬어 준 사진 줄 [사진: https://먼치킨.com/mumu/…] 은 그 자리에 사진으로 놓는다(설명 글·크게 보기 없음).
//   목록에서 사진이 든 글은 제목 옆에 작은 사진 표시. 사진을 못 불러오면 그 사진만 빠지고 글은 그대로.
//  본체가 없는 곳(봇·미리 보기·시험)에서는 아무것도 붙이지 않는다.
export const NEWS_TEXT = Object.freeze({
  button: '주요공지',
  title: '주요공지',
  lead: '무무스튜디오 소식과 꼭 알아야 할 안내를 모아 둬요.',
  botLead: '먼치킨 소식과 꼭 알아야 할 안내를 모아 둬요.',
  loading: '공지를 불러오는 중이에요.',
  empty: '아직 올라온 공지가 없어요.',
  failed: '공지를 불러오지 못했어요.',
  failedHint: '인터넷 연결을 확인한 뒤 다시 불러와 주세요.',
  offline: '인터넷이 안 돼서 마지막으로 받은 공지를 보여 드려요.',
  fresh: '새 글',
  important: '중요',
  pinned: '고정',
  back: '목록',
  leave: '방송 화면으로',
  colNo: '번호',
  colTitle: '제목',
  colDate: '날짜',
  prev: '윗글',
  next: '아랫글',
  count: (all, fresh) => fresh ? `전체 ${all}개 · 새 글 ${fresh}개` : `전체 ${all}개`,
  reload: '다시 불러오기',
  unreadSay: (n) => `안 읽은 공지 ${n}개`,
  hasPhoto: '사진 있음'
});
// "2026-12-19" → "12월 19일"(올해) · "2025년 12월 19일"(다른 해). 틀린 글은 그대로
export function noticeDate(s, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return String(s || '');
  const year = new Date(now + 9 * 3600000).getUTCFullYear();
  const md = `${Number(m[2])}월 ${Number(m[3])}일`;
  return Number(m[1]) === year ? md : `${m[1]}년 ${md}`;
}
// 단추 딱지: 0 → ''(숨김) · 1~9 → 수 · 10 넘으면 9+
export const badgeText = (n) => !Number.isFinite(n) || n <= 0 ? '' : n > 9 ? '9+' : String(Math.floor(n));
// 본문 → 문단(빈 줄로 나눔) → 문단 안 줄(줄바꿈 그대로)
export const paragraphs = (body) => String(body || '').split(/\n\s*\n/).map((p) => p.split('\n').map((l) => l.trim()).filter(Boolean)).filter((p) => p.length);
// 사진 줄 → 사진 주소(먼치킨.com/mumu/ 아래 그림 · 공지 사진 버킷(mumu-notices) 공개 주소만, 아니면 null — 본체가 이미 걸렀지만 한 번 더)
const PHOTO_RE = /^\[사진: (https:\/\/(?:xn--s22bu18a0ub\.com\/mumu\/|aksegkhhugqvvaidgvro\.supabase\.co\/storage\/v1\/object\/public\/mumu-notices\/)(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._\/-]*\.(?:png|jpe?g|webp|gif))\]$/i;
export const photoOf = (line) => PHOTO_RE.exec(String(line || '').trim())?.[1] || null;
// 본문 → 차례대로 놓을 덩이: {text: [줄…]}(한 문단) 또는 {photo: 주소}
export function blocks(body) {
  const out = [];
  for (const para of paragraphs(body)) {
    let lines = [];
    for (const line of para) {
      const photo = photoOf(line);
      if (!photo) { lines.push(line); continue; }
      if (lines.length) out.push({text: lines});
      lines = [];
      out.push({photo});
    }
    if (lines.length) out.push({text: lines});
  }
  return out;
}
// 화면이 받은 값 다듬기(본체 답이 이상해도 멈추지 않게)
export function viewOf(v) {
  const notices = Array.isArray(v?.notices) ? v.notices.filter((n) => n && typeof n.id === 'string' && typeof n.title === 'string') : [];
  return {notices, unread: notices.filter((n) => n.unread).length, fetched: v?.fetched === true, offline: v?.offline === true};
}

// 게시판 줄 번호: 고정 글은 "고정"(12/21), 중요 글은 "중요", 나머지는 목록 아래에서부터 1, 2, 3 …(맨 위 일반 글이 가장 큰 수)
export function boardRows(notices) {
  const list = Array.isArray(notices) ? notices : [];
  let n = list.filter((x) => !x.important && x.pinned !== true).length;
  return list.map((x) => ({...x, no: x.pinned === true ? NEWS_TEXT.pinned : x.important ? NEWS_TEXT.important : String(n--)}));
}
// 글 보기 아래 윗글·아랫글(목록 차례 그대로) — 없으면 null
export function neighbors(notices, id) {
  const list = Array.isArray(notices) ? notices : [], i = list.findIndex((x) => x.id === id);
  return i < 0 ? {prev: null, next: null} : {prev: list[i - 1] || null, next: list[i + 1] || null};
}

export const BOARD = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8.5h8"/><path d="M8 12h8"/><path d="M8 15.5h5"/></svg>';
const PHOTO = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 16l-5-5-8 9"/></svg>';
export const BACK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';


// ── 게시판 그리기(옛 송출 창 · 무무 본 창 bbang 이 같이 쓴다 — 두 벌로 갈라지지 않게) ──
//  main 칸 하나 안에 목록 표 → 글 보기(윗글·아랫글 · [목록])를 그린다. 단추·창 틀은 부르는 쪽이 맡는다.
//  ask(action, id) → 본체에 묻고 다듬은 값(viewOf) · current() → 지금 값
export function createBoard({doc = globalThis.document, ask, current, lead = NEWS_TEXT.lead}) {
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const chips = (n, withNew) => { const box = el('span', 'mk-board-chips'); if (withNew && n.unread) box.append(el('span', 'mk-board-chip is-new', NEWS_TEXT.fresh)); return box; };
  let main = null, where = {view: 'list', id: ''}, busy = false;

  // ── 목록 ──
  function list(target) {
    if (target) main = target;
    if (!main) return;
    const state = current();
    where = {view: 'list', id: ''};
    main.textContent = ''; main.dataset.view = 'list';
    const head = el('div', 'mk-board-head');
    const words = el('div', 'mk-board-words');
    words.append(el('h1', 'mk-board-title', NEWS_TEXT.title), el('p', 'mk-board-lead', lead));
    const side = el('div', 'mk-board-side');
    if (state.notices.length) side.append(el('span', 'mk-board-count', NEWS_TEXT.count(state.notices.length, state.unread)));
    const reload = btn('secondary small mk-board-reload', NEWS_TEXT.reload, async () => { if (busy) return; busy = true; reload.disabled = true; await ask('refresh'); busy = false; if (where.view === 'list') list(); });
    side.append(reload);
    head.append(words, side);
    main.append(head);
    if (busy && !state.notices.length) { main.append(el('p', 'mk-board-state', NEWS_TEXT.loading)); return; }
    if (state.offline && !state.notices.length) {
      const box = el('div', 'mk-board-state');
      box.append(el('b', null, NEWS_TEXT.failed), el('span', null, NEWS_TEXT.failedHint));
      main.append(box); return;
    }
    if (state.offline) main.append(el('p', 'mk-board-offline', NEWS_TEXT.offline));
    if (!state.notices.length) { main.append(el('p', 'mk-board-state', NEWS_TEXT.empty)); return; }
    const table = el('div', 'mk-board-table'); table.setAttribute('role', 'table'); table.setAttribute('aria-label', NEWS_TEXT.title);
    const th = el('div', 'mk-board-tr mk-board-th'); th.setAttribute('role', 'row');
    for (const [c, t] of [['no', NEWS_TEXT.colNo], ['title', NEWS_TEXT.colTitle], ['date', NEWS_TEXT.colDate]]) { const x = el('span', 'mk-board-' + c, t); x.setAttribute('role', 'columnheader'); th.append(x); }
    table.append(th);
    for (const n of boardRows(state.notices)) {
      const tr = btn('mk-board-tr' + (n.important || n.pinned === true ? ' is-important' : '') + (n.pinned === true ? ' is-pinned' : '') + (n.unread ? ' is-unread' : ''), null, () => void one(n.id));
      tr.setAttribute('role', 'row'); tr.dataset.id = n.id;
      const no = el('span', 'mk-board-no'); no.setAttribute('role', 'cell');
      if (n.pinned === true) no.append(el('span', 'mk-board-chip is-important is-pinned', NEWS_TEXT.pinned));
      else if (n.important) no.append(el('span', 'mk-board-chip is-important', NEWS_TEXT.important)); else no.textContent = n.no;
      const title = el('span', 'mk-board-title-cell'); title.setAttribute('role', 'cell');
      title.append(el('span', 'mk-board-subject', n.title));
      if (n.photo) { const ic = el('span', 'mk-board-photo-ic'); ic.innerHTML = PHOTO; ic.title = NEWS_TEXT.hasPhoto; ic.setAttribute('aria-label', NEWS_TEXT.hasPhoto); ic.setAttribute('role', 'img'); title.append(ic); }
      title.append(chips(n, true));
      const date = el('span', 'mk-board-date', noticeDate(n.date)); date.setAttribute('role', 'cell');
      tr.append(no, title, date);
      table.append(tr);
    }
    main.append(table);
  }
  // ── 글 보기 ──
  async function one(id) {
    const state = current(), n = state.notices.find((x) => x.id === id);
    if (!n || !main) return;
    where = {view: 'one', id};
    main.textContent = ''; main.dataset.view = 'one';
    main.scrollTop = 0;
    const crumb = el('p', 'mk-board-crumb', NEWS_TEXT.title);
    const art = el('article', 'mk-board-post');
    const h = el('h1', 'mk-board-post-title', n.title);
    const meta = el('div', 'mk-board-meta');
    if (n.pinned === true) meta.append(el('span', 'mk-board-chip is-important is-pinned', NEWS_TEXT.pinned));
    if (n.important) meta.append(el('span', 'mk-board-chip is-important', NEWS_TEXT.important));
    meta.append(el('span', 'mk-board-date', noticeDate(n.date)));
    const text = el('div', 'mk-board-text');
    for (const b of blocks(n.body)) {
      if (b.photo) {
        const img = el('img', 'mk-board-photo'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.draggable = false;
        img.addEventListener('error', () => img.remove(), {once: true});
        img.src = b.photo;
        text.append(img); continue;
      }
      const para = el('p'); b.text.forEach((line, i) => { if (i) para.append(el('br')); para.append(doc.createTextNode(line)); }); text.append(para);
    }
    art.append(h, meta, text);
    const near = el('div', 'mk-board-near');
    const {prev, next} = neighbors(state.notices, id);
    for (const [label, x] of [[NEWS_TEXT.prev, prev], [NEWS_TEXT.next, next]]) {
      if (!x) continue;
      const r = btn('mk-board-near-row', null, () => void one(x.id));
      r.append(el('span', 'mk-board-near-label', label), el('span', 'mk-board-subject', x.title), el('span', 'mk-board-date', noticeDate(x.date)));
      near.append(r);
    }
    const foot = el('div', 'mk-board-foot');
    foot.append(btn('primary mk-board-list', NEWS_TEXT.back, () => { list(); main?.querySelector(`.mk-board-tr[data-id="${CSS.escape(id)}"]`)?.focus(); }));
    main.append(crumb, art);
    if (near.childElementCount) main.append(near);
    main.append(foot);
    h.tabIndex = -1; h.focus({preventScroll: true});
    if (n.unread) await ask('read', n.id);
  }
  // 처음 열 때: 받아 둔 목록을 바로 그리고, 본체에 다시 물은 뒤 목록이면 새로 그린다
  async function load(target) {
    busy = true; list(target);
    await ask('list');
    busy = false;
    if (where.view === 'list') list();
  }
  // Esc: 글 보기면 목록으로(true), 목록이면 부르는 쪽이 닫는다(false)
  const back = () => { if (where.view !== 'one') return false; list(); return true; };
  // 본체가 목록이 바뀌었다고 알릴 때: 목록을 보고 있으면 다시 그린다
  const changed = () => { if (main && where.view === 'list') list(); };
  return {list, one, load, back, changed, where: () => where};
}

// ── 옛 송출 창(index.html — 12/16 부터 무무 본 창은 bbang/index.html) ──
export function setupMajorNotices({win = globalThis.window, doc = globalThis.document} = {}) {
  const api = win?.studioWindow;
  if (typeof api?.majorNotices !== 'function' || !doc?.body) return null;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  let state = viewOf(null), button = null, page = null;

  function paintButton() {
    if (!button) return;
    const t = badgeText(state.unread), badge = button.querySelector('.mk-news-badge');
    badge.textContent = t; badge.hidden = !t;
    button.setAttribute('aria-label', t ? `${NEWS_TEXT.button} — ${NEWS_TEXT.unreadSay(state.unread)}` : NEWS_TEXT.button);
    button.setAttribute('aria-pressed', String(Boolean(page)));
  }
  async function ask(action, id) {
    try { state = viewOf(await api.majorNotices(action, id)); }
    catch { state = {...state, offline: true}; }
    paintButton();
    return state;
  }
  const board = createBoard({doc, ask, current: () => state});
  function close() {
    if (!page) return;
    page.remove(); page = null;
    doc.removeEventListener('keydown', onKey, true);
    paintButton();
    button?.focus();
  }
  function onKey(e) { if (e.key === 'Escape' && page) { e.preventDefault(); e.stopPropagation(); if (!board.back()) close(); } }
  async function open() {
    if (page) { page.querySelector('.mk-board-leave')?.focus(); return page; }
    page = el('section', 'mk-board'); page.setAttribute('aria-label', NEWS_TEXT.title);
    // 윗줄(.dock-top — 주요공지 단추가 있는 줄)은 남기고 그 아래를 덮는다(단추가 눌린 모양으로 보이게). 윗줄을 못 찾으면 창 전체
    const row = button?.closest?.('.dock-top') || button?.parentElement;
    const top = Math.round(row?.getBoundingClientRect?.().bottom || 0);
    if (top > 0) page.style.setProperty('--mk-board-top', top + 'px');
    const bar = el('div', 'mk-board-bar');
    const leave = btn('mk-board-leave', null, close);
    leave.innerHTML = BACK; leave.append(el('span', null, NEWS_TEXT.leave));
    bar.append(leave);
    const main = el('div', 'mk-board-main'); main.setAttribute('aria-live', 'polite');
    page.append(bar, main);
    doc.body.append(page);
    doc.addEventListener('keydown', onKey, true);
    paintButton();
    leave.focus();
    await board.load(main);
    return page;
  }

  // ── 단추: 해·달 단추(theme-quick.js — 윗줄이 늦게 그려져 기다린다) 왼쪽 ──
  function mount() {
    if (doc.getElementById('major-notices-quick')) return true;
    const theme = doc.getElementById('theme-quick');
    if (!theme) return false;
    button = el('button', 'mk-news-quick'); button.type = 'button'; button.id = 'major-notices-quick'; button.title = NEWS_TEXT.button;
    button.innerHTML = BOARD;
    button.append(el('span', 'mk-news-cap', NEWS_TEXT.button));
    const badge = el('span', 'mk-news-badge'); badge.hidden = true; badge.setAttribute('aria-hidden', 'true');
    button.append(badge);
    button.addEventListener('click', (e) => { e.stopPropagation(); if (page) close(); else void open(); });
    (doc.getElementById('sound-quick') || theme).before(button);
    paintButton();
    return true;
  }
  if (!mount()) {
    const Obs = win.MutationObserver;
    if (Obs) { const o = new Obs(() => { if (mount()) o.disconnect(); }); o.observe(doc.body, {childList: true, subtree: true}); win.setTimeout?.(() => o.disconnect(), 20000); }
  }
  try { api.onMajorNotices?.(() => void ask('list').then(() => { if (page) board.changed(); })); } catch {}
  // 켤 때 새 글 수만(본체가 받아 둔 것 — 1분 안이면 다시 묻지 않는다)
  void ask('list');
  return {open, close, showOne: board.one, state: () => state};
}

const body = globalThis.document?.body;
if (body?.classList?.contains('studio-app') && !body.classList.contains('cue-window') && !body.classList.contains('bot-window') && !body.classList.contains('popup-overlay')) {
  globalThis.junMajorNotices = setupMajorNotices();
}
