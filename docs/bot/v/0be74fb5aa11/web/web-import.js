// 먼치킨 웹(휴대폰) PC 기록 옮기기 칸(2026-12-07 — API.md v0.6-초안 1절 POST /web/import-pc · 사용자 결정 "PC 기록 바로 되게").
//  PC 먼치킨의 옮기기 파일(.munchkin · 예전 .json)을 올리면 VM 이 휴대폰 봇 기록으로 넣는다. 한 방향(PC → 휴대폰)만.
//  같은 칸을 두 곳이 쓴다: 처음 흐름(gate.js — 스푼 연결 뒤 "PC 기록" 단계) · 관리 화면 ⋯ 메뉴 [PC 기록 옮겨 오기](web-mode.js 창).
//  글·오류 고르기는 gate-flow.js(시험). 여기는 올리기(XHR — 올린 만큼 % 를 보이려고)와 칸 그리기만.
import * as F from './gate-flow.js';
import {syncOn} from './sync-on.js';

// 파일 하나 올리기 → {status, body}(status 0 = 인터넷 · -1 = 너무 오래). onPhase('send', %) · onPhase('work')(다 올리고 VM 이 옮기는 중)
export function uploadBackup(file, {web, replace = false, onPhase = () => {}, XHR = globalThis.XMLHttpRequest} = {}) {
  return new Promise((resolve) => {
    const x = new XHR();
    x.open('POST', String(web.api).replace(/\/+$/, '') + F.IMPORT_PATH + (replace ? '?replace=1' : ''));
    x.setRequestHeader('x-bj-session', web.token());
    x.setRequestHeader('content-type', 'application/octet-stream');
    x.timeout = F.IMPORT_TIMEOUT_MS;
    let sent = false;
    const work = () => { if (!sent) { sent = true; onPhase('work'); } };
    if (x.upload) {
      x.upload.onprogress = (e) => { if (!sent && e && e.lengthComputable && e.total > 0) onPhase('send', (e.loaded / e.total) * 100); };
      x.upload.onload = work;
    }
    x.onload = () => { let body = null; try { body = JSON.parse(x.responseText); } catch { body = null; } resolve({status: x.status, body}); };
    x.onerror = () => resolve({status: 0, body: null});
    x.ontimeout = () => resolve({status: -1, body: null});
    onPhase('send', 0);
    x.send(file);
  });
}

