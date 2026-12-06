// 먼치킨 송출 — 라콜(라이브콜) 방송 · 방송 전 화면(2026-11-28, 시안3 "후-1-방송전" — docs/20261127-livecall.md).
//  · 모드 고르기 상자: "어떤 방송인가요?" 일반 방송 / 라콜 방송(베타). 방송 준비 판에서 준비 목록(#prepProgress) 바로 앞.
//    켤 때마다 "일반 방송"으로 시작한다(모드는 저장하지 않는다 — 일반 방송이 기본).
//  · 라콜을 고르면: 안내 두 줄 → 본체에 장전(arm)을 부탁 → 준비될 때까지 시작 단추 잠금 → 준비 끝(ready)이면 풀림.
//    켤 수 없으면(arm 실패·고장) "일반 방송"으로 되돌리고 상자 아래 노란 띠(닫기 단추). 일반으로 돌아가면 장전을 푼다(disarm).
//  · 라콜 마이크 칸: 소리 탭 맨 위, 라콜 모드에서만. 고르기 + 음량 막대 + 한 줄.
// 본체와는 넘겨받은 act(name, payload)(= window.studio.livecall)·listen(fn)(= window.studio.onLivecall)으로만 말한다.
// 닉네임·장치 이름은 이 화면에만 쓴다(기록·콘솔 없음). 송출 프로그램에서만 app.js 가 늦게 불러온다.

const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
// 시안3(livecall3.js)의 그림 그대로
const ICON = Object.freeze({
  phone: SVG('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'),
  users: SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.4-3.3 2.8-5.2 6-5.2s5.6 1.9 6 5.2"/><path d="M16 4.6a3.2 3.2 0 0 1 0 6.2M18 14.9c1.7.7 2.7 2.4 3 5.1"/>'),
  headphones: SVG('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>'),
  broadcast: SVG('<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/>'),
  close: SVG('<path d="M6 6l12 12M18 6L6 18"/>')
});

// 보이는 글. 둘째 줄은 사용자 결정(11/27 밤 — 시안의 헤드폰 한 줄 대신).
export const PREP_TEXT = Object.freeze({
  box: '방송 종류', legend: '어떤 방송인가요?', normal: '일반 방송', livecall: '라콜 방송', beta: '베타',
  noteLabel: '라콜 방송 안내', note1: '게스트 최대 8명 · 녹화 안 됨', note2: '방송에 노랫소리나 청취자 목소리가 두 번씩 들리면 헤드셋이나 이어폰을 써 주세요',
  arming: '라콜 준비 중…', starting: '라콜 방송을 시작하는 중이에요…', close: '닫기',
  // 장전을 풀지 못했을 때(일반 방송으로 돌아갔는데 본체가 라콜 준비를 든 채) · 확인 창을 누른 사이 준비가 풀렸을 때 · 일반 방송이 장전 때문에 거절된 뒤 풀었을 때
  dropFailed: '라콜 준비를 풀지 못했어요. 일반 방송이 시작되지 않으면 프로그램을 다시 켜 주세요.', notReady: '라콜 준비 중이에요. 잠시 뒤 다시 눌러 주세요.', dropped: '라콜 준비를 풀었어요. 방송 시작을 다시 눌러 주세요.',
  micTitle: '라콜 마이크', micName: '마이크', pcName: 'PC 소리', micLevel: '라콜 마이크 음량', pcLevel: '방송에 들어가는 PC 소리 음량', micWait: '마이크를 불러오는 중…',
  micHint: '효과음·음악은 PC 소리로 함께 나가요(이 프로그램의 스푼 화면 소리만 빼고).', micFailed: '마이크를 바꾸지 못했어요. 잠시 뒤 다시 골라 주세요.',
  // 준비 목록 "오디오 장치" 줄의 할 일(끝 두 낱말이 줄에 보인다 — wg-studio-left.js prepTodo)
  micNext: '라콜 마이크를 확인해 주세요', micArming: '라콜 마이크를 준비하는 중이에요'
});
// 켤 수 없을 때 띠 글(오류 이름 → 글). 표에 없는 이름은 FAULT_OTHER.
export const FAULT_TEXT = Object.freeze({
  LC_NAMES_MISSING: '라이브콜을 켤 수 없어요 — 스푼 화면이 바뀌었어요. 일반 방송은 그대로 돼요.',
  SPOON_LOGIN_REQUIRED: '송출 계정에 먼저 로그인해 주세요.',
  LC_MIC_DENIED: '마이크를 열지 못했어요. Windows 마이크 설정을 확인해 주세요.'
});
export const FAULT_OTHER = '라이브콜을 켤 수 없어요. 일반 방송은 그대로 돼요.';
export const faultText = (code) => (Object.hasOwn(FAULT_TEXT, String(code)) ? FAULT_TEXT[code] : FAULT_OTHER);

