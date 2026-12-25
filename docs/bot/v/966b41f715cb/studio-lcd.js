// 송출 맨 위 줄 가운데 상태 표시창(LCD, 2026-11-17 A5-2): [● 방송 중] [시간] [청취자] [좋아요] [스푼].
// 새 값을 만들지 않는다 — 엔진 상태(/api/status)에 이미 있는 값만 읽는다.
//  · 방송 상태·시작 시각: status.broadcast.state / startedAt
//  · 끊김: status.broadcast.reconnecting·inputLost, status.alerts.active 의 audio·input 일 (맨 위 빨간 띠가 쓰는 값 그대로)
//  · 숫자: status.liveStats = /api/live-dashboard?kind=summary 의 {listeners, totalLikes, totalSpoons} (app.js 가 붙여 준다). 모르면 '—'.
// 화면 읽기 프로그램: 컨테이너는 role="status"지만 시간·숫자는 aria-live="off" — 첫 칸(방송 중/끊김 글)이 바뀔 때만 읽는다.
export const LCD_CELLS = Object.freeze([['listeners', '청취자'], ['likes', '좋아요'], ['spoons', '스푼']]);
const STATE_LABEL = Object.freeze({idle: '', live: '방송 중', trouble: '소리 끊김'});
const SOUND_TROUBLE_KINDS = Object.freeze(['audio', 'input']);
const DASH = '—';

const two = (n) => String(n).padStart(2, '0');
function elapsed(startedAt, now) {
  const at = Number(startedAt);
  if (!Number.isFinite(at) || at <= 0) return '';
  const s = Math.max(0, Math.floor((now - at) / 1000));
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
const count = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('en-US') : DASH);