// 칸 하나. opts:
//  web(MUNCHKIN_WEB) · me(/web/me — records·live 를 본다) · doc · win
//  cls = {btn, line, danger, note, bad, small, how, box} — 처음 흐름(g-*)·관리 화면(web-import-*) 모양
//   text · foot 도 주면 글(넘어가는 곳)과 단추(늘 보이는 아래 칸)를 나눠 담아요
//  onDone({people}) · onSpoon() · onLogin(올릴 때 쓴 로그인 표) · upload(테스트용 — 기본 uploadBackup)
//  skip = {label, hint, onClick} — 처음 흐름의 [건너뛰기](옮기는 동안·바꿀지 묻는 동안엔 숨김)
//  next = {label, onClick} — 다 옮긴 뒤 단추(처음 흐름 [다음] · 관리 화면 [관리 화면 새로 보기])
//  → {el, busy(), setMe(me)}
export function makeImport(opts) {
  const {web, doc = document, win = globalThis, cls = {}, onDone = () => {}, onSpoon = () => {}, onLogin = () => {}, upload = uploadBackup, skip = null, next = null} = opts;
  let me = opts.me || {};
  const S = {phase: 'idle', pct: 0, note: '', bad: false, file: null};
  let body = null;
  const el = doc.createElement('div');
  el.className = cls.box || 'web-import';
  const input = doc.createElement('input');
  input.type = 'file';
  input.accept = F.IMPORT_ACCEPT;
  input.hidden = true;
  input.setAttribute('aria-hidden', 'true');
  input.tabIndex = -1;
  input.addEventListener('change', () => { const f = input.files && input.files[0]; input.value = ''; if (f) pick(f); });

  const live = () => me.state === 'live' || (me.live && me.live.on === true);
  const has = () => Boolean(me.records && me.records.has === true);
  const working = () => S.phase === 'send' || S.phase === 'work';
  // 올리는 동안 페이지를 닫으려 하면 브라우저가 한 번 묻는다
  const hold = (e) => { e.preventDefault(); e.returnValue = ''; return ''; };

  function h(tag, props, ...kids) {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) n.append(kid);
    return n;
  }
  // 문장마다 줄(먼치킨.com 글 규칙)
  const lines = (text) => F.sentences(text).flatMap((s, i) => (i ? [h('br'), s] : [s]));
  const para = (c, text, role) => h('p', {class: c, role}, lines(text));
  const btn = (text, onclick, c) => h('button', {type: 'button', class: c, onclick, disabled: working() || null}, text);

  function say(text, bad = false) { S.note = text || ''; S.bad = bad; draw(); }
  function pick(file) {
    if (working()) return;
    if (file.size > F.IMPORT_MAX) return say(F.IMPORT_TOO_BIG, true);
    S.file = file;
    if (has()) { S.phase = 'confirm'; S.note = ''; draw(); return; }
    void send(false);
  }
  async function send(replace) {
    const file = S.file;
    if (!file) return;
    S.phase = 'send'; S.pct = 0; S.note = ''; S.bad = false; draw();
    win.addEventListener?.('beforeunload', hold);
    let r; const used = web.token();   // 올리는 동안 다른 탭에서 새로 로그인할 수 있다
    try {
      r = F.importResult(await upload(file, {web, replace, onPhase: (phase, pct) => { if (!working()) return; S.phase = phase; if (phase === 'send') S.pct = pct; draw(); }}));
    } catch { r = F.importResult({status: 0, body: null}); }
    win.removeEventListener?.('beforeunload', hold);
    if (r.ok) { S.phase = 'done'; S.file = null; S.note = F.importDoneText(r.people); S.bad = false; draw(); onDone({people: r.people}); return; }
    if (r.replace) { S.phase = 'confirm'; S.note = ''; draw(); return; }
    S.phase = 'idle'; S.file = null;
    say(r.text, true);
    if (r.login) onLogin(used); else if (r.spoon) onSpoon();
  }

  function draw() {
    const kids = [], foot = cls.foot ? [] : kids;   // foot = 늘 보이는 아래 칸(상태 글 · 단추)
    if (S.phase === 'done') {
      kids.push(para((cls.note || '') + ' ok', S.note, 'status'));
      if (next) foot.push(btn(next.label, next.onClick, cls.btn));
    } else if (S.phase === 'confirm') {
      kids.push(h('p', {class: cls.title || 'web-import-title'}, F.REPLACE_TITLE), para(cls.lead || '', F.REPLACE_TEXT));
      foot.push(btn(F.REPLACE_YES, () => void send(true), cls.danger || cls.btn),
        btn(F.REPLACE_NO, () => { S.phase = 'idle'; S.file = null; draw(); }, cls.line));
    } else {
      kids.push(para(cls.lead || '', F.RECORDS_TEXT), para(cls.small || '', syncOn(me) ? F.RECORDS_SYNCED : F.RECORDS_PLAIN),
        h('ol', {class: cls.how || 'web-import-how', 'aria-label': '이사 파일 만드는 법'}, F.RECORDS_HOW.map((t) => h('li', null, lines(t)))));
      if (syncOn(me)) kids.push(h('p', {class: cls.title || 'web-import-title'}, F.FIRST_LINK_TITLE), para(cls.small || '', F.FIRST_LINK_TEXT));
      if (working()) foot.push(para((cls.note || '') + ' busy', S.phase === 'send' ? F.IMPORT_SENDING(S.pct) : F.IMPORT_WORKING, 'status'), para(cls.small || '', F.IMPORT_KEEP));
      else if (live()) foot.push(para((cls.note || '') + ' bad', F.RECORDS_LIVE, 'status'));
      if (S.note) foot.push(para((cls.note || '') + (S.bad ? ' bad' : ''), S.note, S.bad ? 'alert' : 'status'));
      const b = btn(F.RECORDS_PICK, () => input.click(), cls.btn);
      if (live()) b.disabled = true;
      foot.push(b);
      if (skip && !working()) foot.push(btn(skip.label, skip.onClick, cls.line), skip.hint ? para(cls.small || '', skip.hint) : null);
    }
    el.setAttribute('aria-busy', working() ? 'true' : 'false');
    if (!cls.foot) return void el.replaceChildren(input, ...kids);
    const y = body?.scrollTop || 0;
    body = h('div', {class: cls.text}, kids);
    el.replaceChildren(input, body, h('div', {class: cls.foot}, foot));
    if (y) body.scrollTop = y;   // 올리는 동안 몇 % 를 다시 그려도 읽던 자리 그대로
  }
  draw();
  return {el, busy: working, setMe(next) { if (next && typeof next === 'object') { me = next; if (!working() && S.phase !== 'confirm') draw(); } }};
}

// [다른 기기 기록 가져오기] 창(PC 백업 창과 같은 <dialog>) — 옮기는 동안엔 닫히지 않는다. 다 되면 [화면 새로 보기].
export function openImportDialog({web = globalThis.MUNCHKIN_WEB, doc = document, win = globalThis} = {}) {
  if (!web) return null;
  doc.querySelector('dialog.web-import-dialog')?.remove();
  const dialog = doc.createElement('dialog');
  dialog.className = 'web-import-dialog';
  dialog.setAttribute('aria-labelledby', 'web-import-h');
  const head = doc.createElement('div');
  head.className = 'web-import-head';
  const h2 = doc.createElement('h2');
  h2.id = 'web-import-h';
  h2.textContent = F.RECORDS_MENU;
  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'web-import-close';
  close.setAttribute('aria-label', '닫기');
  close.textContent = '닫기 ×';
  head.append(h2, close);
  const body = doc.createElement('div');
  body.className = 'web-import-body';
  body.textContent = '불러오는 중이에요…';
  dialog.append(head, body);
  doc.body.append(dialog);
  let box = null;
  const busy = () => Boolean(box && box.busy());
  close.addEventListener('click', () => { if (!busy()) dialog.close(); });
  dialog.addEventListener('cancel', (e) => { if (busy()) e.preventDefault(); });
  dialog.addEventListener('close', () => dialog.remove());
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  const cls = {btn: 'primary web-import-btn', line: 'web-import-btn', danger: 'danger web-import-btn', note: 'web-import-note', small: 'web-import-small', lead: 'web-import-lead', title: 'web-import-title', how: 'web-import-how', box: 'web-import', text: 'web-import-text', foot: 'web-import-foot'};
  const mount = (me) => {
    box = makeImport({web, me, doc, win, cls,
      next: {label: '화면 새로 보기', onClick: () => win.location.reload()},
      onLogin: () => web.gate?.('login'), onSpoon: () => web.gate?.('spoon')});
    body.replaceChildren(box.el);
  };
  Promise.resolve().then(() => web.me({force: true})).then(mount, () => mount(web.cached?.() || {}));
  return dialog;
}
