// 휴대폰 웹봇 아래 단추 줄 + 빠른 설정 창(2026-12-11 시안6). web-mode.js 가 웹에서만 부른다.
//  아래 줄 = [⚙ 빠른 설정] · [채팅 보기](머리줄 #bot-chat-toggle 과 같은 일) · [봇 켜기·끄기](스푼 연결 화면 — 휴대폰 봇을 켜고 끄는 곳)
//  시안6 의 [소리 멈춤]·[봇 멈추기]는 휴대폰에 없다: 휴대폰 방송은 소리를 내지 않고(효과음 창 없음),
//  봇 멈추기(/api/bot/stop)는 서버가 막는 PC 전용 길이다(server/webbot/api.mjs PC_ONLY) — 휴대폰 봇은 스푼 연결 켜기·끄기로 켜고 끈다.
//  빠른 설정(아래에서 올라오는 창) = 화면 밝게·어둡게(머리줄 해·달 단추와 같은 일) · 채팅 글자 크기(채팅 칸 [글자 보통]과 같은 값) · 설정 화면 열기.
const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const GEAR = SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>');
const CHAT = SVG('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>');
const POWER = SVG('<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>');
const CLOSE = SVG('<path d="M18 6 6 18M6 6l12 12"/>');
const ARROW = SVG('<path d="m9 18 6-6-6-6"/>');
export const SIZE_KEY = 'jun-bot-chat-size';
export const SIZES = Object.freeze([['normal', '보통'], ['big', '크게'], ['huge', '아주 크게']]);

export function dockHtml() {
  return `<button type="button" class="wd-gear" data-wd="sheet" aria-label="빠른 설정" title="빠른 설정">${GEAR}</button>`
    + `<button type="button" class="wd-btn wd-line" data-wd="chat">${CHAT}<span>채팅 보기</span></button>`
    + `<button type="button" class="wd-btn wd-soft" data-wd="bot">${POWER}<span>봇 켜기·끄기</span></button>`;
}
const radio = (name, value, label, on) => `<label class="ws-radio"><input type="radio" name="${name}" value="${value}"${on ? ' checked' : ''}><i aria-hidden="true"></i><span>${label}</span></label>`;
export function sheetHtml({dark = false, size = 'normal'} = {}) {
  return `<div class="ws-grip" aria-hidden="true"></div><div class="ws-head"><h2 id="ws-title">빠른 설정</h2><button type="button" class="ws-x" data-ws="close" aria-label="닫기">${CLOSE}</button></div>`
    + `<fieldset class="ws-set"><legend>화면</legend>${radio('ws-theme', 'light', '밝게', !dark)}${radio('ws-theme', 'dark', '어둡게', dark)}</fieldset>`
    + `<fieldset class="ws-set"><legend>채팅 글자 크기</legend>${SIZES.map(([k, l]) => radio('ws-size', k, l, k === size)).join('')}</fieldset>`
    + `<button type="button" class="ws-row" data-ws="settings"><span><b>설정 화면 열기</b><small>스푼 연결·인사·명령어 같은 모든 설정</small></span>${ARROW}</button>`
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
  bar.id = 'web-dock'; bar.className = 'web-dock'; bar.setAttribute('aria-label', '빠른 단추');
  bar.innerHTML = dockHtml();
  const sheet = doc.createElement('dialog');
  sheet.id = 'web-sheet'; sheet.className = 'web-sheet'; sheet.setAttribute('aria-labelledby', 'ws-title');
  doc.body.append(bar, sheet);
  const close = () => { if (sheet.open) sheet.close(); };
  const open = () => {
    sheet.innerHTML = sheetHtml({dark: doc.body.dataset.theme === 'on', size: readSize(win)});
    if (!sheet.open) sheet.showModal?.();
    sheet.querySelector('input:checked')?.focus();
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-wd]'); if (!b) return;
    if (b.dataset.wd === 'sheet') open();
    else if (b.dataset.wd === 'chat') doc.getElementById('bot-chat-toggle')?.click();
    else if (b.dataset.wd === 'bot') void win.junApp?.navigate?.('spoonlink');
  });
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) { close(); return; } // 바깥(어두운 곳)을 누르면 닫힘
    const b = e.target.closest?.('[data-ws]'); if (!b) return;
    if (b.dataset.ws === 'settings') { close(); void win.junApp?.navigate?.('spoonlink'); return; }
    close();
  });
  sheet.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'ws-theme') { const dark = doc.body.dataset.theme === 'on'; if ((t.value === 'dark') !== dark) doc.getElementById('theme-quick')?.click(); }
    if (t.name === 'ws-size') setSize(doc, win, t.value);
  });
  return true;
}
