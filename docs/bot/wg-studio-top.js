// 송출 화이트 갤러리 윗줄(2026-11-20 과제 3) — 송출 프로그램(build-info program 'studio')에서만 불러온다(studio-layout.js 만 import — 봇 설치본에는 이 파일이 없다).
//  · 도구 묶음 차례: [TTS·효과음 정지] [박제] [자동 박제] [캐치마인드] (요소는 그대로 옮기기만 — id·이벤트가 산다)
//  · ⋯ 메뉴: 모든 줄이 "대리 항목" — 진짜 단추(윗줄·채팅 칸·준비 판에 그대로 있다)를 대신 눌러 준다. 진짜 단추를 메뉴 안으로 옮기지 않는다.
//    control-desk.js moreMenu 가 예전처럼 메뉴에 넣어 둔 단추(튜토리얼·화면 구성·봇 상황판 …)는 숨은 보관 칸(.wg-more-real)에 두고 같은 방식으로 누른다.
//    창이 좁아 윗줄에서 숨는 도구(박제 · 자동 박제 · 캐치마인드)는 같은 너비에서 메뉴 맨 위에 보인다(wg-studio-frame.css 의 같은 @media).
//  · 윗줄은 늘 한 줄(fitTopBar — 2026-11-21 과제 9): 창 너비 숫자만으로는 못 막는 넘침(1280~1294 · 방송 전 필수 안내 글 · 박제 딱지)을 실제로 재서, 넘치면 먼저 틈을 줄이고 그래도 넘치면 덜 급한 것부터 ⋯ 로 보낸다(같은 대리 항목).
//    접는 일 자체(foldSteps)는 시청 화면 도구 줄(wg-studio-mid.js)과 같이 쓴다.
//  · 준비 판의 칸(업데이트 · 문제 보고 · 예전 설정)은 그 칸을 여는 항목 — 방송 중에는 준비 탭이 닫혀 있어 막힌다(예전 그대로).
// 모드 단추("모드: {이름} ▾" — studio-mode.js, 2026-11-21 PC 모드 10a)는 ⋯ 로 옮기지 않는다(윗줄에 늘 있다 — 좁으면 "모드:" 글만 접는다). 화면 크게 보기는 송출에 없는 기능이라 넣지 않는다.
const P = Object.freeze({
  cam: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  pen: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
  pop: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  layout: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'
});
export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

// 항목: label·desc = 보이는 글 · real = 진짜 단추(선택자) · kind = proxy(누르기) | switch(켜짐/꺼짐을 따라간다) | status(봇 상태 글) | open(준비 판의 칸 열기 — panel = 그 칸 id)
//  only: 'c' = 덜 급한 도구(자동 박제 · 캐치마인드)가 윗줄에서 숨는 너비에서만 · 'n' = 박제도 숨는 좁은 창에서만 보인다
export const MORE_ITEMS = Object.freeze({
  capture: {label: '박제', desc: '지금 장면 박제하기', icon: 'cam', kind: 'proxy', real: '.tools-tray .tools-capture', only: 'n'},
  auto: {label: '자동 박제', desc: '후원이 오면 저절로 찍어요', icon: 'cam', kind: 'switch', real: '.tools-tray .capture-auto', only: 'c'},
  catch: {label: '캐치마인드', icon: 'pen', kind: 'proxy', real: '.tools-tray .tools-catch', only: 'c'},
  recover: {label: '연결 다시 잇기', desc: '송출 계정·채팅 연결을 다시 이어요. 방송 소리와는 따로예요', icon: 'link', kind: 'proxy', real: '#recoverConnection'},
  bot: {label: '먼치킨 봇', icon: 'bot', kind: 'status', real: '.bot-link-chip'},
  botOpen: {label: '봇 프로그램 열기', offLabel: '봇 프로그램 켜기', icon: 'pop', kind: 'proxy', real: '[data-wg-key="botOpen"]'},
  popup: {label: '팝업 알림 고르기', desc: '스푼 · 하찌 · 좋아요 · 입장 · 팔로우 · 구독', icon: 'bell', kind: 'proxy', real: '.popup-picker-open'},
  layout: {label: '화면 구성', desc: '칸 켜고 끄기 · 기본 배치로', icon: 'layout', kind: 'proxy', real: '[data-wg-key="layout"]'},
  theme: {label: '어두운 화면', icon: 'moon', kind: 'switch', real: '.dock-theme-toggle'},
  tour: {label: '튜토리얼 다시 보기', icon: 'help', kind: 'proxy', real: '.tour-open'},
  update: {label: '업데이트 확인', icon: 'dl', kind: 'open', panel: 'updatePanel', status: '#updateStatus'},
  errorReport: {label: '오류 보고 보내기', desc: '닉네임·채팅은 빼고 보내요', icon: 'shield', kind: 'switch', real: '#error-report-check'},
  report: {label: '문제 보고 파일 만들기', icon: 'file', kind: 'open', panel: 'reportPanel'},
  support: {label: '상담원에게 문의', icon: 'chat', kind: 'open', panel: 'reportPanel', focus: '[data-support-open]'},
  import: {label: '예전 설정', desc: '통합판 설정 가져오기', icon: 'right', kind: 'open', panel: 'importSection'}
});
export const MORE_GROUPS = Object.freeze([['capture', 'auto', 'catch'], ['recover', 'bot', 'botOpen'], ['popup', 'layout', 'theme', 'tour'], ['update', 'errorReport', 'report', 'support'], ['import']]);
// 준비 판의 칸은 방송 중에 닫혀 있다(styles.css .setup-only · LIVE_HIDDEN_TABS) — 그 항목에 마우스를 올리면 보이는 글
export const LIVE_BLOCK_TEXT = '방송 중에는 방송 준비 탭이 닫혀 있어요. 방송을 마친 뒤에 열 수 있어요.';
// 봇 줄의 상태 글: "봇 연결됨" → "봇 켜짐"(시안), 다른 상태 글(봇 꺼짐 · 봇 업데이트 필요 · 봇 연결 안 됨 · 확인 중)과 뒤에 붙는 "· 지급 대기 n"은 지금 글 그대로
export const botStateText = (chipText) => String(chipText || '').replace(/^봇 연결됨/, '봇 켜짐');
// ↑↓ · Home · End 로 옮길 자리(control-desk.js 의 desk-fly 도움 메뉴와 같은 셈). 옮기는 키가 아니면 -1
export const menuStep = (n, at, key) => n < 1 ? -1 : key === 'ArrowDown' ? (at + 1) % n : key === 'ArrowUp' ? (at - 1 + n) % n : key === 'Home' ? 0 : key === 'End' ? n - 1 : -1;

