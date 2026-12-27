// 운영자 메시지 화면(2026-11-28 — 작업 폴더 기획\운영자메시지-20261128\설계.md · 사용자 "최근 일주일 동안의 운영자가 보낸 메세지 볼 수 있게 해줘 알림칸을 두든 뭘 두든 해서").
//  봇 프로그램의 방송 관리 창만(manager.js 가 부른다 — 송출 창·칸 창·채팅만 띄운 창에는 없다). 답장은 없다(사용자 결정).
//  · 알림칸: 윗줄 오른쪽 ⋯ 옆 봉투 단추(늘 보인다 — 안 읽은 수가 있으면 파란 숫자). 누르면 그 아래 작은 칸에 최근 7일 메시지(새것부터,
//    "확인함" 또는 [확인했어요]). 메시지가 없으면 "최근 7일 동안 받은 메시지가 없어요."
//  · 처음 보는 메시지(본 창만): 방송 중이 아니면 가운데 창 "📩 운영자 메시지"(먼치킨 운영자 · 보낸 때 · 글) [확인했어요].
//    방송 중이면 방송 화면을 가리지 않게 윗줄 오른쪽 아래 작은 카드(창을 막지 않는다 — 단축키·상황판 그대로) [확인했어요] · ✕(나중에 보기).
//    여러 개면 하나씩(오래된 것부터). 다른 큰 창(업데이트 소식·베타·엠베서더 등)이 떠 있으면 닫힌 뒤에. 닫기(Esc·✕)는 확인이 아니다 — 안 읽은 채로 남고
//    이번에 켠 동안은 다시 띄우지 않는다(봉투 단추에서 언제든 본다).
//  · 값은 본체(desktop/op-messages.cjs)에서만: studioWindow.opMessages('list'|'seen', 번호) · onOpMessages(바뀜 알림). 글은 모두 textContent 로만 넣는다.
//  · 모양: 먼치킨 화이트 갤러리(wg-theme.css 기준값) — 봇의 묻는 창(.ask-dialog)·⋯ 메뉴와 같은 틀. 계속 움직이는 효과·소리 없음.
import {roomLive} from './startup-gate.js';
import {bigWindowHere, startupRun} from './big-window-owner.js';

export const OPM_TEXT = Object.freeze({
  title: '📩 운영자 메시지',
  panel: '운영자 메시지',
  panelSub: '최근 7일',
  from: '먼치킨 운영자',
  ok: '확인했어요',
  seen: '확인함',
  fresh: '새 메시지',
  later: '나중에 보기',
  empty: '최근 7일 동안 받은 메시지가 없어요.',
  emptySub: '운영자가 보낸 메시지는 여기에서 7일 동안 다시 볼 수 있어요.',
  noReply: '메시지에 답장은 할 수 없어요. 궁금한 점은 [도움]의 카카오톡·디스코드 문의로 물어봐 주세요.',
  more: (n) => `남은 메시지 ${n}개`,
  label: (n) => (n > 0 ? `운영자 메시지 — 안 읽은 메시지 ${n}개` : '운영자 메시지')
});
// 다른 큰 창이 떠 있나(manager.js 켤 때 큰 창들과 같은 목록) — 떠 있으면 닫힌 뒤에 띄운다
export const OTHER_OPEN = 'dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back, [role="dialog"][aria-modal="true"]';
export const RETRY_MS = 4000;

