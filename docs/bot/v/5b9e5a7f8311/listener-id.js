// 청취자 번호(jl 번호) 보이기·복사(2026-10-25 사용자 "어디는 jl 로 나오고 어디는 고유닉으로 나와 보기 힘들어 — 모든 걸 jl 로 통일하고, jl 을 복사할 수 있는 기능도").
// 봇 프로그램은 스푼 API 로 청취자를 jl 번호(jl-3)로 안다. 기록 잇기로 이어진 사람의 기록(통장·애청지수·키우기 …)은 예전 고유닉으로 쌓여 있어서
// 화면에서는 그 사람의 jl 번호로 바꿔 보여 준다(번호표: GET /api/bot/open-links/tags 의 map = 예전 고유닉 → jl 번호, 30초마다 새로).
// 아직 잇지 않은 예전 기록(jl 번호가 없는 줄)은 "예전 기록 @고유닉"으로 보인다.
//   lidHtml(tag, {jl, escape}) → 눌러서 복사하는 작은 칩(HTML 글) · lidNode(doc, tag, {jl}) → 같은 칩(요소)
//   jlOf(tag, hint) → 'jl-3' 또는 '' · showId(tag, hint) → 'jl-3' 또는 '예전 기록 @abc'(글자만) · recordTagOf(text) → 적은 jl 번호를 기록 열쇠로(찾기·등록 칸)
// 칩을 누르거나 Enter·Space 를 누르면 jl 번호(없으면 예전 고유닉)를 복사하고 작은 알림을 띄운다. 칩이 다른 단추 안에 있어도 그 단추는 눌리지 않는다.
const JL = /^jl-\d+$/;
const norm = (t) => String(t ?? '').trim().replace(/^@+/, '').toLowerCase();
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const MAP_TTL_MS = 30000;
let map = new Map(), back = new Map(), loadedAt = 0, asking = null;