// 펼친 메뉴(⋯ · 도구 줄 [보기 ▾])는 초점이 메뉴와 그 단추 밖으로 나가면 닫는다(2026-11-21 접근성 고침 2 — Tab 으로 나가면 열린 채 남아 시청 화면을 가리던 것).
//  wrap = 메뉴와 단추를 함께 담은 칸. 초점이 간 곳(relatedTarget)이 wrap 밖의 요소일 때만 닫는다 — 안으로 옮기면(Shift+Tab 으로 단추에) 그대로,
//  갈 곳이 없으면(창 밖 · 빈 곳 누름) 그대로(바깥 누름은 원래 pointerdown 이 닫는다). 닫을 때 초점은 끌어오지 않는다(Tab 이 간 곳 그대로). Esc · ↑↓ · Home · End 는 그대로.
export function closeOnFocusOut(wrap, {isOpen, close}) {
  wrap?.addEventListener?.('focusout', (e) => { const to = e.relatedTarget; if (to && !wrap.contains(to) && isOpen()) close(); });
}

// 송출 안 "바뀐 것" 안내(2026-11-21 사용자 "다 추천대로" — 편리함 점검 정할 것 2): 업데이트한 PC 의 첫 실행에 ⋯ 옆 작은 말풍선 한 번.
//  자주 쓰던 것(연결 다시 잇기 · 화면 구성 · 어두운 화면)이 ⋯ 안으로 옮겨졌다는 것만 쉬운 말 두 줄로. [알겠어요](단추 — 키보드로 닿는다) 또는 ⋯ 를 누르면 사라지고
//  다시 안 나온다(본 표시 NEWS_TIP_KEY 하나). 시간으로 저절로 사라지는 기준은 없다. 방송 중이면 띄우지 않고 방송이 끝난 뒤에(방해하지 않게 — 그 실행 안에서, 아니면 다음 실행).
//  업데이트한 PC 인지는 예전 판의 흔적(jun-studio-move-tip — 0.20.0 부터 송출을 켜면 처음 한 번 적는 표시)으로 본다. 새로 깐 PC 는 띄우지 않고 본 것('new')으로 적는다.
//  흔적은 이 파일을 처음 읽을 때 잰다(HAD_OLD_AT_LOAD — 새 판의 studio-layout.js 가 같은 표시를 적기 전).
export const NEWS_TIP_KEY = 'jun-studio-news-tip';
export const NEWS_TIP_TITLE = '화면이 새로워졌어요';
export const NEWS_TIP_BODY = '연결 다시 잇기 · 화면 구성 · 어두운 화면은 ⋯ 안에 있어요';
const HAD_OLD_AT_LOAD = (() => { try { return globalThis.window?.localStorage?.getItem?.('jun-studio-move-tip') != null; } catch { return false; } })();
// → {el, check(), dismiss()} — check() 는 방송 상태가 바뀔 때마다 부른다: 방송 전이면 띄우고, 방송 중이면 내린다(본 것으로 적지 않는다 — 끝나면 다시). isLive() 가 null 이면(아직 모름) 기다린다
//  묻는 창(dialog — 업데이트 뒤 첫 실행의 PC 모드 진단 안내 등)이 떠 있는 동안도 내려 두고 창이 닫힌 뒤에 다시 띄운다(2026-11-21 통합 검토 m3 — 진단이 먼저, 말풍선은 그 뒤.
//  본 것으로 적지 않는다). 창이 열리고 닫힐 때(open 속성) 아래 arrangeStudioMore 가 check() 를 다시 부른다. 반대로 진단이 말풍선을 기다리지는 않는다(말풍선은 저절로 안 사라진다)
export function setupNewsTip({doc, win = null, wrap, toggle, storage = null, hadOld = false, isLive = () => false} = {}) {
  const read = () => { try { return storage?.getItem?.(NEWS_TIP_KEY) ?? null; } catch { return null; } };
  const write = (v) => { try { storage?.setItem?.(NEWS_TIP_KEY, v); } catch {} };
  const el = make(doc, 'div', 'wg-news-tip'); el.setAttribute('role', 'status');
  const ok = make(doc, 'button', 'wg-news-ok', '알겠어요'); ok.type = 'button';
  el.append(make(doc, 'b', 'wg-news-title', NEWS_TIP_TITLE), make(doc, 'span', 'wg-news-body', NEWS_TIP_BODY), ok);
  if (read() === null && !hadOld) write('new');
  let done = read() !== null;
  // 띄우고 내릴 때 시청 화면 자리를 다시 재게 한다(studio-layout.js 가 resize 를 듣는다 — 말풍선이 시청 화면과 겹치면 잠깐 내린다)
  const tell = () => { try { if (win?.dispatchEvent && win.Event) win.dispatchEvent(new win.Event('resize')); } catch {} };
  function dismiss() { const shown = Boolean(el.parentElement); if (done && !shown) return; done = true; write('1'); el.remove(); if (shown) tell(); }
  function check() {
    const live = isLive();
    if (done || live === null) return;
    if (live || doc.querySelector?.('dialog[open]')) { if (el.parentElement) { el.remove(); tell(); } return; }
    if (!el.parentElement) { wrap?.append(el); tell(); }
  }
  ok.addEventListener('click', () => { const back = doc.activeElement === ok; dismiss(); if (back) toggle?.focus?.(); });
  toggle?.addEventListener?.('click', dismiss);
  check();
  return {el, check, dismiss};
}

