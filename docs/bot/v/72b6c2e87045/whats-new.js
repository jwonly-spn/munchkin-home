// 업데이트 소식(2026-10-22 — 사용자 "앞으로 업데이트 하면 봇 프로그램 켰을 때 업데이트 후 한번만, 업데이트 한 내용을 사진과 함께 설명해줘 사람들이 알 수 있게"):
//  봇 프로그램을 켰을 때, 이 PC 에서 아직 보지 않은 판의 소식(whats-new-data.js NEWS)을 한 번 창으로 보여 준다. 사진 한 장 + 짧은 글이 한 쪽, 이전·다음으로 넘긴다.
//  본 판은 이 PC(localStorage SEEN_KEY)에 적어 두고 다시 보이지 않는다. 처음 써 보는 PC(본 판 기록 없음)는 지금 판의 소식만.
//  사진은 public/whats-new/<판>/<이름>.(webp|jpg|png) — public-files.mjs 가 그 모양만 내보낸다. 사진에는 지어낸 이름만(실제 DJ·청취자 이름 금지).
//  화면 글은 텍스트로만 넣는다(escape) — 소식 글에 HTML 을 쓰지 않는다.
import {NEWS} from './whats-new-data.js';
export const SEEN_KEY = 'jun.whatsNew.seen';
const parts = (v) => String(v || '').split('.').map((x) => Number(x) || 0);
// a 가 b 보다 새 판인가(세 숫자)
export function newer(a, b) { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
// 보여 줄 소식(새 판 먼저 — NEWS 는 새 판이 위): 지금 판보다 새것은 빼고, 본 판보다 새것만. 본 판을 모르면 지금 판 것만.
//  only: 그 판(flavor — personal 등)에서만 보여 줄 소식(2026-11-03 개인용 추억앨범 — 다른 DJ 먼치킨에는 보이지 않게). flavor 를 모르면 only 소식은 뺀다.
export function pendingNews(news, version, seen, flavor = null) {
  if (!version || !Array.isArray(news)) return [];
  const upto = news.filter((n) => n && !newer(n.version, version) && Array.isArray(n.items) && n.items.length && (!n.only || n.only === flavor));
  if (!seen) return upto.filter((n) => n.version === version);
  return upto.filter((n) => newer(n.version, seen)).slice(0, 3);
}
// 쪽 목록: [{version, title, date, item}] — 판마다 항목을 차례로
// 새 소식 카드(2026-12-12 대격변 묶음 4 — 기획서 "바뀐 것 세 줄과 짧은 움직이는 그림"): 판에 summary(세 줄)가 있으면 그 판 맨 앞에 "한눈에" 쪽을 하나 더한다.
//  motion = 짧게 움직이는 그림(public/whats-new/<판>/ 의 움직이는 webp, 3~6초 · 600KB 안) · still = 멈춘 그림(움직임 줄이기·창이 가려졌을 때). 둘 다 없어도 세 줄만 보인다.
export const summaryOf = (n) => (Array.isArray(n?.summary) ? n.summary.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 3) : []);
export const pagesOf = (list) => list.flatMap((n) => {
  const sum = summaryOf(n), first = sum.length ? [{version: n.version, title: n.title, date: n.date, item: {title: '이번 판 한눈에', summary: sum, motion: n.motion || '', still: n.still || '', alt: n.motionAlt || ''}}] : [];
  return [...first, ...n.items.map((item) => ({version: n.version, title: n.title, date: n.date, item}))];
});
// 움직임을 줄였나(⋯ 움직임·소리 — html[data-motion=reduce] · 윈도우 설정)
const reduced = (doc) => { try { return doc?.documentElement?.dataset?.motion === 'reduce' || Boolean(doc?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches); } catch { return false; } };
const read = (storage) => { try { return storage?.getItem(SEEN_KEY) || null; } catch { return null; } };
const write = (storage, v) => { try { storage?.setItem(SEEN_KEY, v); } catch { /* 저장 못 해도 창은 닫힌다 */ } };