// ── 순수 규칙 ──
const isCall = (mode) => mode === 'livecall';
// 시작 단추 글: "전체 공개 방송 시작" / "전체 공개 라콜 방송 시작"
export function startLabel(visibilityName, mode) { return `${visibilityName} ${isCall(mode) ? '라콜 방송' : '방송'} 시작`; }
// 윗줄 요약(공개 범위 자리): 일반 = 공개 범위 그대로 · 라콜 = "전체 공개 · 라콜 방송"(준비 중이면 "라콜 준비 중…")
export function summaryLabel(visibilityName, mode, arming = false) { return !isCall(mode) ? visibilityName : arming ? PREP_TEXT.arming : `${visibilityName} · 라콜 방송`; }
// 방송 시작 본문: 라콜이면 mode 칸을 더하고, 일반이면 받은 본문 그대로(예전과 같은 열쇠)
export function withMode(body, mode) { return isCall(mode) ? {...body, mode: 'livecall'} : body; }
// 화면이 따르는 모드: 방송 중(busy)에는 엔진이 알려 준 그 방송의 모드만, 방송 전에는 고른 모드.
//  starting = 방송을 시작하는 중(화면이 시작을 보냈거나 엔진이 시작 중이라고 알림): 엔진은 시작 중 표시를 먼저 켜고 그 방송의 모드는 조금 뒤에 넣는다
//  → 모드가 아직 없으면 고른 모드를 따른다(라콜 방송을 시작하는 몇 초 동안 화면이 일반 방송으로 뒤집히지 않게).
export function activeMode({busy = false, broadcastMode, chosen, starting = false} = {}) { return (busy && !(starting && !broadcastMode) ? isCall(broadcastMode) : isCall(chosen)) ? 'livecall' : 'normal'; }
// PC 소리 크기(dB — 스푼 창 감싸기가 재서 보낸다) → 막대 0~100. 소리 칸 막대와 같은 dB 눈금(input-mixer-ui.js level: −60dB = 0, 0dB = 100).
export function pcPercent(db) { const n = Number(db); return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round((n + 60) / 60 * 100))) : 0; }
// 준비 목록의 "오디오 장치" 줄(라콜 모드): 고른 라콜 마이크 이름 · 마이크가 열렸으면 끝남
export function micRow(view, arming = false) {
  const mic = view?.snapshot?.mic, list = Array.isArray(mic?.list) ? mic.list : [];
  const picked = list.find((item) => item?.id === mic?.selected);
  return {ok: !arming && view?.phase === 'ready' && mic?.enabled === true, value: typeof picked?.label === 'string' ? picked.label : '', next: arming ? PREP_TEXT.micArming : PREP_TEXT.micNext};
}

