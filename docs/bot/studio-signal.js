// 연결 신호등(2026-12-12 대격변 묶음 6 — 송출 프로그램만): 맨 위 상태 표시창(LCD) 끝에 점 네 개 — 스푼 · 송출 · 인터넷 · 봇.
// 새 값을 만들지 않는다 — 이미 있는 값만 읽는다(studio-lcd.js 와 같은 방식).
//  · 스푼(송출 계정): status.bridge.paired·transportReady + 알림 session·events(계정 끊김)
//  · 송출(방송 소리): status.broadcast.state·reconnecting·inputLost + 알림 audio·input(error) — 방송 중일 때만 색이 있다
//  · 인터넷: 브라우저 navigator.onLine + 알림 net(송출이 자주 끊김) + 상태 묻기(/api/status) 실패
//  · 봇: 송출의 봇 연결 칩(studio-program.js — .bot-link-chip data-state)
// 색: ok(초록) · wait(노랑 — 다시 잇는 중·확인 중) · bad(빨강 — 끊김) · off(회색 — 안 씀·방송 전). 빨강은 아주 조금(DESIGN.md) — 끊겼을 때만.
// 끊기면 점 옆에 짧은 글 "다시 잇는 중"(엔진이 스스로 다시 잇는 중일 때) 또는 "끊김", 아니면 한 낱말(좋음·연결 전). 누르면 네 줄 설명 창이 열린다.
export const SIGNALS = Object.freeze([['spoon', '스푼'], ['send', '송출'], ['net', '인터넷'], ['bot', '봇']]);
const LEVEL_WORD = Object.freeze({ok: '좋아요', wait: '다시 잇는 중', bad: '끊겼어요', off: '쉬는 중'});
const rowsOf = (status) => (Array.isArray(status?.alerts?.active) ? status.alerts.active : []);

// → {items:[{key,label,level,text}], worst:'ok'|'wait'|'bad'|'off', note:''|'다시 잇는 중'|'끊김'}
//  input = {status, fetchFails(연속 실패 수), online(navigator.onLine), botState('online'|'offline'|'unlinked'|'checking'|undefined)}
export function signalModel({status = null, fetchFails = 0, online = true, botState} = {}) {
  const alerts = rowsOf(status), has = (kind, level) => alerts.some((a) => a?.kind === kind && (!level || a?.level === level));
  const b = status?.broadcast || {}, bridge = status?.bridge || {}, engineDown = fetchFails >= 3;
  const streaming = b.state === 'streaming';
  const items = [];
  // 스푼
  {
    let level, text;
    if (engineDown) { level = 'wait'; text = '먼치킨 LIVE 속 엔진이 답하지 않아 확인하고 있어요.'; }
    else if (!status) { level = 'wait'; text = '확인하고 있어요.'; }
    else if (has('session') || has('events')) { level = 'bad'; text = '송출 계정 연결이 끊겼어요. ⋯ 메뉴 [연결 다시 잇기]를 눌러 주세요.'; }
    else if (bridge.paired && bridge.transportReady) { level = 'ok'; text = '송출 계정이 스푼과 이어져 있어요.'; }
    else if (bridge.paired) { level = 'wait'; text = '송출 계정을 스푼과 잇는 중이에요.'; }
    else { level = 'off'; text = '송출 계정이 아직 로그인되지 않았어요.'; }
    items.push({key: 'spoon', label: '스푼', level, text});
  }
  // 송출(방송 소리)
  {
    let level, text;
    const soundBad = alerts.find((a) => ['audio', 'input'].includes(a?.kind) && a?.level === 'error');
    if (!streaming) { level = b.state === 'starting' ? 'wait' : 'off'; text = b.state === 'starting' ? '방송 소리를 잇는 중이에요.' : '방송 전이에요. 방송을 시작하면 소리 연결을 보여 줘요.'; }
    else if (b.reconnecting) { level = 'wait'; text = '방송 소리가 잠깐 끊겨 다시 잇는 중이에요. 저절로 이어져요.'; }
    else if (b.inputLost || soundBad) { level = 'bad'; text = String(soundBad?.title || '소리 입력이 끊겼어요.'); }
    else { level = 'ok'; text = '방송 소리가 잘 나가고 있어요.'; }
    items.push({key: 'send', label: '송출', level, text});
  }
  // 인터넷
  {
    let level, text;
    if (online === false) { level = 'bad'; text = '이 PC 의 인터넷이 끊겼어요. 공유기·랜선을 확인해 주세요.'; }
    else if (has('net')) { level = 'wait'; text = '인터넷이 불안정해요. 송출이 자주 다시 이어지고 있어요.'; }
    else { level = 'ok'; text = '인터넷이 이어져 있어요.'; }
    items.push({key: 'net', label: '인터넷', level, text});
  }
  // 봇
  {
    const map = {online: ['ok', '봇 프로그램(먼치킨)과 이어져 있어요.'], offline: ['off', '봇이 꺼져 있어요. 송출만으로도 방송할 수 있어요.'],
      unlinked: ['wait', '먼치킨이 켜져 있지만 송출과 이어지지 않았어요. 먼치킨을 업데이트해 주세요.'], checking: ['wait', '봇 연결을 확인하고 있어요.']};
    const [level, text] = map[botState] || map.checking;
    items.push({key: 'bot', label: '봇', level, text});
  }
  const worst = items.some((i) => i.level === 'bad') ? 'bad' : items.some((i) => i.level === 'wait') ? 'wait' : items.some((i) => i.level === 'ok') ? 'ok' : 'off';
  // 짧은 글: 끊긴 것이 있으면 "끊김", 방송 소리를 다시 잇는 중이면 "다시 잇는 중"(꼬리 글과 겹치지 않게 방송 소리·스푼·인터넷만 — 봇 확인 중은 글 없이 점만)
  const note = worst === 'bad' ? '끊김' : items.some((i) => i.level === 'wait' && i.key !== 'bot') ? '다시 잇는 중' : '';
  // 한 낱말(2026-12-12 사용성 점검 15 — "점 4개가 뭘 뜻하는지 글이 없어요"): 짧은 글이 없을 때도 점 옆에 늘 한 낱말
  //  끊김 → 나쁨 · 다시 잇는 중 → 보통 · 송출 계정 로그인 전 → 연결 전 · 그 밖 → 좋음
  const word = worst === 'bad' ? '나쁨' : note ? '보통' : items[0].level === 'off' ? '연결 전' : '좋음';
  return {items, worst, note, word};
}
export const signalLabel = (model) => model.items.map((i) => `${i.label} ${LEVEL_WORD[i.level]}`).join(', ');