let css = false;
function ensureCss(doc) {
  if (css) return; css = true;
  const s = doc.createElement('style'); s.id = 'whats-new-css';
  // 색은 화면 변수(--surface·--ink·--muted·--line·--soft·--accent — control-desk.css)를 따른다 → ⋯ 메뉴의 어두운 화면에서도 같이 어두워진다(2026-11-07: 예전에는 창 바탕이 늘 흰색이었다).
  s.textContent = `.wn-back{position:fixed;inset:0;background:rgba(10,8,20,.55);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}
.wn{background:var(--surface,#fff);color:var(--ink,#1d1a26);border:1px solid var(--line,#d8d3e4);border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.35);width:min(620px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;overflow:hidden}
.wn-head{position:relative;padding:16px 52px 6px 20px}.wn-head small{color:var(--muted,#6b6578);font-size:12.5px}.wn-head h2{margin:2px 0 0;font-size:19px;line-height:1.35}
.wn-x{position:absolute;top:12px;right:12px;width:32px;height:32px;min-height:0!important;padding:0;border:0;border-radius:50%;background:transparent;color:var(--muted,#6b6578);font-size:16px;cursor:pointer}.wn-x:hover{background:var(--soft,#f2eff8);color:var(--ink,#1d1a26)}
.wn-body{padding:8px 20px 4px;overflow:auto}.wn-body h3{margin:6px 0 8px;font-size:16px}.wn-body p{margin:0 0 6px;line-height:1.6;white-space:pre-line;font-size:14px;color:var(--ink,#1d1a26)}
.wn-sum{margin:2px 0 8px;padding:0;list-style:none;counter-reset:wn;display:grid;gap:8px}.wn-sum li{counter-increment:wn;display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5}.wn-sum li::before{content:counter(wn);flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:var(--soft,#f2eff8);color:var(--ink,#1d1a26)}
.wn-img{display:block;width:100%;max-height:52vh;object-fit:contain;border-radius:10px;background:var(--soft,#f2eff8);margin:4px 0 10px}
.wn-foot{display:flex;align-items:center;gap:8px;padding:12px 20px 16px;border-top:1px solid var(--line,#d8d3e4)}.wn-dots{flex:1;display:flex;gap:6px}.wn-dots i{width:8px;height:8px;border-radius:50%;background:var(--line,#d8d3e4)}.wn-dots i.on{background:var(--accent,#7c5cff)}
.wn-foot button{font:inherit;padding:8px 16px;border-radius:10px;border:1px solid var(--line,#d8d3e4);background:transparent;color:inherit;cursor:pointer}.wn-foot button.primary{background:var(--accent,#7c5cff);border-color:var(--accent,#7c5cff);color:var(--on-accent,var(--design-on-accent,#fff))}
.wn-foot button.wn-older{border-color:transparent;color:var(--accent,#0066cc);padding:8px 8px;text-decoration:underline;text-underline-offset:3px}`;
  doc.head.append(s);
}
// 소식 창을 띄운다(볼 것이 없으면 아무것도 하지 않는다). → 띄웠는가. 닫으면(확인·✕·Esc·바깥) 지금 판을 본 것으로 적는다.
//  newUser(2026-11-14 처음 켜기 쉽게): 처음 설치한 PC(기록이 아직 없다)면, 이 PC 에서 본 판 기록이 없을 때 띄우지 않고 지금 판을 본 것으로만 적는다
//   (처음 쓰는 DJ 에게 "이번 판에서 바뀐 점"은 필요 없다 — 그 자리에 [스푼 연결하기]가 먼저 보이게). 다음 업데이트부터는 예전처럼 보인다.
// 지금 띄울 소식이 있나(띄우지 않고 묻기만 — 켤 때 문지기(startup-gate.js)가 방송 중이면 미루려고 먼저 묻는다). 처음 설치한 PC(newUser)는 여기서 본 판만 적는다.
export function hasWhatsNew({version, flavor = null, news = NEWS, storage = globalThis.localStorage, newUser = false} = {}) {
  if (newUser === true && version && !read(storage)) { write(storage, version); return false; }
  return pendingNews(news, version, read(storage), flavor).length > 0;
}
// 2026-11-17 UI 검토 B5: 처음에는 이번 판 소식만(예전에는 지난 판까지 이어 7쪽). 지난 판 소식은 맨 아래 [지난 소식 보기]를 누르면 뒤에 이어 붙는다.
export function showWhatsNew({version, flavor = null, news = NEWS, storage = globalThis.localStorage, doc = globalThis.document, newUser = false} = {}) {
  if (newUser === true && version && !read(storage)) { write(storage, version); return false; }
  const list = pendingNews(news, version, read(storage), flavor);
  if (!list.length || !doc?.body) return false;
  const pages = pagesOf(list.slice(0, 1)), older = list.slice(1);
  ensureCss(doc);
  let at = 0;
  const back = doc.createElement('div'); back.className = 'wn-back';
  const box = doc.createElement('div'); box.className = 'wn'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'wn-title');
  back.append(box);
  const close = () => { write(storage, version); back.remove(); doc.removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'ArrowRight' && at < pages.length - 1) { at++; paint(); } else if (e.key === 'ArrowLeft' && at > 0) { at--; paint(); } };
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  function paint() {
    const p = pages[at];
    const head = el('div', 'wn-head');
    const x = el('button', 'wn-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', '닫기'); x.title = '닫기'; x.onclick = () => close();
    head.append(el('small', '', `먼치킨 ${p.version} 업데이트 소식${p.date ? ' · ' + p.date : ''}`), Object.assign(el('h2', '', p.title || '이렇게 바뀌었어요'), {id: 'wn-title'}), x);
    const body = el('div', 'wn-body');
    body.append(el('h3', '', p.item.title || ''));
    if (Array.isArray(p.item.summary)) {
      const pic = p.item.motion || p.item.still;
      if (pic) {
        const img = el('img', 'wn-img wn-motion'); img.alt = p.item.alt || '이번 판에서 바뀐 모습';
        const base = '/whats-new/' + p.version + '/';
        const pick = () => { const still = p.item.still ? base + p.item.still : ''; const want = p.item.motion && !reduced(doc) && doc.visibilityState !== 'hidden' ? base + p.item.motion : still || base + p.item.motion; if (img.getAttribute('src') !== want) img.src = want; };
        pick(); img.onerror = () => img.remove(); body.append(img);
        // 창이 가려지면 멈춘 그림으로(GPU 덜 쓰게) · 돌아오면 다시 움직이게
        const onVis = () => { if (!img.isConnected) { doc.removeEventListener('visibilitychange', onVis); return; } pick(); };
        doc.addEventListener('visibilitychange', onVis);
      }
      const ol = el('ol', 'wn-sum'); for (const t of p.item.summary) ol.append(el('li', '', t)); body.append(ol);
    }
    if (p.item.image) { const img = el('img', 'wn-img'); img.alt = p.item.alt || p.item.title || ''; img.src = '/whats-new/' + p.version + '/' + p.item.image; img.onerror = () => img.remove(); body.append(img); }
    if (p.item.text || !Array.isArray(p.item.summary)) body.append(el('p', '', p.item.text || ''));
    const foot = el('div', 'wn-foot'), dots = el('div', 'wn-dots');
    for (let i = 0; i < pages.length; i++) { const d = el('i', i === at ? 'on' : ''); dots.append(d); }
    const prev = el('button', '', '이전'); prev.type = 'button'; prev.hidden = at === 0; prev.onclick = () => { at--; paint(); };
    const last = at === pages.length - 1, next = el('button', 'primary', last ? '확인' : `다음 (${at + 1}/${pages.length})`); next.type = 'button';
    next.onclick = () => { if (last) close(); else { at++; paint(); } };
    // 지난 판 소식(이 PC 에서 아직 안 본 예전 판) — 누르면 뒤에 이어 붙이고 그 첫 쪽으로 간다
    if (older.length) {
      const more = el('button', 'wn-older', `지난 소식 보기 (${older.map((n) => n.version).join(' · ')})`); more.type = 'button';
      more.onclick = () => { const from = pages.length; pages.push(...pagesOf(older.splice(0))); at = from; paint(); };
      foot.append(dots, more, prev, next);
    } else foot.append(dots, prev, next);
    box.replaceChildren(head, body, foot);
    next.focus?.();
  }
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  doc.addEventListener('keydown', key, true);
  paint();
  doc.body.append(back);
  return true;
}
