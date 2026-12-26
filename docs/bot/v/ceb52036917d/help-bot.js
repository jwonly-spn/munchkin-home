// 먼치킨 도우미(2026-11-14 사용자 "먼치킨 프로그램 내에 챗봇이 있으면 좋겠어 — 예를 들어 룰렛 검색하면 룰렛 설정하는 법 등등 알려 주고,
//  통장을 열어 놔야 더 잘 사용할 수 있다던가 그런 거").
// 인터넷 없이 이 PC 안에서만 답한다: 물어본 글과 가장 맞는 도움말(help-bot-data.js)을 찾아 보여 주고, [이 화면 열기]로 그 화면에 바로 간다.
// 저장하는 것 없음(대화는 창을 닫았다 열어도 이번에 켠 동안만 남는다). "꺼져 있을 때만" 보이는 도움말(when:'off:…')은 창을 열 때 먼치킨에 물어 본다.
// 왼쪽 아래 [도우미] 단추(control-desk.js)·메뉴 찾기(Ctrl+K)의 '먼치킨 도우미'로 연다. window.junHelpBot = {open, ask, close}.
import {HELP_BOT, HELP_STARTERS, botWords} from './help-bot-data.js';
import {searchKey, SEARCH_INDEX} from './shell-search.js';
import {chooseSupport} from './support-choice.js';
import {webList, webStarters} from './web-hidden.js';
// 휴대폰(먼치킨 모바일)이면 숨긴 화면·PC 에서만 되는 이야기는 답·예시·화면 찾기에서 뺀다(web-hidden.js — PC 는 그대로)
const liveEntries = () => {
  const entries = webList(HELP_BOT);
  return globalThis.document?.body?.dataset?.program === 'bot' ? entries.filter(e => !e.id.startsWith('studio-')) : entries;
};
const liveIndex = () => webList(SEARCH_INDEX);

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// 물음에서 뜻이 없는 낱말(어떻게·방법·해요…)은 뺀다. 남은 낱말 끝의 조사(은·는·을·를…)도 뗀다.
const STOP = new Set(['어떻게', '어떡해', '어케', '어떻게해요', '방법', '하는법', '하는방법', '사용법', '쓰는법', '하는', '하나요', '해요', '할까요', '하죠', '해', '하면', '하려면', '법', '뭐예요', '뭐에요', '뭐야', '뭔가요', '뭐', '알려', '알려줘', '알려주세요', '주세요', '좀', '왜', '어디', '어디서', '어디에', '어디있어요', '있어요', '없어요', '되나요', '돼요', '되요', '가능', '가능해요', '싶어요', '싶어', '싶은데', '하고', '수', '설정', '설정하는', '설정하기', '쓰는', '사용', '사용하는', '있나요', '기능', '먼치킨', '봇에서', '프로그램']);
const PARTICLE = /(에서|으로|에게|한테|은|는|이|가|을|를|에|로|도|만|요)$/;
export const helpTokens = (text) => String(text ?? '').toLowerCase().split(/[\s·.,/!?()[\]~:'"’‘“”]+/)
  .map((t) => t.trim()).filter(Boolean)
  .map((t) => (t.length > 2 ? t.replace(PARTICLE, '') : t))
  .filter((t) => t && !STOP.has(t));
const bigrams = (s) => { const out = new Set(); for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2)); return out; };
function dice(a, b) {
  const x = bigrams(a), y = bigrams(b); if (!x.size || !y.size) return 0;
  let same = 0; for (const g of x) if (y.has(g)) same++;
  return (2 * same) / (x.size + y.size);
}
// 한 도움말의 점수: 낱말이 물음 안에 그대로 있으면 크게(긴 낱말일수록), 물음 낱말이 그 도움말 낱말과 겹치면 조금, 예시 질문과 비슷하면 더.
export function scoreEntry(entry, query) {
  const q = searchKey(query); if (!q) return 0;
  const tokens = helpTokens(query).map(searchKey).filter((t) => t.length >= 1);
  const words = [entry.title, ...(entry.words || [])].map(searchKey).filter(Boolean);
  let score = 0;
  // 물음이 그 낱말과 똑같으면(한 글자 "냥"·"펫"도) 크게
  if (words.includes(q)) score += 20;
  for (const w of words) if (w.length >= 2 && q.includes(w)) score += 4 + Math.min(w.length, 8) * 2;
  for (const t of tokens) {
    if (t.length < 2) continue;
    if (words.some((w) => w === t)) score += 6;
    else if (words.some((w) => w.includes(t) || (w.length >= 2 && t.includes(w)))) score += 2 + Math.min(t.length, 4);
  }
  const asks = (entry.ask || []).map(searchKey).filter(Boolean);
  let best = 0; for (const a of asks) best = Math.max(best, dice(q, a));
  score += best * 12;
  return score;
}
// 물음 → 맞는 도움말 차례(점수 높은 차례, 낮은 것은 뺌)
export function findHelp(query, entries = liveEntries(), {min = 7} = {}) {
  return entries.map((entry) => ({entry, score: scoreEntry(entry, query)})).filter((r) => r.score >= min).sort((a, b) => b.score - a.score);
}
// 물음 → 어떻게 답할지. answer = 바로 답 · guess = "혹시 이걸 찾으세요?"(점수가 낮고 물음에 그 답과 상관없는 낱말이 섞였을 때 — 예: "피자 주문하고 싶어")
//  · screens = 설명은 없지만 화면은 있음 · none = 모름
const SURE = 20;
export function helpPlan(query, entries = liveEntries(), index = liveIndex()) {
  const hits = findHelp(query, entries);
  if (hits.length) {
    const top = hits[0];
    const words = [top.entry.title, ...(top.entry.words || [])].map(searchKey).filter(Boolean);
    const stray = helpTokens(query).map(searchKey).filter((t) => t.length >= 2 && !words.some((w) => w.includes(t) || (w.length >= 2 && t.includes(w))));
    if (top.score < SURE && stray.length) return {kind: 'guess', hits: hits.slice(0, 3)};
    return {kind: 'answer', top, close: hits.slice(1, 4).filter((h) => h.score >= top.score * 0.6).map((h) => h.entry.id)};
  }
  const screens = findScreens(query, index);
  return screens.length ? {kind: 'screens', screens} : {kind: 'none'};
}
// 도움말이 없을 때: 메뉴 찾기와 같은 낱말 표로 화면만이라도 알려 준다(화면 이름 = 그 화면 낱말의 첫 글).
export function findScreens(query, index = liveIndex(), limit = 3) {
  const q = searchKey(query); if (q.length < 2) return [];
  const out = [];
  for (const e of index) {
    const words = (e.words || []).map(searchKey);
    if (words.some((w) => w && (q.includes(w) || w.includes(q)))) out.push({page: e.page || '', tool: e.tool || '', name: e.name || (e.words || [])[0] || ''});
    if (out.length >= limit) break;
  }
  return out;
}
// "꺼져 있을 때만" 도움말: state = {이름: 켜짐?}. 모르면(undefined) 보이지 않는다.
export function visibleTips(entry, state = {}) {
  return (entry.tips || []).filter((t) => {
    const when = String(t.when || '');
    if (!when) return true;
    const off = /^off:([a-z][a-z0-9-]*)$/.exec(when);
    return Boolean(off) && state[off[1]] === false;
  });
}
const byId = (id, entries = liveEntries()) => entries.find((e) => e.id === id) || null;

