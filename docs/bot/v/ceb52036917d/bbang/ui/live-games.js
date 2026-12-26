// 스푼 럭키박스·퀴즈 열기(2026-12-21 지원 님 "우리 먼치킨 LIVE에도 있던 선물상자랑 퀴즈 열기 이거 기능 안만들어놨어?" → "빨리 업데이트 해").
//  엔진(/api/live-games · live-games.mjs)과 말하는 곳은 여기 하나다. 위쪽 알림의 [열기]와 방송 화면 '스푼 기능' 단추가 같은 창을 연다.
//  열어야 하거나 답을 골라야 하는 것이 오면 화면 위쪽 가운데에 크게 띄우고, [열기] 한 번이면 바로 열고 고르는 창을 보인다.
//  [나중에]는 그 건만 접는다(단추의 개수는 남는다). 보기 고르기는 마감이 지나면 막고, 저절로 고르지 않는다.
import {api, request} from '../api.js';
import {esc} from './common.js';
import {receiveNext} from '../screens/draft.js';
import {GAME_NAMES, gameHint, gamesController, needsAction, pendingCount, runGameAction, statusText} from '../screens/spoon-games.js';

const icon = kind => kind === 'quiz' ? '❓' : '🎁';
const time = ms => new Date(ms).toLocaleTimeString('ko-KR', {timeZone:'Asia/Seoul', hour:'2-digit', minute:'2-digit', second:'2-digit'});
const spoon = item => `${Number.isFinite(item.amount) ? item.amount.toLocaleString('ko-KR') : '미확인'} 스푼`;
const lines = text => esc(text).replaceAll('\n', '<br>');
const late = item => item.expirationTime != null && Date.now() >= item.expirationTime;

