// 먼치킨 모바일 홈의 안내 한 줄과 [처음 안내 다시 보기](2026-12-23 모바일 첫 길). 안내 자체는 첫 화면(/bot/ — web/gate.js)이 열어요.
//  frame.js 가 `import './guide.js';` 한 줄로 켜요. 한 번에 한 줄만, 아래 메뉴 바로 위에 떠요.
//   · 하던 안내 이어 하기: 서버의 안내 진행(/web/me guide)이 아직 끝나지 않은 분
//   · 입장 인사가 비어 있어요. 켤까요?: 줄이 하나도 없는 분에게 한 번. 누르기 전에는 설정을 바꾸지 않아요
//   · 매니저 알림: 방송 중에 아직 매니저인지 모를 때. 닫으면 이 휴대폰에서는 다시 안 떠요
import {SAY, readSaved, withSaved} from '../munchkin/guide/say.js';

export const TICK_MS = 3000, MANAGER_WAIT_MS = 120000;
const JOIN_KEY = 'mk_bot_join_asked', MANAGER_KEY = 'mk_bot_manager_told', LATER_KEY = 'mk_bot_guide_line';

/** 지금 보일 한 줄(없으면 null). blank: 입장 인사 줄이 하나도 없음(모르면 null) · off: 닫은 줄 이름들 */
export function homeLine({me, blank = null, off = [], now = Date.now()} = {}) {
  if (!me || typeof me !== 'object') return null;
  const live = me.live?.on === true, pc = me.owner === 'pc' || me.state === 'pc' || me.readOnly === true;
  if (!live && ['new', 'moved'].includes(me.guide?.state) && !off.includes('guide')) return {kind: 'guide', button: '하던 안내 이어 하기'};
  if (pc) return null;
  const since = Number(me.live?.startedAt) || Date.parse(me.live?.startedAt || '');
  if (live && me.manager?.state !== 'ok' && since > 0 && now - since >= MANAGER_WAIT_MS && !off.includes('manager')) return {kind: 'manager', text: '먼치킨을 매니저로 두면\n인사가 바로 나가요.'};
  if (blank === true && me.guide?.state === 'done' && !off.includes('join')) return {kind: 'join', text: '입장 인사가 비어 있어요.\n켤까요?', button: '켜기'};
  return null;
}
/** 입장 인사 줄이 하나도 없나 */
export const joinBlank = (saved) => !readSaved('join', saved).any;

const CSS = `.mLine{position:fixed;z-index:31;left:12px;right:12px;bottom:calc(var(--m-tabs) + var(--m-pip) + 10px);max-width:520px;margin:0 auto;display:flex;align-items:center;gap:4px;padding:5px 5px 5px 16px;border-radius:16px;background:var(--m-bg);border:1px solid var(--m-line);box-shadow:0 8px 28px #0000002e}
.mLine[data-kind=guide]{padding-left:5px}.mLine p{flex:1;margin:0;font-size:15px;line-height:1.45;white-space:pre-line;word-break:keep-all}
.mLine button{flex:none;min-height:44px;padding:8px 16px;border-radius:12px;font-size:15px;font-weight:700}.mLine [data-line=go]{background:var(--m-accent);color:var(--m-ink)}.mLine[data-kind=guide] [data-line=go]{flex:1}
.mLine [data-line=off]{width:44px;padding:0;font-size:18px;color:var(--m-quiet)}.mLine button:disabled{opacity:.5}
html.mkM:is(.mBoardOn,.mSheetOn) .mLine{display:none}`;