// 답 한 칸(HTML). state = 켜짐 상태(visibleTips), others = 같이 볼 다른 답(title 만)
export function answerHtml(entry, {state = {}, others = []} = {}) {
  const lines = (entry.lines || []).map((l) => `<li>${esc(botWords(l))}</li>`).join('');
  const cmds = (entry.cmds || []).length ? `<div class="hb-cmds">${entry.cmds.map(([c, d]) => `<button type="button" class="hb-cmd" data-hb-copy="${esc(c)}" title="눌러서 복사"><code>${esc(c)}</code><span>${esc(d)}</span></button>`).join('')}</div>` : '';
  const tips = visibleTips(entry, state).map((t) => `<p class="hb-tip">💡 ${esc(botWords(t.text))}${t.page ? ` <button type="button" class="hb-link" data-hb-page="${esc(t.page)}">열기 ›</button>` : ''}</p>`).join('');
  const open = entry.page ? `<button type="button" class="hb-go" data-hb-page="${esc(entry.page)}">이 화면 열기 ›</button>` : entry.tool ? `<button type="button" class="hb-go" data-hb-tool="${esc(entry.tool)}">열기 ›</button>` : '';
  const see = [...new Set([...(entry.see || []), ...others])].map((id) => byId(id)).filter((e) => e && e.id !== entry.id).slice(0, 4);
  const more = see.length ? `<div class="hb-more"><span>같이 보면 좋아요</span>${see.map((e) => `<button type="button" class="hb-chip" data-hb-id="${esc(e.id)}">${esc(e.title)}</button>`).join('')}</div>` : '';
  return `<div class="hb-answer"><b class="hb-title">${esc(entry.title)}</b><ol class="hb-lines">${lines}</ol>${cmds}${tips}${open ? `<div class="hb-actions">${open}</div>` : ''}${more}</div>`;
}

