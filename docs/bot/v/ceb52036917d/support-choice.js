// 문의 고르기 창(2026-12-12 지원 님 "먼치킨 봇, 송출, 웹봇에서 문의하기 눌렀을 때 디스코드랑 카카오톡 둘중에 하나 선택해서 문의할 수 있게 해줘
//  PC면 PC카카오톡 바로 가지게끔 모바일이면 모바일 카톡 바로가지게끔").
//  [문의하기]·[상담원에게 문의]를 누르면 이 작은 창이 뜨고 → [디스코드로 문의](예전과 같은 상담원 챗봇 프로필 — studioWindow.openSupport)
//  / [카카오톡으로 문의](먼치킨 카카오톡 채널 1:1 채팅 — studioWindow.openKakao) 중 하나를 고른다.
//  · 주소는 화면이 모른다: PC 는 본체(app/desktop/main.cjs — support-config.json), 웹봇은 web/screen/web/web-bridge.js(만들기 도구가 같은 파일에서 넣음).
//  · 카카오톡 채널 주소가 아직 없으면(kakaoReady() 가 false) 카카오톡 칸은 "준비 중"으로 막힌다.
//  · 쓰는 곳: problem-report-ui.js([data-support-open] — 봇 머리줄 문의하기·송출 문제 보고 칸) · help-bot.js · help-ui.js · web/screen/web/gate.js.
//  · 모양은 --wg-* 색 이름만 써서 봇·송출·웹봇, 밝게·어둡게를 저절로 따라간다(없는 화면은 예전 이름 → 고정 값).

const STYLE_ID = 'support-choice-css';
const READY_WAIT_MS = 1500;

export const TEXT = Object.freeze({
  title: '어디로 문의할까요?',
  lead: '편한 곳을 골라 주세요.',
  discord: '디스코드로 문의',
  discordHint: '먼치킨 챗봇에게 메시지로 물어봐요.\n문제 보고 파일도 여기로 보내 주세요.',
  kakao: '카카오톡으로 문의',
  kakaoHintPc: 'PC 카카오톡에서 먼치킨 채널 채팅이 열려요.',
  kakaoHintPhone: '카카오톡 앱에서 먼치킨 채널 채팅이 열려요.',
  kakaoHintWeb: '카카오톡에서 먼치킨 채널 채팅이 열려요.',
  kakaoWait: '곧 열어요. 지금은 디스코드로 문의해 주세요.',
  soon: '준비 중',
  close: '닫기',
  discordOpened: '디스코드에서 먼치킨 챗봇 프로필이 열려요. "메시지 보내기"를 눌러 편하게 물어봐 주세요.',
  discordFailed: '디스코드를 열지 못했어요. 먼치킨 디스코드에서 "먼치킨 챗봇"에게 메시지를 보내 주세요.',
  kakaoOpened: '카카오톡에서 먼치킨 채널 채팅이 열려요. 궁금한 걸 편하게 보내 주세요.',
  kakaoOpenedPc: '먼치킨 채널 채팅을 열었어요. 브라우저에 카카오 로그인이 뜨면 로그인해 주세요.',
  kakaoFailed: '카카오톡을 열지 못했어요. 디스코드로 문의해 주세요.'
});