// 도구 묶음 차례(송출): quick 맨 앞 = TTS·효과음 정지, 도구 칸 끝 = 박제 → 자동 박제 → 캐치마인드. 이미 맞으면 아무것도 안 한다(false) — 지켜보는 눈(MutationObserver)이 돌지 않게.
export function arrangeTools(quick, tray, stop) {
  let changed = false;
  if (stop && quick && quick.firstElementChild !== stop) { quick.prepend(stop); changed = true; }
  if (tray) {
    const want = ['.tools-capture', '.capture-auto', '.tools-catch'].map((s) => tray.querySelector(s)).filter(Boolean), tail = [...tray.children].slice(-want.length);
    if (want.length && want.some((w, i) => tail[i] !== w)) { tray.append(...want); changed = true; }
    for (const [sel, cls] of [['.tools-capture', 'wg-n-hide'], ['.capture-auto', 'wg-c-hide'], ['.tools-catch', 'wg-c-hide']]) { const b = tray.querySelector(sel); if (b && !b.classList.contains(cls)) b.classList.add(cls); }
  }
  return changed;
}

// 시안6(2026-12-11): 아래 줄 맨 왼쪽 [⚙ 설정] — 누르면 ⋯ 메뉴(연결 다시 잇기 · 팝업 알림 · 화면 구성 · 어두운 화면 …)를 아래 줄 바로 위에 연다(같은 메뉴 · 같은 항목).
//  송출에는 따로 된 설정 화면이 없다 — 설정은 탭(준비·꾸미기·소리…)과 이 메뉴에 있다. 한 번만 만든다.
const GEAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>';
export function addSettingsButton(tray, doc = globalThis.document) {
  if (!tray || !doc || tray.querySelector('.tools-settings')) return false;
  const more = doc.querySelector('.dock-more'), toggle = more?.querySelector('.wg-more-toggle');
  if (!toggle) return false;
  const b = doc.createElement('button');
  b.type = 'button'; b.className = 'secondary tools-settings';
  b.innerHTML = GEAR_SVG + '<span>설정</span>'; b.title = '설정 메뉴 열기'; b.setAttribute('aria-label', '설정');
  b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (toggle.getAttribute('aria-expanded') !== 'true') more.classList.add('from-bar');
    toggle.click();
  });
  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      const on = toggle.getAttribute('aria-expanded') === 'true';
      if (!on) more.classList.remove('from-bar');
      b.setAttribute('aria-expanded', on && more.classList.contains('from-bar') ? 'true' : 'false');
    }).observe(toggle, {attributes: true, attributeFilter: ['aria-expanded']});
  }
  tray.prepend(b);
  return true;
}