// 마이크만 끊기고 노래(PC 소리)는 나가는 알림인가(2026-12-04 — 엔진 checkMic 이 쓰는 제목)
export const micOnlyAlert = (a) => a?.kind === 'input' && String(a.title || '').startsWith('마이크가 끊겼어요');
// → {state:'idle'|'live'|'trouble', time, cells:[{key,value,label}], trouble}
export function lcdModel(status, now = Date.now()) {
  const b = status?.broadcast || {}, stats = status?.liveStats || {};
  const streaming = b.state === 'streaming';
  let trouble = null;
  if (streaming) {
    const row = (Array.isArray(status?.alerts?.active) ? status.alerts.active : []).find((a) => SOUND_TROUBLE_KINDS.includes(a?.kind) && a?.level === 'error'); // 맨 위 빨간 띠(live-alerts.js)처럼 error 만
    if (b.reconnecting) trouble = '소리 송출이 끊겼어요';
    else if (b.inputLost) trouble = '소리 입력이 끊겼어요';
    else if (row) trouble = String(row.title || '소리가 끊겼어요');
  }
  const state = trouble ? 'trouble' : streaming ? 'live' : 'idle';
  const time = streaming ? elapsed(b.startedAt, now) || DASH : b.state === 'starting' ? '연결 중' : b.state === 'stopping' ? '종료 중' : b.state === 'failed' ? '방송 실패' : '방송 전';
  const values = {listeners: stats.listeners, likes: stats.totalLikes ?? stats.likes, spoons: stats.totalSpoons ?? stats.spoons};
  // ended(2026-11-20 송출 화이트 갤러리): 스푼에서 방송이 끝났다는 줄이 있으면 등 글이 "방송 끝남"(송출 프로그램의 paintLcd 만 쓴다)
  //  DJ 가 [방송 종료]를 누르면 엔진은 알림 줄을 지운 뒤 종료를 청한다 — 그 요청이 실패하면 줄 없이 failed 로 남는다. 그래서 엔진이 적어 둔 broadcast.endedBySpoon 도 본다(2026-11-21 마지막 고침 — 끝난 방송에 ON AIR 가 다시 켜지지 않게).
  const ended = b.endedBySpoon === true || (Array.isArray(status?.alerts?.active) ? status.alerts.active : []).some((a) => a?.kind === 'ended');
  // open: 스푼 방송이 열려 있나 — 송출 중이거나, 송출은 실패했어도(failed) 방송은 열려 있을 수 있을 때(이어서 송출할 수 있음 resumable · 방송 번호 liveId 가 남아 있음).
  //  엔진은 스푼에서 끝난 것을 알면 ended 줄과 함께 state 를 'failed' 로 둔다(studio-engine.mjs) — 그때는 열려 있지 않다.
  const open = !ended && (streaming || (b.state === 'failed' && (b.resumable === true || (b.liveId !== null && b.liveId !== undefined))));
  return {state, time, cells: LCD_CELLS.map(([key, label]) => ({key, value: count(streaming ? values[key] : undefined), label})), trouble, ended, open};
}
// 송출 프로그램(화이트 갤러리, 2026-11-20 — createLcd(doc, {wg:true}) 로 만든 표시창)에서만 다른 글: 등은 방송이 열려 있으면(model.open — 송출이 실패한 채 열려 있을 때도) 늘 "ON AIR"
// (끊김은 등 옆 꼬리가 말한다 — tailModel), 스푼에서 끝났으면 "방송 끝남", 이름표 "좋아요" → "하트"(값은 같은 totalLikes).
const WG_LAMP = 'ON AIR', WG_ENDED = '방송 끝남', WG_LABEL = Object.freeze({likes: '하트'});
// 송출이 멈췄는데 방송은 열려 있을 때(model.open · 송출 중 아님 — 이어서 송출할 수 있거나 방송 번호가 남음) 시간 칸의 회색 알약 글(2026-11-21 사용자 "다 추천대로" — 편리함 점검 정할 것 3).
//  예전 글 "방송 실패"는 ON AIR 등과 함께 보여 방송이 살아 있는지 헷갈렸다. 방송이 닫힌 진짜 실패 · 스푼이 끝낸 방송(방송 끝남)은 지금 글 그대로. 값(lcdModel.time)은 그대로 — 송출 표시창 칠하기에서만
export const WG_STOPPED = '송출 멈춤';
// 등 옆 꼬리(송출 프로그램): 방송은 열려 있지만 손볼 일이 있을 때 한 낱말. view = live-alerts.js alertView 결과(첫 줄이 가장 급함 — 띠와 같은 view), protect = {show}.
//  → {kind, text, level:'error'|'warn'} | null. ended 줄이 있으면 꼬리 대신 등이 말한다(null).
const TAIL_TEXT = Object.freeze({quiet: '소리 없음', net: '인터넷 불안정', session: '계정 연결 끊김', events: '계정 연결 끊김'});
export function tailModel(view, protect) {
  const rows = Array.isArray(view?.rows) ? view.rows : [];
  if (rows.some((r) => r?.kind === 'ended')) return null;
  const first = rows[0];
  if (!first) return protect?.show ? {kind: 'protect', text: PROTECT_TEXT.main, level: 'warn'} : null;
  const kind = String(first.kind), title = String(first.title || ''), level = first.level === 'warn' ? 'warn' : 'error';
  let text = TAIL_TEXT[kind] || '';
  if (!text && SOUND_TROUBLE_KINDS.includes(kind) && level === 'error') text = micOnlyAlert(first) ? '마이크 끊김' : '소리 끊김';
  if (!text && kind === 'engine' && view?.resume) text = '소리 끊김';
  if (!text && kind === 'engine' && title.includes('다시 붙는 중')) text = '다시 붙는 중';
  if (!text) text = title.split(' — ')[0].trim();
  return {kind, text, level};
}
// 방송 종료 묻는 창 위 숫자(송출 프로그램): 지금 듣는 청취자 · 방송 시간 · 받은 스푼 — 상태 표시창이 쓰는 값 그대로, 모르는 것은 뺀다(다 모르면 빈 목록 = 줄 없음).
export function stopSummary(model) {
  if (!model || model.state === 'idle') return [];
  const cell = (key) => model.cells?.find((c) => c.key === key)?.value, known = (v) => typeof v === 'string' && v !== '' && v !== DASH;
  return [[cell('listeners'), '지금 듣는 청취자'], [model.time, '방송 시간'], [cell('spoons'), '받은 스푼']].filter(([v]) => known(v));
}

