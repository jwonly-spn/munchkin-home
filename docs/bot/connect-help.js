// 봇 연결 도움(2026-10-25 사용자 "스푼 API 권한이 새로 생길 때마다 다시 동의해야 하는데 사람들이 할 줄 몰라 · 컴퓨터를 아예 모르는 사람도 알 수 있게
//  봇 연결이 안 될 때·재연결 단추를 왼쪽 아래 같은 곳에 새로 만들고, 누르면 하는 방법도 볼 수 있게 · 가능하면 원클릭 · 웹 창에서 로그인해야 하면
//  안내 창을 띄워 무조건 방송용 계정으로 해야 한다고 강력히 주의").
//  - 왼쪽 줄 아래 "봇 연결" 단추(control-desk.js 가 붙인다). 고칠 일이 있으면 빨간 점.
//  - 누르면 이 창: 지금 상태 + [스푼 다시 연결] + [하는 방법 보기](그림 다섯 단계 · 그래도 안 될 때).
//  - 다시 연결이 필요할 때는 단추 한 번으로(원클릭): 창이 열리며 "방송하는 계정으로" 주의를 크게 보이고 4초 뒤 인터넷 창을 저절로 연다(지금 열기·취소).
//  - 다른 곳의 "스푼 연결/다시 연결" 단추(머리줄 띠·스푼 연결 화면)도 window.junConnectHelp.connect() 로 같은 주의를 거친다.
// 엔진·본체에 새로 묻는 것은 없다: studioWindow.spoonLink('status'|'connect'|'check') 와 GET /api/open-room 만 쓴다.
import {linkCard, missingText} from './spoon-link-ui.js';
import {wrongAccountText, josa} from './bot-shell.js';
// PC·휴대폰 기록 자동 잇기 상태 한 줄(2026-12-09 — sync-ui.js · 사진 후-3): 지금 상태 칸 바로 아래. 스위치가 꺼져 있으면 비운다.
import {syncLine, syncLineHtml, syncRoomNeedsAdopt} from './sync-ui.js';

const COUNT_SEC = 4;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const call = (action) => (window.studioWindow?.spoonLink ? Promise.resolve(window.studioWindow.spoonLink(action)) : Promise.resolve({available: false}));
const readRoom = async () => { try { const r = await fetch('/api/open-room', {cache: 'no-store'}); return r.ok ? await r.json() : {}; } catch { return {}; } };
// 다른 계정으로 연결된 것 같을 때 묻는 글(엔진 wrongAccount — owner: 기록의 방송 계정과 다름, changed: 이전에 연결했던 계정과 다름, studio: 송출 방송을 못 찾음)
//  → {kind, name, title, text, canConfirm(이 계정이 맞아요 단추)} 또는 null
export function accountAsk(r) {
  const w = r?.wrongAccount, kind = w?.kind;
  if (!['owner', 'changed', 'studio'].includes(kind)) return null;
  const name = typeof w.name === 'string' ? w.name.trim() : '';
  const title = kind === 'changed' ? '이전과 다른 계정으로 연결됐어요' : '방송 계정이 아닌 것 같아요';
  const text = kind === 'studio' ? wrongAccountText(w)
    : name ? (kind === 'owner' ? `이 기록의 방송 계정은 '${name}'${josa(name, '이에요', '예요')}. 방금 연결한 계정은 '${name}'${josa(name, '이', '가')} 아니에요. 지금 방송하는 계정이 맞나요?` : `이전에 연결했던 계정과 달라요. 방송 계정이 '${name}'${josa(name, '이', '가')} 맞다면 다시 연결해 주세요.`)
    : (kind === 'owner' ? '방금 연결한 계정이 이 기록의 방송 계정과 달라요. 지금 방송하는 계정이 맞나요?' : '이전에 연결했던 계정과 달라요. 지금 방송하는 계정으로 연결한 게 맞나요?');
  return {kind, name, title, text, canConfirm: kind !== 'studio'};
}