const put = (el, key, value) => { if (el.getAttribute(key) !== value) el.setAttribute(key, value); };
const text = (el, value) => { if (el && el.textContent !== value) el.textContent = value; };
const hide = (el, on) => { if (el.hidden !== on) el.hidden = on; };
function make(doc, tag, cls, value) { const e = doc.createElement(tag); if (cls) e.className = cls; if (value !== undefined) e.textContent = value; return e; }

// 대리 항목 한 줄. ctx: find(def) → 진짜 요소(없으면 null) · close() 메뉴 닫기 · dark() 어두운 화면인가 · live() 방송 중인가 · botOff() 봇 프로그램이 꺼져 있나 · open(def) 준비 판 칸 열기
//  → {key, el, sync()} — sync 는 진짜 단추의 지금 모습(숨김 · 꺼짐 · 켜짐 글)을 줄에 옮긴다(바뀐 것만 쓴다).
export function proxyRow(doc, key, ctx = {}) {
  const def = MORE_ITEMS[key], sw = def.kind === 'switch', status = def.kind === 'status';
  const el = make(doc, 'button', 'wg-mi'); el.type = 'button'; el.dataset.wgItem = key;
  el.setAttribute('role', sw ? 'menuitemcheckbox' : 'menuitem'); el.setAttribute('tabindex', '-1');
  if (def.only) el.dataset.wgOnly = def.only;
  const ico = make(doc, 'span', 'wg-mi-ico'); ico.setAttribute('aria-hidden', 'true'); ico.innerHTML = icon(def.icon);
  const words = make(doc, 'span', 'wg-mi-t'), name = make(doc, 'b', '', def.label), desc = make(doc, 'span', 'wg-mi-d', def.desc || '');
  words.append(name, desc); desc.hidden = !def.desc;
  el.append(ico, words);
  let state = null;
  if (sw) { const knob = make(doc, 'i', 'wg-mi-sw'); knob.setAttribute('aria-hidden', 'true'); state = make(doc, 'em', 'wg-mi-state'); el.append(knob, state); }
  if (status) { state = make(doc, 'span', 'wg-mi-state'); el.append(state); }
  const real = () => { try { return ctx.find ? ctx.find(def) : null; } catch { return null; } };
  const off = () => el.getAttribute('aria-disabled') === 'true';
  el.addEventListener('click', () => {
    if (off()) return;
    const r = real(); if (!r) return;
    if (def.kind === 'open') { ctx.close?.(); ctx.open?.(def, r); return; }
    if (!sw) ctx.close?.();
    r.click();
    if (sw) setTimeout(sync, 0), setTimeout(sync, 400); // 스위치는 열린 채 — 진짜가 바뀐 뒤 글을 맞춘다(저장이 늦게 끝나는 것도)
  });
  function sync() {
    const r = real();
    const gone = !r || r.hidden === true || Boolean(def.focus && r.querySelector?.(def.focus)?.hidden === true);
    hide(el, gone); if (gone) return;
    const blocked = def.kind === 'open' ? ctx.live?.() === true : r.disabled === true || r.getAttribute?.('aria-disabled') === 'true';
    put(el, 'aria-disabled', String(blocked));
    if (def.kind === 'open') {
      const tip = blocked ? LIVE_BLOCK_TEXT : ''; if (el.title !== tip) el.title = tip;
      const note = def.status ? String(r.querySelector?.(def.status)?.textContent || '').trim() : '';
      if (def.status) { text(desc, note); hide(desc, !note); }
    } else if (sw) {
      const on = key === 'theme' ? ctx.dark?.() === true : r.checked === true || r.getAttribute?.('aria-checked') === 'true';
      put(el, 'aria-checked', String(on)); text(state, r.dataset?.wgState || (on ? '켜짐' : '꺼짐'));
      const tip = key === 'theme' ? '' : String(r.title || ''); if (el.title !== tip) el.title = tip;
    } else if (status) {
      const chip = String(r.textContent || '').trim(), on = r.dataset?.state === 'online';
      text(state, botStateText(chip)); if (state.dataset.on !== String(on)) state.dataset.on = String(on);
      const tip = String(r.title || '').replace(/\s*누르면 자세히 보여요\.?$/, ''); text(desc, tip); hide(desc, !tip);
    } else {
      text(name, def.offLabel && ctx.botOff?.() === true ? def.offLabel : def.label);
      if (!def.desc) { const tip = String(r.title || ''); if (el.title !== tip) el.title = tip; }
    }
  }
  return {key, el, sync};
}
// 목록에 없는 줄(지금 ⋯ 에 있던 그 밖의 단추 — 송출 계정 로그인 · 봇 상황판 등): 지우지 않고 맨 아래 묶음에 그 글 그대로.
//  그림은 다른 줄처럼 앞에 하나(2026-11-21 마지막 고침): 글에 "로그인·계정"이 있으면 사람, "봇"이 있으면 봇, 그 밖은 화살표.
const leftoverIcon = (label) => (/로그인|계정/.test(label) ? 'user' : /봇/.test(label) ? 'bot' : 'right');
export function leftoverRow(doc, real, ctx = {}) {
  const el = make(doc, 'button', 'wg-mi wg-mi-plain'); el.type = 'button'; el.setAttribute('role', 'menuitem'); el.setAttribute('tabindex', '-1');
  const ico = make(doc, 'span', 'wg-mi-ico'); ico.setAttribute('aria-hidden', 'true'); ico.innerHTML = icon(leftoverIcon(String(real.textContent || '')));
  const words = make(doc, 'span', 'wg-mi-t'), name = make(doc, 'b', ''); words.append(name); el.append(ico, words);
  el.addEventListener('click', () => { if (el.getAttribute('aria-disabled') === 'true') return; ctx.close?.(); real.click(); });
  const sync = () => { hide(el, real.hidden === true || !real.isConnected); text(name, String(real.textContent || '').trim()); put(el, 'aria-disabled', String(real.disabled === true)); const tip = String(real.title || ''); if (el.title !== tip) el.title = tip; };
  return {el, sync, real};
}

