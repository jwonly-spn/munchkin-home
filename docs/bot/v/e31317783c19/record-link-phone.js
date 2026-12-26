// 휴대폰 기록 잇기(2026-12-19 처음 한 번만 잇기 — 시안 기획\모바일-기록잇기-20261219\시안\index.html ①~④ 그대로):
//  ① 신청한 청취자: 예전 고유닉 · 통장 잔액 · 애청지수 레벨 → "○○님 기록 잇기" 단추 하나(확인 창 없이 바로) · 신청 지우기
//  ② 이은 뒤: 결과(휴대폰에서 쌓은 것 → 합친 뒤) + 아래 '되돌리기'(풀기와 같은 길)
//  ③ 이어진 청취자 · 풀기(예전 먼치킨 봇에서 이어 둔 사람은 'PC에서 이음')
//  ④ 기록 잇기 설정: 신청 방법 안내 켜기·끄기(기본 켜짐) · 받는 명령어
// 잇는 규칙은 엔진(record-links.mjs)이 그대로 쥔다. 이 화면은 같은 주소(open-links)만 부른다.
// 화면 조각(phoneMode·phoneHtml·phoneSettingsHtml·doneHtml)은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다).
import {mergeParts} from './record-link-ui.js';

const num = (v) => Number(v || 0).toLocaleString('ko-KR');
const initial = (name) => Array.from(String(name || '청').trim())[0] || '청';
const tone = (id) => ['a', 'b', 'c', 'd'][Math.abs(Number(id) || 0) % 4];
export const PHONE_WIDTH = 760;
// 웹 봇(휴대폰)에서 좁은 화면일 때만 휴대폰 모양. PC 프로그램은 지금 화면 그대로.
export function phoneMode(g = globalThis) {
  try { return Boolean(g.MUNCHKIN_WEB) && g.matchMedia?.(`(max-width: ${PHONE_WIDTH}px)`)?.matches === true; } catch { return false; }
}
export function ago(at, now = Date.now()) {
  const t = Number(at); if (!(t > 0)) return '';
  const m = Math.floor((now - t) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return h < 48 ? '어제' : `${Math.floor(h / 24)}일 전`;
}
const chips = (r, esc) => `<div class="rlp-nums"><span class="rlp-chip">통장 ${esc(num(r?.balance))}</span><span class="rlp-chip">애청지수 Lv.${esc(num(r?.level))}</span></div>`;
const av = (p, esc) => `<div class="rlp-av rlp-${tone(p.id)}" aria-hidden="true">${esc(initial(p.nickname))}</div>`;

// 잇기 결과 상자(②): jl 쪽에서 합친 것 → 합친 뒤 예전 기록
export function doneHtml(done, esc) {
  if (!done) return '';
  const from = mergeParts(done.merge?.got).slice(0, 2).join(' · ') || '쌓인 기록 없음';
  const after = done.after ? `통장 ${num(done.after.balance)} · Lv.${num(done.after.level)}` : '';
  return `<section class="rlp-done" aria-live="polite"><div class="rlp-check" aria-hidden="true">✓</div>
    <h4>${esc(done.nickname || '청취자')}님 기록을 이었어요</h4>
    <p>이제 휴대폰 방송에서도 예전 통장·애청지수를 그대로 써요.</p>
    <div class="rlp-cmp"><div class="rlp-box"><div class="k">휴대폰에서 쌓은 것</div><div class="v">${esc(done.jl || '')}</div><div class="l">${esc(from)}</div></div>
      <div class="rlp-arrow" aria-hidden="true">→</div>
      <div class="rlp-box new"><div class="k">합친 뒤</div><div class="v">@${esc(done.tag)}</div><div class="l">${esc(after)}</div></div></div></section>`;
}

// 기록 잇기 첫 화면(①·②·③): data = 엔진 list() 답 · done = 방금 이은 결과 · now = 지금 시각
export function phoneHtml(data, {esc, done = null, now = Date.now()} = {}) {
  const d = data || {people: []}, cmd = d.commandName || '!기록연결';
  const waiting = (d.people || []).filter((p) => p.request), linked = (d.people || []).filter((p) => p.linked);
  const card = (p) => `<article class="rlp-card" data-id="${esc(String(p.id))}">
      <div class="rlp-who">${av(p, esc)}<div><div class="rlp-name">${esc(p.nickname || '이름 없음')}</div><div class="rlp-small">휴대폰 방송 청취자</div></div><span class="rlp-when">${esc(ago(p.requestedAt, now))}</span></div>
      <div class="rlp-old"><div class="k">신청한 예전 기록</div><div class="rlp-tag">@${esc(p.request.tag)}</div>${chips(p.request, esc)}</div>
      <button type="button" class="rlp-main" data-rlp-link="${esc(String(p.id))}">${esc(p.nickname || '청취자')}님 기록 잇기</button>
      <button type="button" class="rlp-ghost" data-rlp-dismiss="${esc(String(p.id))}">신청 지우기</button></article>`;
  const row = (p) => `<div class="rlp-card rlp-linked">${av(p, esc)}<div class="rlp-grow"><div class="rlp-name">${esc(p.nickname || '이름 없음')}${p.by === 'bot' ? '<span class="rlp-pill">PC에서 이음</span>' : ''}</div><div class="rlp-to">→ <b>@${esc(p.linked.tag)}</b></div></div><button type="button" class="rlp-unl" data-rlp-unlink="${esc(String(p.id))}">풀기</button></div>`;
  const empty = `<div class="rlp-card rlp-empty">새 신청이 없어요.<br>청취자가 채팅에 <b>${esc(cmd)} 내고유닉</b>을 치면 여기에 떠요.</div>`;
  // 신청이 있으면 신청이 먼저(시안 ①), 없으면 이어진 청취자가 먼저(시안 ③)
  const requests = `<div class="rlp-sec">${waiting.length ? `이어 달라고 신청했어요 <span class="rlp-cnt">신청 ${waiting.length}</span>` : '신청한 청취자'}</div>${waiting.length ? waiting.slice(0, 100).map(card).join('') : empty}`;
  const links = linked.length ? `<div class="rlp-sec">이어진 청취자 ${linked.length}명</div>${linked.slice(0, 200).map(row).join('')}` : '';
  return `<div class="rlp">
    ${d.error ? `<section class="rlp-card rlp-error">${esc(d.error)}</section>` : ''}
    ${doneHtml(done, esc)}
    ${waiting.length ? requests + links : links + requests}
    <div class="rlp-foot"><button type="button" class="rlp-ghost" data-rlp-settings>안내 설정</button><button type="button" class="rlp-ghost" data-rlp-full>모든 기능 보기</button></div>
  </div>`;
}

// 기록 잇기 설정(④)
export function phoneSettingsHtml(data, {esc} = {}) {
  const d = data || {}, on = d.hint !== false, cmd = d.commandName || '!기록연결', names = [cmd, ...(d.aliases || [])];
  return `<div class="rlp">
    <button type="button" class="rlp-back" data-rlp-back aria-label="기록 잇기로 돌아가기">‹ 기록 잇기</button>
    <section class="rlp-card">
      <label class="rlp-set"><span><span class="t">신청 방법 안내하기</span><span class="d">예전 기록이 없는 청취자가 처음 채팅하면 봇이 한 줄 알려 줘요.</span></span>
        <input type="checkbox" role="switch" data-rlp-hint ${on ? 'checked' : ''} aria-label="신청 방법 안내하기"></label>
      <ul class="rlp-facts"><li>청취자마다 평생 한 번만 보내요(휴대폰·PC 어디서 받았든).</li><li>한 방송에서 30초에 한 줄을 넘지 않아요.</li><li>이미 이어진 청취자에게는 보내지 않아요.</li></ul>
      <div class="rlp-preview"><div class="n">먼치킨 봇</div><div class="t">○○님, 예전 방송 기록이 있으면 이어 드릴게요.
채팅에 ${esc(cmd)} 내고유닉
(예: ${esc(cmd)} hana22)</div></div>
    </section>
    <section class="rlp-card"><div class="rlp-set"><span><span class="t">받는 명령어</span><span class="d">둘 다 같은 신청이에요.</span></span></div>
      <div class="rlp-nums">${names.map((n) => `<span class="rlp-chip">${esc(n)}</span>`).join('')}</div></section>
  </div>`;
}

// 화면에 붙이기: renderRecordLinks 가 휴대폰일 때 부른다. ctx = {root, api, escape, head, toast, refresh, getData, isCurrent, full}
export function mountPhone(ctx) {
  const {root, api, escape: esc, head, toast} = ctx;
  // linking: 잇는 중 · sure: '풀기' 한 번 더 묻는 중 — 이때는 자동 새로고침이 화면을 다시 그리지 않는다(busy)
  let view = 'list', done = null, undo = null, undoTimer = null, linking = false, sure = 0;
  ensurePhoneCss();
  const paint = () => {
    if (!ctx.isCurrent()) return;
    const d = ctx.getData();
    root.innerHTML = head(view === 'settings' ? '기록 잇기 설정' : '기록 잇기') + (view === 'settings' ? phoneSettingsHtml(d, {esc}) : phoneHtml(d, {esc, done}))
      // 알림 띠가 떠 있으면 띠 높이만큼 아래 여백을 둬서, 끝까지 내리면 가려지는 글이 없다(창구 12/19)
      + (undo ? `<div class="rlp-toast-gap" aria-hidden="true"></div><div class="rlp-toast" role="status"><span>${esc(undo.nickname || '청취자')}님 기록을 이었어요</span><button type="button" data-rlp-undo>되돌리기</button></div>` : '');
    wire();
  };
  const call = async (body) => { try { return await api('open-links', body); } catch (e) { toast(e.message); return null; } };
  const clearUndo = () => { clearTimeout(undoTimer); undo = null; };
  function wire() {
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => { b.onclick = () => fn(b); });
    on('[data-rlp-link]', async (b) => {
      const p = (ctx.getData().people || []).find((x) => String(x.id) === b.dataset.rlpLink); if (!p?.request) return;
      if (linking) return;
      linking = true; b.disabled = true; b.textContent = '잇는 중…';
      const r = await call({action: 'link', id: p.id, tag: p.request.tag});
      if (r?.ok) {
        done = {nickname: r.nickname || p.nickname, jl: p.tag, tag: r.tag, merge: r.merge, after: null};
        clearUndo(); undo = {id: p.id, nickname: done.nickname}; undoTimer = setTimeout(() => { undo = null; paint(); }, 10000);
        await ctx.refresh();
        const now = (ctx.getData().people || []).find((x) => String(x.id) === String(p.id));
        if (now?.linked) done.after = now.linked;
      } else await ctx.refresh();
      linking = false;
      paint();
    });
    on('[data-rlp-dismiss]', async (b) => { if (await call({action: 'dismiss', id: Number(b.dataset.rlpDismiss)})) toast('신청을 지웠어요.'); await ctx.refresh(); paint(); });
    on('[data-rlp-unlink]', async (b) => {
      // 풀기는 실수로 누르기 쉬워 한 번 더 묻는다(지금 PC 화면과 같음). 방금 이은 것은 아래 '되돌리기'로 한 번에.
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '한 번 더'; sure = Date.now(); setTimeout(() => { sure = 0; if (b.isConnected) { b.dataset.sure = ''; b.textContent = '풀기'; } }, 5000); return; }
      sure = 0;
      if (await call({action: 'unlink', id: Number(b.dataset.rlpUnlink)})) toast('연결을 풀었어요.');
      done = null; clearUndo(); await ctx.refresh(); paint();
    });
    on('[data-rlp-undo]', async () => { if (!undo) return; const id = undo.id; clearUndo(); if (await call({action: 'unlink', id})) toast('연결을 풀었어요.'); done = null; await ctx.refresh(); paint(); });
    on('[data-rlp-settings]', () => { view = 'settings'; done = null; paint(); });
    on('[data-rlp-back]', () => { view = 'list'; paint(); });
    on('[data-rlp-full]', () => { clearUndo(); ctx.full(); });
    const sw = root.querySelector('[data-rlp-hint]');
    if (sw) sw.onchange = async () => { const want = sw.checked; const r = await call({action: 'hint', on: want}); if (!r) sw.checked = !want; else toast(want ? '신청 방법을 안내해요.' : '신청 방법 안내를 껐어요.'); await ctx.refresh(); paint(); };
  }
  return {paint, busy: () => linking || sure > 0};
}

function ensurePhoneCss() {
  if (typeof document === 'undefined' || !document.head || document.querySelector?.('link[data-rlp-css]')) return;
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/v/e31317783c19/record-link-phone.css'; link.dataset.rlpCss = '1'; document.head.append(link);
}