// 지금 봇 연결이 어떤지(왼쪽 줄 단추의 점·창의 첫 줄). s = spoonLink('status'), r = /api/open-room
//  → {show, tone: ok|busy|warn|bad, needsLink(다시 연결하면 풀리는 일), title, next, extra:[글], ask(계정 확인 질문)}
export function connectHealth(s, r = {}) {
  if (!s?.available) return {show: false, tone: 'ok', needsLink: false, title: '', next: '', extra: [], ask: null};
  const card = linkCard(s, r || {}, {bot: true}), missing = Array.isArray(s.missing) ? s.missing : [];
  const ask = s.enabled ? accountAsk(r) : null, wrong = ask ? ask.text : '';
  const lost = s.enabled && r?.lostLive ? '방송 중에 스푼 연결이 끊겨 봇이 멈췄어요.' : '';
  const needsLink = !s.connecting && (!s.linked || ['relink', 'scope'].includes(card.state) || missing.length > 0 || Boolean(wrong) || Boolean(lost));
  const extra = [ask ? '' : wrong, lost, missingText(missing), s.error ? String(s.error) : ''].filter(Boolean);
  let tone = 'ok';
  if (s.connecting) tone = 'busy';
  else if (needsLink || ['owner', 'duplicate', 'blocked', 'error'].includes(card.state)) tone = 'bad';
  // 자동 잇기가 맞추지 못해 봇이 방송에 들어가지 않고 기다림(방 상태 sync + needAdopt 글 — 검토 I3)
  else if (card.state === 'off' || syncRoomNeedsAdopt(r)) tone = 'warn';
  const title = s.connecting ? '인터넷 창에서 허용을 기다리는 중' : ask ? ask.title : missing.length && card.state !== 'relink' && card.state !== 'unlinked' ? '새 권한에 동의가 필요해요' : card.title;
  const next = s.connecting ? '인터넷 창에서 방송하는 스푼 계정으로 로그인하고 "허용"을 눌러 주세요.' : missing.length && s.linked ? '스푼에 새 기능(권한)이 생겼어요. [스푼 다시 연결]을 눌러 한 번 더 "허용"해 주세요.' : card.next;
  return {show: true, tone, needsLink, title, next, extra, state: card.state, ask};
}

const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/></svg>';

const WARN_HTML = `<div class="ch-warn-head"><span class="ch-warn-mark" aria-hidden="true">!</span><h3>꼭 <u>방송하는 스푼 계정</u>으로 로그인하고 "허용"을 눌러 주세요</h3></div>
  <ul class="ch-warn-list">
    <li><b>봇 계정(먼치킨)</b>으로 로그인하면 <b>안 돼요.</b></li>
    <li><b>부계정·다른 사람 계정</b>도 <b>안 돼요.</b> 그 계정의 방송에만 봇이 들어가요.</li>
    <li>인터넷 창에 <b>다른 계정이 이미 로그인</b>돼 있으면, 로그아웃하고 <b>방송하는 계정</b>으로 다시 로그인해 주세요.</li>
  </ul>`;

const GUIDE_HTML = `<ol class="ch-steps">
  <li><div class="ch-fig"><span class="ch-fake-btn">스푼 다시 연결</span><span class="ch-tag">눌러요</span></div>
    <div><b>먼치킨에서 [스푼 다시 연결]을 눌러요.</b><p>빨간 주의 글이 나오고, 몇 초 뒤 인터넷 창(크롬·엣지)이 저절로 열려요.</p></div></li>
  <li><div class="ch-fig ch-browser"><div class="ch-bar"><i></i><i></i><i></i><span>developers.spooncast.net</span></div><div class="ch-page"><b>스푼 로그인</b><span class="ch-ok">✓ 방송하는 계정</span><span class="ch-no">✕ 봇 계정 · 부계정</span></div></div>
    <div><b>인터넷 창에서 <u>방송하는 스푼 계정</u>으로 로그인해요.</b><p>이미 그 계정으로 로그인돼 있으면 이 단계는 건너뛰어요. 인터넷 창이 안 보이면 화면 맨 아래 작업 표시줄의 크롬·엣지를 눌러 보세요.</p></div></li>
  <li><div class="ch-fig ch-browser"><div class="ch-bar"><i></i><i></i><i></i><span>권한 동의</span></div><div class="ch-page"><span class="ch-check">☑ 채팅 보기·보내기</span><span class="ch-check">☑ 입장·후원 알림</span><span class="ch-check">☑ 새로 생긴 권한</span><span class="ch-fake-btn ch-small">허용</span></div></div>
    <div><b>권한 목록이 나오면 그대로 두고 "허용"을 눌러요.</b><p>새로 생긴 권한도 빼지 말아 주세요. 하나라도 빼면 봇 기능 일부가 안 돼요.</p></div></li>
  <li><div class="ch-fig ch-browser"><div class="ch-bar"><i></i><i></i><i></i><span>먼치킨</span></div><div class="ch-page"><b class="ch-done">✓ 연결됐어요</b></div></div>
    <div><b>"연결됐어요" 화면이 나오면 인터넷 창을 닫아도 돼요.</b></div></li>
  <li><div class="ch-fig"><span class="ch-state-pill"><span></span>방송을 기다리는 중</span></div>
    <div><b>먼치킨으로 돌아오면 위 상태가 바뀌어요.</b><p>"방송을 기다리는 중"이나 "방송 중"이면 끝이에요. 방송을 켜면 30초 안에 봇 계정이 들어와요(이 PC와 먼치킨은 켜 두세요).</p></div></li>
</ol>
<details class="ch-more"><summary>그래도 안 될 때</summary><ul>
  <li><b>인터넷 창이 안 열려요</b> — 화면 맨 아래 작업 표시줄에서 크롬·엣지를 눌러 보세요. 그래도 없으면 1~2분 뒤 [스푼 다시 연결]을 다시 눌러요.</li>
  <li><b>허용 화면에 다른 계정 이름이 보여요</b> — 그 화면(또는 스푼 웹)에서 로그아웃하고, 방송하는 계정으로 로그인한 뒤 다시 눌러요.</li>
  <li><b>연결됐는데 방송에 봇이 안 들어와요</b> — 먼치킨과 이 PC가 켜져 있어야 해요. 방송을 켜고 30초 기다려 보세요. 봇 계정(먼치킨)이 내 방송에서 차단돼 있으면 들어오지 못해요.</li>
  <li><b>"다른 PC에서 쓰는 중"이라고 나와요</b> — 스푼 계정 하나는 PC 한 대의 먼치킨에서만 일해요. 이 PC에서 쓰려면 띠의 [그래도 이 PC에서 쓰기]를 눌러요.</li>
  <li><b>그래도 안 돼요</b> — 오른쪽 위 ⋯ 메뉴의 [문제 보고 파일 만들기]로 파일을 만들어 디스코드 🐞오류-제보에 올려 주세요.</li>
</ul></details>`;