// 줄 접기(윗줄 · 시청 화면 도구 줄이 같이 쓴다 — wg-studio-mid.js fitViewerBar): 줄이 넘치는 동안 steps 의 낱말을 차례로 el.dataset.fit 에 붙인다(없으면 다 펼친 모양).
//  창 너비 숫자로 어림하지 않고 over(el) 로 실제 넘쳤는지 잰다(상태 글 · 숫자 자릿수 · 글꼴 · 배율에 따라 달라진다). CSS(wg-studio-frame.css)는 그 낱말만 본다.
//  → {run, check}
//   run()   다 펼쳤다가 맞을 때까지 접는다(같은 그리기 안이라 깜빡이지 않는다). 같은 낱말이면 속성을 다시 쓰지 않는다.
//   check() 가볍게 — 넘쳤으면 한 단계씩 더 접고, 접혀 있는데 줄의 너비(sig)가 달라졌으면 그때만 다시 편다. 달라진 것이 없으면 아무것도 쓰지 않는다(sig 를 안 주면 넘칠 때만 접는다).
//  도는 중(busy)에 다시 불리면 지금 낱말을 그대로 돌려준다(접는 동안 생긴 알림으로 돌고 돌지 않게). 글꼴이 늦게 실리면(fonts.ready · loadingdone) 글 너비가 달라져 다시 잰다.
//  onChange(낱말) = 끝난 뒤 낱말이 처음과 달라졌을 때 한 번.
export function foldSteps(el, steps, over, {sig = null, onChange = null} = {}) {
  let busy = false, last = '';
  const now = () => el.dataset.fit || '';
  const set = (v) => { if (v) { if (el.dataset.fit !== v) el.dataset.fit = v; } else if (el.dataset.fit !== undefined) delete el.dataset.fit; };
  const count = () => (el.dataset.fit ? el.dataset.fit.split(' ').length : 0);
  const fold = (n) => { while (n < steps.length && over(el)) { n++; set(steps.slice(0, n).join(' ')); } if (sig) last = sig(el); return now(); };
  const guard = (work) => () => { if (busy) return now(); const was = now(); busy = true; let got; try { got = work(); } finally { busy = false; } if (got !== was) onChange?.(got); return got; };
  const run = guard(() => { set(''); return fold(0); });
  const check = guard(() => { if (over(el)) return fold(count()); if (sig && count() && sig(el) !== last) { set(''); return fold(0); } return now(); });
  try { const fonts = el.ownerDocument?.fonts; fonts?.ready?.then?.(run); fonts?.addEventListener?.('loadingdone', run); } catch {}
  return {run, check};
}

