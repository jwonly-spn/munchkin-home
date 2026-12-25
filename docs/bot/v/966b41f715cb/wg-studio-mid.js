// 송출 화이트 갤러리 가운데 · 오른쪽(2026-11-20 과제 5) — 송출 프로그램(build-info program 'studio')에서만 불러 쓴다(studio-layout.js 만 import — 봇 설치본에는 이 파일이 없다).
//  · 시청 화면 도구 줄: 차례 [손잡이] 내 방송 · 새로고침 · 따로 띄우기 | 미리듣기 · 채팅 · 글자 | (작은 창) 보기 ▾ | 시청 계정 이름 + 로그아웃 … 칸 끄기.
//    단추는 그대로 옮기기만 한다(같은 단추 · 같은 처리기 · data-hide). "소리" 단추는 이름만 "미리듣기"(헤드폰 그림 — 청취자에게 나가는 방송 소리와 헷갈리지 않게).
//    [보기 ▾](작은 창에서만 보인다 — CSS)의 줄은 모두 "대리 항목": 진짜 단추(줄에 그대로 있다 — 작은 창에서는 CSS 로 숨는다)를 대신 눌러 준다. 요소를 메뉴 안으로 옮기지 않는다.
//  · 방송 전 시청 화면 자리: 먼치킨(aegyo-1) + "아직 방송 전이에요". 진짜 시청 화면(본체가 얹는 화면)이 뜨기 전 · 없는 화면에만 보인다 — 그 위에는 아무것도 겹치지 않는다.
//  · 소리 칸: 상태 글 앞 그림에 "소리 끊김"(마이크 빗금)을 더한다. 값 · 칠하기는 input-mixer-ui.js 그대로.
//  · DJ 채팅: 빈 화면 글 · 입력 칸 위 한 줄(방송 전 안내 "방송 중에 쓸 수 있어요" — 방송 중에는 접힌다).
//    [채팅 얼리기]는 ⋯ 채팅 도구 안 진짜 단추 그대로 · "새 메시지 보기"는 채팅 기록 위 진짜 단추 그대로(2026-11-21 사용자 "다 추천대로" — 편리함 점검 정할 것 4:
//    입력 칸 위 얼리기 줄 때문에 1366×768 에서 채팅이 전보다 덜 보였다 → 대리 단추 줄을 없애 채팅 줄을 늘린다. 같은 진짜 단추 · 처리기 · 방송 중에만 켜지는 규칙 그대로).
// 새 값 · 새 요청 · 새 저장 열쇠는 없다.
import {foldSteps, closeOnFocusOut} from './wg-studio-top.js';
const svg = (d) => `<svg class="dock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const MID_ICONS = Object.freeze({
  phones: svg('<path d="M2.5 9.5v-2a5.5 5.5 0 0 1 11 0v2"/><rect x="2" y="9" width="3" height="4.5" rx="1"/><rect x="11" y="9" width="3" height="4.5" rx="1"/>'),
  eye: svg('<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.8"/>'),
  down: svg('<path d="M4.5 6.5 8 10l3.5-3.5"/>').replace('dock-icon', 'dock-icon wg-vt-caret'),
  warn: svg('<path d="M8 2.5 14 13H2z"/><path d="M8 6.5v3M8 11.3v.2"/>'),
  user: svg('<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.6-2.6 2.6-4 5-4s4.4 1.4 5 4"/>'),
  micoff: svg('<path d="M6 3.8a2 2 0 0 1 4 0v3.4M10 9.2a2 2 0 0 1-4-.9V6.5"/><path d="M3.8 8a4.2 4.2 0 0 0 6.9 3.2M12.2 8a4.2 4.2 0 0 1-.3 1.6M8 12.2V14"/><path d="M2.5 2.5l11 11"/>').replace('dock-icon', 'dock-icon vm-icon vm-icon-cut'),
  bolt: svg('<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z"/>')
});
export const LISTEN_NAME = '미리듣기';
export const LISTEN_TITLE = '시청 화면 소리를 이 PC 에서 미리 들어요. 청취자에게 나가는 방송 소리와는 따로예요. 방송 소리가 겹치지 않게 처음엔 꺼져 있어요. 누르면 켜고 꺼요.';
export const VIEW_MENU_TEXT = '보기';
export const PRE_TITLE = '아직 방송 전이에요', PRE_BODY = '방송을 시작하면 청취자가 보는 화면이 여기에 그대로 나와요', PRE_IMAGE = '/bot/mascot/aegyo-1.webp';
export const CHAT_EMPTY_TITLE = '아직 조용해요', CHAT_EMPTY_BODY = '방송을 시작하면 청취자 채팅이 여기에 나와요', CHAT_IDLE_HINT = '방송 중에 쓸 수 있어요';

const make = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const put = (el, k, v) => { if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
const text = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
const hide = (el, on) => { if (el.hidden !== on) el.hidden = on; };
const words = (el) => String(el?.textContent || '').replace(/\s+/g, ' ').trim();
const step = (n, at, key) => n < 1 ? -1 : key === 'ArrowDown' ? (at + 1) % n : key === 'ArrowUp' ? (at - 1 + n) % n : key === 'Home' ? 0 : key === 'End' ? n - 1 : -1;
const watch = (el, fn, opts) => { if (typeof MutationObserver !== 'undefined' && el) new MutationObserver(fn).observe(el, opts); };

// 도구 줄을 송출 차례로. parts = studio-layout.js 가 만든 진짜 단추들. onMenu(열림) = 메뉴가 열리고 닫힐 때(시청 화면과 겹치면 잠깐 내리게 — studio-layout.js report).
//  → {view(보기 ▾ 단추), menu, rows:[{real, el, sync}], sync(), setOpen(v)}
export function arrangeViewerBar({bar, grip, home, reload, pop, sound, clean, chatSize, note, logout, close, onMenu} = {}) {
  if (!bar || bar.dataset.wg === '1') return null;
  const doc = bar.ownerDocument; bar.dataset.wg = '1';
  // 미리듣기: 같은 단추 · 같은 처리기 — 이름 · 그림 · 풍선말만
  const name = sound.querySelector('.vt-name'); if (name) name.textContent = LISTEN_NAME;
  const old = sound.querySelector('svg'); if (old) old.remove(); { const hold = make(doc, 'span'); hold.innerHTML = MID_ICONS.phones; sound.prepend(...[...hold.children]); }
  sound.title = LISTEN_TITLE; sound.classList.add('wg-vt-listen');
  // 시청 계정 칸(2026-12-12 A안 — 예전 "봇 계정 로그인 금지" 자리): 사람 그림 + "시청 계정 이름"(studio-layout.js 가 .wg-vt-note-text 안에 앞말 · 이름을 만들어 둔다 — 이름은 그쪽이 칠한다).
  //  좁은 칸에서는 앞말 "시청 계정"을 빼고(data-fit~=note), 더 좁으면 그림만(tight — 읽는 이름 · 풍선말은 그대로)
  { let label = note.querySelector('.wg-vt-note-text');
    if (!label) { label = make(doc, 'span', 'wg-vt-note-text', note.textContent); note.textContent = ''; note.append(label); }
    if (!note.querySelector('svg')) { const hold = make(doc, 'span'); hold.innerHTML = MID_ICONS.user; note.prepend(...[...hold.children]); } }
  // 차례: 보기 묶음(내 방송 · 새로고침 · 따로 띄우기) | 켜고 끄기 | 보기 ▾ | 계정 … 칸 끄기. 빈 "창" 묶음은 지운다
  const groups = bar.querySelectorAll('.viewer-bar-group'), first = home.parentElement, popGroup = pop.parentElement;
  if (first && popGroup && first !== popGroup) { first.append(pop); if (!popGroup.childElementCount) popGroup.remove(); }
  for (const g of groups) if (note.parentElement === g) g.classList.add('wg-vbar-acct');
  // 보기 ▾ — 대리 항목 셋(미리듣기 · 채팅 · 글자). 글은 진짜 단추의 지금 글 그대로
  const wrap = make(doc, 'div', 'wg-vbar-more'), view = make(doc, 'button', 'secondary small viewer-tool wg-vbar-view'), menu = make(doc, 'div', 'wg-vbar-menu');
  view.type = 'button'; view.innerHTML = MID_ICONS.eye + `<span class="vt-label">${VIEW_MENU_TEXT}</span>` + MID_ICONS.down;
  view.setAttribute('aria-haspopup', 'menu'); view.setAttribute('aria-expanded', 'false');
  menu.hidden = true; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', '시청 화면 보기');
  const setOpen = (v) => { if (menu.hidden === !v) return; menu.hidden = !v; view.setAttribute('aria-expanded', String(v)); if (v) sync(); onMenu?.(v); };
  const extra = [];
  const rows = [sound, clean, chatSize].map((real) => {
    const el = make(doc, 'button', 'wg-vbar-item'), label = make(doc, 'span', 'wg-vbar-item-t'), mark = make(doc, 'i', 'wg-vbar-item-on');
    el.type = 'button'; el.setAttribute('role', 'menuitemcheckbox'); el.setAttribute('tabindex', '-1'); mark.setAttribute('aria-hidden', 'true'); el.append(label, mark);
    el.addEventListener('click', () => { if (real.disabled) return; real.click(); setTimeout(sync, 0); setTimeout(sync, 400); });
    const one = () => { text(label, words(real)); put(el, 'aria-checked', String(real.getAttribute('aria-pressed') === 'true')); if (el.title !== real.title) el.title = real.title; };
    menu.append(el); return {real, el, sync: one};
  });
  // 가장 좁을 때(data-fit~=min — 따로 띄운 동안의 "붙이기" 글까지 들어가야 하는 좁은 창)만 보이는 대리 항목: 내 방송 · 새로고침(진짜 단추는 그때 CSS 로 숨는다)
  for (const real of [home, reload]) {
    const el = make(doc, 'button', 'wg-vbar-item wg-vbar-item-min'), label = make(doc, 'span', 'wg-vbar-item-t');
    el.type = 'button'; el.setAttribute('role', 'menuitem'); el.setAttribute('tabindex', '-1'); el.append(label);
    el.addEventListener('click', () => { if (real.disabled) return; setOpen(false); real.click(); });
    menu.append(el); extra.push({real, el, sync: () => { text(label, words(real)); if (el.title !== real.title) el.title = real.title; }});
  }
  function sync() { for (const r of extra) r.sync(); for (const r of rows) r.sync(); const tip = rows.map((r) => words(r.real)).join(' · '); if (view.title !== tip) view.title = tip; put(view, 'aria-label', `${VIEW_MENU_TEXT} — ${tip}`); }
  view.addEventListener('click', () => { setOpen(menu.hidden); if (!menu.hidden) rows[0].el.focus(); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault?.(); setOpen(false); view.focus(); return; }
    const shown = (el) => !el.getClientRects || el.getClientRects().length > 0;
    const items = [...rows, ...extra].map((r) => r.el).filter(shown), to = step(items.length, items.indexOf(doc.activeElement), e.key);
    if (to >= 0) { e.preventDefault?.(); items[to].focus(); }
  });
  doc.addEventListener?.('pointerdown', (e) => { if (!menu.hidden && !wrap.contains?.(e.target)) setOpen(false); });
  // Tab 으로 메뉴 밖에 가면 닫는다(⋯ 와 같은 함수 — 닫히면 onMenu(false) 로 내린 시청 화면이 다시 올라온다)
  closeOnFocusOut(wrap, {isOpen: () => !menu.hidden, close: () => setOpen(false)});
  for (const r of rows) watch(r.real, sync, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed', 'title']});
  wrap.append(view, menu);
  const acct = note.parentElement && note.parentElement !== bar ? note.parentElement : logout;
  acct.before(wrap);
  // 줄 끝 = 칸 끄기 그대로
  if ([...bar.children].at(-1) !== close) bar.append(close);
  if (grip && bar.firstElementChild !== grip) bar.prepend(grip);
  sync();
  const fit = fitViewerBar(bar, close);
  return {view, menu, rows, extra, sync, setOpen, fit};
}

// 도구 줄 접기: 실제로 넘치는지 재서(너비 숫자로 어림하지 않는다 — 상태 글 "붙이기" · "아주 크게", 글꼴 · 배율에 따라 달라진다) 넘치면 FIT_STEPS 를 차례로 붙인다.
//  bar.dataset.fit = 지금 붙은 낱말들(없으면 다 펼친 모양). CSS(wg-studio-frame.css)는 이 낱말만 본다. 줄 높이는 그대로라 시청 화면 자리(report)에는 닿지 않는다.
//  다시 재기: 줄 너비가 바뀔 때 · 줄 안 글이 바뀔 때 · 글꼴이 실렸을 때. 한 번에(같은 그리기 안에서) 다 펼쳤다가 맞을 때까지 접으므로 깜빡이지 않는다. 같은 결과면 속성을 다시 쓰지 않는다.
//  over(bar, last) = 넘쳤나(기본: 줄 끝 "칸 끄기"의 오른쪽 끝이 줄 안쪽 끝(여백 2px)을 넘었나 — 펼친 [보기 ▾] 메뉴는 세지 않는다) — 시험에서 바꿔 넣는다.
export const FIT_STEPS = Object.freeze(['logout', 'note', 'view', 'slim', 'tight', 'min']);
const barOver = (bar, last) => {
  const a = last?.getBoundingClientRect?.(), b = bar.getBoundingClientRect?.();
  return Boolean(a && b && a.width > 0 && b.width > 0 && a.right > b.right - 1.5);
};
export function fitViewerBar(bar, last, {over = barOver} = {}) {
  // 접는 일(낱말 붙이기 · 도는 중 막기 · 글꼴이 실리면 다시 재기)은 윗줄과 같은 함수(wg-studio-top.js foldSteps)
  const {run} = foldSteps(bar, FIT_STEPS, (el) => over(el, last));
  // 테두리 상자(border-box)를 본다 — 안쪽 상자(content-box)를 보면 tight 단계에서 줄 안쪽 여백이 바뀔 때 "크기가 또 바뀌었다"로 잡혀
  //  창 error "ResizeObserver loop completed with undelivered notifications" 가 나고 오류 보고로 간다(봇 board-stage-ui.js 와 같은 까닭)
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(run).observe(bar, {box: 'border-box'});
  // 글이 바뀌면(2초마다 오는 상태가 바뀐 글자만 쓴다) 다시 잰다 — data-fit 자신은 보지 않는다
  watch(bar, run, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-detached', 'hidden']});
  run();
  return {run};
}

// 방송 전 시청 화면 자리(진짜 시청 화면이 뜨기 전 · 없는 화면): 먼치킨 + 두 줄. paint({live, detached}) — 방송 전이고 붙어 있을 때만 보이고, 그 밖에는 지금 글(placeholder) 그대로.
export function arrangePre(screen, placeholder) {
  if (!screen || screen.querySelector('.wg-pre')) return null;
  const doc = screen.ownerDocument, box = make(doc, 'div', 'wg-pre'), img = make(doc, 'img', 'wg-pre-img');
  img.setAttribute('src', PRE_IMAGE); img.setAttribute('alt', ''); img.setAttribute('width', '150'); img.setAttribute('height', '150');
  img.onerror = () => { img.hidden = true; };
  box.append(img, make(doc, 'h3', 'wg-pre-title', PRE_TITLE), make(doc, 'p', 'wg-pre-body', PRE_BODY));
  screen.append(box);
  const paint = ({live = false, detached = false} = {}) => { const on = !live && !detached; hide(box, !on); if (placeholder) hide(placeholder, on); };
  paint({});
  return {box, img, paint};
}

// 소리 칸: 상태 글 앞 그림에 "소리 끊김"(CSS 가 [data-state=cut] 일 때만 보인다)
export function arrangeMeters(meters) {
  const state = meters?.querySelector('.vm-state'); if (!state || state.querySelector('.vm-icon-cut')) return false;
  const hold = make(meters.ownerDocument, 'span'); hold.innerHTML = MID_ICONS.micoff;
  const label = state.querySelector('.vm-text'); for (const icon of [...hold.children]) { if (label) label.before(icon); else state.prepend(icon); }
  return true;
}

// 대리 단추: 진짜 단추의 글 · 숨김 · 꺼짐을 그대로 따라가고, 누르면 진짜를 누른다
export function mirrorButton(doc, real, cls) {
  const el = make(doc, 'button', cls); el.type = 'button';
  el.addEventListener('click', () => { if (!real.disabled && !real.hidden) real.click(); });
  const sync = () => { text(el, words(real)); hide(el, real.hidden === true); if (el.disabled !== (real.disabled === true)) el.disabled = real.disabled === true; const tip = String(real.title || ''); if (el.title !== tip) el.title = tip; };
  watch(real, sync, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'title']});
  sync();
  return {el, sync, real};
}

// 채팅 기록 안 청취자 이름 단추(누르면 프로필 · 매니저 · 내보내기 카드)의 키보드 길 — "로빙 tabindex"(2026-11-21 검토 고침 중요 1).
//  접근성 고침 5 로 이름 단추가 진짜 상자가 되자 줄마다 Tab 자리가 생겨, 큰 방(500줄)이면 입력 칸까지 Tab 을 수백 번 눌러야 했고
//  Tab 으로 들어가면 맨 위(가장 오래된) 줄에 초점이 가 곧 지워지며 초점이 빠졌다. 그래서 기록 안에서는 Tab 자리를 하나만 둔다:
//  · 가장 최근 줄의 이름(사용자가 초점을 둔 줄이 있으면 그 줄)만 tabindex 0, 나머지(이어 쓴 줄의 숨은 이름까지)는 -1
//  · ↑↓ 로 이웃 줄 이름 · Home · End 로 처음 · 끝(이어 쓴 줄 — 이름이 숨은 줄 — 은 건너뜀). Enter · Space 는 진짜 단추가 누른다(처리기 그대로)
//  · 초점 둔 줄이 지워지면(chat-ui.js 가 오래된 줄을 맨 위부터 지운다) 남은 첫 줄 이름으로 초점을 옮긴다(화면은 움직이지 않게) — 초점이 다른 곳이면 끌어오지 않는다
//  · 안 보이는 줄은 건너뛴다(2026-11-21 다시 검토 고침): 이어 쓴 줄(이름이 숨음) · hidden 줄 · ⋯ 채팅 보기에서 끈 입장 · 좋아요 줄(채팅 칸 data-hide-enters ·
//    data-hide-likes — 줄은 남고 chat-view.css 가 숨긴다). Tab 자리는 뒤에서부터 처음 보이는 줄, 지워질 때 옮길 곳도 보이는 줄. 칸 표시가 바뀌면 다시 맞춘다.
//  · 줄 끝 지정 채팅 ☆(focused-chat.js decorate — 진짜 단추)도 Tab 자리가 아니다(-1): 이름에서 → 로 같은 줄 ☆, ☆ 에서 ← 로 이름, ☆ 에서 ↑↓ · Home · End 는 이름처럼.
//  · 다시 연결로 기록이 통째로 비면(옮길 줄이 없음) 붙든 줄을 놓는다 — 다음 첫 채팅이 와도 초점을 끌어오지 않는다.
//  공유 chat-ui.js · focused-chat.js 는 그대로(줄을 만들 때 tabindex 를 적지 않는다 — 여기서 줄이 바뀔 때마다 맞춘다). → {update(), current()}
const isName = (e) => Boolean(e?.classList?.contains('chat-person'));
const isStar = (e) => Boolean(e?.classList?.contains('fc-star'));
const nameOf = (row) => [...(row?.children || [])].find(isName) || null;
const starOf = (row) => [...(row?.children || [])].find(isStar) || null;
export function rovingNames(list, {observe = true} = {}) {
  if (!list || list.dataset?.wgRoving === '1') return null;
  if (list.dataset) list.dataset.wgRoving = '1';
  const doc = list.ownerDocument, panel = list.closest?.('.chat-panel') || null;
  let chosen = null, focused = null;
  const rows = () => [...(list.children || [])];
  const shown = (r) => { const kind = r.dataset?.kind, hide = panel?.dataset || {};
    return !r.hidden && !r.classList?.contains('chat-cont') && !(kind === 'enter' && hide.hideEnters !== undefined) && !(kind === 'like' && hide.hideLikes !== undefined); };
  const navigable = () => rows().filter(shown).map(nameOf).filter(Boolean);
  const put = (b, v) => { if (b.getAttribute('tabindex') !== v) b.setAttribute('tabindex', v); };
  function sync() {
    if (chosen && !chosen.isConnected) chosen = null;
    const nav = navigable(), current = chosen && nav.includes(chosen) ? chosen : nav.at(-1) || null;
    for (const r of rows()) { const b = nameOf(r), s = starOf(r); if (b) put(b, b === current ? '0' : '-1'); if (s) put(s, '-1'); }
    return current;
  }
  // 초점 옮기기: 이름(그 줄이 Tab 자리) 또는 ☆(그 줄 이름이 Tab 자리)
  function go(el, opts) { if (!el) return; const name = isStar(el) ? nameOf(el.parentElement) : el; if (name) chosen = name; focused = el; sync(); try { el.focus(opts); } catch {} }
  function update() {
    const lost = focused && !focused.isConnected;
    sync();
    if (!lost) return;
    const active = doc?.activeElement, next = navigable()[0];
    if ((!active || active === doc.body) && next) go(next, {preventScroll: true}); else focused = null;
  }
  list.addEventListener('focusin', (e) => {
    const t = e.target; if (!(isName(t) || isStar(t)) || !list.contains(t)) return;
    focused = t; const name = isStar(t) ? nameOf(t.parentElement) : t;
    if (name && chosen !== name && navigable().includes(name)) { chosen = name; sync(); }
  });
  // 초점이 기록 밖으로 나가면 잊는다(줄이 지워져 빠진 경우는 남겨 둬 update 가 옮긴다)
  list.addEventListener('focusout', (e) => { const was = focused; if (!was || (e.relatedTarget && list.contains(e.relatedTarget))) return; Promise.resolve().then(() => { if (was.isConnected && doc?.activeElement !== was && focused === was) focused = null; }); });
  list.addEventListener('keydown', (e) => {
    const t = e.target; if (!(isName(t) || isStar(t)) || !list.contains(t)) return;
    const row = t.parentElement, name = nameOf(row), star = starOf(row);
    if (e.key === 'ArrowRight' && isName(t)) { if (star && !star.disabled && !star.hidden) { e.preventDefault(); go(star); } return; }
    if (e.key === 'ArrowLeft' && isStar(t)) { if (name && navigable().includes(name)) { e.preventDefault(); go(name); } return; }
    const nav = navigable(), i = nav.indexOf(name); if (i < 0) return;
    const to = e.key === 'ArrowDown' ? Math.min(nav.length - 1, i + 1) : e.key === 'ArrowUp' ? Math.max(0, i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? nav.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault(); go(nav[to]);
  });
  // 줄이 오고 갈 때 · 줄 안에 ☆ 가 붙을 때(고유닉을 찾은 뒤) 다시 맞춘다 — 그 밖의 줄 안 바뀜(딱지 · 글)은 건너뛴다. 입장 · 좋아요 숨김을 바꾸면 다시 맞춘다
  if (observe) {
    watch(list, (records) => { if (records.some((r) => r.target === list || [...(r.addedNodes || [])].some(isStar))) update(); }, {childList: true, subtree: true});
    if (panel) watch(panel, () => sync(), {attributes: true, attributeFilter: ['data-hide-enters', 'data-hide-likes']});
  }
  sync();
  return {update, current: () => sync()};
}

// DJ 채팅 칸. 여러 번 불러도 된다(이미 했으면 아무것도 안 한다 → false).
// 채팅 칸이 다 차려졌나(studio-layout.js 가 문서 전체 지켜보기를 그만둘 때 본다): 입력 칸 위 한 줄이 있다(늦게 붙는 대리 단추는 이제 없다 — 정할 것 4)
export function chatReady(doc) {
  return Boolean(doc.querySelector('.chat-panel .chat-foot')?.querySelector('.wg-chat-row'));
}
export function arrangeChat(doc) {
  let changed = false;
  const empty = doc.getElementById('chatEmpty');
  if (empty && empty.dataset.wg !== '1') { empty.dataset.wg = '1'; empty.textContent = ''; empty.append(make(doc, 'b', '', CHAT_EMPTY_TITLE), make(doc, 'span', '', CHAT_EMPTY_BODY)); changed = true; }
  // 기록 안 이름 단추: Tab 자리 하나 · ↑↓ 로 줄 옮기기(검토 고침 중요 1 — 위 rovingNames, 한 번만 건다)
  rovingNames(doc.getElementById('chatMessages'));
  const foot = doc.querySelector('.chat-panel .chat-foot');
  if (!foot) return changed;
  // 입력 칸 위 한 줄: 방송 전 안내만(방송 중에는 CSS 가 접는다). 채팅 얼리기 · 새 메시지 보기는 진짜 단추가 제자리에서 그대로 보인다
  if (!foot.querySelector('.wg-chat-row')) { const row = make(doc, 'div', 'wg-chat-row'); row.append(make(doc, 'span', 'wg-chat-hint', CHAT_IDLE_HINT)); foot.prepend(row); changed = true; }
  // 퀵메시지 ⚡: 선 그림으로(읽는 이름 · 풍선말은 chat-tools.js 그대로)
  const quick = doc.querySelector('.quick-messages summary');
  if (quick && quick.dataset.wg !== '1') { quick.dataset.wg = '1'; quick.innerHTML = MID_ICONS.bolt; changed = true; }
  return changed;
}
