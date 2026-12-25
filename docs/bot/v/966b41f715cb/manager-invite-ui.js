// 매니저 함께 보기 — DJ 쪽 "매니저 초대" 칸(대격변 묶음 6 · 더하기 5-③). 먼치킨 BOT(PC)와 먼치킨 모바일(휴대폰)이 같은 칸을 쓴다.
//  mountManagerInvite(root, {transport, linkOf}) — 칸 하나를 root 안에 그린다(매니저 명령 화면 본문 흐름 안 · 떠 있는 띠·고정 자리 없음).
//   transport: {load() → view, create() → view(+secret), revoke(id) → view} — 모두 Promise. 오류는 던짐(글을 칸 아래 한 줄로).
//    view = {state:'ok'|'off'|'soon', text?, live?, max, invites:[{id, expiresAt, sessions}]}
//     'off' = 이 기기에서 지금은 못 씀(까닭 한 줄 — 오류처럼 보이지 않게) · 'soon' = 서버가 아직 안 엶("준비 중") · 'ok' = 목록·만들기
//   linkOf(secret) → 매니저에게 보낼 주소(…/together.html#i=<비밀> — # 뒤는 서버·로그로 가지 않는다). 비밀 글은 저장하지 않는다(만든 그 자리에서만 보임).
//  PC 는 managers-ui.js 가(엔진 /api/bot/manager-together), 휴대폰은 web/screen/web/manager-invite.js 가(VM /web/managers) 붙인다.
const ARM_MS = 4000;
export const INVITE_TEXT = Object.freeze({
  title: '매니저 함께 보기',
  lead: '링크를 받은 매니저는 자기 휴대폰에서 미니게임 단추를 누르고 봇 이름으로 채팅을 쓸 수 있어요.',
  limit: '청취자 글·닉네임은 매니저에게 가지 않아요. 설정·통장 지급은 할 수 없어요. 지급은 지금처럼 스푼 채팅 명령으로 해요.',
  live: '방송 중에 만들 수 있고, 이번 방송이 끝나면 링크도 저절로 끝나요.',
  make: '초대 링크 만들기',
  made: '새 링크예요. 지금만 보여요. 복사해서 매니저에게 보내 주세요.',
  copy: '복사하기', copied: '복사했어요', share: '보내기',
  cut: '끊기', cutAsk: '한 번 더 누르면 끊어요',
  none: '아직 만든 링크가 없어요.',
  soon: '매니저 함께 보기는 준비 중이에요. 열리면 여기서 바로 쓸 수 있어요.',
  loading: '불러오는 중이에요.'
});
const STYLE = `
.mi{display:grid;gap:10px;word-break:keep-all;overflow-wrap:break-word}
.mi h2{margin:0}
.mi p{margin:0;color:var(--muted);font-size:var(--text-sm,13px);line-height:1.55}
.mi .mi-note{padding:10px 12px;border-radius:var(--radius-md,10px);background:var(--soft);color:var(--ink)}
.mi .mi-new{display:grid;gap:8px;padding:12px;border-radius:var(--radius-md,10px);background:var(--blue-soft)}
.mi .mi-new p{color:var(--ink);font-weight:700}
.mi .mi-link{width:100%;box-sizing:border-box;font:inherit;font-size:var(--text-sm,13px);padding:8px 10px;border:1px solid var(--field-line);border-radius:var(--radius-ctl,8px);background:var(--surface);color:var(--ink)}
.mi .mi-row{display:flex;flex-wrap:wrap;gap:8px}
.mi .mi-row .ui-btn{flex:1 1 auto;min-height:44px}
.mi ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.mi li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:var(--radius-md,10px);background:var(--soft)}
.mi li span{font-size:var(--text-sm,13px);min-width:0}
.mi li .ui-btn{flex:none;white-space:nowrap}
.mi .mi-make{justify-self:start;min-height:44px}
.mi .mi-err{color:var(--bad-ink)}
`;
const node = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const leftText = (until, t = Date.now()) => {
  const m = Math.max(0, Math.round((until - t) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분 남음` : `${m}분 남음`;
};
const SECRET_RE = /^[-_A-Za-z0-9]{43}$/;

export function mountManagerInvite(root, {transport, linkOf, doc = root?.ownerDocument || globalThis.document, every = 60000} = {}) {
  if (!root || root.dataset.miReady || !transport) return null;
  root.dataset.miReady = '1';
  if (!doc.getElementById('mi-style')) { const st = node(doc, 'style'); st.id = 'mi-style'; st.textContent = STYLE; doc.head.append(st); }
  const box = node(doc, 'section', 'panel mi');
  box.setAttribute('aria-label', INVITE_TEXT.title);
  root.append(box);
  let view = null, fresh = null, armed = '', armTimer = 0, err = '', busy = false;

  function paint() {
    const parts = [node(doc, 'h2', '', INVITE_TEXT.title), node(doc, 'p', '', INVITE_TEXT.lead)];
    if (!view) { parts.push(node(doc, 'p', '', INVITE_TEXT.loading)); box.replaceChildren(...parts); return; }
    if (view.state === 'soon' || view.state === 'off') {
      // 조용한 안내 한 줄(빨간 오류 아님)
      parts.push(node(doc, 'p', 'mi-note', view.state === 'soon' ? (view.text || INVITE_TEXT.soon) : view.text || INVITE_TEXT.soon));
      box.dataset.miState = view.state;
      box.replaceChildren(...parts);
      return;
    }
    box.dataset.miState = 'ok';
    const list = Array.isArray(view.invites) ? view.invites : [], max = view.max || 3;
    parts.push(node(doc, 'p', '', INVITE_TEXT.limit), node(doc, 'p', '', INVITE_TEXT.live));
    if (fresh) {
      const nw = node(doc, 'div', 'mi-new');
      const input = node(doc, 'input', 'mi-link'); input.readOnly = true; input.value = fresh; input.setAttribute('aria-label', '초대 링크');
      input.addEventListener('focus', () => input.select());
      const copy = node(doc, 'button', 'ui-btn', INVITE_TEXT.copy); copy.type = 'button';
      copy.addEventListener('click', async () => { try { await globalThis.navigator.clipboard.writeText(fresh); copy.textContent = INVITE_TEXT.copied; } catch { input.focus(); input.select(); } });
      const row = node(doc, 'div', 'mi-row'); row.append(copy);
      if (typeof globalThis.navigator?.share === 'function') {
        const sh = node(doc, 'button', 'ui-btn', INVITE_TEXT.share); sh.type = 'button';
        sh.addEventListener('click', () => globalThis.navigator.share({title: '먼치킨 매니저 초대', url: fresh}).catch(() => {}));
        row.append(sh);
      }
      nw.append(node(doc, 'p', '', INVITE_TEXT.made), input, row);
      parts.push(nw);
    }
    const ul = node(doc, 'ul');
    list.forEach((it, i) => {
      const li = node(doc, 'li');
      li.append(node(doc, 'span', '', `링크 ${i + 1} · 매니저 ${it.sessions || 0}명 · ${leftText(it.expiresAt)}`));
      const cut = node(doc, 'button', 'ui-btn ui-btn--sm ui-btn--danger', armed === it.id ? INVITE_TEXT.cutAsk : INVITE_TEXT.cut);
      cut.type = 'button'; cut.disabled = busy; cut.dataset.miCut = it.id;
      cut.addEventListener('click', () => revoke(it.id));
      li.append(cut); ul.append(li);
    });
    const make = node(doc, 'button', 'ui-btn ui-btn--primary mi-make', INVITE_TEXT.make);
    make.type = 'button'; make.disabled = busy || list.length >= max; make.dataset.miMake = '1';
    make.addEventListener('click', create);
    parts.push(list.length ? ul : node(doc, 'p', '', INVITE_TEXT.none), make);
    if (list.length >= max) parts.push(node(doc, 'p', '', `링크는 한 번에 ${max}개까지예요. 안 쓰는 링크를 끊어 주세요.`));
    if (err) parts.push(node(doc, 'p', 'mi-err', err));
    box.replaceChildren(...parts);
  }
  const take = (v) => { if (v && typeof v === 'object') view = v; };
  async function load() {
    try { take(await transport.load()); err = ''; } catch (e) { err = e?.message || ''; view ??= {state: 'ok', invites: [], max: 3}; }
    paint();
  }
  async function create() {
    busy = true; paint();
    try { const v = await transport.create(); take(v); fresh = SECRET_RE.test(v?.secret || '') ? linkOf(v.secret) : null; err = ''; }
    catch (e) { err = e?.message || ''; }
    busy = false; paint();
  }
  async function revoke(id) {
    if (armed !== id) { armed = id; clearTimeout(armTimer); armTimer = setTimeout(() => { armed = ''; paint(); }, ARM_MS); paint(); return; }
    armed = ''; busy = true; paint();
    try { take(await transport.revoke(id)); fresh = null; err = ''; }
    catch (e) { err = e?.message || ''; }
    busy = false; paint();
  }
  paint();
  const first = load();
  const timer = every > 0 ? setInterval(() => {
    if (!root.isConnected) { clearInterval(timer); return; }
    if (doc.visibilityState !== 'hidden') load();
  }, every) : 0;
  return {box, ready: first, reload: load, stop: () => clearInterval(timer)};
}

// ── 먼치킨 BOT(PC) ── 엔진 길 /api/bot/manager-together(api('manager-together') — 엔진이 /sync 서명 길로 VM 에 묻는다, pc-managers.mjs).
//  매니저 링크는 먼치킨 모바일의 매니저 화면(먼치킨.com/bot/together.html) — 매니저는 자기 휴대폰에서 연다.
export const PC_TOGETHER_URL = 'https://xn--s22bu18a0ub.com/bot/together.html';
export const pcLink = (secret) => PC_TOGETHER_URL + '#i=' + secret;
// anchor(#mgr-appoint) 바로 아래에 칸을 하나 두고 붙인다(이미 있으면 그대로). api: managers-ui 의 api(route, body?)
export function mountPcInvite(anchor, api, opts = {}) {
  if (!anchor || !anchor.parentNode || typeof api !== 'function') return null;
  const next = anchor.nextElementSibling;
  if (next && next.hasAttribute?.('data-manager-invite')) return null;
  const doc = anchor.ownerDocument;
  const box = doc.createElement('div');
  box.setAttribute('data-manager-invite', 'pc');
  anchor.after(box);
  const view = (d) => (d && typeof d === 'object' ? {state: d.state || 'ok', text: d.text, live: d.live, max: d.max ?? 3, invites: d.invites || [], ...(SECRET_RE.test(d.secret || '') ? {secret: d.secret} : {})} : null);
  return mountManagerInvite(box, {
    transport: {
      load: async () => view(await api('manager-together')),
      create: async () => view(await api('manager-together', {action: 'create'})),
      revoke: async (id) => view(await api('manager-together', {action: 'revoke', id}))
    },
    linkOf: pcLink,
    ...opts
  });
}
