// 먼치킨 엠베서더 축하 창(2026-11-28 — 작업 폴더 기획\엠베서더-20261128, 사용자 "선정되고 처음 봇 켰을 때 '엠베서더로 선정 되셨어요!
//  앞으로도 먼치킨과 많은 추억 만들기를 기대할게요' 같은 안내창이 뜨게끔"): 운영자가 엠베서더로 고른 DJ 가 봇을 켰을 때 한 번.
//  · 값: 본체 이용권 상태(account 'pass' — desktop/munchkin-pass.cjs view)의 ambassador. 켠 직후 view 는 지난 저장값일 수 있어
//    이번에 켠 뒤 서버에 새로 물은 답(view.fresh)을 기다렸다가 정한다(waitFreshPass — 몇 초 간격으로 몇 번, 안 오면 이번엔 안 띄움).
//  · 고르기(ambassadorChoice): 새 답이 엠베서더 + 이 창에서 아직 안 봄(localStorage SEEN_KEY) → 'show'.
//    새 답이 엠베서더가 아니면 본 표시를 지운다 → 운영자가 풀었다가 다시 주면 다시 한 번 뜬다. 이용권을 보지 않는 판(applies false)·로그인 안 함은 아무것도 하지 않는다.
//  · 켤 때 부르는 곳: 봇 manager.js startupAmbassador()(켤 때 차례 startup-gate 'amb' — 매니저 큰 창 다음). 봇 프로그램에만(송출 아님).
//  · 큰 창은 <dialog>(showModal) · 글은 모두 textContent 로만 · 주소는 열지 않는다 — [내 추억앨범 보기]는 답 'album' 을 돌려주면 부른 쪽이 본체로 연다.
//  · 모양: 추억앨범 베타 "뽑혔어요" 창(beta-poster.js)을 따른 먼치킨 화이트 갤러리 · 그림은 이미 있는 앉은 먼치킨(/mascot/aegyo-1.webp)만.
//    방송 관리 창이라 계속 움직이는 효과는 없다(뜰 때 한 번만 · 움직임 줄이기면 그것도 없음). 소리 없음.

export const SEEN_KEY = 'jun.ambassador.seen';
// 새 답을 기다리는 횟수·간격: 본체가 켤 때 서버에 묻는 동안(view.checking) 최대 약 24초(본체 묻기 10초 + 한 번 더). 묻는 중이 아니면 더 기다리지 않는다.
export const FRESH_TRIES = 8, FRESH_GAP_MS = 3000;
// 창 글(사용자 글 그대로 살림)
export const AMB_TEXT = Object.freeze({
  ribbon: '먼치킨 엠베서더',
  eyebrow: '먼치킨',
  title: '🎖️ 엠베서더로 선정되셨어요!',
  sub: '앞으로도 먼치킨과 많은 추억 만들기를 기대할게요.',
  free: '엠베서더인 동안 먼치킨·추억앨범·송출을 모두 쓸 수 있어요.',
  ok: '고마워요',
  album: '내 추억앨범 보기'
});

const read = (storage, key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };

// 이번에 켠 뒤 서버에 새로 물은 이용권 답을 기다린다. ask() → 본체 view(또는 null).
//  → 새 답 view · 이용권을 보지 않는 판/로그인 안 함이면 그 view 그대로(고르기가 null 로 끝낸다) · 본체가 묻는 중이 아닌데 새 답이 없거나(서버에 못 닿음) 횟수가 다 되면 null
export async function waitFreshPass(ask, {tries = FRESH_TRIES, gapMs = FRESH_GAP_MS, wait = (ms) => new Promise((r) => setTimeout(r, ms))} = {}) {
  for (let i = 0; i < tries; i++) {
    let v = null;
    try { v = await ask(); } catch { v = null; }
    if (!v || typeof v !== 'object') return null;
    if (v.applies !== true || v.loggedIn !== true) return v;
    if (v.fresh === true && v.checking !== true) return v;
    if (v.checking !== true) return null;
    if (i < tries - 1) await wait(gapMs);
  }
  return null;
}

// 본 표시의 값 = 본 회원 번호(view.member — 검토-봇 Minor 2: 같은 PC 에서 보통 계정으로 켜도 엠베서더의 표시를 지우지 않게). 회원 번호를 모르면 '1'.
const seenWho = (view) => (typeof view?.member === 'string' && view.member ? view.member : '1');
// 띄울까: 'show' | null. 새 답(fresh)일 때만 정한다. 새 답이 엠베서더가 아니면 그 회원의 본 표시(SEEN_KEY)만 지운다.
export function ambassadorChoice(view, {storage = globalThis.localStorage} = {}) {
  if (view?.applies !== true || view.fresh !== true) return null;
  const who = seenWho(view);
  if (view.ambassador !== true) { if (read(storage, SEEN_KEY) === who) { try { storage?.removeItem(SEEN_KEY); } catch {} } return null; }
  return read(storage, SEEN_KEY) === who ? null : 'show';
}
// 띄웠다고 적는다(그 회원이 다시 엠베서더가 아니게 될 때까지 다시 안 띄움). view 를 주면 그 답의 회원 번호로. 저장하지 못하면 false(던지지 않는다)
export function markAmbassadorSeen({storage = globalThis.localStorage, view = null} = {}) {
  try { storage?.setItem(SEEN_KEY, seenWho(view)); return Boolean(storage); } catch { return false; }
}

