// 먼치킨 웹(휴대폰) 모드(2026-12-07, 웹 봇 계획 5 Task 4) — manager.html 몸 끝에서 도는 모듈.
//  숨기기는 web.css 가 한다(화면이 다시 그려져도 붙게). 여기서는 더하는 것만:
//   ⋯ 메뉴에 [사용 안내]·[물어보기] — 휴대폰에선 왼쪽 줄 [도움]이 없어서(아래 탭 줄 — web.css) 같은 일을 ⋯ 안에서
//  ⋯ 메뉴의 "내 계정"(album-ui.js — PC 와 같은 창)이 먼치킨.com 내 정보·로그아웃을 맡는다(다리 web-bridge.js account).
//   아래 탭 [인사·소리] 이름을 [인사]로(소리 화면은 휴대폰에 없음)
//   머리줄 바로 아래 띠 — PC 먼치킨이 맡음·봇 자리 가득(web-band.js)
//   ⋯ 메뉴에 [PC 기록 옮겨 오기] — PC 옮기기 파일을 휴대폰 봇 기록으로(web-import.js 창 · API.md v0.6-초안). PC [백업]은 휴대폰에서 숨김(web.css)
//  얇은 층(web-shim.js)이 없으면(PC) 아무것도 하지 않는다.
import {startBand} from './web-band.js';
import {openImportDialog} from './web-import.js';
import {RECORDS_MENU} from './gate-flow.js';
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

function start() {
  if (!globalThis.MUNCHKIN_WEB) return;
  document.body.dataset.web = '1';
  addImportItem(document.getElementById('more-menu'));
  addHelpItems(document.getElementById('more-menu'));
  watchRail();
  startBand();
}

if (typeof document !== 'undefined') start();