function make(doc, tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function setText(node, text) { if (node && node.textContent !== text) node.textContent = text; }
function build(root) {
  const doc = root.ownerDocument;
  root.classList.add('lcd'); root.setAttribute('role', 'status'); root.setAttribute('aria-label', '방송 상태');
  const rec = make(doc, 'span', 'rec'); rec.setAttribute('aria-hidden', 'true');
  const first = make(doc, 'div', 'lcd-cell lcd-live'); first.append(rec, make(doc, 'span', 'lcd-state'));
  const time = make(doc, 'span', 'lcd-time'); time.setAttribute('aria-live', 'off');
  const clock = make(doc, 'div', 'lcd-cell lcd-clock'); clock.append(time);
  root.append(first, clock);
  for (const [key, label] of LCD_CELLS) {
    const cell = make(doc, 'div', 'lcd-cell lcd-stat'); cell.dataset.key = key; cell.setAttribute('role', 'group'); cell.setAttribute('aria-live', 'off');
    const v = make(doc, 'span', 'lcd-v', DASH); v.dataset.roll = '1'; // 숫자가 바뀌면 바뀐 자리만 굴러 올라옴(대격변 묶음 1 — mk-feel.js)
    cell.append(v, make(doc, 'span', 'lcd-k', label)); root.append(cell);
  }
}
// 칸은 처음 한 번만 만들고, 그 뒤에는 바뀐 글·속성만 쓴다(1초마다 불러도 화면 읽기 프로그램·배치가 흔들리지 않게)
export function paintLcd(root, model) {
  if (!root || !model) return;
  if (!root.querySelector('.lcd-time')) build(root);
  if (root.dataset.state !== model.state) root.dataset.state = model.state;
  const wg = root.dataset.wg === '1';
  if (wg) { const e = model.ended ? '1' : '0'; if (root.dataset.ended !== e) root.dataset.ended = e; }
  const first = root.querySelector('.lcd-live'), text = wg ? (model.ended ? WG_ENDED : model.open ? WG_LAMP : '') : model.trouble || STATE_LABEL[model.state] || '';
  if (first.hidden !== !text) first.hidden = !text;
  setText(first.querySelector('.lcd-state'), text);
  if (first.title !== text) first.title = text;
  setText(root.querySelector('.lcd-time'), wg && model.open && model.state === 'idle' ? WG_STOPPED : model.time);
  for (const cell of model.cells) {
    const node = root.querySelector(`.lcd-stat[data-key="${cell.key}"]`);
    if (!node) continue;
    const label = (wg && WG_LABEL[cell.key]) || cell.label;
    setText(node.querySelector('.lcd-v'), cell.value); setText(node.querySelector('.lcd-k'), label);
    // 이름표가 줄어드는 좁은 창에서도 뜻이 남게: 칸마다 읽을 이름(title·aria-label)과 한 글자 단서(data-short)
    const name = `${label} ${cell.value}`;
    if (node.getAttribute('aria-label') !== name) { node.setAttribute('aria-label', name); node.title = name; }
    const k = node.querySelector('.lcd-k'); if (k.dataset.short !== label[0]) k.dataset.short = label[0];
  }
}
// 방송 지키기(2026-11-17 P2 — 본체 cpu-watch.cjs): PC 가 꽉 차 우리 일을 줄이는 동안 상태 표시창 끝에 한 칸을 더한다(맨 위 줄에 새 띠를 만들지 않는다).
//  보이는 글은 다른 칸처럼 짧게 두 줄(위 굵은 글 · 아래 작은 글), 자세한 글(CPU % · 무엇을 줄였는지)은 이름표(title·aria-label).
//  칸은 처음 보호될 때 한 번 만들고, 그 뒤에는 숨김·이름표만 바꾼다. paintLcd 는 이 칸을 건드리지 않는다.
export const PROTECT_TEXT = Object.freeze({main: '소리 먼저 지켜요', sub: 'PC가 바빠요'});
export function protectTitle(percent) {
  const n = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  return `PC가 바빠서 방송 소리를 먼저 지키고 있어요(CPU ${n}%). 시청 화면은 느리게 보이고, 자동 박제는 쉬어요.`;
}
// view: {show, percent} (studio-mode.js createCpuBand().protectView()). root 가 아직 없으면(맨 위 줄을 만들기 전) 그냥 넘어간다.
export function paintProtect(root, view) {
  if (!root) return;
  let cell = root.querySelector('.lcd-protect');
  if (!view?.show) { if (cell && !cell.hidden) cell.hidden = true; return; }
  if (!cell) {
    const doc = root.ownerDocument;
    cell = make(doc, 'div', 'lcd-cell lcd-protect'); cell.setAttribute('role', 'group');
    cell.append(make(doc, 'span', 'lcd-protect-main', PROTECT_TEXT.main), make(doc, 'span', 'lcd-protect-sub', PROTECT_TEXT.sub));
    root.append(cell);
  }
  if (cell.hidden) cell.hidden = false;
  const title = protectTitle(view.percent);
  if (cell.title !== title) { cell.title = title; cell.setAttribute('aria-label', title); }
}
// 꼬리 칠하기(송출 프로그램): 등 칸 바로 뒤 한 칸 — 그림 + 글(색만으로 말하지 않는다). 처음 필요할 때 한 번 만들고 그 뒤에는 숨김·글만 바꾼다. title = 마우스를 올리면 보이는 긴 글.
const TAIL_ICON = Object.freeze({
  sound: '<path d="M2 2l20 20"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><path d="M12 19v3"/>',
  quiet: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
  net: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
  link: '<path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><path d="M8 2v3"/><path d="M2 8h3"/><path d="M16 19v3"/><path d="M19 16h3"/>',
  again: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  protect: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  warn: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
});
const tailIcon = (tail) => tail.text === '소리 끊김' ? 'sound' : tail.text === '다시 붙는 중' ? 'again' : tail.kind === 'quiet' ? 'quiet' : tail.kind === 'net' ? 'net' : ['session', 'events'].includes(tail.kind) ? 'link' : tail.kind === 'protect' ? 'protect' : 'warn';
export function paintTail(root, tail, title = '') {
  if (!root) return;
  let el = root.querySelector('.lcd-tail');
  if (!tail) { if (el && !el.hidden) el.hidden = true; return; }
  if (!el) {
    const doc = root.ownerDocument;
    el = make(doc, 'div', 'lcd-cell lcd-tail');
    const ico = make(doc, 'span', 'lcd-tail-ico'); ico.setAttribute('aria-hidden', 'true');
    el.append(ico, make(doc, 'span', 'lcd-tail-text'));
    const lamp = root.querySelector('.lcd-live'); if (lamp?.after) lamp.after(el); else root.append(el);
  }
  if (el.hidden) el.hidden = false;
  if (el.dataset.level !== tail.level) el.dataset.level = tail.level;
  const icon = tailIcon(tail), ico = el.querySelector('.lcd-tail-ico');
  if (ico.dataset.icon !== icon) { ico.dataset.icon = icon; ico.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TAIL_ICON[icon]}</svg>`; }
  setText(el.querySelector('.lcd-tail-text'), tail.text);
  const tip = title || tail.text; if (el.title !== tip) el.title = tip;
}
// wg(2026-11-20): 송출 프로그램의 화이트 갤러리 표시창(등 "ON AIR" · 꼬리 · "하트"). 통합판은 예전 그대로(wg 없이).
export function createLcd(doc = document, {wg = false} = {}) {
  const root = doc.createElement('div'); root.id = 'studioLcd';
  if (wg) root.dataset.wg = '1';
  paintLcd(root, lcdModel(null));
  return root;
}
