// 먼치킨 웹(휴대폰) 모드(2026-12-07, 웹 봇 계획 5 Task 4) — manager.html 몸 끝에서 도는 모듈.
//  숨기기는 web.css 가 한다(화면이 다시 그려져도 붙게). 여기서는 더하는 것만:
//   ⋯ 메뉴에 [사용 안내]·[물어보기] — 휴대폰에선 왼쪽 줄 [도움]이 없어서(아래 탭 줄 — web.css) 같은 일을 ⋯ 안에서
//  ⋯ 메뉴의 "내 계정"(album-ui.js — PC 와 같은 창)이 먼치킨.com 내 정보·로그아웃을 맡는다(다리 web-bridge.js account).
//   아래 탭 [인사·소리] 이름을 [인사]로(소리 화면은 휴대폰에 없음)
//   머리줄 바로 아래 띠 — PC 먼치킨이 맡음·봇 자리 가득(web-band.js)
//   ⋯ 메뉴에 [PC 기록 옮겨 오기] — PC 옮기기 파일을 휴대폰 봇 기록으로(web-import.js 창 · API.md v0.6-초안). PC [백업]은 휴대폰에서 숨김(web.css)
//   아래 단추 줄·빠른 설정 창(web-dock.js — 2026-12-11 시안6)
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
export const RAIL_TARGET = Object.freeze({sound: 'entry'});
export function railClick(e, win = globalThis) {
  const b = e.target?.closest?.('[data-desk-key]');
  const to = b && RAIL_TARGET[b.dataset.deskKey];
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
function watchRail(doc = document) {
  const hook = (nav) => {
    renameRail(nav);
    new MutationObserver(() => renameRail(nav)).observe(nav, {childList: true});
    nav.addEventListener('click', (e) => railClick(e), true);
  };
  const nav = doc.querySelector('.desk-nav');
  if (nav) return hook(nav);
  const mo = new MutationObserver(() => { const n = doc.querySelector('.desk-nav'); if (n) { mo.disconnect(); hook(n); } });
  mo.observe(doc.body, {childList: true});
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

function start() {
  if (!globalThis.MUNCHKIN_WEB) return;
  document.body.dataset.web = '1';
  addImportItem(document.getElementById('more-menu'));
  addHelpItems(document.getElementById('more-menu'));
  watchRail();
  watchToast();
  startBand();
  startDock();
}

if (typeof document !== 'undefined') start();
