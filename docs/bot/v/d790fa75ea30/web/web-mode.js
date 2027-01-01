// 먼치킨 웹(휴대폰) 모드(2026-12-07, 웹 봇 계획 5 Task 4) — manager.html 몸 끝에서 도는 모듈.
//  숨기기는 web.css 가 한다(화면이 다시 그려져도 붙게). 여기서는 더하는 것만:
//   ⋯ 메뉴에 [사용 안내]·[물어보기] — 휴대폰에선 왼쪽 줄 [도움]이 없어서(아래 탭 줄 — web.css) 같은 일을 ⋯ 안에서
//  ⋯ 메뉴의 "내 계정"(album-ui.js — PC 와 같은 창)이 먼치킨.com 내 정보·로그아웃을 맡는다(다리 web-bridge.js account).
//   아래 탭 [인사·소리] 이름을 [인사]로(소리 화면은 휴대폰에 없음)
//   머리줄 바로 아래 띠 — PC 먼치킨이 맡음·봇 자리 가득(web-band.js)
//   ⋯ 메뉴에 [PC 기록 옮겨 오기] — PC 옮기기 파일을 휴대폰 봇 기록으로(web-import.js 창 · API.md v0.6-초안). PC [백업]은 휴대폰에서 숨김(web.css)
//   아래 탭 줄 [홈]·[채팅]·[콘텐츠]·[청취자]·[전체] + [전체] 안 바로 가기·빠른 설정 창(web-dock.js — 2026-12-12 지원 님 "아래 탭 줄로 바꿔" · 예전 12/11 시안6 위 탭·아래 단추 줄 대신)
//   (위 탭 줄은 휴대폰에서 숨김 — 아래 탭이 그 단추를 대신 누른다. 넘침 재기 markNavMore 는 그대로 둠 — 숨긴 줄이라 흐림은 안 보임)
//   탭 줄이 넘칠 때만 오른쪽 흐림(markNavMore — 2026-12-12 사용성 점검 26) · ⋯ 메뉴 묶음 이름 "화면·소리·단축키" → "화면·소리"(renameFolds — 단축키 화면은 휴대폰에 없음)
//   매니저 명령 화면에 "매니저 함께 보기" 칸(manager-invite.js — #mgr-appoint 바로 아래, 본문 흐름 안 · 2026-12-12 대격변 더하기 5-③)
//  얇은 층(web-shim.js)이 없으면(PC) 아무것도 하지 않는다.
import {startBand} from './web-band.js';
import {openImportDialog} from './web-import.js';
import {RECORDS_MENU} from './gate-flow.js';
import {startDock} from './web-dock.js';
// [도움] 메뉴와 같은 두 줄(control-desk.js HELP_MENU·installHelpMenu 가 부르는 것과 같은 일). ⋯ 메뉴 단추라 누르면 메뉴는 닫힌다(manager.js).
export const HELP_ITEMS = Object.freeze([['guide', '사용 안내'], ['ask', '물어보기']]);
export function addHelpItems(menu, doc = document, win = globalThis) {
  if (!menu || menu.querySelector('[data-web-help]')) return false;
  for (const [key, label] of HELP_ITEMS) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.dataset.webHelp = key;
    b.textContent = label;
    b.addEventListener('click', () => {
      if (key === 'guide') win.junApp?.tools?.show?.('help');
      else win.junHelpBot?.open?.();
    });
    menu.append(b);
  }
  return true;
}

// ⋯ 메뉴 [PC 기록 옮겨 오기](숨긴 PC [백업] 자리 — 메뉴 단추라 누르면 메뉴는 닫힌다)
export function addImportItem(menu, doc = document, open = () => openImportDialog()) {
  if (!menu || menu.querySelector('[data-web-import]')) return false;
  const b = doc.createElement('button');
  b.type = 'button';
  b.dataset.webImport = '1';
  b.textContent = RECORDS_MENU;
  b.addEventListener('click', () => open());
  const backup = menu.querySelector('[data-tool="backups"]');
  if (backup) backup.after(b); else menu.append(b);
  return true;
}