const maker = (doc) => (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const icon = (el, name) => { const n = el('span', 'l3-ico'); n.innerHTML = ICON[name]; n.setAttribute('aria-hidden', 'true'); return n; };

// ── 모드 고르기 상자 ──
// prepPage = 방송 준비 판(.dock-page[data-page=prep]) · beforeEl = 준비 목록(#prepProgress — 그 바로 앞에 놓는다)
// onMode(mode) = 고른 모드가 바뀔 때('normal'|'livecall') · onChange() = 준비 상태가 바뀔 때(시작 단추·요약을 다시 그리라고)
// report(error) = 본체를 부르다 던진 오류·풀기 실패를 오류 길로(삼키지 않는다)
// → {box, mode(), set(mode), update(view), lock(on, shown), ready(), arming(), view(), release()}
export function mountModeBox(prepPage, beforeEl, {onMode = () => {}, onChange = () => {}, report = () => {}, act = async () => ({ok: false, error: 'LC_UNAVAILABLE'}), listen = null, doc = prepPage?.ownerDocument || globalThis.document} = {}) {
  const el = maker(doc);
  const box = el('section', 'l3-modebox'), set = el('fieldset', 'l3-mode'), note = el('div', 'l3-mode-note'), band = el('p', 'l3-mode-band'), bandText = el('span'), bandClose = el('button', 'l3-mode-band-x');
  box.setAttribute('aria-label', PREP_TEXT.box); set.id = 'l3Mode';
  set.append(el('legend', '', PREP_TEXT.legend));
  const radios = {};
  for (const [key, ico] of [['normal', 'broadcast'], ['livecall', 'phone']]) {
    const label = el('label'), input = el('input'), face = el('span');
    input.type = 'radio'; input.name = 'l3Mode'; input.value = key; input.checked = key === 'normal';
    face.append(icon(el, ico), el('strong', '', PREP_TEXT[key]));
    if (key === 'livecall') face.append(el('b', 'l3-beta', PREP_TEXT.beta));
    label.append(input, face); set.append(label); radios[key] = input;
    input.addEventListener('change', () => { if (input.checked) choose(key); });
  }
  note.setAttribute('role', 'note'); note.setAttribute('aria-label', PREP_TEXT.noteLabel); note.hidden = true;
  for (const [ico, text] of [['users', PREP_TEXT.note1], ['headphones', PREP_TEXT.note2]]) { const p = el('p'); p.append(icon(el, ico), el('span', '', text)); note.append(p); }
  band.setAttribute('role', 'alert'); band.hidden = true;
  bandClose.type = 'button'; bandClose.setAttribute('aria-label', PREP_TEXT.close); bandClose.title = PREP_TEXT.close; bandClose.innerHTML = ICON.close;
  bandClose.addEventListener('click', () => { band.hidden = true; });
  band.append(bandText, bandClose);
  box.append(set, note, band);
  prepPage.insertBefore(box, beforeEl);

  // mode = DJ 가 고른 모드 · arming = arm 답을 기다리는 중 · locked = 방송 중(바꾸기 없음) · shown = 잠긴 동안 라디오가 보일 모드(그 방송의 모드)
  // dropping = 보낸 풀기(disarm)의 답을 기다리는 약속(다음 arm 은 이 답을 받은 뒤에 보낸다 — 본체에서 앞 풀기와 겹치지 않게. 풀기는 기다리지 않고 바로 보낸다: 준비 중인 장전을 곧바로 끊어야 해서)
  // drops = 답을 기다리는 풀기 수 · healed = 방금 "어긋남 맞추기"로 풀었다(그 뒤에도 장전 상태가 오면 실패로 본다) · gaveUp = 풀기가 실패했다(다음에 DJ 가 고를 때까지 다시 하지 않는다)
  let mode = 'normal', arming = false, locked = false, shown = null, view = null, seq = 0, dropping = Promise.resolve(), drops = 0, healed = false, gaveUp = false;
  const say = (error) => { try { report(error); } catch {} };
  // 본체 부르기: 던진 오류는 오류 길로 보고하고 실패 답으로 바꾼다({ok:false} 답은 그대로)
  const call = async (name, payload) => { try { return await (payload === undefined ? act(name) : act(name, payload)); } catch (error) { say(error); return {ok: false, error: 'LC_UNAVAILABLE', thrown: true}; } };
  const ready = () => isCall(mode) && !arming && view?.armed === true && view.phase === 'ready';
  function paint() {
    const face = locked && shown ? shown : mode;
    for (const [key, input] of Object.entries(radios)) { input.checked = key === face; input.disabled = locked; }
    note.hidden = !isCall(face);
    box.dataset.mode = face;
  }
  const tell = () => { try { onMode(mode); } catch {} };
  const changed = () => { try { onChange(); } catch {} };
  const showBand = (text) => { bandText.textContent = text; band.hidden = false; };
  // 장전 풀기. 실패(던짐·{ok:false})면 삼키지 않는다: 일반 방송을 고른 채면 띠 + 오류 길로 보고(본체가 라콜 준비를 든 채면 일반 방송 시작이 거절된다).
  function drop() {
    drops++;
    const done = call('disarm').then((result) => {
      drops--;
      if (result?.ok === true) return true;
      gaveUp = true;
      if (!isCall(mode)) showBand(PREP_TEXT.dropFailed);
      if (!result?.thrown) say(new Error('livecall disarm failed: ' + (/^[A-Z_]{1,40}$/.test(String(result?.error)) ? result.error : 'UNKNOWN')));
      return false;
    });
    dropping = done;
    return done;
  }
  // 일반 방송으로 되돌린다. text 가 있으면 노란 띠(켤 수 없음), 없으면 조용히(본체가 스스로 풀었다 — 방송이 끝남 등).
  function back(text) {
    seq++; arming = false; mode = 'normal';
    if (text) showBand(text);
    paint(); tell(); changed();
  }
  // 받아 둔 상태를 보고 정리한다(준비 중·방송 중에는 미룬다): 고장 → 띠 + 일반으로(장전이 남아 있으면 푼다 — 안 풀면 일반 방송 시작이 거절된다) · 꺼짐 → 조용히 일반으로.
  //  quiet(방송이 끝나 잠금이 풀릴 때): 방송 중에 났던 판 고장을 "켤 수 없어요" 띠로 뒤늦게 띄우지 않는다 — 띠는 방송 전 장전 실패 때만.
  function settle(quiet = false) {
    if (!isCall(mode) || arming || locked || !view) return;
    if (view.phase === 'fault') { const text = quiet ? '' : faultText(view.error); if (view.armed === true) void drop(); back(text); return; }
    if (view.phase === 'off' && view.armed !== true) back('');
  }
  // 어긋남 맞추기: 화면은 일반 방송인데 본체가 장전된 채(빨리 여러 번 눌렀을 때 늦게 끝난 장전 · 화면만 다시 불러옴)면 한 번 푼다.
  //  풀었는데도 또 장전 상태가 오면 실패로 보고 띠를 띄운다(끝없이 부르지 않는다). 방송 중(live)·잠긴 동안은 건드리지 않는다.
  function heal() {
    if (isCall(mode) || locked || !view) return;
    if (view.armed !== true) { healed = false; return; }
    if (view.phase === 'live' || drops > 0 || gaveUp) return;
    if (healed) { gaveUp = true; showBand(PREP_TEXT.dropFailed); say(new Error('livecall disarm failed: STILL_ARMED')); return; }
    healed = true; void drop();
  }
  function arm() {
    const my = ++seq; arming = true; view = null;
    // 앞에 보낸 풀기의 답을 받은 뒤에 보낸다
    void dropping.then(() => (my === seq ? call('arm') : null)).then(async (result) => {
      if (my !== seq || result === null) return; // 그새 일반으로 돌아갔다(또는 다시 골랐다) — 늦은 답은 버린다
      if (result?.ok !== true) { back(faultText(result?.error)); return; }
      // 본체는 상태가 바뀔 때만 보낸다 — 준비 끝 상태를 아직 못 받았으면 한 번 묻는다
      if (view?.phase !== 'ready') { const now = await call('state'); if (my !== seq) return; if (now?.ok === true && now.view) view = now.view; }
      arming = false; paint(); changed(); settle();
    });
  }
  function choose(next) {
    const want = isCall(next) ? 'livecall' : 'normal';
    if (locked || want === mode) { paint(); return; }
    mode = want; band.hidden = true; healed = false; gaveUp = false;
    if (isCall(mode)) arm(); else { seq++; arming = false; void drop(); }
    paint(); tell(); changed();
  }
  function update(next) {
    view = next && typeof next === 'object' ? next : null;
    settle(); heal(); changed();
  }
  paint();
  // 본체 상태는 붙일 때부터 듣는다(일반 방송을 고른 채여도 — 본체가 장전된 채면 맞춰야 한다). 듣기만 한다(본체를 부르지 않는다).
  if (typeof listen === 'function') { try { listen((next) => update(next)); } catch (error) { say(error); } }
  return {
    // arming = 준비 중(arm 답을 기다리는 중이거나, 본체가 스스로 준비를 다시 하는 중 — 방 만들기 실패 뒤)
    box, mode: () => mode, set: choose, update, ready, arming: () => isCall(mode) && (arming || view?.phase === 'arming'), view: () => view,
    // 일반 방송 시작이 "라콜 준비가 남아 있다"(LC_ARMED)로 거절됐을 때 화면이 부른다: 장전을 풀고 됐는지 답한다
    release() { gaveUp = false; healed = false; return isCall(mode) ? Promise.resolve(false) : drop(); },
    // 방송 중 잠금. 풀릴 때 그동안 받아 둔 상태로 정리한다(방송이 끝나 본체가 장전을 풀었으면 일반 방송으로 — 띠 없이).
    lock(on, face = null) { const next = on === true, show = next && face ? (isCall(face) ? 'livecall' : 'normal') : null; if (next === locked && show === shown) return; const was = locked; locked = next; shown = show; paint(); if (was && !locked) { settle(true); heal(); } }
  };
}

// ── 라콜 마이크 칸(소리 탭 맨 위 — 라콜 모드에서만 보인다) ──
// audioPage = 소리 판(.dock-page[data-page=audio]). → {box, show(on), update(view)}
//  고르기 + 막대 둘("마이크" = 스푼 화면이 재는 내 마이크 · "PC 소리" = 방송에 섞이는 PC 소리 — view.pcDb) + 한 줄.
//  일반 방송에서는 문서에 붙이지 않는다(소리 탭의 첫 칸·칸 사이 줄이 예전 그대로이게) — 라콜 모드가 되면 맨 앞에 붙이고, 일반으로 돌아오면 뗀다.
export function mountMicBox(audioPage, {act = async () => ({ok: false}), doc = audioPage?.ownerDocument || globalThis.document} = {}) {
  const el = maker(doc);
  const box = el('section', 'card shared-section l3-micbox'), title = el('h2', '', PREP_TEXT.micTitle), select = el('select'), bars = el('div', 'l3-micbars'), msg = el('p', 'field-error l3-mic-msg', PREP_TEXT.micFailed);
  box.id = 'lcMicSection'; box.hidden = true; box.setAttribute('aria-label', PREP_TEXT.micTitle);
  title.id = 'lcMicTitle'; select.id = 'lcMicSelect'; select.setAttribute('aria-labelledby', 'lcMicTitle'); select.disabled = true;
  // 막대 한 줄 = 이름 + 막대(role=meter)
  const bar = (name, label) => {
    const row = el('div', 'l3-microw'), level = el('div', 'l3-miclevel'), fill = el('i');
    level.setAttribute('role', 'meter'); level.setAttribute('aria-label', label); level.setAttribute('aria-valuemin', '0'); level.setAttribute('aria-valuemax', '100'); level.setAttribute('aria-valuenow', '0');
    fill.style.width = '0%'; level.append(fill); row.append(el('span', '', name), level); bars.append(row);
    return (value) => { const now = Math.max(0, Math.min(100, Math.round(Number(value) || 0))); level.setAttribute('aria-valuenow', String(now)); fill.style.width = now + '%'; };
  };
  const setMic = bar(PREP_TEXT.micName, PREP_TEXT.micLevel), setPc = bar(PREP_TEXT.pcName, PREP_TEXT.pcLevel);
  msg.hidden = true; msg.setAttribute('role', 'alert');
  box.append(title, select, bars, el('p', 'hint', PREP_TEXT.micHint), msg);
  let listKey = null, sending = 0, pending = false; // pending = 고른 마이크를 보내는 중(그동안은 앞 상태로 고르기 칸을 되돌리지 않는다)
  function options(list) {
    const key = JSON.stringify(list.map((item) => [item.id, item.label]));
    if (key === listKey) return;
    listKey = key;
    const items = list.length ? list.map((item) => { const o = el('option', '', item.label || PREP_TEXT.micTitle); o.value = item.id; return o; }) : [(() => { const o = el('option', '', PREP_TEXT.micWait); o.value = ''; return o; })()];
    select.replaceChildren(...items);
  }
  options([]);
  select.addEventListener('change', async () => {
    const deviceId = select.value;
    if (!deviceId) return;
    const my = ++sending; msg.hidden = true; pending = true;
    let result; try { result = await act('mic-set', {deviceId}); } catch { result = {ok: false}; }
    if (my === sending) { pending = false; msg.hidden = result?.ok === true; }
  });
  return {
    box, show(on) { const want = on === true; box.hidden = !want; if (want) { if (box.parentElement !== audioPage || audioPage.firstElementChild !== box) audioPage.prepend(box); } else box.remove(); },
    update(view) {
      const mic = view?.snapshot?.mic, list = (Array.isArray(mic?.list) ? mic.list : []).filter((item) => typeof item?.id === 'string' && item.id);
      options(list);
      select.disabled = !list.length;
      if (!pending && list.length && typeof mic.selected === 'string' && list.some((item) => item.id === mic.selected) && select.value !== mic.selected) select.value = mic.selected;
      setMic(mic?.level);
      // PC 소리: 잡히고 있을 때(health.pc ok)만 — 못 잡았으면 0
      setPc(view?.health?.pc === 'ok' && Number.isFinite(view?.pcDb) ? pcPercent(view.pcDb) : 0);
    }
  };
}