export function startLine({win = globalThis.window, doc = win.document, ask = (...a) => win.fetch(...a)} = {}) {
  const web = win.MUNCHKIN_WEB, off = new Set();
  const keep = {get(k) { try { return win.localStorage.getItem(k) || ''; } catch { return ''; } }, set(k) { try { win.localStorage.setItem(k, '1'); } catch { /* 그대로 */ } }};
  // [도움]의 처음 안내 다시 보기는 휴대폰 안내(첫 화면)로. PC 용 안내가 뒤늦게 자리를 가져가지 않게 이 값을 지켜요
  const mine = {open() { web.gate('guide'); }, get opened() { return false; }};
  Object.defineProperty(win, 'junGuide', {configurable: true, get: () => mine, set() { /* 휴대폰은 늘 위의 것 */ }});
  if (keep.get(JOIN_KEY)) off.add('join');
  if (keep.get(MANAGER_KEY)) off.add('manager');
  try { if (win.sessionStorage.getItem(LATER_KEY)) off.add('guide'); } catch { /* 그대로 */ }
  // 홈의 [매니저] 칸(ready.js)에서 이미 확인했으면 또 알리지 않아요
  const told = () => { try { return Object.keys(win.localStorage).some((k) => k.startsWith('munchkin.manager.') && win.localStorage.getItem(k) === '1'); } catch { return false; } };
  let blank = null, asked = false, node = null, busy = false;
  const read = async () => { const r = await ask('/api/bot/settings'); const v = await r.json(); if (!r.ok) throw Error(v?.error || ''); return v; };
  const drop = (kind) => {
    off.add(kind);
    if (kind === 'join') keep.set(JOIN_KEY); else if (kind === 'manager') keep.set(MANAGER_KEY);
    else try { win.sessionStorage.setItem(LATER_KEY, '1'); } catch { /* 그대로 */ }
    draw();
  };
  async function turnOn(say, go) {
    if (busy) return; busy = true; go.disabled = true;
    try {
      const fresh = await read();
      // 그사이 다른 곳에서 적었으면 그대로 둬요
      if (joinBlank(fresh)) {
        const r = await ask('/api/bot/settings', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({changes: withSaved('join', fresh, SAY.join.base), groupRevisions: fresh.groupRevisions})});
        if (!r.ok) throw Error((await r.json().catch(() => null))?.error || '');
      }
      blank = false; say.textContent = '켰어요.\n이제 들어온 분께 인사해요.'; go.remove(); keep.set(JOIN_KEY);
      win.setTimeout(() => drop('join'), 4000);
    } catch (e) { say.textContent = /[가-힣]/.test(e?.message || '') ? e.message : '켜지 못했어요.\n다시 눌러 주세요.'; go.disabled = false; }
    finally { busy = false; }
  }
  function draw() {
    if (busy) return;
    const line = doc.documentElement.classList.contains('mkM') ? homeLine({me: web.cached?.(), blank, off: [...off]}) : null;
    if ((line?.kind || '') === (node?.dataset.kind || '')) return;
    node?.remove(); node = null;
    if (!line) return;
    node = doc.createElement('div'); node.className = 'mk-ui mLine'; node.dataset.kind = line.kind; node.setAttribute('role', 'status');
    const say = doc.createElement('p'); say.textContent = line.text || '';
    if (line.text) node.append(say);
    const make = (name, text) => { const b = doc.createElement('button'); b.type = 'button'; b.dataset.line = name; b.textContent = text; node.append(b); return b; };
    if (line.button) { const go = make('go', line.button); go.onclick = () => (line.kind === 'guide' ? web.gate('guide') : void turnOn(say, go)); }
    const x = make('off', '✕'); x.setAttribute('aria-label', '이 줄 닫기'); x.onclick = () => drop(line.kind);
    doc.body.append(node);
  }
  function tick() {
    if (told()) off.add('manager');
    const me = web.cached?.();
    if (!asked && me?.guide?.state === 'done' && me.readOnly !== true && !off.has('join')) { asked = true; void read().then((v) => { blank = joinBlank(v); draw(); }).catch(() => { /* 모르면 묻지 않아요 */ }); }
    draw();
  }
  const style = doc.createElement('style'); style.textContent = CSS; doc.head.append(style);
  win.setInterval(tick, TICK_MS); tick();
}

if (globalThis.window?.MUNCHKIN_WEB?.gate && globalThis.document?.head) startLine();