// 아래 탭 [인사·소리] → [인사](12/7 밤 사용자 "모바일에선 못 쓰는것들 굳이 만들지마" — 휴대폰엔 효과음·TTS 화면이 없어요).
//  누르면 인사 묶음 첫 화면(입장 인사) — PC 탭은 숨긴 효과음·TTS 화면을 열어서 휴대폰에선 홈으로 가던 것.
//  PC 코드(control-desk.js·manager.js navigate)는 그대로 두고, 탭 줄에서 먼저 받아(capture) 다른 화면을 연다.
//  control-desk.js 가 탭 줄을 다시 그려도(판 확인 뒤) 이름을 다시 붙인다.
export const RAIL_RENAME = Object.freeze({sound: '인사'});
export const RAIL_TARGET = Object.freeze({sound: 'entry', board: 'songs'});
// 위 탭 [방송](2026-12-12 공개 전 고침 — 눌러도 홈에 그대로였어요): 방송 상황판은 휴대폰에서 숨김(12/7 밤 사용자 "방송상황판 만들필요도 없어 안 볼거아냐")이라
//  같은 방송 묶음(shell-search.js PAGE_FAMILIES.board)의 휴대폰 화면 — 마지막으로 본 신청곡·후원 감사·메뉴판 신청(manager.js rememberFamily 'jun-family-board'), 없으면 신청곡.
export const BOARD_PHONE_PAGES = Object.freeze(['songs', 'thanklist', 'shop']);
export function railTarget(key, win = globalThis) {
  const to = RAIL_TARGET[key];
  if (key !== 'board') return to || null;
  let last = null;
  try { last = win.localStorage?.getItem?.('jun-family-board') || null; } catch {}
  return BOARD_PHONE_PAGES.includes(last) ? last : to;
}
export function railClick(e, win = globalThis) {
  const b = e.target?.closest?.('[data-desk-key]');
  const to = b && railTarget(b.dataset.deskKey, win);
  if (!to) return false;
  e.preventDefault();
  e.stopPropagation();
  win.junApp?.navigate?.(to);
  return true;
}
export function renameRail(nav) {
  if (!nav) return 0;
  let n = 0;
  for (const [key, label] of Object.entries(RAIL_RENAME)) {
    const span = nav.querySelector(`[data-desk-key="${key}"] > span`);
    if (span && span.textContent !== label) { span.textContent = label; n++; }
  }
  return n;
}
// 탭 줄이 화면 폭을 넘칠 때만 data-web-more(web.css 가 오른쪽을 흐리고 여백을 둔다 — 다 들어가면 흐림 없이, 2026-12-12 사용성 점검 26번 "설정"이 반쯤 잘려 보임)
export function markNavMore(nav) {
  if (!nav) return false;
  const more = nav.scrollWidth > nav.clientWidth + 1;
  if (more) nav.setAttribute('data-web-more', ''); else nav.removeAttribute('data-web-more');
  return more;
}
function watchRail(doc = document) {
  const hook = (nav) => {
    renameRail(nav);
    // 넘치는지 재기 — 넘침 표시(여백)가 폭을 바꾸므로 표시를 뗀 상태에서 잰다
    const fit = () => { nav.removeAttribute('data-web-more'); markNavMore(nav); };
    new MutationObserver(() => { renameRail(nav); fit(); }).observe(nav, {childList: true});
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => fit()).observe(nav, {box: 'border-box'});
    doc.fonts?.ready?.then?.(fit, () => {});
    fit();
    nav.addEventListener('click', (e) => railClick(e), true);
  };
  const nav = doc.querySelector('.desk-nav');
  if (nav) return hook(nav);
  const mo = new MutationObserver(() => { const n = doc.querySelector('.desk-nav'); if (n) { mo.disconnect(); hook(n); } });
  mo.observe(doc.body, {childList: true});
}

// ⋯ 메뉴 묶음 이름(wg-frame.js MORE_GROUPS)에서 휴대폰에 없는 것을 뺀다 — 단축키 창은 휴대폰에서 숨김(web.css)이라 "화면·소리·단축키" → "화면·소리"(2026-12-12 모바일 정리)
export const FOLD_RENAME = Object.freeze({view: '화면·소리'});
export function renameFolds(menu) {
  if (!menu) return 0;
  let n = 0;
  for (const [key, label] of Object.entries(FOLD_RENAME)) {
    const t = menu.querySelector(`[data-wg-fold="${key}"] .wg-mi-t`);
    if (t && t.textContent !== label) { t.textContent = label; n++; }
  }
  return n;
}
function watchFolds(doc = document) {
  const menu = doc.getElementById('more-menu');
  if (!menu) return;
  renameFolds(menu);
  new MutationObserver(() => renameFolds(menu)).observe(menu, {childList: true, subtree: true});
}

