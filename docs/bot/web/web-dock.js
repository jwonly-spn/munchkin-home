// 휴대폰 웹봇 아래 탭 줄 + [전체] 안 바로 가기 + 빠른 설정 창. web-mode.js 가 웹에서만 부른다(PC 봇 화면엔 없음).
//  2026-12-12 UIUX 검토 참고 칸 — 지원 님 "아래 탭 줄로 바꿔"(검토 페이지 s6 시안 A): 12/11 시안6(위 알약 탭 7개 + 아래 [⚙][채팅 보기][봇 켜기·끄기])을
//  엄지가 닿는 아래 탭 다섯 칸으로 모은다 — [홈] · [채팅] · [콘텐츠] · [청취자] · [전체].
//   · 홈·콘텐츠·청취자 = 예전 위 탭과 같은 단추(control-desk.js 왼쪽 줄 — 휴대폰에선 숨김)를 대신 눌러 같은 화면 · 같은 묶음 불(aria-current)을 따른다
//   · 채팅 = 머리줄 #bot-chat-toggle 과 같은 일(채팅 칸은 아래 탭 줄 위까지 — 탭을 누르면 채팅 칸을 접고 그 화면으로)
//   · 전체 = 전체 메뉴 창(control-desk.js — 맨 위 "메뉴·설정 찾기" 칸 그대로). 그 창 찾기 칸 바로 아래에 휴대폰 칸 하나를 더한다(allBlockHtml):
//       예전 위 탭에만 있던 [인사]·[설정]·[키우기] 세 칸(위 탭 [방송]은 휴대폰에서 상황판이 없어 홈으로 가던 것 — 아래 [홈]과 같아 뺌.
//       방송 분위기·리포트·명령어 모음은 바로 아래 전체 메뉴 "방송" 묶음에 그대로) + [봇 켜기·끄기](스푼 연결 화면으로 — 거기서 한 번 더 확인해야 꺼짐) + [빠른 설정]
//   · 머리줄 돋보기(같은 전체 메뉴 창)는 휴대폰에서 숨긴다(web.css — 메뉴 길이 하나로)
//  [소리 멈춤]·[봇 멈추기]는 휴대폰에 없다: 휴대폰 방송은 소리를 내지 않고, 봇 멈추기(/api/bot/stop)는 서버가 막는 PC 전용 길이다(server/webbot/api.mjs PC_ONLY).
//  빠른 설정(아래에서 올라오는 창) = 화면 밝게·어둡게(머리줄 해·달 단추와 같은 일) · 채팅 글자 크기(채팅 칸 [글자 보통]과 같은 값) · 설정 화면 열기.
const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = Object.freeze({
  home: SVG('<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3Z"/>'),
  chat: SVG('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>'),
  games: SVG('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>'),
  people: SVG('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8 2a4 4 0 0 1 4 4v4"/>'),
  all: SVG('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
  greet: SVG('<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11m0-4.5v-1a1.5 1.5 0 0 1 3 0V11m0-4a1.5 1.5 0 0 1 3 0v4m0-2a1.5 1.5 0 0 1 3 0v4.5a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 6 16l-2.2-3.6a1.5 1.5 0 0 1 2.5-1.6L7 12"/>'),
  gear: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
  kiugi: SVG('<path d="M5 11.5V4.2l4.1 3.3h5.8L19 4.2v7.3a7 7 0 0 1-14 0ZM9.4 12v.6m5.2-.6v.6M10.6 15.3c.8.6 2 .6 2.8 0"/>'),
  power: SVG('<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>'),
  sliders: SVG('<path d="M4 7h16M4 17h16M8 4v6m8 4v6"/>'),
  close: SVG('<path d="M18 6 6 18M6 6l12 12"/>'),
  arrow: SVG('<path d="m9 18 6-6-6-6"/>')
});
export const SIZE_KEY = 'jun-bot-chat-size';
export const SIZES = Object.freeze([['normal', '보통'], ['big', '크게'], ['huge', '아주 크게']]);

// 아래 탭 다섯 칸: [열쇠, 이름]
export const TABS = Object.freeze([['home', '홈'], ['chat', '채팅'], ['games', '콘텐츠'], ['people', '청취자'], ['all', '전체']]);
// [전체] 안 바로 가기(예전 위 탭에만 있던 곳): [열쇠, 이름, 왼쪽 줄 단추 고르는 말(같은 단추를 눌러 같은 화면 — 인사는 web-mode.js railClick 이 입장 인사로)]
export const ALL_SHORTCUTS = Object.freeze([
  ['greet', '인사', '[data-desk-key="sound"]'],
  ['gear', '설정', '[data-desk-key="gear"]'],
  ['kiugi', '키우기', '[data-desk-page="kiugi"]']
]);
// 아래 탭이 누르는 왼쪽 줄 단추(홈은 로고와 같은 일 — navigate('home'))
const TAB_TARGET = Object.freeze({games: '[data-desk-key="games"]', people: '[data-desk-key="people"]'});

// [봇 켜기·끄기] 글을 지금 상태대로(사용성 점검 56 — 켜졌는지 꺼졌는지 상관없이 같은 글이라 망설였다).
//  state = 머리줄 알약 #bot-state 의 data-state(bot-shell.js statePill key). 모르면(확인 중·끊김) 두 낱말 그대로.
export const BOT_WORDS = Object.freeze({on: '봇 켜기', off: '봇 끄기', both: '봇 켜기·끄기'});
export const BOT_NOTE = '스푼 연결 화면에서 한 번 더 확인해요';
const OFF_KEYS = new Set(['off', 'unlinked']), ON_KEYS = new Set(['live', 'waiting', 'starting', 'paused', 'reconnecting', 'owner', 'sync']);
export const dockBotLabel = (state) => OFF_KEYS.has(state) ? BOT_WORDS.on : ON_KEYS.has(state) ? BOT_WORDS.off : BOT_WORDS.both;

// 지금 어느 탭인가: 채팅 칸이 열렸으면 채팅 · 전체 메뉴 창이 열렸으면 전체 · 홈 · 콘텐츠·청취자 묶음(왼쪽 줄 단추의 불을 그대로) · 그 밖의 화면은 전체 안에 있으니 전체
export function tabFor({page = '', chatOpen = false, menuOpen = false, games = false, people = false} = {}) {
  if (menuOpen) return 'all';
  if (chatOpen) return 'chat';
  if (page === 'home') return 'home';
  if (games) return 'games';
  if (people) return 'people';
  return 'all';
}

export function tabHtml(current = 'home') {
  return TABS.map(([k, label]) => `<button type="button" class="wt-tab" data-wt="${k}"${k === current ? ' aria-current="page"' : ''}>${ICON[k]}<span>${label}</span></button>`).join('');
}

// [전체] 창 맨 위(찾기 칸 바로 아래) 휴대폰 칸. kiugi = 키우기 화면이 이 판에 있는지(없으면 그 칸은 그리지 않는다)
export function allBlockHtml({botLabel = BOT_WORDS.both, kiugi = true} = {}) {
  const tiles = ALL_SHORTCUTS.filter(([k]) => kiugi || k !== 'kiugi')
    .map(([k, label]) => `<button type="button" class="wa-tile" data-wa="${k}">${ICON[k]}<span>${label}</span></button>`).join('');
  return `<div class="wa-tiles" role="group" aria-label="자주 가는 곳">${tiles}</div>`
    + `<button type="button" class="wa-row" data-wa="bot">${ICON.power}<span><b class="wa-bot-t">${botLabel}</b><small>${BOT_NOTE}</small></span>${ICON.arrow}</button>`
    + `<button type="button" class="wa-row" data-wa="quick">${ICON.sliders}<span><b>빠른 설정</b><small>화면 밝기 · 채팅 글자 크기</small></span>${ICON.arrow}</button>`;
}

const radio = (name, value, label, on) => `<label class="ws-radio"><input type="radio" name="${name}" value="${value}"${on ? ' checked' : ''}><i aria-hidden="true"></i><span>${label}</span></label>`;
export function sheetHtml({dark = false, size = 'normal'} = {}) {
  return `<div class="ws-grip" aria-hidden="true"></div><div class="ws-head"><h2 id="ws-title">빠른 설정</h2><button type="button" class="ws-x" data-ws="close" aria-label="닫기">${ICON.close}</button></div>`
    + `<fieldset class="ws-set"><legend>화면</legend>${radio('ws-theme', 'light', '밝게', !dark)}${radio('ws-theme', 'dark', '어둡게', dark)}</fieldset>`
    + `<fieldset class="ws-set"><legend>채팅 글자 크기</legend>${SIZES.map(([k, l]) => radio('ws-size', k, l, k === size)).join('')}</fieldset>`
    + `<button type="button" class="ws-row" data-ws="settings"><span><b>설정 화면 열기</b><small>스푼 연결·인사·명령어 같은 모든 설정</small></span>${ICON.arrow}</button>`
    + `<button type="button" class="ws-done" data-ws="close">다 했어요</button><p class="ws-note">바꾼 것은 바로 적용돼요.</p>`;
}
const readSize = (win) => { try { const v = win.localStorage?.getItem(SIZE_KEY); return SIZES.some(([k]) => k === v) ? v : 'normal'; } catch { return 'normal'; } };
// 채팅 칸 [글자 보통] 단추를 눌러 같은 값으로 맞춘다(그 단추가 저장·그리기를 함께 한다) — 칸이 없으면 값만 저장
function setSize(doc, win, want) {
  const b = doc.querySelector('#bot-chat .bc-size');
  if (!b) { try { win.localStorage?.setItem(SIZE_KEY, want); } catch {} return; }
  for (let i = 0; i < 3 && b.dataset.size !== want; i++) b.click();
}

export function startDock(doc = document, win = globalThis) {
  if (!doc?.body || doc.getElementById('web-dock')) return false;
  const bar = doc.createElement('nav');
  bar.id = 'web-dock'; bar.className = 'web-dock web-tabs'; bar.setAttribute('aria-label', '주요 화면');
  bar.innerHTML = tabHtml('home');
  const sheet = doc.createElement('dialog');
  sheet.id = 'web-sheet'; sheet.className = 'web-sheet'; sheet.setAttribute('aria-labelledby', 'ws-title');
  doc.body.append(bar, sheet);
  const nav = () => doc.querySelector('.desk-nav');
  const deskMenu = () => doc.querySelector('dialog.desk-menu');
  const chatOpen = () => doc.body.classList.contains('bot-chat-on');
  const closeChat = () => { if (chatOpen()) doc.querySelector('#bot-chat .bc-icon[aria-label="채팅 칸 접기"]')?.click(); };
  const closeMenu = () => { const m = deskMenu(); if (m?.open) m.close(); };
  const botWord = () => dockBotLabel(doc.getElementById('bot-state')?.dataset.state || '');
  const hasKiugi = () => { const b = nav()?.querySelector('[data-desk-page="kiugi"]'); return Boolean(b && !b.hidden); };
  // 지금 탭 표시(aria-current) — 화면·채팅 칸·전체 메뉴 창·봇 상태가 바뀔 때마다
  let frame = 0;
  const paint = () => {
    frame = 0;
    const n = nav(), on = (sel) => n?.querySelector(sel)?.getAttribute('aria-current') === 'page';
    const cur = tabFor({page: doc.body.dataset.workspacePage || '', chatOpen: chatOpen(), menuOpen: Boolean(deskMenu()?.open), games: on(TAB_TARGET.games), people: on(TAB_TARGET.people)});
    for (const b of bar.querySelectorAll('[data-wt]')) { const want = b.dataset.wt === cur; if (want !== (b.getAttribute('aria-current') === 'page')) { if (want) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } }
    const t = doc.querySelector('.wa-bot-t'); if (t) { const w = botWord(); if (t.textContent !== w) t.textContent = w; }
  };
  const later = () => { if (!frame) frame = (win.requestAnimationFrame || ((f) => win.setTimeout(f, 16)))(paint); };
  paint();
  if (typeof win.MutationObserver === 'function') {
    new win.MutationObserver(later).observe(doc.body, {subtree: true, attributes: true, attributeFilter: ['class', 'data-workspace-page', 'aria-current', 'data-state', 'open']});
  }
  // [전체] 창(전체 메뉴): 찾기 칸 바로 아래에 휴대폰 칸 — 창을 열 때마다 봇 글·키우기 칸을 새로
  const fillMenu = () => {
    const m = deskMenu(); if (!m) return null;
    let box = m.querySelector('.web-all');
    if (!box) {
      box = doc.createElement('div'); box.className = 'web-all';
      const search = m.querySelector('.shell-search');
      if (search) search.after(box); else (m.querySelector('aside') || m).prepend(box);
      box.addEventListener('click', (e) => {
        const b = e.target.closest?.('[data-wa]'); if (!b) return;
        const k = b.dataset.wa;
        closeMenu();
        if (k === 'bot') { void win.junApp?.navigate?.('spoonlink'); return; }
        if (k === 'quick') { openSheet(); return; }
        const sel = ALL_SHORTCUTS.find(([key]) => key === k)?.[2];
        const target = sel && nav()?.querySelector(sel);
        if (target) target.click();
      });
      // 어두운 바깥을 누르면 닫힘(휴대폰 — 창 아래 탭 줄 자리를 눌러도)
      m.addEventListener('click', (e) => { if (e.target === m) closeMenu(); });
    }
    box.innerHTML = allBlockHtml({botLabel: botWord(), kiugi: hasKiugi()});
    return m;
  };
  const openAll = () => {
    closeChat();
    const m = fillMenu();
    if (m?.open) { closeMenu(); return; }
    // 전체 메뉴를 여는 단추(control-desk.js — 휴대폰에선 숨긴 머리줄 돋보기)를 눌러 같은 창·같은 그리기
    const find = nav()?.querySelector('.desk-nav-find');
    if (find) find.click(); else if (m && !m.open) m.showModal?.();
    fillMenu();
  };
  const closeSheet = () => { if (sheet.open) sheet.close(); };
  function openSheet() {
    sheet.innerHTML = sheetHtml({dark: doc.body.dataset.theme === 'on', size: readSize(win)});
    if (!sheet.open) sheet.showModal?.();
    sheet.querySelector('input:checked')?.focus();
  }
  bar.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-wt]'); if (!b) return;
    const k = b.dataset.wt;
    if (k === 'all') { openAll(); return; }
    closeMenu();
    if (k === 'chat') { if (chatOpen()) closeChat(); else doc.getElementById('bot-chat-toggle')?.click(); later(); return; }
    closeChat();
    if (k === 'home') void win.junApp?.navigate?.('home');
    else nav()?.querySelector(TAB_TARGET[k])?.click();
    later();
  });
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) { closeSheet(); return; } // 바깥(어두운 곳)을 누르면 닫힘
    const b = e.target.closest?.('[data-ws]'); if (!b) return;
    if (b.dataset.ws === 'settings') { closeSheet(); void win.junApp?.navigate?.('spoonlink'); return; }
    closeSheet();
  });
  sheet.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'ws-theme') { const dark = doc.body.dataset.theme === 'on'; if ((t.value === 'dark') !== dark) doc.getElementById('theme-quick')?.click(); }
    if (t.name === 'ws-size') setSize(doc, win, t.value);
  });
  return true;
}
