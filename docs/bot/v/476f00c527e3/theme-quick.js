// 밝게/어둡게 한 번 누르기(2026-12-11 사용자 "기본은 밝게로 해서 옮겨줘. 그리고 모든 프로그램 상단에 버튼 클릭 한번으로 밝게 어둡게 조정 가능하게 해줘").
//  봇(manager.html 머리줄 ⋯ 왼쪽) · 휴대폰 먼치킨(같은 머리줄) · 송출(윗줄 ⋯ 왼쪽)에 해·달 단추 하나를 붙인다.
//  저장·칠하기는 각 프로그램의 원래 단추가 한다(press — 봇 #theme-toggle · 송출 .dock-theme-toggle → localStorage 'jun-theme' '1' 어둡게 · '0' 밝게).
//  그래서 껐다 켜도 고른 값이 남고, 다시 불러오지 않고 바로 바뀐다. 단추는 body[data-theme] 를 지켜보고 그림·이름을 맞춘다
//  (어둡게일 때 해 = 누르면 밝게 · 밝게일 때 달 = 누르면 어둡게). 마우스를 올리면 "밝게/어둡게".
//  문서가 없는 곳(시험)에서도 불러올 수 있다.
export const THEME_QUICK_TITLE = '밝게/어둡게';
export const THEME_QUICK_LABEL = Object.freeze({toDark: '어둡게 보기로 바꾸기', toLight: '밝게 보기로 바꾸기'});
const SVG = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const SUN = SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>');
export const MOON = SVG('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>');
export const isDark = (doc) => doc?.body?.dataset?.theme === 'on';
// 단추의 그림·이름(지금 어둡게면 해 · 밝게로 바꾸기)
export function quickView(dark) { return dark ? {icon: SUN, label: THEME_QUICK_LABEL.toLight} : {icon: MOON, label: THEME_QUICK_LABEL.toDark}; }

// place(button) 이 단추를 놓고, press() 가 원래 단추를 누른다. 이미 있으면 그 단추를 돌려준다(두 번 붙이지 않는다).
export function mountThemeQuick({doc = globalThis.document, place, press, id = 'theme-quick'} = {}) {
  if (!doc?.body || typeof place !== 'function' || typeof press !== 'function') return null;
  const had = doc.getElementById(id);
  if (had) return had;
  const b = doc.createElement('button');
  b.type = 'button'; b.id = id; b.className = 'mk-theme-quick'; b.title = THEME_QUICK_TITLE;
  const paint = () => { const v = quickView(isDark(doc)); if (b.dataset.dark !== String(isDark(doc))) { b.innerHTML = v.icon; b.dataset.dark = String(isDark(doc)); } b.setAttribute('aria-label', v.label); };
  b.addEventListener('click', (e) => { e.stopPropagation(); try { press(); } catch {} paint(); });
  place(b);
  paint();
  const Obs = doc.defaultView?.MutationObserver;
  if (Obs) new Obs(paint).observe(doc.body, {attributes: true, attributeFilter: ['data-theme']});
  return b;
}

// ── 붙이기: 봇·휴대폰(manager.html) · 송출(index.html) · 끼워 넣은 먼치킨 화면 ──
// 끼워 넣기(manager.html?embed=1 — 송출 창 가운데)는 단추를 달지 않고 송출 값을 따른다: 주소의 theme(on|off)로 시작하고,
//  송출이 바꾸면 'jun-embed' {type:'theme', dark} 로 바로 칠한다. 이때 먼치킨 자기 저장 값(jun-theme)은 건드리지 않는다
//  (html[data-theme-host] — manager.js 가 저장 값으로 다시 칠하지 않게 본다).
export function hostTheme(search) {
  try { const q = new URLSearchParams(search); if (q.get('embed') !== '1') return null; const t = q.get('theme'); return t === 'on' || t === 'off' ? t : ''; } catch { return null; }
}
function autoMount(doc, win) {
  const body = doc.body;
  if (!body) return;
  if (body.classList.contains('manager-app')) {
    const host = hostTheme(win.location?.search || '');
    if (host !== null) {
      const paintHost = (v) => { doc.documentElement.dataset.themeHost = v; body.dataset.theme = v; };
      if (host) paintHost(host);
      win.addEventListener('jun-embed', (e) => { if (e?.detail?.type === 'theme') paintHost(e.detail.dark === true ? 'on' : 'off'); });
      return;
    }
    // 봇·휴대폰: 머리줄 ⋯ 바로 왼쪽. 저장·칠하기는 ⋯ 안 #theme-toggle(manager.js)이 한다
    const more = doc.getElementById('more-toggle');
    if (!more) return;
    mountThemeQuick({doc, place: (b) => more.before(b), press: () => doc.getElementById('theme-toggle')?.click()});
    return;
  }
  if (body.classList.contains('studio-app') && !body.classList.contains('cue-window') && !body.classList.contains('bot-window') && !body.classList.contains('popup-overlay')) {
    // 송출: 윗줄 ⋯(wg-studio-top.js 가 그린다 — 늦게 생기므로 기다린다) 바로 왼쪽. 저장·칠하기는 .dock-theme-toggle(studio-layout.js)이 한다
    const tell = () => { try { void win.studioWindow?.munchkin?.('theme', {dark: body.dataset.theme === 'on'})?.catch?.(() => {}); } catch {} };
    const tryMount = () => {
      const more = doc.querySelector('.wg-top .wg-more-toggle, .wg-top [data-wg-more], .wg-more-toggle');
      const real = doc.querySelector('.dock-theme-toggle');
      if (!more || !real) return false;
      mountThemeQuick({doc, place: (b) => more.before(b), press: () => doc.querySelector('.dock-theme-toggle')?.click()});
      return true;
    };
    if (!tryMount()) { const Obs = win.MutationObserver; if (Obs) { const o = new Obs(() => { if (tryMount()) o.disconnect(); }); o.observe(body, {childList: true, subtree: true}); } }
    tell();
    const Obs = win.MutationObserver;
    if (Obs) new Obs(tell).observe(body, {attributes: true, attributeFilter: ['data-theme']});
  }
}
if (globalThis.document && globalThis.window) {
  const start = () => autoMount(globalThis.document, globalThis.window);
  if (globalThis.document.readyState === 'loading') globalThis.document.addEventListener('DOMContentLoaded', start, {once: true}); else start();
}