// 같은 글 두 번 막기(12/9 총괄 — "설정을 바꿔 보면" 사진): 저장 줄(#save-status "저장하지 못했어요: …")과 검은 알림(#toast)이 같은 글을 두 번 띄우고,
//  휴대폰은 좁아서 알림이 [저장] 단추를 가린다 → 같은 글이 이미 보이는 저장 줄에 있으면 알림은 숨긴다(web.css #toast[data-web-dup]).
//  PC 코드(core-editor.js bar·toast)는 그대로 · 저장 줄에 없는 글(까닭이 알림에만 있는 화면)과 단추 달린 알림은 그대로 띄운다.
export function dupOfSaveLine(text, doc = document) {
  const t = String(text || '').trim();
  if (!t) return false;
  for (const s of doc.querySelectorAll('#save-status')) {
    if (s.isConnected === false || (typeof s.getClientRects === 'function' && !s.getClientRects().length)) continue;   // 안 보이는 저장 줄은 빼고
    if (String(s.textContent || '').includes(t)) return true;
  }
  return false;
}
export function markDupToast(el, doc = document) {
  if (!el) return false;
  const dup = !el.querySelector('button') && dupOfSaveLine(el.textContent, doc);
  if (dup) el.dataset.webDup = '1'; else delete el.dataset.webDup;
  return dup;
}
// 알림 글이 바뀔 때마다 본다(속성은 안 봄 — 표시를 달아도 다시 돌지 않게). 저장 줄을 먼저 쓰고 알림을 띄우므로(core-editor) 그때 이미 같은 글이 있다.
function watchToast(doc = document) {
  const el = doc.getElementById('toast');
  if (!el) return;
  new MutationObserver(() => markDupToast(el, doc)).observe(el, {childList: true, characterData: true, subtree: true});
}

// 매니저 함께 보기 칸(대격변 더하기 5-③): 매니저 명령 화면(managers-ui.js)의 매니저 지정 칸(#mgr-appoint) 바로 아래 — 본문 흐름 안에 둔다
//  (아래 탭 줄과 겹치지 않게 떠 있는 띠·고정 자리는 쓰지 않음). 화면을 다시 그리면(innerHTML) 칸이 사라지므로 그때마다 다시 붙인다.
//  PC 먼치킨 BOT 은 managers-ui.js 가 자기 칸(엔진 길)을 붙이고, 휴대폰(MUNCHKIN_WEB)에선 붙이지 않는다 — 여기서 VM 길 칸을 붙인다.
//  칸 모듈(manager-invite.js → ../manager-invite-ui.js — 만든 묶음 안에서만 있는 길)은 매니저 화면을 처음 열 때 불러온다.
const mountPhoneInvite = (el) => import('./manager-invite.js').then((m) => m.mountPhoneInvite(el)).catch(() => {});
export function placeInvite(doc = document, mount = mountPhoneInvite) {
  const anchor = doc.getElementById('mgr-appoint');
  if (!anchor || !anchor.parentNode) return null;
  const next = anchor.nextElementSibling;
  if (next && next.hasAttribute?.('data-manager-invite')) return null;
  const box = doc.createElement('div');
  box.setAttribute('data-manager-invite', 'phone');
  anchor.after(box);
  mount(box);
  return box;
}
function watchManagers(doc = document) {
  placeInvite(doc);
  new MutationObserver(() => { if (doc.getElementById('mgr-appoint')) placeInvite(doc); }).observe(doc.body, {childList: true, subtree: true});
}

function start() {
  if (!globalThis.MUNCHKIN_WEB) return;
  document.body.dataset.web = '1';
  addImportItem(document.getElementById('more-menu'));
  addHelpItems(document.getElementById('more-menu'));
  watchRail();
  watchFolds();
  watchToast();
  startBand();
  startDock();
  watchManagers();
}

if (typeof document !== 'undefined') start();