export const isJl = (t) => JL.test(norm(t));
// 번호표 넣기(시험·다른 화면이 이미 받아 둔 것): {예전고유닉: 'jl-3'}
export function setIdMap(obj) {
  const next = new Map(), rev = new Map();
  for (const [k, v] of Object.entries(obj && typeof obj === 'object' ? obj : {})) { const a = norm(k), b = norm(v); if (a && JL.test(b)) { next.set(a, b); rev.set(b, a); } }
  const changed = next.size !== map.size || [...next].some(([k, v]) => map.get(k) !== v);
  map = next; back = rev; loadedAt = Date.now();
  if (changed) repaint();
  return changed;
}
// 번호표 받기(30초 안에 받은 것이면 그대로). 봇이 없는 판(송출)·실패는 조용히 빈 번호표.
export function loadIdMap({force = false} = {}) {
  if (!force && loadedAt && Date.now() - loadedAt < MAP_TTL_MS) return Promise.resolve(map);
  if (asking) return asking;
  if (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return Promise.resolve(map);
  asking = fetch('/api/bot/open-links/tags', {cache: 'no-store'}).then((r) => (r.ok ? r.json() : null)).then((d) => { setIdMap(d?.map || {}); return map; })
    .catch(() => { loadedAt = Date.now(); return map; }).finally(() => { asking = null; });
  return asking;
}
// 이 청취자의 jl 번호. hint: 화면이 이미 아는 지금 번호(actualTag 등 — jl 이면 그대로 쓴다)
export function jlOf(tag, hint = '') {
  const h = norm(hint); if (JL.test(h)) return h;
  const t = norm(tag); if (JL.test(t)) return t;
  return map.get(t) || '';
}
export function showId(tag, hint = '') { const jl = jlOf(tag, hint); if (jl) return jl; const t = norm(tag); return t ? '예전 기록 @' + t : ''; }
// 찾기·등록 칸에 적은 글: 이어진 사람의 jl 번호면 그 사람의 기록 열쇠(예전 고유닉)로, 아니면 적은 그대로(@만 뗀다)
export function recordTagOf(text) { const t = norm(text); return back.get(t) || String(text ?? '').trim().replace(/^@+/, ''); }

const TITLE = '눌러서 jl 번호 복사', OLD_TITLE = '아직 jl 번호와 이어지지 않은 예전 기록이에요 — 눌러서 예전 고유닉 복사';
function parts(tag, hint) { const jl = jlOf(tag, hint), t = norm(tag); return {jl, t, text: jl || (t ? '예전 기록 @' + t : ''), old: !jl}; }
export function lidHtml(tag, {jl: hint = '', escape = esc} = {}) {
  ensureStyle(); void loadIdMap();
  const p = parts(tag, hint); if (!p.text) return '';
  return `<span class="lid${p.old ? ' old' : ''}" data-lid="${escape(p.t)}"${hint && JL.test(norm(hint)) ? ` data-lid-jl="${escape(norm(hint))}"` : ''} role="button" tabindex="0" title="${p.old ? OLD_TITLE : TITLE}">${escape(p.text)}</span>`;
}
export function lidNode(doc, tag, {jl: hint = ''} = {}) {
  ensureStyle(); void loadIdMap();
  const p = parts(tag, hint), el = doc.createElement('span'); if (!p.text) return el;
  el.className = 'lid' + (p.old ? ' old' : ''); el.dataset.lid = p.t; if (hint && JL.test(norm(hint))) el.dataset.lidJl = norm(hint);
  el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = p.old ? OLD_TITLE : TITLE; el.textContent = p.text;
  return el;
}
// 번호표가 바뀌면 화면에 이미 그린 칩 글자를 고친다
function repaint() {
  if (typeof document === 'undefined') return;
  for (const el of document.querySelectorAll('[data-lid]')) {
    const p = parts(el.dataset.lid, el.dataset.lidJl || ''); if (!p.text) continue;
    if (el.textContent !== p.text) el.textContent = p.text;
    el.classList.toggle('old', p.old); el.title = p.old ? OLD_TITLE : TITLE;
  }
}

async function copyText(text) {
  try { if (navigator?.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; } } catch {}
  try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch { return false; }
}
let toastEl = null, toastTimer = 0;
function toastNear(target, text) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'lid-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.append(toastEl); }
  // 열린 창(dialog) 안에서는 그 창 위에 보이게 창 안에 붙인다
  const host = target.closest('dialog[open]') || document.body; if (toastEl.parentNode !== host) host.append(toastEl);
  toastEl.textContent = text; toastEl.hidden = false;
  // 화면 크게 보기(body zoom)면 화면 좌표를 배율로 나눠야 칩 바로 위에 뜬다(2026-11-06 — 130% 에서 30% 떨어진 자리에 떴다)
  const zz = Number(toastEl.currentCSSZoom), z = Number.isFinite(zz) && zz > 0 ? zz : 1;
  const b = target.getBoundingClientRect(), r = {left: b.left / z, top: b.top / z, width: b.width / z, bottom: b.bottom / z}, vw = window.innerWidth / z, w = Math.min(260, vw - 16);
  toastEl.style.left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  toastEl.style.top = (r.top > 44 ? r.top - 38 : r.bottom + 8) + 'px'; toastEl.style.width = w + 'px';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { if (toastEl) toastEl.hidden = true; }, 1500);
}
async function copyFrom(el) {
  const p = parts(el.dataset.lid, el.dataset.lidJl || ''), value = p.jl || p.t; if (!value) return;
  const ok = await copyText(value);
  toastNear(el, ok ? (p.jl ? `${value} 복사했어요` : `예전 고유닉 ${value} 복사했어요`) : `복사하지 못했어요 — ${value}`);
}
function install() {
  const root = typeof document === 'undefined' ? null : document.documentElement;
  if (!root?.dataset || root.dataset.lidReady || typeof document.addEventListener !== 'function') return;
  root.dataset.lidReady = '1';
  // 칩이 이름 단추·줄 단추 안에 있어도 그 단추가 눌리지 않게 먼저(캡처 단계에서) 받는다
  document.addEventListener('click', (e) => { const el = e.target?.closest?.('[data-lid]'); if (!el) return; e.preventDefault(); e.stopPropagation(); void copyFrom(el); }, true);
  document.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const el = e.target?.closest?.('[data-lid]'); if (!el || el !== e.target) return; e.preventDefault(); e.stopPropagation(); void copyFrom(el); }, true);
}
const CSS = `
.lid{display:inline-flex;align-items:center;gap:4px;max-width:100%;font-family:inherit;font-size:12px;font-weight:600;line-height:1.6;font-variant-numeric:tabular-nums;color:var(--muted,#667);background:var(--soft,#f1f2f6);border:1px solid var(--line,#dfe2ea);border-radius:999px;padding:0 8px;margin-left:6px;cursor:copy;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;user-select:none}
.lid:first-child{margin-left:0}
.lid::after{content:"";flex:none;width:6px;height:6px;margin:1px 1px 0 1px;border:1.3px solid currentColor;border-radius:1.5px;opacity:.6;box-shadow:2px -2px 0 -1.3px var(--soft,#f1f2f6),2px -2px 0 0 currentColor}
.lid:hover{color:var(--ink,#223);border-color:var(--accent,#6b5cff)}
.lid:focus-visible{outline:2px solid var(--accent,#6b5cff);outline-offset:1px}
.lid.old{font-weight:500;border-style:dashed}
.lid-toast{position:fixed;z-index:2147483000;box-sizing:border-box;text-align:center;font-family:inherit;font-size:13px;font-weight:600;line-height:1.4;color:#fff;background:#232136e6;border-radius:8px;padding:7px 10px;pointer-events:none;box-shadow:0 4px 14px #0003}
.lid-toast[hidden]{display:none}
`;
function ensureStyle() {
  install();
  if (typeof document === 'undefined' || document.getElementById('lid-style')) return;
  const s = document.createElement('style'); s.id = 'lid-style'; s.textContent = CSS; document.head.append(s);
}
if (typeof document !== 'undefined') { install(); void loadIdMap(); }