// 윗줄 접기: 윗줄이 두 줄로 접히면(높이 60 → 84 — 시청 화면이 그만큼 작아진다) 덜 급한 것부터 차례로 접는다(foldSteps). top.dataset.fit 의 낱말:
//   name = 로고 옆 이름 글 "먼치킨 송출"을 뺀다(2026-11-21 10d — 이름은 자리가 있을 때만: 가장 먼저 빠진다. 1366 방송 중에는 들어가고 1280 부터는 빠진다) ·
//   gap = 묶음 사이 틈만 줄인다 · tight = 단추 안쪽 여백도 줄인다(글 크기 · 누르는 곳 높이는 그대로) — 여기까지는 아무것도 숨기지 않는다(몇 px 넘쳤다고 단추를 ⋯ 로 보내지 않게) ·
//   mode = 모드 단추의 "모드:" 글을 접는다(이름 · ▾ 는 남는다 — 단추를 ⋯ 로 보내기 전에 글부터) ·
//   c = 자동 박제 · 캐치마인드를 ⋯ 맨 위로 · stat = 숫자는 청취자만 · next = 필수 안내 글 단추를 짧게(말줄임 — 풍선말에 전체 글) · logo = 먼치킨 그림 빼기 · n = 박제도 ⋯ 로 · num = 청취자 수도 빼기(등 · 꼬리 · 시간이 먼저).
//   모드 단추 · TTS·효과음 정지 · 방송 시작·종료를 숨기는 단계는 없다(늘 밖에).
//  창 너비에 따른 규칙(@media 1500 · 1279 · 799)은 그대로 — 이 낱말은 그 위에 더 접을 때만 붙는다.
//  다시 재기: 창 크기가 바뀔 때는 다 펼쳤다가 다시(run), 윗줄 안이 바뀔 때(1초마다 가는 시계 포함)는 가볍게(check). 크기 지켜보기(ResizeObserver)는 쓰지 않는다 — 접으면 윗줄 높이가 바뀌어 스스로를 다시 부른다.
//  over(top) = 넘쳤나(기본: 윗줄의 한 줄 칸들 — 머리 · 상태 표시창 · 글 자리 · 오른쪽 묶음 — 가운데 하나라도 아랫줄로 내려갔나, 또는 오른쪽 묶음이 창 밖으로 나갔나) — 시험에서 바꿔 넣는다.
export const TOP_FIT_STEPS = Object.freeze(['name', 'gap', 'tight', 'mode', 'c', 'stat', 'next', 'logo', 'n', 'num']);
const TOP_LINE = ':scope > header, :scope > .lcd, :scope > .command-bar, :scope > .dock-right';
const topOver = (top) => {
  const rows = [...(top.querySelectorAll?.(TOP_LINE) || [])].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
  if (rows.length < 2) return false;
  // 같은 줄의 칸들은 (가운데 맞춤이라 위 끝은 달라도) 세로로 서로 겹친다 — 아랫줄로 내려간 칸은 어느 칸의 아래 끝보다 아래에서 시작한다
  const bottom = Math.min(...rows.map((r) => r.bottom)), edge = top.getBoundingClientRect().right;
  return rows.some((r) => r.top >= bottom - 1 || r.right > edge + 1.5);
};
const topSig = (top) => [top, ...(top.querySelectorAll?.(':scope > .lcd, :scope > .dock-right') || [])].map((e) => Math.round(e.getBoundingClientRect().width)).join(':');
export function fitTopBar(top, {over = topOver, sig = topSig, win = top?.ownerDocument?.defaultView} = {}) {
  if (!top) return null;
  // 접기 낱말이 바뀌었으면 윗줄 높이가 달라졌을 수 있다(두 줄 → 한 줄) — 창 크기가 바뀐 것처럼 알려 시청 화면 자리를 다시 재게 한다(studio-layout.js 는 resize 를 듣는다).
  //  같은 그리기 안에서 자리 재기(report)가 먼저 돌아 두 줄일 때의 높이로 재 버리면, 한 줄로 돌아온 뒤에는 칸 크기가 처음과 같아 크기 지켜보기가 다시 부르지 않는다(시청 화면이 작게 남는다).
  let telling = false;
  const tell = () => { if (!win?.dispatchEvent || !win.Event) return; telling = true; try { win.dispatchEvent(new win.Event('resize')); } catch {} finally { telling = false; } };
  const {run, check} = foldSteps(top, TOP_FIT_STEPS, over, {sig, onChange: tell});
  // 한 그리기에 한 번만(창을 끄는 동안 resize 가 여러 번 온다) — 그리기 전에 돌아 두 줄 모습이 보이지 않는다. all = 다 펼쳤다가 다시 재기
  let frame = 0, full = false;
  const plan = (all) => { full = full || all; if (!win?.requestAnimationFrame) { full = false; return void (all ? run() : check()); } win.cancelAnimationFrame(frame); frame = win.requestAnimationFrame(() => { const f = full; full = false; if (f) run(); else check(); }); };
  win?.addEventListener?.('resize', () => { if (!telling) plan(true); });
  // data-fit 자신은 보지 않는다(attributeFilter) — 띠가 생기고 사라질 때 · 꼬리 · 단추가 숨고 보일 때 · 글이 바뀔 때
  if (win?.MutationObserver) new win.MutationObserver(() => plan(false)).observe(top, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'disabled', 'data-state']});
  run();
  return {run, check};
}