let dialog = null, button = null, last = {s: null, r: null, h: null}, wasConnecting = false, justLinked = false, countTimer = 0, countLeft = 0, pollTimer = 0, bgTimer = 0, armedOk = false, armTimer = 0, lastAskKey = '';

// "이 계정이 맞아요"(두 번 눌러 확인): 지금 연결한 계정을 이 기록의 방송 계정으로 정한다(엔진 POST /api/open-room/owner {confirm:true} — 예전과 같은 길)
async function confirmAccount(btn) {
  if (!armedOk) { armedOk = true; clearTimeout(armTimer); armTimer = setTimeout(() => { armedOk = false; paintDialog(); }, 5000); paintDialog(); return; }
  clearTimeout(armTimer); armedOk = false; if (btn) btn.disabled = true;
  try {
    const r = await fetch('/api/open-room/owner', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({confirm: true})});
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || '정하지 못했어요. 다시 눌러 주세요.');
    toast('지금 연결한 계정을 이 기록의 방송 계정으로 정했어요.');
  } catch (err) { toast(err.message); }
  await refresh();
}

function ensureCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href="/bot/connect-help.css"]')) return;
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/connect-help.css'; document.head.append(link);
}
function toast(text) { const t = document.getElementById('toast'); if (t) { t.textContent = text; t.classList?.add?.('show'); setTimeout(() => t.classList?.remove?.('show'), 3500); } }

async function refresh() {
  const [s, r] = await Promise.all([call('status').catch(() => ({available: false})), readRoom()]);
  if (wasConnecting && !s?.connecting && s?.linked) justLinked = true;
  wasConnecting = Boolean(s?.connecting);
  last = {s, r, h: connectHealth(s, r)};
  paintButton(); paintDialog();
  // 다른 계정으로 연결된 것 같으면 창을 한 번 저절로 띄워 묻는다(같은 질문은 한 번만, 다른 창이 열려 있으면 띄우지 않는다)
  const ask = last.h?.ask, askKey = ask ? ask.kind + '|' + ask.name : '';
  if (askKey && askKey !== lastAskKey && typeof document !== 'undefined' && !dialog?.open && !document.querySelector('dialog[open]')) { lastAskKey = askKey; void open(); }
  else if (!askKey) lastAskKey = '';
  return last;
}
function paintButton() {
  if (!button) return;
  const h = last.h; button.hidden = !h?.show;
  if (!h?.show) return;
  button.dataset.tone = h.tone;
  button.title = h.tone === 'bad' ? '봇 연결에 고칠 일이 있어요 — 눌러서 고쳐요' : h.tone === 'busy' ? '인터넷 창에서 허용을 기다리는 중이에요' : '봇 연결 상태 · 스푼 다시 연결 · 하는 방법';
}

