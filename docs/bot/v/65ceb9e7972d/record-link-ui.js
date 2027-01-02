// 기록 잇기: 스푼 API 봇은 청취자를 새 번호(jl-1, jl-2 …)로만 알려 준다. 예전에 쌓은 통장·애청지수·룰렛·산책 기록은
// 예전 고유닉으로 남아 있어서, 이어 주면 그 기록을 그대로 쓴다.
//  - 신청: 청취자가 "!기록연결 내고유닉"으로 신청하면 DJ가 확인하고 잇는다.
//  - 빠르게 잇는 도우미(2026-10-02 사용자 결정): 아직 이어지지 않은 새 번호 청취자 옆에 비슷한 예전 기록(닉네임·통장 잔액·애청지수 레벨·
//    마지막으로 본 날)을 보여 주고, DJ가 맞는 것만 골라 한 번에 잇는다. 아무것도 미리 고르지 않는다. 다른 기록을 찾아 고를 수도 있다.
//    잇기 전에 한 번 더 묻고, 사람마다 결과를 보여 준다. 잘못 이었으면 "풀기"로 되돌린다.
//  - 합치기(2026-10-14 사용자 "합치기를 만들어" — 예전 2026-10-03 의 "예전 기록으로 옮기기"(통장 잔액 수정 칸을 미리 채워 한 건씩)를 바꿨다):
//    이으면 새 번호(jl-번호)로 쌓인 기록(애청지수·키우기·포인트·통장·룰렛권 …)이 예전 기록에 저절로 합쳐진다. 통장·룰렛은 방송 관리(봇)가 켜져 있을 때 합쳐진다.
//    이은 결과·이어진 청취자 줄에 무엇을 합쳤는지 보여 준다("합쳤어요 · 애청지수 채팅 6 · 복권 게이지 3 · 냥 120 · 룰렛권 1").
//    이 기능 전에 이어 둔 청취자는 "이어진 청취자"의 "숨은 기록 합치기"에서 DJ 가 누른다(저절로 합치지 않는다). 풀면 통장·포인트·룰렛권·애청지수는 합치기 전 양으로 나뉘고 나머지는 예전 기록에 남는다(합치기 전 양이 안 적힌 예전 합치기는 나뉘지 않는다).
// 화면 조각(PickSet·confirmLines·resultLines·suggestionText·matchPill·mergeParts·mergeText·mergeNote)은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다).
import {nyangOpen} from './season-kind.js';
import {waitingPanel} from './spoon-link-ui.js';
import {forgetPerson} from './focused-chat.js';
import {enterKey} from './calm-ui.js';
import {phoneMode, mountPhone} from './record-link-phone.js';
const about = (r) => `통장 ${Number(r?.balance || 0).toLocaleString('ko-KR')}스푼 · 애청지수 Lv.${Number(r?.level || 0)}`;
const when = (at) => at ? new Date(at).toLocaleString('ko-KR', {month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'}) : '';
const day = (at) => Number(at) > 0 ? new Date(Number(at)).toLocaleDateString('ko-KR', {month: 'long', day: 'numeric'}) : '';
const num = (v) => Number(v || 0).toLocaleString('ko-KR');
export const MAX_PICKS = 50;
// 합친(또는 합칠) 기록 → 짧은 조각들. got: 엔진의 합친 수(mergeView.got)나 숨은 기록(hidden found — activity·kiugi·bank·roulette·walk·dashboard 는 "있음" 표시).
export function mergeParts(got) {
  const g = got || {}, parts = [], act = [];
  if (g.chat) act.push(`채팅 ${num(g.chat)}`);
  if (g.heart) act.push(`하트 ${num(g.heart)}`);
  if (g.attend) act.push(`출석 ${num(g.attend)}`); // 정한 날 전의 PC(출석 규칙 날짜 갈래)만 출석 횟수가 온다
  if (g.lotto) act.push(`복권 ${num(g.lotto)}장`);
  if (g.lp) act.push(`복권 게이지 ${num(g.lp)}`);
  if (act.length) { act[0] = '애청지수 ' + act[0]; parts.push(...act); } else if (g.activity || g.exp) parts.push('애청지수 기록');
  if (g.nyang && nyangOpen()) parts.push(`냥 ${num(g.nyang)}`); else if (g.kiugi || g.love) parts.push('키우기 기록');
  if (g.items) parts.push(`옷 ${num(g.items)}벌`);
  if (g.points) parts.push(`포인트 ${num(g.points)}`);
  if (g.spoons) parts.push(`통장 ${num(g.spoons)}스푼`); else if (g.bank && !g.points) parts.push('통장 기록');
  if (g.tickets) parts.push(`룰렛권 ${num(g.tickets)}장`);
  if (g.keeps) parts.push(`킵 ${num(g.keeps)}개`);
  if (!g.tickets && !g.keeps && g.roulette) parts.push('룰렛 기록');
  if (g.walks) parts.push(`산책 ${num(g.walks)}번`); else if (g.walk) parts.push('산책 기록');
  if (g.shopTitle) parts.push('상점 칭호');
  if (g.entrySound) parts.push('입장 효과음');
  if (g.stockHolding) parts.push('냥스피 주식');
  if (g.queuedRewards) parts.push(`밀린 룰렛권 ${num(g.queuedRewards)}건`);
  // 후원·하트 순위 집계는 다른 것이 하나도 없을 때만 적는다(보통은 통장과 함께 합쳐진다)
  if (!parts.length && (g.dashboard || g.giftSpoons || g.heartCount)) parts.push('후원 순위 기록');
  return parts;
}
const MODULE_NAMES = {bank: '통장·포인트', roulette: '룰렛권·킵', walk: '산책'};
// 이은 뒤 합친 것 한 줄(엔진 mergeView): "합쳤어요 · 애청지수 채팅 6 · 냥 120" · 통장·룰렛을 아직 못 합쳤으면 그 말을 덧붙인다.
//  running: 지금 방송 관리(봇)가 켜져 있는가("곧 합쳐져요" / "방송 관리(봇)를 켜면 합쳐져요")
export function mergeText(m, {running = false} = {}) {
  if (!m) return '';
  const parts = mergeParts(m.got), wait = (m.pending || []).map((k) => MODULE_NAMES[k] || k);
  const bad = [...new Set([...(m.failed || []).map((k) => MODULE_NAMES[k] || k), ...(m.errors || [])])];
  let text = parts.length ? '합쳤어요 · ' + parts.join(' · ') : wait.length || bad.length ? '' : '새 번호로 쌓인 기록은 없었어요';
  if (wait.length) text += (text ? ' · ' : '') + `${wait.join('·')} 기록은 ${running ? '곧' : '봇을 켜면'} 합쳐져요`;
  if (bad.length) { const names = bad.join('·'), last = names.charCodeAt(names.length - 1); text += (text ? ' · ' : '') + `${names}${last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 === 0 ? '는' : '은'} 합치지 못했어요("숨은 기록 합치기"로 다시 해 주세요)`; }
  return text;
}
// 이은 결과 뒤에 붙일 말(합친 것·기다리는 것이 없으면 빈 글)
export function mergeNote(m, opts) { return m && (mergeParts(m.got).length || m.pending?.length || m.failed?.length || m.errors?.length) ? mergeText(m, opts) : ''; }
// 예전 기록 하나를 한 줄로: "통장 1,200스푼 · Lv.5 · 9월 30일에 봄"
export function suggestionText(s) {
  const parts = [`통장 ${Number(s?.balance || 0).toLocaleString('ko-KR')}스푼`, `Lv.${Number(s?.level || 0)}`];
  const seen = day(s?.lastSeen); if (seen) parts.push(seen + '에 봄');
  return parts.join(' · ');
}
// 고른 것: 새 번호 청취자 한 명에 예전 기록 하나, 예전 기록 하나는 한 청취자에게만. 다른 것을 고르면 앞의 것은 풀린다.
export class PickSet {
  constructor(max = MAX_PICKS) { this.max = max; this.byId = new Map(); }
  get size() { return this.byId.size; }
  has(id, tag) { return this.byId.get(String(id))?.tag === tag; }
  // → {ok, moved?: 같은 기록을 골라 두었던 다른 청취자 id, error?}
  toggle(id, pick) {
    const key = String(id), tag = String(pick?.tag || '');
    if (!tag) return {ok: false, error: '예전 기록을 다시 골라 주세요.'};
    if (this.byId.get(key)?.tag === tag) { this.byId.delete(key); return {ok: true, on: false}; }
    if (!this.byId.has(key) && this.byId.size >= this.max) return {ok: false, error: `한 번에 ${this.max}명까지 이을 수 있어요. 먼저 이어 주세요.`};
    let moved = null;
    for (const [other, p] of this.byId) if (other !== key && p.tag === tag) { this.byId.delete(other); moved = other; }
    this.byId.set(key, {...pick, id: key, tag});
    return {ok: true, on: true, moved};
  }
  drop(id) { return this.byId.delete(String(id)); }
  clear() { this.byId.clear(); }
  // 지금 목록에 없는 청취자(이미 이어졌거나 사라진 사람)의 고름은 버린다.
  keepOnly(ids) { const keep = new Set([...ids].map(String)); for (const k of [...this.byId.keys()]) if (!keep.has(k)) this.byId.delete(k); }
  items() { return [...this.byId.values()].map((p) => ({id: Number(p.id), tag: p.tag})); }
  rows() { return [...this.byId.values()]; }
}
// 잇기 전에 보여 줄 줄: "토끼(jl-12) → 예전 기록 @rabbit · 통장 1,200스푼 · Lv.5"
export function confirmLines(rows) { return rows.map((p) => `${p.nickname || p.newTag || '청취자'}(${p.newTag || 'jl'}) → 예전 기록 @${p.tag} · ${suggestionText(p)}`); }
// 결과 한 줄씩: [{ok, text}]. 합친 기록이 있으면 뒤에 붙인다(mergeNote).
export function resultLines(results, rows = [], opts = {}) {
  const byId = new Map(rows.map((p) => [String(p.id), p]));
  return (Array.isArray(results) ? results : []).map((r) => {
    const p = byId.get(String(r?.id)) || {}, who = r?.nickname || p.nickname || p.newTag || '청취자', note = mergeNote(r?.merge, opts);
    return r?.ok ? {ok: true, text: `${who}님을 @${r.tag || p.tag} 기록과 이었어요.${note ? ' ' + note : ''}`} : {ok: false, text: `${who}님은 잇지 못했어요. ${String(r?.error || '다시 해 주세요.')}`};
  });
}
// 예전 기록 옆의 표시: 본인이 신청함 · 닉네임 같음 · 닉네임 비슷함. p = 새 번호 청취자, s = 예전 기록 후보
export function matchPill(p, s) {
  if (p?.request?.tag && p.request.tag === s?.tag) return {key: 'request', text: '본인이 신청함'};
  if (s?.match === 'same') return {key: 'same', text: '닉네임 같음'};
  if (s?.match === 'similar') return {key: 'similar', text: '닉네임 비슷함'};
  return null;
}
const ensureCss = () => { if (typeof document === 'undefined' || !document.head || document.querySelector?.('link[data-st-css]')) return; const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/v/65ceb9e7972d/settings.css'; link.dataset.stCss = '1'; document.head.append(link); };
// tab: 'helper'(빠르게 잇기) · 'requests'(신청) · 'linked'(이어진 청취자). 없으면 신청이 있으면 신청, 아니면 빠르게 잇기.
// filter: 처음부터 이 글(닉네임)로 걸러 보여 준다(청취자 카드의 "예전 기록과 잇기"에서 넘어올 때).
export async function renderRecordLinks({root, api, escape, head, toast, isCurrent, tab: firstTab = null, filter: firstFilter = ''}) {
  // buried: 숨은 기록 합치기 목록(엔진 open-links/hidden — 이어진 청취자 탭을 열 때·합친 뒤에만 묻는다) · merging: 합치는 중(단추를 잠근다)
  let data = null, timer = null, lastKey = '', filter = String(firstFilter || '').trim(), tab = firstTab, helper = null, results = [], asking = false, busy = false, stopped = false, buried = null, merging = false;
  // phone: 휴대폰(웹 봇 좁은 화면)이면 시안대로 만든 휴대폰 화면(record-link-phone.js). "모든 기능 보기"로 지금 화면을 연다.
  let phone = null;
  const picks = new PickSet(), found = new Map(), doc = typeof document === 'undefined' ? null : document;
  // 청취자 지우기 탭(2026-10-04 사용자: 기록 잇기 청취자를 DJ가 선택 삭제·전체 삭제): 고른 새 번호(jl-번호)
  const removePicks = new Set();
  ensureCss();
  const typing = () => { const a = doc?.activeElement; return Boolean(a && root.contains(a) && a.tagName === 'INPUT' && (a.dataset.tag !== undefined ? a.value : a.value !== filter)); };
  const hidden = () => Boolean(doc && doc.hidden === true);
  // 8초마다 다시 묻는다. 창이 가려져 있으면 쉬고, 다시 보이면 바로 한 번 묻는다.
  const plan = () => { clearTimeout(timer); if (!stopped) timer = setTimeout(() => { if (!isCurrent()) { stop(); return; } if (!hidden()) void refresh({auto: true}); }, 8000); };
  function wake() { if (stopped) return; if (!isCurrent()) { stop(); return; } if (!hidden()) void refresh({auto: true}); }
  const running = () => data?.botRunning === true;
  function stop() { stopped = true; clearTimeout(timer); doc?.removeEventListener?.('visibilitychange', wake); }
  const refresh = async ({auto = false} = {}) => {
    clearTimeout(timer);
    let next; try { next = await api('open-links'); } catch (e) { next = {error: e.message, people: []}; }
    if (!isCurrent()) { stop(); return; }
    const key = JSON.stringify(next);
    // 빠르게 잇기 화면은 저절로 다시 그리지 않는다(고르던 것이 흔들리지 않게). 새로고침 단추·잇기 뒤에만.
    if (phone) { if (!auto || key !== lastKey) { data = next; lastKey = key; if (auto && !phone.busy()) phone.paint(); } plan(); return; }
    if (!auto || (key !== lastKey && !typing() && tab !== 'helper' && tab !== 'remove')) { data = next; lastKey = key; paint(); }
    plan();
  };
  let helperLoading = false;
  const loadHelper = async () => {
    if (helperLoading) return;
    helperLoading = true;
    try { helper = await api('open-links/helper'); } catch (e) { helper = {error: e.message, people: []}; } finally { helperLoading = false; }
    if (!isCurrent()) return;
    picks.keepOnly((helper.people || []).map((p) => p.id));
    paint();
  };
  // 숨은 기록 합치기 목록(이 기능 전에 이어 둔 청취자 가운데 jl-번호 쪽에 기록이 남은 사람). 이어진 청취자 탭을 열 때·새로고침·합친 뒤에만 묻는다.
  const loadHidden = async () => {
    try { buried = await api('open-links/hidden'); } catch (e) { buried = {error: e.message, rows: []}; }
    if (isCurrent() && tab === 'linked') paintBody();
  };
  const act = async (body, ok) => { try { const r = await api('open-links', body); toast(typeof ok === 'function' ? ok(r) : ok); } catch (e) { toast(e.message); } await refresh(); };
  // 잇기 결과: 합친 기록도 한 줄로(통장·룰렛은 봇이 켜져 있으면 바로, 아니면 켜면)
  function reviewMerge(trigger, lines, submit) {
    const dialog = document.createElement('dialog');
    dialog.className = 'rl-confirm';
    dialog.setAttribute('aria-label', '합칠 기록 확인');
    dialog.style.cssText = 'width:min(32rem,90vw);max-height:80vh;overflow:auto;padding:20px;border-radius:16px;color:inherit;background:var(--panel,Canvas);border:1px solid var(--line,GrayText)';
    dialog.innerHTML = '<h2>기록 ' + lines.length + '건을 합칠까요?</h2><ul></ul><p>풀면 예전 기록은 합치기 전 양까지만 갖고, 나머지 통장·포인트·룰렛권·애청지수는 새 번호로 돌아가요. 키우기·후원 순위·칭호·주식은 예전 기록에 남아요. 이 기능이 생기기 전에 합친 기록은 풀어도 나뉘지 않아요.</p><div class="toolbar"><button type="button" autofocus>취소</button><button type="button" class="primary">확인하고 합치기</button></div>';
    const list = dialog.querySelector('ul');
    for (const line of lines) {
      const item = document.createElement('li');
      item.textContent = line;
      list.append(item);
    }
    const [cancel, yes] = dialog.querySelectorAll('button');
    cancel.onclick = () => dialog.close();
    yes.onclick = () => {
      if (!dialog.open || !trigger.isConnected || trigger.disabled) return;
      trigger.disabled = true;
      dialog.close();
      void submit();
    };
    dialog.onclose = () => dialog.remove();
    trigger.parentNode.append(dialog);
    dialog.showModal();
  }
  const linkedToast = (p) => (r) => { const note = mergeNote(r.merge, {running: running()}); return `${r.nickname || p.tag}님을 @${r.tag} 기록과 이었어요.${note ? ' ' + note : ''}`; };
  // 숨은 기록 합치기(한 사람 ids:[id] 또는 모두 all:true). 합치는 동안 단추를 잠그고, 끝나면 목록을 다시 묻는다.
  const mergeHidden = async (body) => {
    if (merging) return;
    merging = true; paintBody();
    try {
      const r = await api('open-links', {action: 'merge-hidden', ...body}), ok = (r.results || []).filter((x) => x.ok), bad = (r.results || []).filter((x) => !x.ok);
      const one = ok.length === 1 && (r.results || []).length === 1 ? mergeNote(ok[0].merge, {running: running()}) : '';
      toast(ok.length === 1 && one ? one : `${ok.length}명의 숨은 기록을 합쳤어요.${bad.length ? ` ${bad.length}명은 합치지 못했어요: ${bad[0].error}` : ''}`);
    } catch (e) { toast(e.message); }
    merging = false;
    await refresh(); await loadHidden();
  };
  function paint() {
    if (!isCurrent()) return;
    const d = data || {people: []};
    // 스푼이 허용하기 전까지 잠가 둔다(2026-10-01 스푼 답변). 화면에는 "스푼 승인 대기 중"만 보여 주고, 이미 이어 둔 사람이 있으면 풀 수만 있다.
    // 2026-10-08 밤부터 배포용도 열려 있다(record-links.mjs RECORD_LINKS_ALLOWED) — 이 화면은 다시 잠가야 할 때를 위해 남겨 둔다.
    if (d.locked) {
      const rows = (d.people || []).filter((p) => p.linked);
      root.innerHTML = head('기록 잇기') + waitingPanel() + `
        ${rows.length ? `<section class="panel"><h2>전에 이어 둔 청취자 ${rows.length}명</h2><p class="muted">지금은 이 연결을 쓰지 않아요. "풀기"로 지울 수 있어요.</p><div id="rl-linked"></div></section>` : ''}`;
      const box = root.querySelector('#rl-linked');
      for (const p of box ? rows.slice(0, 200) : []) {
        const row = document.createElement('div'); row.className = 'rl-row';
        row.innerHTML = `<div><b>${escape(p.nickname || '이름 없음')}</b> <span class="muted">${escape(p.tag)}</span><p>예전 기록 <b>@${escape(p.linked.tag)}</b> 과 이어 두었어요.</p></div><div class="toolbar"><button data-unlink>풀기</button></div>`;
        const b = row.querySelector('[data-unlink]'); let sure = 0;
        b.onclick = () => { if (Date.now() - sure > 5000) { sure = Date.now(); b.textContent = '한 번 더 누르면 풀기'; setTimeout(() => { if (b.isConnected && Date.now() - sure >= 5000) b.textContent = '풀기'; }, 5100); return; } void act({action: 'unlink', id: p.id}, '연결을 풀었어요.'); };
        box.append(row);
      }
      return;
    }
    tab ??= (d.people || []).some((p) => p.request) ? 'requests' : 'helper';
    const candidates = Number(d.summary?.suggested);
    // 이어진 청취자 탭: 숨은 기록이 남은 사람이 있으면 그 수도(d.hidden — 엔진 list)
    const tabs = [['helper', '빠르게 잇기' + (candidates > 0 ? ` ${candidates}` : '')], ['requests', `신청 ${(d.people || []).filter((p) => p.request).length}`], ['linked', `이어진 청취자 ${(d.people || []).filter((p) => p.linked).length}${Number(d.hidden) > 0 ? ` · 숨은 기록 ${Number(d.hidden)}` : ''}`], ['remove', '청취자 지우기']];
    // 머리(탭 · 찾기 · 새로고침)는 탭을 바꾸거나 숫자가 바뀔 때만 다시 그리고, 찾는 글을 적는 동안에는 아래 목록만 다시 그린다.
    root.innerHTML = head('기록 잇기') + `
      ${d.error ? `<section class="panel error">${escape(d.error)}</section>` : ''}
      <div class="rl-top"><div class="tabs rl-tabs" role="tablist">${tabs.map(([k, label]) => `<button type="button" role="tab" data-rl-tab="${k}" class="${tab === k ? 'active' : ''}" aria-selected="${tab === k}">${escape(label)}</button>`).join('')}</div>
        <div class="rl-tools"><input id="rl-filter" type="search" placeholder="닉네임·고유닉 찾기" value="${escape(filter)}" aria-label="이 목록에서 찾기"><button id="rl-refresh" type="button">새로고침</button></div></div>
      <div id="rl-body"></div>`;
    root.querySelectorAll('[data-rl-tab]').forEach((b) => b.onclick = () => { tab = b.dataset.rlTab; asking = false; paint(); });
    const f = root.querySelector('#rl-filter');
    f.oninput = () => { filter = f.value.trim(); clearTimeout(f.t); f.t = setTimeout(paintBody, 200); };
    root.querySelector('#rl-refresh').onclick = () => { if (tab === 'helper') void loadHelper(); else void refresh(); if (tab === 'linked') void loadHidden(); };
    paintBody();
    if (tab === 'helper' && !helper) void loadHelper();
    // 숨은 기록 목록은 처음 열 때와, 엔진이 알려 준 수(d.hidden)가 가진 목록과 다를 때만 다시 묻는다
    if (tab === 'linked' && (!buried || Number(buried.count || 0) !== Number(d.hidden || 0))) void loadHidden();
  }
  function paintBody() {
    const body = root.querySelector('#rl-body'); if (!body || !isCurrent()) return;
    const d = data || {people: []}, cmd = d.commandName || '!기록연결', low = filter.toLowerCase();
    if (tab === 'helper') { paintHelper(body); return; }
    if (tab === 'remove') { paintRemove(body); return; }
    const shown = (d.people || []).filter((p) => !filter || [p.nickname, p.tag, p.linked?.tag, p.request?.tag].some((v) => String(v || '').toLowerCase().includes(low)));
    const waiting = shown.filter((p) => p.request), linked = shown.filter((p) => p.linked);
    if (tab === 'requests') {
      body.innerHTML = `<details class="rl-about"><summary>청취자가 채팅에 <b>${escape(cmd)} 내고유닉</b>을 치면 여기에 떠요. 본인이 맞는지 보고 이어 주세요. <u>자세히</u></summary><div>
        <p>청취자가 채팅에 <b>${escape(cmd)} 내고유닉</b> 을 쳐요. (예: ${escape(cmd)} abc123) 거두려면 <b>${escape(cmd)} 취소</b>.</p>
        <p>신청한 고유닉 그대로만 이어요. <b>남의 고유닉을 대고 신청할 수도 있으니</b> 본인이 맞는지 꼭 확인해 주세요. 잘못 이었으면 "이어진 청취자"에서 <b>풀기</b>로 되돌릴 수 있어요.</p>
        <p>이으면 jl-번호로 쌓인 기록(애청지수·키우기·포인트·통장·룰렛권)도 예전 기록에 <b>합쳐져요</b>. 풀면 예전 기록은 합치기 전 양까지만 갖고, 나머지 통장·포인트·룰렛권·애청지수는 새 번호로 돌아가요. 키우기·후원 순위·칭호·주식은 예전 기록에 남아요.</p></div></details>
        <div id="rl-waiting"></div>`;
    } else {
      body.innerHTML = `<details class="rl-about"><summary>잘못 이었으면 "풀기"를 두 번 눌러 되돌려요. <u>자세히</u></summary><div>
        <p>이은 뒤부터 쌓인 기록은 예전 기록에 남아요.</p>
        <p>이을 때 jl-번호로 쌓인 기록(애청지수·키우기·포인트·통장·룰렛권)은 예전 기록에 합쳐져요. 통장·룰렛은 봇이 켜져 있을 때 합쳐져요(꺼져 있으면 켤 때).</p>
        <p><b>풀면 예전 기록은 합치기 전 양까지만 갖고, 나머지 통장·포인트·룰렛권·애청지수는 새 번호로 돌아가요.</b> 키우기·후원 순위·칭호·주식은 예전 기록에 남아요. 이 기능이 생기기 전에 합친 기록은 풀어도 나뉘지 않아요. 아직 합치지 못한 통장·룰렛 기록은 풀면 새 번호에 그대로 남아요.</p></div></details>
        <div id="rl-hidden"></div><div id="rl-linked"></div>`;
    }
    const fill = (box, rows, empty, make) => { const el = body.querySelector(box); if (!el) return; if (!rows.length) { el.innerHTML = `<p class="empty">${empty}</p>`; return; } for (const p of rows.slice(0, 200)) el.append(make(p)); };
    const row = (p, text, buttons, extra = '') => { const el = document.createElement('div'); el.className = 'rl-row'; el.innerHTML = `<div><b>${escape(p.nickname || '이름 없음')}</b> <span class="muted">${escape(p.tag)}${p.seenAt ? ' · ' + escape(when(p.seenAt)) : ''}</span><p>${text}</p></div><div class="toolbar">${buttons}</div>${extra}`; return el; };
    fill('#rl-waiting', waiting, filter ? '찾는 청취자가 없어요.' : d.official === false ? '스푼 API 봇을 켜고 방송하면 여기에 신청이 떠요.' : '아직 신청이 없어요.', (p) => {
      const el = row(p, `예전 고유닉 <b>@${escape(p.request.tag)}</b> 의 기록을 이어 달라고 신청했어요. <span class="muted">(${escape(about(p.request))})</span>`, '<button class="primary" data-link>잇기</button><button data-dismiss>거절</button>');
      el.querySelector('[data-link]').onclick = (e) => reviewMerge(e.currentTarget,
        [p.tag + ' → 예전 기록 @' + p.request.tag + ' · ' + about(p.request)],
        () => act({action: 'link', id: p.id, tag: p.request.tag}, linkedToast(p)));
      el.querySelector('[data-dismiss]').onclick = () => act({action: 'dismiss', id: p.id}, '신청을 지웠어요.');
      return el;
    });
    // 이어진 청취자 줄: 이을 때 합친 기록(합친 수·아직 합치지 못한 통장·룰렛)을 한 줄로 함께
    fill('#rl-linked', linked, filter ? '찾는 청취자가 없어요.' : '아직 이어진 청취자가 없어요.', (p) => {
      const merged = p.merge ? mergeNote(p.merge, {running: running()}) : '';
      const el = row(p, `예전 기록 <b>@${escape(p.linked.tag)}</b> 을 쓰고 있어요. <span class="muted">(${escape(about(p.linked))})</span>`, '<button data-unlink>풀기</button>', merged ? `<div class="rl-merged">${escape(merged)}</div>` : '');
      const b = el.querySelector('[data-unlink]'); let sure = 0;
      b.onclick = () => { if (Date.now() - sure > 5000) { sure = Date.now(); b.textContent = '한 번 더 누르면 풀기'; setTimeout(() => { if (b.isConnected && Date.now() - sure >= 5000) b.textContent = '풀기'; }, 5100); return; } void act({action: 'unlink', id: p.id}, '연결을 풀었어요.'); };
      return el;
    });
    if (tab === 'linked') paintHidden(body.querySelector('#rl-hidden'));
  }
  // ── 숨은 기록 합치기: 이 기능 전에 이어 둔 청취자의 jl-번호 쪽에 남은 기록 ──
  function paintHidden(box) {
    if (!box) return;
    const low = filter.toLowerCase(), all = buried?.rows || [];
    const rows = all.filter((r) => !filter || [r.nickname, r.tag, r.linked].some((v) => String(v || '').toLowerCase().includes(low)));
    if (buried?.error) { box.innerHTML = `<section class="panel error">${escape(buried.error)}</section>`; return; }
    if (!all.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<section class="panel rl-hidden"><div class="panel-head"><h2>숨은 기록 합치기 ${all.length}명</h2><div class="toolbar"><button type="button" class="primary" id="rl-merge-all"${merging ? ' disabled' : ''}>${merging ? '합치는 중…' : `모두 합치기 (${all.length}명)`}</button></div></div>
      <p class="muted">이 기능이 생기기 전에 이은 청취자는 jl-번호로 쌓인 기록이 따로 남아 있어요(채팅 명령에서 보이지 않아요). 합치면 예전 기록에 더해져요. 풀면 예전 기록은 합치기 전 양까지만 갖고, 나머지 통장·포인트·룰렛권·애청지수는 새 번호로 돌아가요. 키우기·후원 순위·칭호·주식은 예전 기록에 남아요. <b>이 기능이 생기기 전에 합친 기록은 풀어도 나뉘지 않아요.</b></p><div id="rl-hidden-list"></div></section>`;
    const describe = r => r.tag + ' → @' + r.linked + ' · ' + (mergeParts(r.found).join(' · ') || '남은 기록');
    const list = box.querySelector('#rl-hidden-list');
    if (!rows.length) list.innerHTML = '<p class="empty">찾는 청취자가 없어요.</p>';
    for (const r of rows.slice(0, 200)) {
      const el = document.createElement('div'); el.className = 'rl-row';
      el.innerHTML = `<div><b>${escape(r.nickname || '이름 없음')}</b> <span class="muted">${escape(r.tag)} → @${escape(r.linked)}</span><p>${escape(mergeParts(r.found).join(' · ') || '남은 기록')}</p></div><div class="toolbar"><button type="button" data-merge${merging ? ' disabled' : ''}>합치기</button></div>`;
      el.querySelector('[data-merge]').onclick = (e) => reviewMerge(e.currentTarget, [describe(r)], () => mergeHidden({ids: [r.id]}));
      list.append(el);
    }
    if (rows.length > 200) list.insertAdjacentHTML('beforeend', '<p class="muted">200명까지 보여요. 찾기로 좁히거나 "모두 합치기"를 눌러 주세요.</p>');
    // 모두 합치기는 한 번 더 눌러야 한다(풀기와 같은 방식)
    const every = box.querySelector('#rl-merge-all');
    every.onclick = () => reviewMerge(every, all.map(describe), () => mergeHidden({all: true}));
  }
  // ── 청취자 지우기: 새 번호 청취자 목록에서 골라 기록을 모두 지운다(청취자 카드의 "이 청취자 기록 모두 지우기"와 같은 지우기) ──
  function paintRemove(body) {
    // listeners: 새 번호 청취자 모두(엔진 record-links list). 예전 엔진이면 신청·이어진 사람만(people).
    const d = data || {people: []}, all = d.listeners || d.people || [], low = filter.toLowerCase();
    const shown = all.filter((p) => !filter || [p.nickname, p.tag, p.linked?.tag, p.request?.tag].some((v) => String(v || '').toLowerCase().includes(low)));
    for (const t of [...removePicks]) if (!all.some((p) => p.tag === t)) removePicks.delete(t);
    body.innerHTML = `<details class="rl-about"><summary>고른 청취자의 기록을 <b>모두</b> 지워요. 지운 기록은 되살릴 수 없어요. <u>자세히</u></summary><div>
        <p>스푼 API 봇이 만든 새 번호(jl-번호) 청취자 목록이에요. 통장·포인트·애청지수·룰렛권·산책·키우기 기록을 지워요.</p>
        <p>예전 기록과 이어 둔 청취자는 그 예전 기록까지 같은 사람으로 보고 함께 지워요. 연결만 끊으려면 "이어진 청취자"에서 풀기를 눌러 주세요.</p></div></details>
      <div class="rl-remove-bar toolbar"><label><input type="checkbox" id="rl-remove-shown"${shown.length && shown.every((p) => removePicks.has(p.tag)) ? ' checked' : ''}> 보이는 ${shown.length}명 모두 고르기</label><span id="rl-remove-count" class="muted"></span>
        <button type="button" id="rl-remove-picked" class="danger">선택한 청취자 지우기</button><button type="button" id="rl-remove-every" class="danger"${all.length ? '' : ' disabled'}>목록 모두 지우기 (${all.length}명)</button></div>
      <div id="rl-remove-confirm" class="rl-remove-confirm" hidden></div><div id="rl-remove-list"></div>`;
    const list = body.querySelector('#rl-remove-list'), count = () => { const n = removePicks.size; body.querySelector('#rl-remove-count').textContent = n ? `${n}명 골랐어요` : '지울 청취자를 골라 주세요'; body.querySelector('#rl-remove-picked').disabled = !n; };
    if (!shown.length) list.innerHTML = `<p class="empty">${filter ? '찾는 청취자가 없어요.' : '새 번호 청취자가 없어요.'}</p>`;
    for (const p of shown.slice(0, 300)) {
      const el = document.createElement('label'); el.className = 'rl-row rl-pick';
      const note = p.linked ? `예전 기록 @${escape(p.linked.tag)} 과 이어져 있어요 (함께 지워요)` : p.request ? `@${escape(p.request.tag)} 기록 잇기를 신청했어요` : '아직 잇지 않은 새 번호예요';
      el.innerHTML = `<input type="checkbox" data-rm="${escape(p.tag)}"${removePicks.has(p.tag) ? ' checked' : ''}><div><b>${escape(p.nickname || '이름 없음')}</b> <span class="muted">${escape(p.tag)}${p.seenAt ? ' · ' + escape(when(p.seenAt)) : ''}</span><p>${note}</p></div>`;
      el.querySelector('input').onchange = (e) => { if (e.currentTarget.checked) removePicks.add(p.tag); else removePicks.delete(p.tag); const box = body.querySelector('#rl-remove-shown'); if (box) box.checked = shown.every((x) => removePicks.has(x.tag)); count(); };
      list.append(el);
    }
    if (shown.length > 300) list.insertAdjacentHTML('beforeend', `<p class="muted">300명까지 보여요. 찾기로 좁혀 주세요.</p>`);
    body.querySelector('#rl-remove-shown').onchange = (e) => { for (const p of shown) { if (e.currentTarget.checked) removePicks.add(p.tag); else removePicks.delete(p.tag); } paintRemove(body); };
    const ask = (every) => {
      const tags = every ? all.map((p) => p.tag) : [...removePicks], box = body.querySelector('#rl-remove-confirm'); if (!tags.length) return;
      box.innerHTML = `<b>${every ? `목록의 ${tags.length}명 모두` : `고른 ${tags.length}명`}의 기록을 모두 지워요.</b><p class="muted">지운 기록은 되살릴 수 없어요. 사람이 많으면 조금 걸려요.</p><label class="field"><span>확인하려면 <b>"지우기"</b>를 적어 주세요</span><input id="rl-remove-word" autocomplete="off" maxlength="10"></label><div class="toolbar"><button type="button" class="danger" id="rl-remove-go" disabled>지우기</button><button type="button" id="rl-remove-cancel">그만두기</button></div>`;
      box.hidden = false; const word = box.querySelector('#rl-remove-word'), go = box.querySelector('#rl-remove-go'); word.focus();
      word.oninput = () => { go.disabled = word.value.trim() !== '지우기'; };
      box.querySelector('#rl-remove-cancel').onclick = () => { box.hidden = true; box.innerHTML = ''; };
      go.onclick = async () => {
        go.disabled = true; go.textContent = '지우는 중…';
        // 한 번에 500명씩(엔진 한도) 나눠 보낸다. 중간에 멈춰도 지운 만큼은 알린다.
        let erased = 0; const failed = [];
        try {
          for (let i = 0; i < tags.length; i += 500) {
            const r = await api('f/guard/erase-many', {tags: tags.slice(i, i + 500), confirm: word.value.trim()});
            for (const t of r.tags || []) { try { forgetPerson(t); } catch {} }
            erased += Number(r.erased || 0); failed.push(...(r.failed || []));
            if (tags.length > 500) go.textContent = `지우는 중… ${Math.min(tags.length, i + 500)}/${tags.length}`;
          }
          removePicks.clear();
          toast(`${erased}명의 기록을 지웠어요.${failed.length ? ` ${failed.length}명은 지우지 못했어요: ${failed[0].error}` : ''}`);
        } catch (e) { toast(erased ? `${erased}명을 지운 뒤 멈췄어요: ${e.message}` : e.message); }
        await refresh();
      };
    };
    body.querySelector('#rl-remove-picked').onclick = () => ask(false);
    body.querySelector('#rl-remove-every').onclick = () => ask(true);
    count();
  }
  // ── 빠르게 잇는 도우미 ──
  function paintHelper(body) {
    const h = helper, low = filter.toLowerCase(), people = (h?.people || []).filter((p) => !filter || [p.nickname, p.tag, ...(p.suggestions || []).flatMap((s) => [s.nickname, s.tag])].some((v) => String(v || '').toLowerCase().includes(low)));
    const introOpen = body.querySelector('.rl-about')?.open === true;
    body.innerHTML = `<details class="rl-about"${introOpen ? ' open' : ''}><summary>새 번호 청취자 옆의 예전 기록 가운데 <b>본인이 맞는 것만</b> 골라 이어 주세요. <u>자세히</u></summary><div>
        <p>아직 이어지지 않은 새 번호 청취자 옆에 <b>닉네임이 비슷한 예전 기록</b>을 보여 줘요. 통장 잔액·애청지수 레벨·마지막으로 본 날을 보고 골라 주세요. 미리 골라 둔 것은 없어요.</p>
        <p>닉네임이 같아도 다른 사람일 수 있어요. 잘못 이었으면 "이어진 청취자"에서 풀기로 되돌릴 수 있어요.</p>
        <p>이으면 새 번호로 쌓인 기록(애청지수·키우기·포인트·통장·룰렛권)이 예전 기록에 합쳐져요. 풀면 예전 기록은 합치기 전 양까지만 갖고, 나머지 통장·포인트·룰렛권·애청지수는 새 번호로 돌아가요. 키우기·후원 순위·칭호·주식은 예전 기록에 남아요.</p></div></details>
      ${results.length ? `<section class="panel rl-results" role="status"><div class="panel-head"><h2>방금 이은 결과</h2><button type="button" id="rl-results-close">닫기</button></div><ul>${results.map((r) => `<li class="${r.ok ? 'rl-ok' : 'rl-fail'}"><span aria-hidden="true">${r.ok ? '✓' : '✕'}</span> ${escape(r.text)}</li>`).join('')}</ul></section>` : ''}
      ${h?.error ? `<section class="panel error">${escape(h.error)}</section>` : ''}
      <div id="rl-people" class="rl-people">${!h ? '<p class="muted">불러오는 중이에요.</p>' : !people.length ? `<p class="empty">${filter ? '찾는 청취자가 없어요.' : '이을 새 번호 청취자가 없어요. 스푼 API 봇으로 방송하면 여기에 보여요.'}</p>` : ''}</div>
      <div class="rl-bar" id="rl-bar"></div>`;
    const list = body.querySelector('#rl-people');
    for (const p of people.slice(0, 200)) list.append(personNode(p));
    paintBar(body.querySelector('#rl-bar'));
    const close = body.querySelector('#rl-results-close'); if (close) close.onclick = () => { results = []; paintBody(); };
  }
  function choiceNode(p, s) {
    const label = document.createElement('label'); label.className = 'rl-choice';
    const box = document.createElement('input'); box.type = 'checkbox'; box.checked = picks.has(p.id, s.tag); box.disabled = busy; box.dataset.id = String(p.id); box.dataset.tag = s.tag;
    box.setAttribute('aria-label', `${p.nickname || p.tag}님을 예전 기록 @${s.tag}와 잇기`);
    const text = document.createElement('span'); text.className = 'rl-old';
    const pill = matchPill(p, s);
    text.innerHTML = `<b>${escape(s.nickname || '이름 없음')}</b> <span class="muted">@${escape(s.tag)}</span>${pill ? ` <span class="rl-pill" data-match="${pill.key}">${pill.text}</span>` : ''}<small>${escape(suggestionText(s))}</small>`;
    label.append(box, text);
    box.onchange = () => { const r = picks.toggle(p.id, {...s, nickname: p.nickname, oldNickname: s.nickname, newTag: p.tag}); if (!r.ok) toast(r.error); else if (r.moved) toast(`@${s.tag} 기록은 다른 청취자에게 골라 두었던 것이라 그쪽은 풀었어요.`); asking = false; syncPicks(); };
    return label;
  }
  function personNode(p) {
    const el = document.createElement('article'); el.className = 'rl-person' + ([...picks.rows()].some((x) => String(x.id) === String(p.id)) ? ' rl-picked' : ''); el.dataset.id = String(p.id);
    const seen = p.seenAt ? ' · ' + when(p.seenAt) : '';
    el.innerHTML = `<div class="rl-who"><b title="${escape(p.nickname || '')}">${escape(p.nickname || '이름 없음')}</b><span class="muted">${escape(p.tag)}${escape(seen)}</span></div><div class="rl-choices" role="group" aria-label="${escape(p.nickname || p.tag)}님의 예전 기록 고르기"></div>`;
    const choices = el.querySelector('.rl-choices'), sugg = [...(p.suggestions || [])], extra = found.get(String(p.id)) || [];
    // 본인이 신청한 기록은 맨 위에 보여 준다.
    if (p.request?.tag && !sugg.some((x) => x.tag === p.request.tag)) sugg.unshift({...p.request});
    for (const s of extra) if (!sugg.some((x) => x.tag === s.tag)) sugg.push(s);
    // 고른 기록이 위 목록에 없으면(찾기로 골랐던 것) 그것도 보여 준다.
    const mine = picks.rows().find((x) => String(x.id) === String(p.id));
    if (mine && !sugg.some((x) => x.tag === mine.tag)) sugg.push({tag: mine.tag, nickname: mine.oldNickname, balance: mine.balance, level: mine.level, lastSeen: mine.lastSeen});
    // 2026-11-07 화면 정리: 줄마다 같은 긴 글이 되풀이되지 않게 짧게(바로 옆이 "다른 기록 찾기")
    if (!sugg.length) choices.innerHTML = '<p class="muted rl-none" title="비슷한 예전 기록이 없어요. &quot;다른 기록 찾기&quot;로 찾아보세요.">비슷한 예전 기록 없음</p>';
    for (const s of sugg.slice(0, 8)) choices.append(choiceNode(p, s));
    const more = document.createElement('details'); more.className = 'rl-search';
    more.innerHTML = `<summary>다른 기록 찾기</summary><div class="toolbar"><input type="search" placeholder="예전 닉네임이나 고유닉" aria-label="${escape(p.nickname || p.tag)}님의 예전 기록 찾기"><button type="button">찾기</button></div><p class="muted" role="status"></p>`;
    const input = more.querySelector('input'), go = more.querySelector('button'), note = more.querySelector('p');
    const search = async () => {
      const q = input.value.trim(); if (q.length < 1) { note.textContent = '찾을 글자를 적어 주세요.'; return; }
      go.disabled = true; note.textContent = '찾는 중이에요.';
      try {
        const r = await api('open-links/search?' + new URLSearchParams({q}));
        const rows = (r.rows || []).slice(0, 8); found.set(String(p.id), rows);
        if (!rows.length) { note.textContent = '맞는 예전 기록이 없어요.'; go.disabled = false; return; }
        paintBody(); toast(`${rows.length}개를 찾았어요. 맞는 기록을 골라 주세요.`);
      } catch (e) { note.textContent = e.message; go.disabled = false; }
    };
    go.onclick = () => void search(); input.onkeydown = (e) => { if (enterKey(e)) { e.preventDefault(); void search(); } };
    more.addEventListener('toggle', () => { if (more.open) input.focus(); });
    el.append(more);
    return el;
  }
  // 고른 것만 다시 칠한다(목록 전체를 다시 그리지 않아 보던 자리가 그대로다).
  function syncPicks() {
    const picked = new Set(picks.rows().map((x) => String(x.id)));
    for (const box of root.querySelectorAll('.rl-choice input[data-id]')) box.checked = picks.has(box.dataset.id, box.dataset.tag);
    for (const el of root.querySelectorAll('.rl-person[data-id]')) el.classList.toggle('rl-picked', picked.has(el.dataset.id));
    const bar = root.querySelector('#rl-bar'); if (bar) paintBar(bar);
  }
  function paintBar(bar) {
    const n = picks.size;
    if (!n) { bar.innerHTML = '<p class="muted">이을 사람의 예전 기록에 체크해 주세요.</p>'; return; }
    if (!asking) {
      bar.innerHTML = `<span><b>${n}명</b> 골랐어요.</span><button type="button" id="rl-clear">모두 풀기</button><button type="button" class="primary" id="rl-go">선택한 사람 잇기</button>`;
      bar.querySelector('#rl-go').onclick = () => { asking = true; paintBar(bar); bar.querySelector('#rl-yes')?.focus(); };
      bar.querySelector('#rl-clear').onclick = () => { picks.clear(); syncPicks(); };
      return;
    }
    // 잇기 전에 한 번 더 묻는다(누가 어느 기록과 이어지는지 다시 보여 준다).
    bar.innerHTML = `<div class="rl-confirm" role="alertdialog" aria-label="잇기 확인"><b>${n}명을 이을까요?</b><ul>${confirmLines(picks.rows()).map((t) => `<li>${escape(t)}</li>`).join('')}</ul><p class="muted">이은 뒤부터 예전 기록이 쓰여요. 새 번호로 쌓인 기록은 예전 기록에 합쳐져요. 연결은 풀기로 되돌릴 수 있어요. 풀면 예전 기록은 합치기 전 양까지만 갖고, 나머지 통장·포인트·룰렛권·애청지수는 새 번호로 돌아가요. 키우기·후원 순위·칭호·주식은 예전 기록에 남아요.</p><div class="toolbar"><button type="button" class="primary" id="rl-yes"${busy ? ' disabled' : ''}>네, 이어요</button><button type="button" id="rl-no"${busy ? ' disabled' : ''}>취소</button></div></div>`;
    bar.querySelector('#rl-no').onclick = () => { asking = false; paintBar(bar); };
    bar.querySelector('#rl-yes').onclick = () => void linkPicked();
  }
  async function linkPicked() {
    if (busy || !picks.size) return;
    busy = true; paintBody();
    const rows = picks.rows();
    try {
      const r = await api('open-links', {action: 'link-many', items: picks.items()});
      // 사람마다 결과 한 줄(이을 때 합친 기록도 함께 — mergeNote)
      results = resultLines(r.results, rows, {running: running()});
      for (const x of r.results || []) if (x?.ok) { picks.drop(x.id); found.delete(String(x.id)); }
      const ok = results.filter((x) => x.ok).length, bad = results.length - ok;
      toast(bad ? `${ok}명을 이었고, ${bad}명은 잇지 못했어요.` : `${ok}명을 이었어요.`);
    } catch (e) { results = [{ok: false, text: e.message}]; toast(e.message); }
    busy = false; asking = false;
    await loadHelper(); await refresh();
  }
  doc?.addEventListener?.('visibilitychange', wake);
  if (phoneMode() && !firstTab) phone = mountPhone({root, api, escape, head, toast, isCurrent, refresh, getData: () => data, full: () => { phone = null; paint(); }});
  await refresh();
  phone?.paint();
  return stop;
}