// 본체 답 → {msgs:[{id, body, at, seen}], unread}(모양이 틀린 줄은 버린다 · 새것부터)
export function viewOf(v) {
  const msgs = (Array.isArray(v?.msgs) ? v.msgs : [])
    .filter((m) => Number.isSafeInteger(m?.id) && m.id > 0 && typeof m.body === 'string' && m.body && Number.isFinite(m.at))
    .map((m) => ({id: m.id, body: m.body, at: m.at, seen: m.seen === true}))
    .sort((a, b) => b.at - a.at || b.id - a.id);
  return {msgs, unread: msgs.filter((m) => !m.seen).length};
}
// 다음에 띄울 것: 안 읽었고 이번에 켠 동안 아직 안 띄운 것 중 가장 오래된 것
export function nextToShow(view, shown = new Set()) {
  return [...(view?.msgs || [])].filter((m) => !m.seen && !shown.has(m.id)).sort((a, b) => a.at - b.at || a.id - b.id)[0] || null;
}
// 보낸 때(한국 시각): 오늘 오후 9:30 · 어제 오전 10:05 · 11월 25일 (수) 오후 3:02
const KST = 9 * 3600000, DAY = 86400000, WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
export function whenText(at, now = Date.now()) {
  const d = new Date(at + KST), h = d.getUTCHours(), time = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  const days = Math.floor((now + KST) / DAY) - Math.floor((at + KST) / DAY);
  if (days <= 0) return `오늘 ${time}`;   // PC 시계가 조금 늦어 보낸 때가 "앞"이어도 오늘로
  if (days === 1) return `어제 ${time}`;
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAY[d.getUTCDay()]}) ${time}`;
}

// 띄우는 차례(문서 없이 돈다 — 시험이 본다).
//  api(action, id) → 본체 · live() → 방송 중인가 · otherOpen() → 다른 큰 창이 떠 있나 · show.dialog(m, {left}) / show.card(m, {left}) → Promise<'ok'|'later'>
//  paint(view) → 봉투 단추·알림칸 다시 그리기 · popups: 처음 보는 것을 띄울까(본 창만) · panelOpen() → 알림칸이 열려 있나(열려 있으면 띄우지 않는다)
//  here() → 이 화면이 띄울 곳인가(송출 한 창 설계 5.13 — big-window-owner.js: 송출 화면이 이어져 있으면 송출 안 먼치킨 화면만). 아니면 띄우지 않고 "이번에 띄웠음"도 적지 않는다.
//  startup(송출 한 창 9 고치기 2 — 2026-12-06 조정자 판정 R29 · big-window-owner.js startupOnce): 켤 때 운영자 메시지 창 = 처음 받은 목록의 안 읽은 메시지. 같은 실행에 다른 화면이 켤 때 차례를
//   이미 돌렸으면(송출 안 화면만 — skip) 그 메시지들은 이번에 띄운 것으로 센다(봉투 단추에는 안 읽은 채 그대로). 띄우면 돌렸다고 적는다(mark).
//   그 뒤 바뀜 알림으로 온 메시지는 표시와 상관없이 주인대로(here).
export function createOpMessages({api, live = async () => false, otherOpen = () => false, show = {}, paint = () => {}, popups = true, panelOpen = () => false,
  here = async () => true, startup = null, wait = (fn, ms) => setTimeout(fn, ms)} = {}) {
  let view = {msgs: [], unread: 0}, showing = null, asking = false, again = false, retry = false, checking = false, first = true;
  const later = () => { if (!retry) { retry = true; wait(() => { retry = false; void c.pump(); }, RETRY_MS); } };
  const shown = new Set(), startIds = new Set();
  const c = {
    get view() { return view; }, get showing() { return showing; }, shown,
    // 본체에 목록을 다시 묻는다(바뀜 알림·처음 켤 때) → 그린 뒤 띄울 것이 있으면 띄운다
    async refresh() {
      if (asking) { again = true; return view; }
      asking = true;
      try {
        view = viewOf(await api('list')); paint(view);
        if (first) {
          // 켤 때 몫으로 나눈 뒤에야 띄운다(묻는 동안 pump 가 불려도 — pump 첫 줄)
          if (popups) {
            let skip = false;
            try { skip = (await startup?.skip?.()) === true; } catch { skip = false; }
            for (const m of view.msgs) if (!m.seen) (skip ? shown : startIds).add(m.id);
          }
          first = false;
        }
        void c.pump();
      }
      catch { /* 본체가 답하지 않으면 지난 목록 그대로 */ }
      finally { asking = false; if (again) { again = false; void c.refresh(); } }
      return view;
    },
    // [확인했어요](창·카드·알림칸 모두 이것): 본체가 이 PC 에 남기고 서버에 보낸다 → 새 목록
    async confirm(id) {
      try { view = viewOf(await api('seen', id)); } catch { view = viewOf({msgs: view.msgs.map((m) => (m.id === id ? {...m, seen: true} : m))}); }
      paint(view);
      return view;
    },
    // 하나 띄우기(한 번에 하나). 다른 큰 창이 떠 있으면 RETRY_MS 뒤에 다시 본다.
    async pump() {
      if (!popups || first || showing || checking || panelOpen()) return;
      if (!nextToShow(view, shown)) return;
      if (otherOpen()) { later(); return; }
      // 띄울 곳인가(먼치킨 창은 송출이 이어지는 중이면 최대 60초 기다린다) — 묻는 동안 바뀐 것은 다시 본다
      checking = true;
      let mine = false;
      try { mine = (await here()) === true; } catch { mine = false; } finally { checking = false; }
      if (!mine || showing || panelOpen()) return;
      const m = nextToShow(view, shown);
      if (!m) return;
      if (otherOpen()) { later(); return; }
      shown.add(m.id); showing = m.id;
      if (startIds.has(m.id)) { try { startup?.mark?.(); } catch {} }
      const left = view.msgs.filter((x) => !x.seen && x.id !== m.id).length;
      let answer = 'later';
      try {
        const onAir = await Promise.resolve(live()).catch(() => false);
        const fn = onAir ? show.card : show.dialog;
        answer = typeof fn === 'function' ? await fn(m, {left}) : 'later';
      } catch { answer = 'later'; }
      if (answer === 'ok') await c.confirm(m.id);
      // 닫기(나중에 보기)는 확인이 아니다 — 지금 안 읽은 것은 이번에 켠 동안 더 띄우지 않는다(봉투 단추에서 본다)
      else for (const x of view.msgs) if (!x.seen) shown.add(x.id);
      showing = null;
      void c.pump();
    }
  };
  return c;
}

// ── 화면 ──
const CSS_ID = 'op-messages-css';
// 머리줄 안이라 manager.css 의 'header div{display:flex}' 를 받는다 → 칸마다 display 를 적는다.
// 방송 중 카드는 머리줄(header) 아래 44px — 상황판 오른쪽 위의 [목록 ›]을 가리지 않게(무대 그림 오른쪽 빈 곳). 오른쪽은 ⋯ 단추 끝에 맞춘다.
// 기준값은 화이트 갤러리(wg-theme.css — 봇 프로그램)의 이름, 없으면 예전 이름(tokens) · 숫자 배지는 ⋯ 의 새 소식 점과 같은 파란색(어두운 화면에서도 글자 대비 4.5:1 넘게 — 바탕색 글자)
const CSS = `
.opm-open{position:relative;display:inline-grid;place-items:center;width:36px;min-width:36px;height:36px;min-height:36px;margin-left:2px;padding:0;border:0;border-radius:var(--wg-r-m,10px)!important;background:none;color:var(--wg-ink-2,var(--muted));box-shadow:none;cursor:pointer}
.opm-open:hover,.opm-open[aria-expanded=true]{background:var(--wg-wall,var(--soft));color:var(--wg-ink,var(--ink));border:0}
.opm-open svg{width:20px;height:20px}
.opm-open:focus-visible{outline:2px solid var(--design-focus,#6B46E5);outline-offset:2px}
.opm-count{position:absolute;top:2px;right:0;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:var(--wg-accent,#6B46E5);color:var(--wg-paper,#fff);font-size:12px;font-weight:800;line-height:18px;letter-spacing:0;text-align:center;box-shadow:0 0 0 2px var(--wg-paper,#fff)}
.opm-count[hidden]{display:none}
.opm-panel{display:block;position:absolute;top:calc(100% + 6px);right:0;z-index:50;box-sizing:border-box;width:min(380px,calc(100vw / var(--page-zoom,1) - 120px));max-height:calc(100vh / var(--page-zoom,1) - 80px);overflow:hidden auto;overscroll-behavior:contain;padding:6px;border-radius:var(--wg-r-l,14px);background:var(--wg-paper,var(--surface));color:var(--wg-ink,var(--ink));box-shadow:var(--wg-pop,0 12px 32px #10172a24);text-align:left}
.opm-panel[hidden]{display:none}
.opm-panel:focus{outline:none}.opm-panel:focus-visible{outline:2px solid var(--design-focus,#6B46E5);outline-offset:2px}
.opm-head{display:flex;align-items:baseline;gap:8px;padding:10px 12px 8px}
.opm-head h2{margin:0;font-size:15px;font-weight:750;letter-spacing:-.01em}
.opm-head span{font-size:13px;color:var(--wg-ink-3,var(--muted))}
.opm-list{display:grid;gap:4px;margin:0;padding:0;list-style:none}
.opm-item{padding:12px;border-radius:var(--wg-r-m,10px)}
.opm-item[data-state=new]{background:var(--wg-accent-soft,var(--blue-soft))}
.opm-item+.opm-item[data-state=seen]{box-shadow:inset 0 1px 0 var(--wg-hair,var(--line))}
.opm-meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin:0;font-size:13px;color:var(--wg-ink-2,var(--muted))}
.opm-meta b{color:var(--wg-ink,var(--ink));font-weight:700}
.opm-tag{margin-left:auto;font-weight:700;white-space:nowrap}
.opm-item[data-state=new] .opm-tag{color:var(--wg-accent-ink,var(--ink))}
.opm-item[data-state=seen] .opm-tag{color:var(--wg-ok,var(--good))}
.opm-body{margin:6px 0 0;font-size:15px;line-height:1.6;color:var(--wg-ink,var(--ink));white-space:pre-wrap;overflow-wrap:anywhere}
.opm-item .opm-ok{margin-top:10px}
.opm-ok{min-height:36px;padding:0 16px;font-size:14px;font-weight:700}
.opm-empty{margin:0;padding:18px 12px 8px;font-size:15px;font-weight:650;color:var(--wg-ink,var(--ink))}
.opm-empty+p{margin:0;padding:0 12px 10px;font-size:13px;color:var(--wg-ink-2,var(--muted));line-height:1.5}
.opm-foot{margin:6px 0 0;padding:10px 12px 6px;font-size:13px;line-height:1.5;color:var(--wg-ink-2,var(--muted));box-shadow:inset 0 1px 0 var(--wg-hair,var(--line))}
dialog.opm-dialog{width:min(480px,94vw)}
dialog.opm-dialog h2{margin:0 0 6px;font-size:17px}
dialog.opm-dialog .opm-text{max-height:min(46vh,360px);overflow:auto;margin:12px 0 0;padding:14px 16px;border-radius:12px;background:var(--wg-wall,var(--soft));color:var(--wg-ink,var(--ink));font-size:15px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
dialog.opm-dialog .opm-left{margin:10px 0 0;font-size:13px;color:var(--wg-ink-2,var(--muted))}
dialog.opm-dialog .opm-left:empty{display:none}
.opm-card{display:block;position:absolute;top:calc(100% + 44px);right:14px;z-index:45;box-sizing:border-box;width:min(360px,calc(100vw / var(--page-zoom,1) - 120px));padding:12px 14px 14px;border-radius:var(--wg-r-l,14px);background:var(--wg-paper,var(--surface));color:var(--wg-ink,var(--ink));box-shadow:var(--wg-pop,0 12px 32px #10172a24);text-align:left;animation:opm-in .2s ease}
.opm-card-head{display:flex;align-items:center;gap:8px}
.opm-card-head strong{flex:1;font-size:14px;font-weight:750}
.opm-x{display:grid;place-items:center;width:32px;min-width:32px;height:32px;min-height:32px;padding:0;border:0;border-radius:8px!important;background:none;color:var(--wg-ink-2,var(--muted));font-size:15px;box-shadow:none;cursor:pointer}
.opm-x:hover{background:var(--wg-wall,var(--soft));color:var(--wg-ink,var(--ink))}
.opm-card .opm-meta{margin-top:2px}
.opm-card .opm-text{max-height:9.6em;overflow:auto;margin:8px 0 0;font-size:14px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.opm-card .opm-row{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:12px}
.opm-card .opm-row small{flex:1;font-size:13px;color:var(--wg-ink-2,var(--muted))}
@keyframes opm-in{from{opacity:0;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.opm-card{animation:none}}
`;
// 봉투(선 아이콘 — 화이트 갤러리 아이콘과 같은 굵기)
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="m4 7.5 8 5.6 8-5.6"/></svg>';

function ensureCss(doc) {
  if (doc.getElementById(CSS_ID)) return;
  const s = doc.createElement('style'); s.id = CSS_ID; s.textContent = CSS;
  (doc.head || doc.body).append(s);
}
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (doc, cls, text) => { const b = el(doc, 'button', cls, text); b.type = 'button'; return b; };
// 보낸 이 · 보낸 때 줄
function metaLine(doc, m, now, tag = null) {
  const p = el(doc, 'p', 'opm-meta');
  const time = el(doc, 'time', null, whenText(m.at, now));
  try { time.dateTime = new Date(m.at).toISOString(); } catch {}
  p.append(el(doc, 'b', null, OPM_TEXT.from), time);
  if (tag) p.append(el(doc, 'span', 'opm-tag', tag));
  return p;
}
// 방송 중인가(엔진의 방 상태 — 열쇠 없이 되는 /api/open-room). 모르면 방송이 아닌 것으로.
export async function isLive(fetchImpl = globalThis.fetch) {
  try { const r = await fetchImpl('/api/open-room', {cache: 'no-store'}); return r.ok ? roomLive(await r.json()) : false; } catch { return false; }
}

// 봇 방송 관리 창에 붙인다. popups: 처음 보는 것을 띄울까(본 창·송출 안 먼치킨 화면 — 따로 연 관리 창은 봉투 단추·알림칸만). → {open(), refresh(), controller} | null(다리가 없음)
//  here(): 지금 띄울 곳인가(송출 한 창 설계 5.13 — 기본은 엔진에 묻는다 big-window-owner.js bigWindowHere)
//  startup: 이 화면의 켤 때 표시(송출 한 창 9 고치기 2 — 2026-12-06 조정자 판정 R29 · 기본은 big-window-owner.js startupRun)
export function installOpMessages({win = globalThis.window, doc = globalThis.document, popups = true, live = () => isLive(win?.fetch?.bind(win)), here = () => bigWindowHere(), startup = startupRun} = {}) {
  const bridge = win?.studioWindow;
  if (typeof bridge?.opMessages !== 'function' || !doc?.body) return null;
  if (win.junOpMessages) return win.junOpMessages;
  ensureCss(doc);
  const actions = doc.querySelector('.workspace>header>.header-actions') || doc.querySelector('.header-actions');
  if (!actions) return null;
  const now = () => Date.now();
  // 봉투 단추(⋯ 바로 앞)와 알림칸
  const open = btn(doc, 'opm-open');
  open.id = 'opm-open'; open.innerHTML = MAIL_ICON; open.title = OPM_TEXT.panel + ' (' + OPM_TEXT.panelSub + ')';
  open.setAttribute('aria-haspopup', 'dialog'); open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'opm-panel');
  const count = el(doc, 'b', 'opm-count'); count.hidden = true; count.setAttribute('aria-hidden', 'true'); open.append(count);
  const panel = el(doc, 'div', 'opm-panel'); panel.id = 'opm-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-labelledby', 'opm-panel-title'); panel.tabIndex = -1;
  const more = doc.getElementById('more-toggle');
  if (more && more.parentElement === actions) actions.insertBefore(open, more); else actions.append(open);
  actions.append(panel);
  let card = null, cardDone = null;

  function paintButton(view) {
    const n = view.unread;
    count.textContent = n > 9 ? '9+' : String(n); count.hidden = n === 0;
    open.setAttribute('aria-label', OPM_TEXT.label(n)); open.dataset.unread = n > 0 ? '1' : '0';
  }
  function paintPanel(view) {
    const head = el(doc, 'div', 'opm-head'), h = el(doc, 'h2', null, OPM_TEXT.panel); h.id = 'opm-panel-title';
    head.append(h, el(doc, 'span', null, OPM_TEXT.panelSub));
    const parts = [head];
    if (!view.msgs.length) parts.push(el(doc, 'p', 'opm-empty', OPM_TEXT.empty), el(doc, 'p', null, OPM_TEXT.emptySub));
    else {
      const list = el(doc, 'ol', 'opm-list');
      for (const m of view.msgs) {
        const li = el(doc, 'li', 'opm-item'); li.dataset.state = m.seen ? 'seen' : 'new'; li.dataset.id = String(m.id);
        li.append(metaLine(doc, m, now(), m.seen ? OPM_TEXT.seen + ' ✓' : OPM_TEXT.fresh), el(doc, 'p', 'opm-body', m.body));
        if (!m.seen) { const ok = btn(doc, 'primary opm-ok', OPM_TEXT.ok); ok.dataset.opmOk = String(m.id); li.append(ok); }
        list.append(li);
      }
      parts.push(list);
    }
    parts.push(el(doc, 'p', 'opm-foot', OPM_TEXT.noReply));
    panel.replaceChildren(...parts);
  }
  const panelOpen = () => !panel.hidden;
  // 알림칸에 보인 안 읽은 메시지는 따로 띄우지 않는다(이미 봤다 — 안 읽은 채로 남는다)
  const sawInPanel = (view) => { for (const m of view.msgs) if (!m.seen) c.shown.add(m.id); };
  function setPanel(on) {
    if (on === panelOpen()) return;
    // ⋯ 메뉴가 열려 있으면 먼저 닫는다(겹치지 않게 — ⋯ 단추를 대신 눌러 manager.js 가 닫는다)
    const moreMenu = doc.getElementById('more-menu');
    if (on && moreMenu && !moreMenu.hidden) doc.getElementById('more-toggle')?.click();
    panel.hidden = !on; open.setAttribute('aria-expanded', String(on));
    if (on) {
      // 카드로 떠 있던 것은 알림칸이 대신 보여 준다
      if (card) cardDone?.('later');
      paintPanel(c.view); sawInPanel(c.view);
      // 초점은 칸 자체로(첫 [확인했어요]에 두면 Enter 한 번에 잘못 눌릴 수 있다) — Tab 으로 안의 단추로 간다
      try { panel.focus({preventScroll: true}); } catch {}
    } else void c.pump();
  }
  open.addEventListener('click', (e) => { e.stopPropagation(); setPanel(!panelOpen()); if (panelOpen()) void c.refresh(); });
  panel.addEventListener('click', async (e) => {
    e.stopPropagation();
    const b = e.target.closest?.('[data-opm-ok]'); if (!b || b.disabled) return;
    b.disabled = true;
    await c.confirm(Number(b.dataset.opmOk));
    try { panel.focus({preventScroll: true}); } catch {}
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); setPanel(false); try { open.focus(); } catch {} } });
  // 바깥을 누르면 닫는다 — 잡는 단계(capture)에서 본다: ⋯ 단추처럼 누름을 멈추는(stopPropagation) 단추를 눌러도 닫히게
  doc.addEventListener('click', (e) => { if (panelOpen() && !panel.contains(e.target) && !open.contains(e.target)) setPanel(false); }, true);

  // 가운데 창(방송 중이 아닐 때) — 봇의 묻는 창 틀
  function dialog(m, {left = 0} = {}) {
    return new Promise((resolve) => {
      const d = el(doc, 'dialog', 'ask-dialog opm-dialog'); d.setAttribute('aria-labelledby', 'opm-dialog-title');
      const h = el(doc, 'h2', null, OPM_TEXT.title); h.id = 'opm-dialog-title';
      const text = el(doc, 'div', 'opm-text', m.body);
      const ok = btn(doc, 'primary opm-ok', OPM_TEXT.ok);
      const row = el(doc, 'div', 'ask-actions'); row.append(ok);
      d.append(h, metaLine(doc, m, now()), text, el(doc, 'p', 'opm-left', left > 0 ? OPM_TEXT.more(left) : ''), row);
      let done = false;
      const end = (answer) => { if (done) return; done = true; try { if (d.open) d.close(); } catch {} d.remove(); resolve(answer); };
      ok.addEventListener('click', () => end('ok'));
      d.addEventListener('cancel', (e) => { e.preventDefault(); end('later'); });
      d.addEventListener('close', () => end('later'));
      doc.body.append(d);
      try { d.showModal(); } catch { d.setAttribute('open', ''); }
      try { ok.focus(); } catch {}
    });
  }
  // 작은 카드(방송 중) — 창을 막지 않는다(초점도 가져가지 않는다)
  function cardShow(m, {left = 0} = {}) {
    return new Promise((resolve) => {
      // 칸은 div(봇 창의 aside 는 왼쪽 메뉴 모양을 받는다) — role=region + 읽어 주기(polite)
      const box = el(doc, 'div', 'opm-card'); box.setAttribute('role', 'region'); box.setAttribute('aria-labelledby', 'opm-card-title'); box.setAttribute('aria-live', 'polite');
      const head = el(doc, 'div', 'opm-card-head'), t = el(doc, 'strong', null, OPM_TEXT.title); t.id = 'opm-card-title';
      const x = btn(doc, 'opm-x', '✕'); x.setAttribute('aria-label', OPM_TEXT.later); x.title = OPM_TEXT.later;
      head.append(t, x);
      const ok = btn(doc, 'primary opm-ok', OPM_TEXT.ok);
      const row = el(doc, 'div', 'opm-row'); row.append(el(doc, 'small', null, left > 0 ? OPM_TEXT.more(left) : ''), ok);
      box.append(head, metaLine(doc, m, now()), el(doc, 'p', 'opm-text', m.body), row);
      let done = false;
      const end = (answer) => { if (done) return; done = true; box.remove(); card = null; cardDone = null; resolve(answer); };
      ok.addEventListener('click', (e) => { e.stopPropagation(); end('ok'); });
      x.addEventListener('click', (e) => { e.stopPropagation(); end('later'); });
      card = box; cardDone = end;
      (actions.closest('header') || actions).append(box);
    });
  }

  const c = createOpMessages({api: (action, id) => bridge.opMessages(action, id), live, popups, panelOpen, here, startup,
    otherOpen: () => Boolean(doc.querySelector(OTHER_OPEN)), show: {dialog, card: cardShow},
    paint: (view) => { paintButton(view); if (panelOpen()) { paintPanel(view); sawInPanel(view); } }});
  paintButton(c.view);
  bridge.onOpMessages?.(() => { void c.refresh(); });
  void c.refresh();
  // 7일이 지난 메시지가 빠지고 "오늘/어제"가 바뀌게 10분마다 다시 묻는다(본체 메모리만 읽는다 — 서버에 묻지 않는다)
  setInterval(() => { if (!doc.hidden) void c.refresh(); }, 10 * 60000);
  const api = {open: () => setPanel(true), close: () => setPanel(false), refresh: () => c.refresh(), controller: c};
  win.junOpMessages = api;
  return api;
}
// 메뉴 찾기·도우미의 '운영자 메시지'(tools.show('opmsgs')): 알림칸을 연다(아직 안 붙였으면 붙인 뒤 — 띄우기 없이)
export function openOpMessages({win = globalThis.window, doc = globalThis.document} = {}) {
  const api = win?.junOpMessages || installOpMessages({win, doc, popups: false});
  api?.open();
  return Boolean(api);
}
