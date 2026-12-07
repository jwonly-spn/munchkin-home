// 먼치킨 웹(휴대폰) 모드(2026-12-07, 웹 봇 계획 5 Task 4) — manager.html 몸 끝에서 도는 모듈.
//  숨기기는 web.css 가 한다(화면이 다시 그려져도 붙게). 여기서는 더하는 것만:
//   소리 칸이 있는 화면 맨 위(제목 바로 아래)에 안내 한 줄 — 휴대폰 방송에선 효과음·TTS 가 안 난다
//   ⋯ 메뉴에 [사용 안내]·[물어보기] — 휴대폰에선 왼쪽 줄 [도움]이 없어서(아래 탭 줄 — web.css) 같은 일을 ⋯ 안에서
//  ⋯ 메뉴의 "내 계정"(album-ui.js — PC 와 같은 창)이 먼치킨.com 내 정보·로그아웃을 맡는다(다리 web-bridge.js account).
//   머리줄 바로 아래 띠 — PC 먼치킨이 맡음·봇 자리 가득(web-band.js)
//   ⋯ 메뉴에 [PC 기록 옮겨 오기] — PC 옮기기 파일을 휴대폰 봇 기록으로(web-import.js 창 · API.md v0.6-초안). PC [백업]은 휴대폰에서 숨김(web.css)
//  얇은 층(web-shim.js)이 없으면(PC) 아무것도 하지 않는다.
import {startBand} from './web-band.js';
import {openImportDialog} from './web-import.js';
import {RECORDS_MENU} from './gate-flow.js';
export const SOUND_NOTE = '소리는 PC 방송에서만 나와요. 휴대폰 방송에선 쉬어요.';
// #ss-fx = 효과음 상점 목록(효과음이 하나도 없을 때도 안내 — 2026-12-07 API.md v0.6d 소리 상점 확인 때 찾음)
export const SOUND_SELECTOR = '.st-audio, .ss-item, #ss-fx, .md-snd';
// 소리 칸이 있는 화면이면 제목 바로 아래(없으면 맨 위)에 안내 한 줄. 이미 있으면 그대로.
export function addSoundNote(content, doc = document) {
  if (!content || content.querySelector('.web-sound-note') || !content.querySelector(SOUND_SELECTOR)) return false;
  const p = doc.createElement('p');
  p.className = 'web-sound-note';
  p.setAttribute('role', 'note');
  p.textContent = SOUND_NOTE;
  const head = content.querySelector('.page-head');
  if (head) head.after(p); else content.prepend(p);
  return true;
}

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

function start() {
  if (!globalThis.MUNCHKIN_WEB) return;
  document.body.dataset.web = '1';
  const content = document.getElementById('content');
  if (!content) return;
  let queued = false;
  const check = () => { queued = false; addSoundNote(content); };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(check); } }).observe(content, {childList: true, subtree: true});
  check();
  addImportItem(document.getElementById('more-menu'));
  addHelpItems(document.getElementById('more-menu'));
  startBand();
}

if (typeof document !== 'undefined') start();