const CSS_ID = 'ambassador-poster-css';
// 베타 "뽑혔어요" 창(beta-poster.js)과 같은 틀: 공통 대화 상자 모양이 덮지 않게 html body dialog.amb-back 으로 무겁게 ·
//  단추 둥글기는 프로그램 공통 단추 규칙(border-radius:9px !important)을 이기게 !important · 화면이 낮으면(1366×768) 그림 칸을 줄인다.
//  금빛 글은 대비 4.5:1 이 되게 진하게(#8a5a00 on #fff).
const CSS = `
html body dialog.amb-back[open]{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:16px;border:0;border-radius:0;background:transparent;box-shadow:none;
 display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;overflow:hidden;color:#1d1d1f;font-family:inherit;letter-spacing:-.02em;animation:amb-fade .25s ease}
html body dialog.amb-back::backdrop{background:rgba(18,18,24,.55);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
dialog.amb-back .amb-card{position:relative;box-sizing:border-box;width:min(560px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;border-radius:24px;background:#fff;box-shadow:0 30px 90px rgba(0,0,0,.35);animation:amb-pop .35s cubic-bezier(.2,.7,.2,1)}
dialog.amb-back .amb-art{position:relative;height:220px;background:radial-gradient(circle at 50% 78%,#fff 0 22%,transparent 46%),linear-gradient(135deg,#fff6dc 0%,#fff1f4 55%,#f3f0ff 100%);overflow:hidden;border-radius:24px 24px 0 0}
dialog.amb-back .amb-cat{position:absolute;left:50%;bottom:-6px;width:208px;height:auto;max-width:none;transform:translateX(-50%)}
dialog.amb-back .amb-ribbon{position:absolute;left:22px;top:20px;padding:7px 14px;border-radius:999px;background:#1d1d1f;color:#fff;font-size:13px;font-weight:800;letter-spacing:.02em}
dialog.amb-back .amb-star{position:absolute;color:#e0a40c;font-size:22px;line-height:1}
dialog.amb-back .amb-star.s1{left:28%;top:34%}dialog.amb-back .amb-star.s2{right:26%;top:24%;font-size:28px}dialog.amb-back .amb-star.s3{right:18%;top:58%;font-size:16px}dialog.amb-back .amb-star.s4{left:20%;top:66%;font-size:15px}
dialog.amb-back .amb-x{position:absolute;right:12px;top:12px;z-index:2;display:grid;place-items:center;width:38px;height:38px;min-height:0;padding:0;border-radius:50%!important;border:0;background:rgba(255,255,255,.92);color:#1d1d1f;font:inherit;font-size:18px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}
dialog.amb-back .amb-x:hover{background:#fff}
dialog.amb-back .amb-body{padding:22px 34px 26px;text-align:center}
dialog.amb-back .amb-eyebrow{margin:0;font-size:13px;font-weight:800;color:#8a5a00;letter-spacing:.08em}
dialog.amb-back .amb-card h2{margin:8px 0 0;font-size:34px;line-height:1.2;font-weight:900;letter-spacing:-.05em;color:#1d1d1f;text-wrap:balance}
dialog.amb-back .amb-sub{margin:12px 0 0;font-size:17px;color:#3a3a3c;line-height:1.55;text-wrap:pretty}
dialog.amb-back .amb-free{margin:16px auto 0;max-width:440px;padding:10px 14px;border-radius:12px;background:#fff8e6;border:1px solid #f3dfa6;font-size:14.5px;font-weight:700;line-height:1.5;color:#5c3d00}
dialog.amb-back .amb-actions{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:18px}
dialog.amb-back .amb-ok{min-height:50px;min-width:240px;padding:0 28px;border:0;border-radius:14px!important;background:#1d1d1f;color:#fff;font:inherit;font-size:16px;font-weight:800;letter-spacing:-.02em;cursor:pointer}
dialog.amb-back .amb-ok:hover{background:#3a3a3c}
dialog.amb-back .amb-link{min-height:36px;padding:0 10px;border:0;border-radius:8px!important;background:transparent;color:#0066cc;font:inherit;font-size:14px;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer;box-shadow:none}
dialog.amb-back .amb-link:hover{background:#f5f5f7}
dialog.amb-back .amb-card button:focus-visible{outline:3px solid #0071e3;outline-offset:3px}
@media (max-height:760px){
 dialog.amb-back .amb-art{height:168px}
 dialog.amb-back .amb-cat{width:164px}
 dialog.amb-back .amb-ribbon{top:16px}
 dialog.amb-back .amb-body{padding:16px 30px 20px}
 dialog.amb-back .amb-card h2{font-size:30px}
 dialog.amb-back .amb-free,dialog.amb-back .amb-actions{margin-top:12px}
}
@media (max-width:520px){
 dialog.amb-back .amb-body{padding-left:20px;padding-right:20px}
 dialog.amb-back .amb-card h2{font-size:27px}
 dialog.amb-back .amb-ok{min-width:0;width:100%}
}
@keyframes amb-fade{from{opacity:0}}@keyframes amb-pop{from{opacity:0;transform:translateY(18px) scale(.98)}}
@media (prefers-reduced-motion:reduce){html body dialog.amb-back[open],dialog.amb-back .amb-card{animation:none}}`;
function ensureCss(doc) {
  if (doc.getElementById?.(CSS_ID)) return;
  const s = doc.createElement('style'); s.id = CSS_ID; s.textContent = CSS;
  (doc.head || doc.body).append(s);
}
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (doc, cls, text) => { const b = el(doc, 'button', cls, text); b.type = 'button'; return b; };