function build() {
  ensureCss();
  dialog = document.createElement('dialog'); dialog.className = 'ch-dialog'; dialog.setAttribute('aria-labelledby', 'ch-title');
  dialog.innerHTML = `<div class="ch-head"><h2 id="ch-title">봇 연결</h2><button type="button" id="ch-close">닫기</button></div>
    <section class="ch-status" id="ch-status" aria-live="polite"></section>
    <div class="ch-sync" id="ch-sync"></div>
    <section class="ch-warn" id="ch-warn" role="alert" hidden>${WARN_HTML}<div class="ch-count" id="ch-count"></div></section>
    <div class="ch-actions"><button type="button" class="primary ch-big" id="ch-connect">스푼 다시 연결</button><button type="button" id="ch-guide-toggle" aria-expanded="false">하는 방법 보기</button><button type="button" id="ch-check">상태 다시 확인</button></div>
    <p class="ch-when"><b>이럴 때 눌러요</b> · 방송을 켰는데 봇이 안 들어와요 · "스푼 다시 연결" 띠가 떠요 · 업데이트 뒤 "새 권한" 안내가 떠요 · 스푼 계정을 바꿨어요</p>
    <section class="ch-guide" id="ch-guide" hidden><h3>하는 방법</h3>${GUIDE_HTML}</section>`;
  document.body.append(dialog);
  dialog.querySelector('#ch-close').onclick = () => dialog.close();
  dialog.querySelector('#ch-connect').onclick = () => void connect();
  dialog.querySelector('#ch-check').onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { const v = await call('check'); toast(v?.error ? '연결 서버에 아직 닿지 않아요. 저절로 다시 해 볼게요.' : '스푼 연결 상태를 다시 확인했어요.'); } catch (err) { toast(err.message); }
    b.disabled = false; await refresh();
  };
  const tg = dialog.querySelector('#ch-guide-toggle');
  tg.onclick = () => showGuide(dialog.querySelector('#ch-guide').hidden);
  dialog.addEventListener('close', () => { cancelCount(); clearInterval(pollTimer); pollTimer = 0; justLinked = false; });
}
function showGuide(open) {
  const g = dialog.querySelector('#ch-guide'), tg = dialog.querySelector('#ch-guide-toggle');
  g.hidden = !open; tg.textContent = open ? '하는 방법 접기' : '하는 방법 보기'; tg.setAttribute('aria-expanded', String(open));
  if (open) g.scrollIntoView?.({block: 'nearest'});
}
function paintDialog() {
  if (!dialog) return;
  const h = last.h || {}, s = last.s || {};
  const st = dialog.querySelector('#ch-status');
  const done = justLinked && !h.needsLink && s.linked, ask = h.ask;
  const html = ask
    ? `<div class="ch-line" data-tone="bad"><span class="ch-dot"></span><h3>${esc(ask.title)}</h3></div><p class="ch-ask-text">${esc(ask.text)}</p>
       <div class="ch-ask-actions"><button type="button" class="primary ch-big" data-ask="relink">${ask.name ? `'${esc(ask.name)}' 계정으로 다시 연결` : '방송 계정으로 다시 연결'}</button>${ask.canConfirm ? `<button type="button" data-ask="ok">${armedOk ? '한 번 더 누르면 이 계정으로 정해요' : '이 계정이 맞아요'}</button>` : ''}</div>
       ${ask.canConfirm ? '<p class="ch-note-muted">"이 계정이 맞아요"를 누르면 지금 연결한 계정을 이 기록의 방송 계정으로 정해요(계정을 바꿨을 때만 눌러 주세요).</p>' : ''}`
    : done
    ? `<div class="ch-line" data-tone="ok"><span class="ch-dot"></span><h3>✓ 연결됐어요!</h3></div><p>인터넷 창은 닫아도 돼요. 방송을 켜면 30초 안에 봇 계정이 들어와요.</p>`
    : `<div class="ch-line" data-tone="${esc(h.tone)}"><span class="ch-dot"></span><h3>${esc(h.title || '확인하는 중')}</h3></div>${h.next ? `<p>${esc(h.next)}</p>` : ''}${(h.extra || []).filter((x) => x !== h.next).map((x) => `<p class="ch-note">${esc(x)}</p>`).join('')}`;
  if (st.__html !== html) {
    st.__html = html; st.innerHTML = html;
    st.querySelector('[data-ask=relink]')?.addEventListener('click', () => void connect());
    st.querySelector('[data-ask=ok]')?.addEventListener('click', (e) => void confirmAccount(e.currentTarget));
  }
  // 위 칸에 이미 보이는 글(방 상태 sync 이면 엔진의 기다리는 글)은 상태 한 줄에서 다시 적지 않는다(검토 M4)
  const sy = dialog.querySelector('#ch-sync'), syHtml = syncLineHtml(syncLine(typeof window === 'undefined' ? null : window.junSync?.status?.() ?? null, {shown: ask || done ? '' : h.next || ''}), esc);
  if (sy.__html !== syHtml) { sy.__html = syHtml; sy.innerHTML = syHtml; }
  const c = dialog.querySelector('#ch-connect');
  c.textContent = s.connecting ? '허용을 기다리는 중…' : s.linked || s.relink ? '스푼 다시 연결' : '스푼 연결';
  c.disabled = Boolean(s.connecting) || countLeft > 0;
  c.classList.toggle('ch-urgent', Boolean(h.needsLink));
  dialog.querySelector('#ch-warn').hidden = !(countLeft > 0 || s.connecting);
}