// ⋯ 메뉴가 닫혀 있는 동안에는 대리 항목을 다시 맞추지 않는다(2026-11-21 마지막 고침 — 방송 중 1초마다 가는 시계가 윗줄을 바꿀 때마다 15줄을 다시 맞추던 것).
//  열릴 때(menu.hidden 이 풀림 — 윗줄 지켜보기가 hidden 도 본다 · ⋯ 단추 click)는 그때 모습으로 맞춘다. → 맞추기를 맡겼으면 true
export const menuWatch = (menu, plan) => () => { if (menu.hidden) return false; plan(); return true; };
// 도구 묶음이 다 차려졌나(studio-layout.js 가 문서 전체 지켜보기를 그만둘 때 본다): 박제 · 자동 박제 · 캐치마인드가 모두 있고 표시가 붙었다
export function toolsReady(tray) {
  if (!tray) return false;
  return [['.tools-capture', 'wg-n-hide'], ['.capture-auto', 'wg-c-hide'], ['.tools-catch', 'wg-c-hide']].every(([sel, cls]) => tray.querySelector(sel)?.classList.contains(cls) === true);
}

// control-desk.js moreMenu 가 만든 ⋯ (wrap · menu · toggle · setOpen — 사건 jun-dock-more 로 받는다)를 송출 화이트 갤러리 모양으로 차린다.
export function arrangeStudioMore({dock, wrap, menu, toggle, setOpen, step = menuStep} = {}) {
  if (!dock || !menu || menu.dataset.wg === '1') return null;
  const doc = dock.ownerDocument, win = doc.defaultView;
  menu.dataset.wg = '1'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', '더 보기');
  toggle.textContent = ''; toggle.innerHTML = icon('dots'); toggle.classList.add('wg-more-toggle'); toggle.setAttribute('aria-haspopup', 'menu');
  // ⋯ 는 방송 시작·종료 뒤 맨 끝
  dock.querySelector('.dock-right')?.append(wrap);
  // 진짜 단추 보관 칸은 목록보다 앞(control-desk 가 글로 단추를 찾을 때 진짜가 먼저 잡히게)
  const hold = make(doc, 'div', 'wg-more-real'); hold.hidden = true;
  const list = make(doc, 'div', 'wg-more-list');
  const close = () => { setOpen(false); toggle.focus(); };
  const ctx = {
    find: (def) => def.kind === 'open' ? doc.getElementById(def.panel) : dock.querySelector(def.real) || doc.querySelector(def.real),
    close, dark: () => doc.body.dataset.theme === 'on', live: () => doc.body.dataset.studioView === 'live',
    botOff: () => dock.querySelector('.bot-link-chip')?.dataset.state === 'offline',
    open(def, panel) {
      // 준비 탭을 펴고(숨긴 방송 설정 칸도 켠다 — studio-layout.js jun-studio-reveal) 그 칸을 연다
      win.dispatchEvent(new win.CustomEvent('jun-studio-reveal', {detail: {section: 'updatePanel'}}));
      if (panel.tagName === 'DETAILS') panel.open = true;
      win.requestAnimationFrame(() => { panel.scrollIntoView({block: 'nearest'}); const to = (def.focus && panel.querySelector(def.focus)) || panel.querySelector('summary,button:not([hidden]),input'); to?.focus({preventScroll: true}); });
    }
  };
  const rows = [], groups = [];
  MORE_GROUPS.forEach((keys, i) => {
    const box = make(doc, 'div', 'wg-more-group'); box.setAttribute('role', 'group'); if (i === 0) box.classList.add('wg-more-small');
    const mine = keys.map((k) => proxyRow(doc, k, ctx)); for (const r of mine) box.append(r.el);
    rows.push(...mine); groups.push([box, mine]); list.append(box);
  });
  const restBox = make(doc, 'div', 'wg-more-group'); restBox.setAttribute('role', 'group'); list.append(restBox);
  const rest = new Map();
  menu.prepend(hold); hold.after(list);
  const claimed = (b) => MORE_GROUPS.flat().some((k) => { const d = MORE_ITEMS[k]; return d.real && b.matches(d.real.split(' ').pop()); });
  function adopt() {
    for (const b of [...menu.children]) if (b !== hold && b !== list) hold.append(b);
    for (const b of hold.querySelectorAll('button')) if (!rest.has(b) && !claimed(b)) { const r = leftoverRow(doc, b, ctx); rest.set(b, r); restBox.append(r.el); }
    for (const [b, r] of rest) if (!b.isConnected || claimed(b)) { r.el.remove(); rest.delete(b); }
  }
  function sync() {
    adopt();
    for (const r of rows) r.sync();
    for (const r of rest.values()) r.sync();
    for (const [box, mine] of groups) hide(box, mine.every((r) => r.el.hidden));
    hide(restBox, [...rest.values()].every((r) => r.el.hidden));
    put(toggle, 'aria-label', '더 보기 메뉴'); if (toggle.title !== '더 보기') toggle.title = '더 보기';
  }
  let frame = 0; const later = menuWatch(menu, () => { win.cancelAnimationFrame(frame); frame = win.requestAnimationFrame(sync); });
  const top = dock.querySelector('.dock-top') || dock;
  new win.MutationObserver(later).observe(top, {subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'aria-checked', 'aria-pressed', 'data-state', 'data-wg-state', 'title']});
  new win.MutationObserver(later).observe(doc.body, {attributes: true, attributeFilter: ['data-theme', 'data-studio-view']});
  const shown = () => [...list.querySelectorAll('.wg-mi')].filter((b) => b.getClientRects().length > 0);
  // 열면 지금 모습으로 맞추고 첫 줄에 초점(control-desk 의 처리기가 먼저 연다)
  toggle.addEventListener('click', () => { if (menu.hidden) return; sync(); shown()[0]?.focus(); });
  menu.addEventListener('keydown', (e) => {
    const items = shown(), to = step(items.length, items.indexOf(doc.activeElement), e.key);
    if (to >= 0) { e.preventDefault(); items[to].focus(); }
  });
  // Tab 으로 메뉴 밖에 가면 닫는다(메뉴가 닫히면 studio-layout.js 가 hidden 을 지켜보다 내린 시청 화면을 다시 올린다)
  closeOnFocusOut(wrap, {isOpen: () => !menu.hidden, close: () => setOpen(false)});
  // 업데이트한 PC 의 첫 실행: ⋯ 옆 "바뀐 것" 말풍선 한 번(방송 중이면 끝난 뒤에 — 방송 상태가 바뀔 때 다시 본다)
  //  방송 중인가: 보기가 방송 중 화면이거나 상태 표시창이 송출 중(live · trouble — 방송 준비 화면을 보고 있어도). 보기 표시가 아직 없으면(첫 상태 전) 모름(null)
  const liveNow = () => { const view = doc.body.dataset.studioView; if (view === undefined) return null; return view === 'live' || ['live', 'trouble'].includes(doc.getElementById('studioLcd')?.dataset.state); };
  const tip = setupNewsTip({doc, win, wrap, toggle, storage: win.localStorage, hadOld: HAD_OLD_AT_LOAD, isLive: liveNow});
  if (win.MutationObserver) new win.MutationObserver(() => tip.check()).observe(doc.body, {attributes: true, attributeFilter: ['data-studio-view']});
  // 묻는 창이 열리고 닫힐 때(open 속성 — studio-layout.js 가 시청 화면을 내릴 때 보는 것과 같다): 진단 안내가 떠 있으면 내려 두고 닫히면 다시(m3).
  //  (한 관찰자가 같은 대상을 두 번 observe 하면 앞 설정이 덮이므로 따로 둔다)
  if (win.MutationObserver) new win.MutationObserver(() => tip.check()).observe(doc.body, {subtree: true, attributes: true, attributeFilter: ['open']});
  sync();
  // 윗줄은 늘 한 줄 — 넘치면 덜 급한 것을 위 대리 항목으로 보낸다(메뉴가 차려진 뒤에 잰다)
  const fit = fitTopBar(top);
  return {sync, rows, fit};
}