function make(doc, tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
// 상태 표시창 안에 칸 하나(.lcd-signal): 단추(점 네 개 + 짧은 글) + 누르면 열리는 설명 창(네 줄)
export function createSignal(doc = document) {
  const cell = make(doc, 'div', 'lcd-cell lcd-signal');
  const button = make(doc, 'button', 'sig-button'); button.type = 'button'; button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-haspopup', 'true');
  const dots = make(doc, 'span', 'sig-dots'); dots.setAttribute('aria-hidden', 'true');
  for (const [key] of SIGNALS) { const d = make(doc, 'i', 'sig-dot'); d.dataset.key = key; d.dataset.level = 'off'; dots.append(d); }
  const note = make(doc, 'span', 'sig-note'); note.hidden = true;
  button.append(dots, note);
  const pop = make(doc, 'div', 'sig-pop'); pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '연결 상태');
  const title = make(doc, 'p', 'sig-pop-title', '연결 상태'), list = make(doc, 'ul', 'sig-list');
  for (const [key, label] of SIGNALS) {
    const li = make(doc, 'li', 'sig-row'); li.dataset.key = key; li.dataset.level = 'off';
    li.append(make(doc, 'i', 'sig-dot'), make(doc, 'b', 'sig-name', label), make(doc, 'span', 'sig-text', ''));
    list.append(li);
  }
  pop.append(title, list);
  cell.append(button, pop);
  const close = () => { if (pop.hidden) return; pop.hidden = true; button.setAttribute('aria-expanded', 'false'); };
  button.addEventListener('click', (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; button.setAttribute('aria-expanded', String(!pop.hidden)); });
  doc.addEventListener('pointerdown', (e) => { if (!cell.contains(e.target)) close(); });
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { close(); button.focus(); } });
  return cell;
}
export function paintSignal(cell, model) {
  if (!cell || !model) return;
  for (const item of model.items) {
    const dot = cell.querySelector(`.sig-dots .sig-dot[data-key="${item.key}"]`), row = cell.querySelector(`.sig-row[data-key="${item.key}"]`);
    if (dot && dot.dataset.level !== item.level) dot.dataset.level = item.level;
    if (row) { if (row.dataset.level !== item.level) row.dataset.level = item.level; const t = row.querySelector('.sig-text'); if (t.textContent !== item.text) t.textContent = item.text; }
  }
  if (cell.dataset.worst !== model.worst) cell.dataset.worst = model.worst;
  // 짧은 글(끊김·다시 잇는 중)이 있으면 그 글, 없으면 한 낱말(좋음·연결 전)
  const note = cell.querySelector('.sig-note'), shown = model.note || model.word || '';
  if (note.textContent !== shown) note.textContent = shown;
  note.hidden = !shown;
  const button = cell.querySelector('.sig-button'), label = '연결 상태: ' + signalLabel(model);
  if (button.getAttribute('aria-label') !== label) { button.setAttribute('aria-label', label); button.title = label + ' · 점 = 스푼 연결·방송 소리 상태예요. 누르면 자세히 봐요'; }
}
// 송출 화면에 붙이기: lcd(상태 표시창) 끝에 칸을 붙이고, 1초 상태(jun-input-status)·상태 실패(jun-status-fail)·인터넷 바뀜·봇 칩 바뀜마다 다시 칠한다.
export function mountSignal(lcd, {win = window, doc = document} = {}) {
  if (!lcd) return null;
  const cell = createSignal(doc); lcd.append(cell);
  let status = null, fails = 0;
  const botState = () => doc.querySelector('.bot-link-chip')?.dataset.state;
  const paint = () => paintSignal(cell, signalModel({status, fetchFails: fails, online: win.navigator?.onLine !== false, botState: botState()}));
  win.addEventListener('jun-input-status', (e) => { status = e.detail || null; fails = 0; paint(); });
  win.addEventListener('jun-status-fail', () => { fails += 1; paint(); });
  win.addEventListener('online', paint); win.addEventListener('offline', paint);
  paint();
  return {cell, pop: cell.querySelector('.sig-pop'), paint};
}