// 큰 창을 띄운다 → Promise<'album'|'close'>. ✕·[고마워요]·Esc 는 'close'. album: false 면 [내 추억앨범 보기]를 빼고 띄운다.
//  onAlbum: [내 추억앨범 보기]를 누른 때 부를 것(없어도 됨 — 답으로도 안다)
export function showAmbassadorPoster({doc = globalThis.document, album = true, onAlbum = null} = {}) {
  if (!doc?.createElement || !doc.body) return Promise.resolve('close');
  ensureCss(doc);
  const dlg = el(doc, 'dialog', 'amb-back');
  dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
  dlg.setAttribute('aria-labelledby', 'amb-title'); dlg.setAttribute('aria-describedby', 'amb-sub');
  const card = el(doc, 'section', 'amb-card');
  const art = el(doc, 'div', 'amb-art'); art.setAttribute('aria-hidden', 'true');
  const cat = el(doc, 'img', 'amb-cat'); cat.src = '/bot/mascot/aegyo-1.webp'; cat.alt = ''; cat.width = 360; cat.height = 360; cat.decoding = 'async';
  art.append(el(doc, 'span', 'amb-ribbon', AMB_TEXT.ribbon), el(doc, 'span', 'amb-star s1', '✦'), el(doc, 'span', 'amb-star s2', '✦'),
    el(doc, 'span', 'amb-star s3', '✧'), el(doc, 'span', 'amb-star s4', '✦'), cat);
  const x = button(doc, 'amb-x', '✕'); x.setAttribute('aria-label', '닫기'); x.title = '닫기';
  const body = el(doc, 'div', 'amb-body');
  const title = el(doc, 'h2', null, AMB_TEXT.title); title.id = 'amb-title';
  const sub = el(doc, 'p', 'amb-sub', AMB_TEXT.sub); sub.id = 'amb-sub';
  const ok = button(doc, 'amb-ok', AMB_TEXT.ok);
  const actions = el(doc, 'div', 'amb-actions'); actions.append(ok);
  const open = album === false ? null : button(doc, 'amb-link', AMB_TEXT.album);
  if (open) actions.append(open);
  body.append(el(doc, 'p', 'amb-eyebrow', AMB_TEXT.eyebrow), title, sub, el(doc, 'p', 'amb-free', AMB_TEXT.free), actions);
  card.append(art, x, body); dlg.append(card);
  ok.autofocus = true;

  return new Promise((resolve) => {
    let done = false;
    const finish = (result) => {
      if (done) return; done = true;
      try { if (dlg.open) dlg.close(); } catch {}
      dlg.remove();
      if (result === 'album' && typeof onAlbum === 'function') { try { void Promise.resolve(onAlbum()).catch(() => {}); } catch {} }
      resolve(result);
    };
    x.addEventListener('click', () => finish('close'));
    ok.addEventListener('click', () => finish('close'));
    open?.addEventListener('click', () => finish('album'));
    // Esc: 브라우저의 취소(cancel)도 · 키도 우리가 닫는다(답을 'close' 로 · 두 번 닫히지 않게)
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish('close'); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); finish('close'); } });
    dlg.addEventListener('close', () => finish('close'));
    doc.body.append(dlg);
    try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
    try { ok.focus(); } catch {}
  });
}