// 아이콘(브랜드 모양): 디스코드 = 보라 칸에 흰 Clyde · 카카오톡 = 노란 칸에 검은 말풍선
const DISCORD_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.37-.44.86-.6 1.25a18.27 18.27 0 0 0-5.49 0 12.64 12.64 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13l.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01l.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.23 1.99a.08.08 0 0 0 .08.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.15-1.09-2.15-2.42s.95-2.42 2.15-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.95 2.42-2.16 2.42Z"/></svg>';
const KAKAO_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#191919" d="M12 3.2c-5.3 0-9.6 3.38-9.6 7.56 0 2.7 1.8 5.07 4.5 6.4l-.92 3.37c-.08.3.26.54.52.37l4.03-2.67c.48.05.97.08 1.47.08 5.3 0 9.6-3.38 9.6-7.55S17.3 3.2 12 3.2Z"/></svg>';
const ARROW = '<svg class="sc-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CSS = `
.sc-dialog,.sc-dialog *{box-sizing:border-box}
.sc-dialog{width:min(400px,calc(100% - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:0;border:0;border-radius:var(--wg-r-l,18px);background:var(--wg-paper,var(--surface,#fff));color:var(--wg-ink,var(--ink,#15171C));box-shadow:var(--wg-pop,0 0 0 1px #E5E7EB,0 12px 32px -16px rgba(15,17,21,.25));font-family:var(--wg-font,inherit);overflow:auto}
.sc-dialog:focus,.sc-dialog:focus-visible,body[data-program] dialog.sc-dialog[tabindex]:focus-visible{outline:none!important;box-shadow:var(--wg-pop,0 0 0 1px #E5E7EB,0 12px 32px -16px rgba(15,17,21,.25))!important}
.sc-dialog::backdrop{background:color-mix(in srgb,#101014 42%,transparent)}
body[data-theme=on] .sc-dialog::backdrop{background:color-mix(in srgb,#000 64%,transparent)}
.sc-in{padding:22px 20px 16px}
.sc-head{display:flex;align-items:flex-start;gap:12px;margin:0 0 6px}
.sc-head h2{flex:1;margin:0;font-size:var(--wg-t-lg,20px);line-height:1.35;font-weight:700;letter-spacing:-.01em;color:inherit}
.sc-dialog .sc-x{flex:none;display:grid;place-items:center;width:32px;height:32px;margin:-4px -6px 0 0;padding:0;border:0;border-radius:var(--wg-r-pill,999px);background:transparent;box-shadow:none;color:var(--wg-ink-2,var(--muted,#4B5160));font:inherit;font-size:20px;line-height:1;cursor:pointer}
.sc-dialog .sc-x:hover{background:var(--wg-btn-hover,var(--soft,#ECEEF1));color:var(--wg-ink,inherit)}
@media (pointer:coarse){.sc-dialog .sc-x{width:44px;height:44px;margin:-10px -12px 0 0}}
.sc-lead{margin:0 0 16px;word-break:keep-all;font-size:var(--wg-t-sm,15px);line-height:1.55;color:var(--wg-ink-2,var(--muted,#4B5160));white-space:pre-line}
.sc-list{display:grid;gap:8px}
.sc-dialog .sc-opt{display:flex;align-items:center;gap:14px;width:100%;min-height:72px;padding:12px 14px;border:1px solid var(--wg-hair,var(--line,#E5E7EB));border-radius:var(--wg-r-m,12px);background:var(--wg-paper,var(--surface,#fff));color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .15s var(--wg-ease,ease),border-color .15s var(--wg-ease,ease)}
.sc-dialog .sc-opt:hover:not([aria-disabled=true]){background:var(--wg-btn-hover,var(--soft,#ECEEF1));border-color:var(--wg-ink-3,var(--ink-3,#7D8390))}
.sc-opt:focus-visible,.sc-x:focus-visible{outline:2px solid var(--wg-focus,var(--wg-accent,#6B46E5));outline-offset:2px}
.sc-dialog .sc-opt[aria-disabled=true]{cursor:default;opacity:1;background:var(--wg-wall,var(--soft,#F4F5F7))}
.sc-ico{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:12px}
.sc-ico svg{width:26px;height:26px}
.sc-ico.discord{background:#5865F2}
.sc-ico.kakao{background:#FEE500}
.sc-opt[aria-disabled=true] .sc-ico{filter:grayscale(1);opacity:.55}
.sc-txt{flex:1;min-width:0;display:grid;gap:3px}
.sc-txt b{display:flex;align-items:center;gap:8px;font-size:var(--wg-t-md,17px);line-height:1.35;font-weight:700;color:var(--wg-ink,inherit)}
.sc-txt small{font-size:var(--wg-t-xs,13px);line-height:1.5;color:var(--wg-ink-2,var(--muted,#4B5160));white-space:pre-line;word-break:keep-all;overflow-wrap:break-word}
.sc-soon{display:inline-block;padding:1px 8px;border-radius:var(--wg-r-pill,999px);background:var(--wg-wall-2,var(--paper-4,#ECEEF1));color:var(--wg-ink-2,var(--muted,#4B5160));font-size:12px;font-weight:600;line-height:1.6}
.sc-opt[aria-disabled=true] .sc-txt b{color:var(--wg-ink-2,var(--muted,#4B5160))}
.sc-go{flex:none;width:20px;height:20px;color:var(--wg-ink-3,var(--ink-3,#7D8390))}
.sc-opt[aria-disabled=true] .sc-go{visibility:hidden}
@media (prefers-reduced-motion:reduce){.sc-opt{transition:none}}
`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// 어디서 도는지: PC 프로그램(봇·송출 — Electron) · 휴대폰 웹봇 · PC 브라우저로 연 웹봇
export function placeOf(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return 'pc';
  if (!win.MUNCHKIN_WEB) return 'pc';
  const ua = String(win.navigator?.userAgent || '');
  const phone = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && Number(win.navigator?.maxTouchPoints) > 1);
  return phone ? 'phone' : 'web';
}

// 문의 다리가 있는 화면인지(없으면 문의 단추를 숨긴다 — 예전과 같은 갈래)
export const canAsk = (win = typeof window !== 'undefined' ? window : null) => typeof win?.studioWindow?.openSupport === 'function';

// 카카오톡 채널 주소가 들어 있는지(다리에 함수가 없거나 늦으면 false — "준비 중")
export async function kakaoReady(win = typeof window !== 'undefined' ? window : null, wait = READY_WAIT_MS) {
  const sw = win?.studioWindow;
  if (typeof sw?.openKakao !== 'function' || typeof sw?.kakaoReady !== 'function') return false;
  let timer = null;
  try {
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve(false), wait); });
    return (await Promise.race([Promise.resolve(sw.kakaoReady()), late])) === true;
  } catch { return false; } finally { clearTimeout(timer); }
}

export function choiceHtml({ready = false, place = 'pc'} = {}) {
  const kakaoHint = !ready ? TEXT.kakaoWait : place === 'phone' ? TEXT.kakaoHintPhone : place === 'web' ? TEXT.kakaoHintWeb : TEXT.kakaoHintPc;
  return '<div class="sc-in">' + `<div class="sc-head"><h2 id="sc-title">${esc(TEXT.title)}</h2><button type="button" class="sc-x" data-sc-close aria-label="${esc(TEXT.close)}" title="${esc(TEXT.close)}">×</button></div>`
    + `<p class="sc-lead" id="sc-lead">${esc(TEXT.lead)}</p>`
    + '<div class="sc-list">'
    + `<button type="button" class="sc-opt" data-sc-way="discord" aria-describedby="sc-discord-hint"><span class="sc-ico discord">${DISCORD_ICON}</span><span class="sc-txt"><b>${esc(TEXT.discord)}</b><small id="sc-discord-hint">${esc(TEXT.discordHint)}</small></span>${ARROW}</button>`
    // 준비 중은 disabled 대신 aria-disabled(Tab 으로 닿고 화면 읽기가 까닭을 읽게 — 눌러도 아무 일 없음)
    + `<button type="button" class="sc-opt" data-sc-way="kakao" aria-describedby="sc-kakao-hint"${ready ? '' : ' aria-disabled="true"'}><span class="sc-ico kakao">${KAKAO_ICON}</span><span class="sc-txt"><b>${esc(TEXT.kakao)}${ready ? '' : ` <span class="sc-soon">${esc(TEXT.soon)}</span>`}</b><small id="sc-kakao-hint">${esc(kakaoHint)}</small></span>${ARROW}</button>`
    + '</div></div>';
}

function ensureCss(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style'); style.id = STYLE_ID; style.textContent = CSS;
  (doc.head || doc.body).append(style);
}

const toastOf = (win, notify) => (typeof notify === 'function' ? notify : (m) => { try { win?.junApp?.toast?.(m); } catch {} });

// 고른 곳을 연다 → 'discord' | 'kakao' | null(실패). 알림 글은 notify(없으면 junApp.toast).
export async function openWay(way, {win = typeof window !== 'undefined' ? window : null, notify = null} = {}) {
  const say = toastOf(win, notify), sw = win?.studioWindow;
  if (way === 'kakao') {
    try { await sw.openKakao(); say(placeOf(win) === 'phone' ? TEXT.kakaoOpened : TEXT.kakaoOpenedPc); return 'kakao'; } catch { say(TEXT.kakaoFailed); return null; }
  }
  try { await sw.openSupport(); say(TEXT.discordOpened); return 'discord'; } catch { say(TEXT.discordFailed); return null; }
}

let current = null;
// 고르기 창을 띄운다 → 고른 곳을 연 결과('discord' | 'kakao' | null — 닫거나 실패)
export async function chooseSupport({win = typeof window !== 'undefined' ? window : null, doc = typeof document !== 'undefined' ? document : null, notify = null} = {}) {
  if (!canAsk(win)) return null;
  if (!doc?.body || typeof doc.createElement !== 'function') return openWay('discord', {win, notify});
  if (current) { current.dialog?.focus?.({preventScroll: true}); return current.done; }
  // 카카오 준비를 묻는 동안(최대 1.5초)에 또 눌러도 창은 하나만
  let finish;
  const done = new Promise((resolve) => { finish = resolve; });
  current = {dialog: null, done};
  const ready = await kakaoReady(win);
  let dialog;
  try {
    ensureCss(doc);
    dialog = doc.createElement('dialog');
    dialog.className = 'sc-dialog'; dialog.setAttribute('aria-labelledby', 'sc-title'); dialog.setAttribute('aria-describedby', 'sc-lead');
    dialog.innerHTML = choiceHtml({ready, place: placeOf(win)});
    doc.body.append(dialog);
  } catch { current = null; finish(null); return done; } // 창을 못 만들면 다음 누름이 막히지 않게
  const previous = doc.activeElement;
  current.dialog = dialog;
  let opening = null, downOutside = false;
  // 글을 끌어 고르다 바깥에서 놓은 것은 "바깥 누름"이 아니다 — 누른 곳과 놓은 곳이 둘 다 바깥일 때만 닫기
  dialog.addEventListener('pointerdown', (event) => { downOutside = event.target === dialog; });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) { if (downOutside) dialog.close(); return; } // 창 안 여백은 .sc-in 이라 닫히지 않는다
    const t = event.target?.closest?.('[data-sc-close],[data-sc-way]');
    if (!t || t.getAttribute('aria-disabled') === 'true') return;
    if (t.hasAttribute('data-sc-close')) { dialog.close(); return; }
    // 누른 그 자리에서 연다 — 휴대폰 사파리 등은 누름 바로 안에서만 새 탭을 허용한다(닫힌 뒤에 열면 막힘)
    opening = openWay(t.dataset.scWay === 'kakao' ? 'kakao' : 'discord', {win, notify});
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove(); current = null;
    if (previous?.isConnected) { try { previous.focus({preventScroll: true}); } catch {} }
    if (opening) opening.then(finish); else finish(null);
  }, {once: true});
  try { if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', ''); } catch { dialog.setAttribute('open', ''); }
  // 처음 초점은 창 자체(첫 칸에 두면 진한 테두리 때문에 이미 고른 것처럼 보인다) — Tab 으로 [닫기]·두 칸을 차례로
  dialog.tabIndex = -1; dialog.focus({preventScroll: true});
  return done;
}