function cancelCount() { clearInterval(countTimer); countTimer = 0; countLeft = 0; }
function paintCount() {
  const box = dialog.querySelector('#ch-count');
  box.innerHTML = countLeft > 0
    ? `<span class="ch-num">${countLeft}</span><span>초 뒤 인터넷 창이 열려요</span><button type="button" class="primary" id="ch-now">지금 열기</button><button type="button" id="ch-cancel">취소</button>`
    : '<span>인터넷 창을 열었어요. 화면 맨 아래 작업 표시줄에서 인터넷 창을 찾아 <b>방송하는 계정</b>으로 "허용"을 눌러 주세요.</span>';
  box.querySelector('#ch-now')?.addEventListener('click', () => { cancelCount(); void openBrowser(); });
  box.querySelector('#ch-cancel')?.addEventListener('click', () => { cancelCount(); paintDialog(); toast('취소했어요.'); });
}
async function openBrowser() {
  paintCount();
  try { await call('connect'); } catch (err) { toast(err.message); }
  await refresh();
  if (!pollTimer) pollTimer = setInterval(() => { if (dialog?.open) void refresh(); }, 2000);
}
// 다시 연결(원클릭): 창을 띄우고 "방송하는 계정으로" 주의를 크게 보인 뒤, 4초 뒤 인터넷 창을 연다. 이미 기다리는 중이면 주의만 다시 보인다.
export async function connect() {
  if (!dialog) build();
  if (!dialog.open) dialog.showModal();
  await refresh();
  if (last.s?.connecting) { paintCount(); paintDialog(); return; }
  if (!last.s?.available) { toast('지금은 스푼에 연결할 수 없어요.'); return; }
  cancelCount(); justLinked = false; countLeft = COUNT_SEC; paintCount(); paintDialog();
  countTimer = setInterval(() => {
    countLeft -= 1;
    if (countLeft <= 0) { cancelCount(); paintDialog(); void openBrowser(); return; }
    paintCount(); paintDialog();
  }, 1000);
}
// 창 열기. auto: 다시 연결하면 풀리는 일이면 바로 다시 연결을 시작한다(왼쪽 줄 단추 — 원클릭).
export async function open({auto = false, guide = false} = {}) {
  if (!dialog) build();
  if (!dialog.open) dialog.showModal();
  showGuide(guide);
  await refresh();
  if (!pollTimer) pollTimer = setInterval(() => { if (dialog?.open) void refresh(); }, 2000);
  // 다른 계정 질문이 있으면 먼저 묻는다(맞아요·다시 연결 중 DJ 가 고른다)
  if (auto && last.h?.needsLink && !last.h.ask && !last.s?.connecting) await connect();
}
// 왼쪽 줄 아래 단추(control-desk.js 가 자리를 준다). 상태는 화면이 보일 때 15초마다 본다(이 PC 안에서만 묻는다).
export function installConnectButton(host, makeButton) {
  if (button || !host) return null;
  ensureCss();
  button = makeButton(ICON, '봇 연결', () => void open({auto: true}));
  button.classList.add('ch-rail'); button.hidden = true; button.dataset.tone = 'ok';
  host.prepend(button);
  void refresh();
  bgTimer = setInterval(() => { if (typeof document === 'undefined' || document.hidden !== true) void refresh(); }, 15000);
  return button;
}
if (typeof window !== 'undefined') window.junConnectHelp = Object.freeze({open, connect, refresh});