// ── 창 ──
// 화면을 가리지 않게(2026-11-14 사용자 "도우미 화면이 가려서 안보여"): 위쪽 줄을 끌어 옮기고, [–]로 작은 줄만 남게 접는다.
//  [이 화면 열기]·[열기 ›]를 누르면 저절로 접혀 그 화면이 보인다. 접힌 줄을 누르면 다시 펼쳐진다.
//  옮긴 자리는 이번에 켠 동안만 기억한다(저장하지 않음). 자리는 왼쪽·아래 거리로 둬서, 접어도 그 자리 아래쪽에 남는다.
//  2026-11-17 UI 검토 B15(예전에는 상황판 왼쪽 위에 380×560 으로 떠서 숫자 칸·질문 칸을 가렸다): 처음 자리는 화면 오른쪽 아래(채팅 칸이 열려 있으면 그 왼쪽 — help-bot.css),
//   처음에는 물어보는 칸만 있는 작은 크기(hb-compact)로 열리고, 물어보면 답이 보이게 펼쳐진다. 옮긴 자리는 그대로 이번에 켠 동안만(저장하지 않음).
let panel = null, log = null, input = null, state = {}, stateTask = null, railButton = null;
let folded = false, lastTitle = '', pos = null, drag = null, asked = false;
// 화면 크게 보기 배율(body CSS zoom): 화면 좌표(px)를 이 값으로 나눠 left·bottom 에 쓴다(control-desk.js 와 같은 방식)
const pageZoom = () => { const z = Number(document.body?.currentCSSZoom); return Number.isFinite(z) && z > 0 ? z : 1; };
function place(left, bottom) {
  const z = pageZoom(); pos = {left: Math.max(0, left) / z, bottom: Math.max(0, bottom) / z};
  panel.style.left = pos.left + 'px'; panel.style.bottom = pos.bottom + 'px'; panel.style.right = 'auto';
}
// 처음 작은 크기(물어보는 칸만) — 물어보면 풀린다
function setCompact(on) { if (panel) panel.classList.toggle('hb-compact', Boolean(on)); if (!on) requestAnimationFrame(keepInView); }
// 창 전체가 화면 안에 있게(옮긴 뒤·펼친 뒤·창 크기가 바뀐 뒤)
function keepInView() {
  if (!panel || panel.hidden || !pos) return;
  const r = panel.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
  const left = Math.min(Math.max(r.left, 0), Math.max(0, W - r.width)), top = Math.min(Math.max(r.top, 0), Math.max(0, H - r.height));
  if (left !== r.left || top !== r.top) place(left, H - (top + r.height));
}
function setFolded(on) {
  folded = Boolean(on);
  if (!panel) return;
  panel.classList.toggle('hb-folded', folded);
  const btn = panel.querySelector('[data-hb-fold]'), sub = panel.querySelector('.hb-head .muted');
  if (btn) { btn.textContent = folded ? '▢' : '–'; btn.setAttribute('aria-label', folded ? '도우미 펼치기' : '도우미 접기'); btn.title = folded ? '펼치기' : '접기 — 화면이 보이게 작게 줄여요'; }
  if (sub) sub.textContent = folded ? (lastTitle ? `${lastTitle} · 눌러서 펼치기` : '눌러서 펼치기') : '기능 쓰는 법을 알려 드려요';
  panel.querySelector('.hb-head')?.setAttribute('title', folded ? '눌러서 펼치기 · 끌어서 옮기기' : '끌어서 옮길 수 있어요');
  if (!folded) requestAnimationFrame(keepInView);
}
// 위쪽 줄 끌기: 4px 넘게 움직이면 옮기기, 그보다 적으면 누른 것(접혀 있으면 펼친다)
function onHeadDown(e) {
  if (e.button !== 0 || e.target?.closest?.('button')) return;
  const r = panel.getBoundingClientRect();
  drag = {id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, moved: false};
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
}
function onHeadMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true; panel.classList.add('hb-dragging');
  const W = window.innerWidth, H = window.innerHeight;
  const left = Math.min(Math.max(drag.left + dx, 0), Math.max(0, W - drag.w)), top = Math.min(Math.max(drag.top + dy, 0), Math.max(0, H - drag.h));
  place(left, H - (top + drag.h));
}
function onHeadUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const moved = drag.moved; drag = null; panel.classList.remove('hb-dragging');
  if (!moved && folded) { setFolded(false); setTimeout(() => input?.focus(), 0); }
}
const STATE_MODULES = ['bank', 'roulette', 'fortune'];
// 기능 켜짐 상태: 엔진 상태의 기능 목록(features) + 통장·룰렛·운세 설정의 enabled. 못 읽으면 그 칸은 모름(도움말은 그대로).
async function loadState() {
  const next = {};
  try { for (const f of window.junApp?.status?.()?.features?.features || []) if (f?.name) next[f.name] = f.enabled !== false; } catch {}
  const api = window.junApp?.api;
  if (typeof api === 'function') await Promise.all(STATE_MODULES.map(async (key) => { try { const doc = await api('modules/' + key); if (doc?.config && typeof doc.config === 'object') next[key] = doc.config.enabled !== false; } catch {} }));
  state = next; return next;
}
function ensureCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href="/bot/v/ceb52036917d/help-bot.css"]')) return;
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/v/ceb52036917d/help-bot.css'; document.head.append(link);
}
function bubble(kind, html) {
  const div = document.createElement('div'); div.className = `hb-msg hb-${kind}`; div.innerHTML = html; log.append(div);
  log.scrollTop = log.scrollHeight; return div;
}
const starterHtml = () => `<div class="hb-chips">${webStarters(HELP_STARTERS).map((s) => `<button type="button" class="hb-chip" data-hb-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
function greet() {
  bubble('bot', `<p>안녕하세요! 먼치킨 도우미예요 🐱<br>궁금한 기능 이름이나 하고 싶은 걸 적어 주세요. 예: <b>룰렛</b>, <b>봇이 안 들어와요</b>, <b>통장</b></p>${starterHtml()}<p class="hb-note">화면을 가리면 위쪽 줄을 끌어 옮기거나 <b>–</b> 로 접어 두세요. [이 화면 열기]를 누르면 저절로 접혀요.</p>`);
}
function show(entry, others = []) { lastTitle = entry.title || ''; bubble('bot', answerHtml(entry, {state, others})); }
// 물음 하나에 답한다(창이 닫혀 있거나 접혀 있으면 펼친다)
export async function ask(text) {
  const q = String(text ?? '').trim().slice(0, 200); if (!q) return;
  if (!panel || panel.hidden || folded) open({silent: true});
  asked = true; setCompact(false);
  bubble('me', `<p>${esc(q)}</p>`);
  await (stateTask || (stateTask = loadState().finally(() => { stateTask = null; })));
  const plan = helpPlan(q);
  if (plan.kind === 'answer') { show(plan.top.entry, plan.close); return; }
  if (plan.kind === 'guess') {
    bubble('bot', `<p>혹시 이걸 찾으세요?</p><div class="hb-chips">${plan.hits.map((h) => `<button type="button" class="hb-chip" data-hb-id="${esc(h.entry.id)}">${esc(h.entry.title)}</button>`).join('')}</div>`);
    return;
  }
  if (plan.kind === 'screens') {
    const screens = plan.screens;
    bubble('bot', `<p>딱 맞는 설명은 못 찾았지만, 이 화면에서 할 수 있어요.</p><div class="hb-actions">${screens.map((s) => `<button type="button" class="hb-go" ${s.page ? `data-hb-page="${esc(s.page)}"` : `data-hb-tool="${esc(s.tool)}"`}>${esc(s.name)} 열기 ›</button>`).join('')}</div>`);
    return;
  }
  const support = typeof window.studioWindow?.openSupport === 'function';
  bubble('bot', `<p>음… 그건 아직 잘 모르겠어요. 기능 이름으로 짧게 물어봐 주세요.</p>${starterHtml()}${support ? '<p class="hb-tip">그래도 모르겠으면 <button type="button" class="hb-link" data-hb-support>상담원에게 문의</button> 하면 디스코드나 카카오톡으로 사람이 답해 드려요.</p>' : ''}`);
}
export function close() { if (panel) panel.hidden = true; railButton?.setAttribute('aria-expanded', 'false'); }
export function open({silent = false} = {}) {
  if (typeof document === 'undefined' || !document.body) return null;
  ensureCss();
  if (!panel) {
    panel = document.createElement('section'); panel.className = 'hb-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '먼치킨 도우미');
    panel.innerHTML = '<header class="hb-head" title="끌어서 옮길 수 있어요"><b>💬 먼치킨 도우미</b><span class="muted">기능 쓰는 법을 알려 드려요</span><button type="button" class="hb-x hb-fold" data-hb-fold aria-label="도우미 접기" title="접기 — 화면이 보이게 작게 줄여요">–</button><button type="button" class="hb-x" data-hb-close aria-label="도우미 닫기" title="닫기">×</button></header><div class="hb-log" aria-live="polite"></div><form class="hb-form"><input type="text" maxlength="200" placeholder="예: 룰렛 확률 바꾸기" aria-label="도우미에게 물어보기" autocomplete="off"><button type="submit">물어보기</button></form>';
    document.body.append(panel);
    log = panel.querySelector('.hb-log'); input = panel.querySelector('input');
    const head = panel.querySelector('.hb-head');
    head.addEventListener('pointerdown', onHeadDown); head.addEventListener('pointermove', onHeadMove);
    head.addEventListener('pointerup', onHeadUp); head.addEventListener('pointercancel', onHeadUp);
    window.addEventListener('resize', keepInView);
    panel.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const t = input.value; input.value = ''; void ask(t); });
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    panel.addEventListener('click', (e) => {
      const t = e.target?.closest?.('[data-hb-close],[data-hb-fold],[data-hb-ask],[data-hb-id],[data-hb-page],[data-hb-tool],[data-hb-copy],[data-hb-support]'); if (!t) return;
      if (t.hasAttribute('data-hb-close')) close();
      else if (t.hasAttribute('data-hb-fold')) setFolded(!folded);
      else if (t.dataset.hbAsk) void ask(t.dataset.hbAsk);
      else if (t.dataset.hbId) { const entry = byId(t.dataset.hbId); if (entry) { asked = true; setCompact(false); bubble('me', `<p>${esc(entry.title)}</p>`); show(entry); } }
      // 화면을 열면 접어서 그 화면이 보이게(접힌 줄을 누르면 설명을 다시 본다)
      else if (t.dataset.hbPage) { setFolded(true); void window.junApp?.navigate?.(t.dataset.hbPage); }
      else if (t.dataset.hbTool) { setFolded(true); window.junApp?.tools?.show?.(t.dataset.hbTool); }
      else if (t.dataset.hbCopy) { const text = t.dataset.hbCopy; Promise.resolve(navigator.clipboard?.writeText?.(text)).then(() => window.junApp?.toast?.(`복사했어요: ${text}`)).catch(() => {}); }
      // 2026-12-12: 문의 고르기 창(디스코드 / 카카오톡 — support-choice.js)
      else if (t.hasAttribute('data-hb-support')) void chooseSupport().catch(() => {});
    });
    greet();
  }
  panel.hidden = false; railButton?.setAttribute('aria-expanded', 'true'); setFolded(false); setCompact(!asked);
  stateTask = stateTask || loadState().finally(() => { stateTask = null; });
  if (!silent) setTimeout(() => input?.focus(), 0);
  return panel;
}
export const toggle = () => {
  const active = globalThis.window?.junHelpBot?.toggle;
  if (active && active !== toggle) return active();
  return panel && !panel.hidden ? close() : open();
};
// 왼쪽 아래 줄에 [도우미] 단추(control-desk.js 가 부른다 — makeButton(svg,label,fn) 은 그 줄 단추 모양)
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1.1" fill="currentColor"/><circle cx="12" cy="10.5" r="1.1" fill="currentColor"/><circle cx="15" cy="10.5" r="1.1" fill="currentColor"/></svg>';
// before = 이 단추 바로 앞에 끼운다(도움말 단추 위 — [봇 연결] [도우미] [도움말] 차례).
export function installHelpBot(host, makeButton, before = null) {
  if (railButton || !host || typeof makeButton !== 'function') return null;
  railButton = makeButton(ICON, '물어보기', toggle);
  railButton.classList.add('hb-rail'); railButton.setAttribute('aria-expanded', 'false'); railButton.title = '물어보기 — 먼치킨 도우미에게 기능 쓰는 법을 물어봐요';
  if (before && before.parentNode === host) host.insertBefore(railButton, before); else host.prepend(railButton);
  return railButton;
}
if (typeof window !== 'undefined' && !window.junHelpBot) window.junHelpBot = Object.freeze({open, ask, close, toggle});