export function liveGames(ctx, {doc = globalThis.document, call = (path, body) => body === undefined ? request(path) : api(path, body), every = 1000} = {}) {
  const games = gamesController(call), later = new Set();
  // host: 지금 떠 있는 방송 화면(단추의 개수 표시 · 방송 연결 확인). 다른 화면에 있을 때는 없다.
  let host = null, box = null, boxKind = null, order = [], key = '';
  const items = () => games.snapshot?.items || [];
  const ready = () => !!games.snapshot?.ready && (!host || host.usable());

  const alert = doc.createElement('div');
  alert.className = 'muGameAlert';
  alert.setAttribute('role', 'alert');
  alert.hidden = true;
  doc.body.append(alert);

  function paintAlert() {
    // 같은 종류의 창이 열려 있으면 그 창에 이미 보이므로 알림을 겹쳐 띄우지 않는다.
    const item = [...items()].reverse().find(i => needsAction(i) && !later.has(i.id + ':' + i.phase) && !(box && boxKind === i.kind));
    if (!item) { alert.hidden = true; alert.replaceChildren(); return; }
    const name = GAME_NAMES[item.kind], fresh = item.phase === 'received';
    alert.dataset.kind = item.kind === 'quiz' ? 'quiz' : 'lucky';
    alert.innerHTML = `<span class="mgIcon" aria-hidden="true">${icon(item.kind)}</span>
      <div class="mgText"><strong>${fresh ? `${name}가 왔어요!` : `${name}: 하나를 골라 주세요`}</strong>
      <span>${esc(item.nickname)} · ${spoon(item)}${!fresh && item.expirationTime != null ? ` · 마감 ${time(item.expirationTime)}` : ''}</span></div>
      <button type="button" class="primary mgOpen">${fresh ? '열기' : '답 고르기'}</button>
      <button type="button" class="soft mgLater">나중에</button>`;
    const go = alert.querySelector('.mgOpen');
    go.disabled = !ready() || games.busy;
    go.onclick = () => { open(item.kind, item.id); if (fresh) void act(item, 'accept'); };
    alert.querySelector('.mgLater').onclick = () => { later.add(item.id + ':' + item.phase); paintAlert(); };
    alert.hidden = false;
  }

  function paintButtons() {
    if (!host) return;
    for (const [kind, name] of Object.entries(GAME_NAMES)) {
      const b = host.buttons[kind];
      if (!b) continue;
      const n = pendingCount(games.snapshot, kind);
      b.classList.toggle('primary', n > 0);
      b.classList.toggle('soft', !n);
      b.querySelector('b').textContent = n ? String(n) : '';
      b.title = n ? `${name} ${n}개가 기다리고 있어요.` : `받은 스푼 ${name}를 열어요.`;
    }
  }

  function open(kind, first) {
    // 여는 순간의 차례(누른 것 먼저, 그다음 새것부터)를 지키고 나중에 온 것은 아래에 붙인다 — 고르는 중에 단추가 밀리지 않게.
    const ids = items().filter(i => i.kind === kind).map(i => i.id).reverse();
    order = first === undefined ? ids : [first, ...ids.filter(id => id !== first)];
    boxKind = kind;
    if (!box) {
      const made = box = doc.createElement('dialog');
      made.className = 'muGameDialog';
      made.addEventListener('close', () => { made.remove(); if (box === made) { box = null; boxKind = null; paintAlert(); } }, {once:true});
      doc.body.append(made);
    }
    box.setAttribute('aria-label', '스푼 ' + GAME_NAMES[kind]);
    box.innerHTML = `<div class="between"><h2>${icon(kind)} ${GAME_NAMES[kind]}</h2><button type="button" class="plain mgClose">닫기</button></div>
      <p class="mgHint" role="note" hidden></p><button type="button" class="soft mgNext" hidden>다음 방송부터 받기</button><p class="mgWarn" role="status"></p><div class="mgList"></div>`;
    let next = false;
    box.querySelector('.mgNext').onclick = () => { if (next) return; next = receiveNext(ctx.bot?.accountId, kind); box.querySelector('.mgNext').textContent = next ? '다음 방송부터 받아요 ✓' : '저장하지 못했어요. 다시 눌러 주세요'; };
    box.querySelector('.mgClose').onclick = () => box?.close();
    box.querySelector('.mgList').onclick = event => {
      const b = event.target.closest('[data-mg]');
      if (!b || b.disabled) return;
      const [action, id, n] = b.dataset.mg.split(':'), item = items().find(i => i.id === Number(id));
      if (item) void act(item, action, action === 'select' ? Number(n) : undefined);
    };
    details();
    if (!box.open) box.showModal();
    paintAlert();
  }

  function itemHtml(item, off) {
    let body = `<p class="mgWho">${esc(item.nickname)} · ${spoon(item)}</p>`;
    if (item.message) body += `<p>${lines(item.message)}</p>`;
    body += `<p class="mgStatus">${lines(statusText(item))}</p>`;
    if (item.phase === 'received') body += `<div class="buttons row"><button type="button" class="primary" data-mg="accept:${item.id}" ${off ? 'disabled' : ''}>열기</button></div>`;
    else if (item.phase === 'accepted') {
      if (item.expirationTime != null) body += `<p class="mgDue">응답 마감 ${time(item.expirationTime)}</p>`;
      if (item.choices?.length) body += `<div class="mgChoices">${item.choices.map((c, i) => `<button type="button" class="soft" data-mg="select:${item.id}:${i}" ${off || late(item) ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`;
    }
    return `<section class="mgItem" data-phase="${esc(item.phase)}">${body}</section>`;
  }

  function details() {
    if (!box) return;
    const own = items().filter(i => i.kind === boxKind), had = order.length;
    // 방송이 끝나 받은 것이 모두 사라졌으면 창도 닫는다(처음부터 빈 창은 안내를 보이려고 둔다).
    if (had && !own.length && box.open) { box.close(); return; }
    for (const item of own) if (!order.includes(item.id)) order.push(item.id);
    const shown = order.map(id => own.find(i => i.id === id)).filter(Boolean);
    const hint = shown.length ? '' : gameHint(ctx.state?.broadcast?.options, boxKind);
    const note = box.querySelector('.mgHint');
    note.innerHTML = lines(hint);
    note.hidden = !hint;
    box.querySelector('.mgNext').hidden = !hint || ctx.state?.broadcast?.options?.[boxKind] !== false;
    box.querySelector('.mgWarn').textContent = ready() ? '' : '방송 연결을 확인하고 있어요.\n연결되면 바로 쓸 수 있어요.';
    const off = !ready() || games.busy;
    box.querySelector('.mgList').innerHTML = shown.length ? shown.map(item => itemHtml(item, off)).join('')
      : `<p class="mgEmpty">아직 받은 ${GAME_NAMES[boxKind]}가 없어요.<br>청취자가 보내면 여기에 바로 보여요.</p>`;
  }

  function render() {
    const sig = JSON.stringify([games.snapshot, games.busy, ready(), items().map(late)]);
    if (sig === key) return;
    key = sig;
    paintAlert();
    paintButtons();
    details();
  }

  // 여는 일·고르는 일은 이 한 곳으로만 보낸다. 처리 중에 또 누르면 조용히 돌아간다(두 번 보내지 않음).
  async function act(item, action, n) {
    const sending = runGameAction(games, item, action, n, {after: poll});
    render();
    await sending;
  }

  async function poll() {
    await games.poll();
    render();
  }

  // 방송 화면이 뜨면 단추를 맡긴다. 화면을 떠나도 알림은 계속 뜬다.
  function attach(next) {
    host = next;
    paintButtons();
    render();
    void poll();
    return {open: kind => open(kind), dispose() { if (host === next) host = null; }};
  }

  // 창이 가려져 있으면 5초에 한 번만 묻는다(누르는 일은 이 확인과 따로 바로 간다).
  let tick = 0;
  const timer = setInterval(() => {
    if (doc.visibilityState === 'hidden' && ++tick % 5) return;
    tick = 0;
    void poll();
  }, every);
  void poll();
  return {attach, open, poll, stop: () => clearInterval(timer), get snapshot() { return games.snapshot; }};
}
