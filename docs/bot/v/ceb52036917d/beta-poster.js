// 추억앨범 베타테스터 모집 큰 창(2026-11-25 — 작업 폴더 기획\베타테스터-20261125, 시안 poster.html): 봇·송출을 켤 때 한국 날짜로 하루에 한 번.
//  · 본체가 이용권 적용 판(배포용)에서만 모집 상태를 알려 준다(account 'beta' → bakje-beta status). 개인용·심사용·서버에 못 닿음은 안 띄운다.
//  · 띄우는 때(betaChoice): 모집 중(open)·남은 자리 있음·12월 31일 전·추억앨범이 없고 신청도 안 한 DJ(로그인 안 했어도) → 'recruit'(그날 처음 한 번).
//    뽑혔으면(mine.state 'picked') 모집이 닫혔어도 "뽑혔어요" 창 한 번만 → 'picked'. "다시 보지 않기"는 없다(10명이 다 뽑히면 저절로 안 뜬다).
//  · 하루 기록은 이 창의 localStorage(DAY_KEY = 띄운 한국 날짜 — pass-ui.js "하루에 한 번 닫기" 띠와 같은 방식). 봇·송출은 서로 다른 주소라 따로 센다.
//  · 큰 창은 <dialog>(showModal) — 송출에서는 dialog[open] 이어야 시청 화면(본체가 위에 그리는 진짜 스푼 화면)이 내려간다(studio-layout.js).
//    글은 모두 textContent 로만. 주소는 열지 않는다 — [이 PC에서 신청]·[주소 정하기]·[내 앨범 열기]는 답('apply'|'album')을 돌려주면 부른 쪽이 본체로 연다.
//  · 켤 때 부르는 곳: 봇 manager.js startupBeta()(켤 때 차례 startup-gate 'beta') · 송출 beta-poster-studio.js.
//  · 2026-11-26 신청 쉽게(안 A — 작업 폴더 기획\베타테스터-20261125\쉽게\약속-v2.md, 시안 후-A-1): 모집 창은 3단계 안내 한 줄 + "휴대폰으로 신청해요" QR(먼치킨.com/beta —
//    beta-qr.js 의 미리 만든 칸 표를 이 PC 안에서 SVG 로) + [이 PC에서 신청](예전 [신청하기]와 같은 일 → 'apply') + [닫기].
//    뽑혔는데 아직 주소를 안 정했으면(서버 v2 mine.needAddress) "주소를 정하면 내 앨범이 바로 만들어져요" + [주소 정하기](→ 'apply' — 먼치킨.com 베타 화면을 로그인된 채로).
//    needAddress 가 없으면(v1 서버 — 뽑으면 앨범까지 만든다) 예전처럼 [내 앨범 열기].
//    주소 정하기 창(kind 'address')은 모집 창처럼 한국 날짜로 하루 한 번(ADDRESS_KEY), 주소를 정하면 "내 앨범 열기" 창 한 번(PICKED_KEY) — 컨트롤러 판정 11/26.
import {BETA_QR, qrSvgElement} from './beta-qr.js';

export const BETA_END = Date.parse('2026-12-31T23:59:59+09:00');
export const DAY_KEY = 'jun.betaPoster.day';
export const PICKED_KEY = 'jun.betaPoster.picked';
// 뽑힘 + 주소 아직(needAddress) 창을 띄운 한국 날짜 — 모집 창(DAY_KEY)과 따로 센다(같은 날 모집 창을 봤어도 뽑힌 소식은 뜨게)
export const ADDRESS_KEY = 'jun.betaPoster.address';
const DEFAULT_SEATS = 10;

// 한국 날짜(YYYY-MM-DD). ms 는 숫자 또는 날짜 글
export function kstDay(ms) {
  const t = typeof ms === 'string' ? Date.parse(ms) : Number(ms);
  return Number.isFinite(t) ? new Date(t + 9 * 3600000).toISOString().slice(0, 10) : '';
}
const read = (storage, key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
const positive = (v, fallback) => Number.isSafeInteger(v) && v > 0 ? v : fallback;

// 지금 띄울 창: 'recruit'(모집) · 'address'(뽑혔어요 + 주소 정하기) · 'picked'(뽑혔어요 + 내 앨범 열기) · null(안 띄움)
//  뽑혔는데 아직 주소를 안 정했으면(서버 v2 mine.needAddress — 2026-11-26 컨트롤러 판정) 모집 창처럼 한국 날짜로 하루 한 번(ADDRESS_KEY).
//  주소를 정해 needAddress 가 사라지면 예전 규칙대로 "내 앨범 열기" 창 한 번만(PICKED_KEY — 주소 정하기 창은 이 열쇠를 적지 않는다).
//  주소 정하기 창은 PICKED_KEY 를 보지 않는다(0.23.5 에서 예전 "뽑혔어요" 창을 닫은 분은 PICKED_KEY 가 이미 있다 — 그래도 하루 한 번 떠야 함).
export function betaChoice(status, {now = Date.now(), storage = globalThis.localStorage} = {}) {
  if (status?.ok !== true || !(now <= BETA_END)) return null;
  const mine = status.mine && typeof status.mine === 'object' ? status.mine : null;
  if (mine?.state === 'picked' && mine.needAddress === true) return read(storage, ADDRESS_KEY) === kstDay(now) ? null : 'address';
  if (mine?.state === 'picked') return read(storage, PICKED_KEY) ? null : 'picked';
  if (status.open !== true || !(Number(status.left) > 0)) return null;
  if (mine && (mine.hasAlbum === true || mine.state !== 'none')) return null;
  return read(storage, DAY_KEY) === kstDay(now) ? null : 'recruit';
}
// 띄웠다고 적는다(모집·주소 정하기 = 오늘은 그만 · 뽑힘 = 다시 안 띄움). 저장하지 못하면 false(던지지 않는다)
export function markSeen(kind, {now = Date.now(), storage = globalThis.localStorage} = {}) {
  const key = kind === 'picked' ? PICKED_KEY : kind === 'address' ? ADDRESS_KEY : DAY_KEY;
  try { storage?.setItem(key, kstDay(now)); return Boolean(storage); } catch { return false; }
}

// 무료 끝 날 글("12월 31일") — 늘 BETA_END(무료 끝 날 — 바뀌지 않는다)의 한국 날짜.
//  서버 status 의 until 은 모집 기한이라 무료 끝 날과 다를 수 있어 쓰지 않는다(마지막 고침 B Minor 3).
function freeUntilText() {
  const d = new Date(BETA_END + 9 * 3600000);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

const CSS_ID = 'beta-poster-css';
// 시안 poster.html 그대로(먼치킨 화이트 갤러리). 프로그램 공통 대화 상자 모양(흰 바탕·테두리·크기)이 덮지 않게 html body dialog.bp-back 으로 무겁게.
//  안쪽 이름은 beta-…(송출 "봇" 칸이 .bp·.bp-go 같은 이름을 이미 쓴다 — 겹치면 송출에서 모양이 깨진다). 큰 창 바깥 이름 .bp-back 만 bp-.
//  단추 둥글기는 프로그램 공통 단추 규칙(control-desk.css·refined-theme.css 의 border-radius:9px !important)을 이기게 !important.
//  분홍 글은 대비 4.5:1 이 되게 시안(#ff6b8b)보다 진하게. 화면이 낮으면(1366×768 노트북) 그림 칸·제목·QR 칸 둘레를 줄이고, 그래도 넘치면 카드 안에서 스크롤.
const CSS = `
html body dialog.bp-back[open]{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:16px;border:0;border-radius:0;background:transparent;box-shadow:none;
 display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;overflow:hidden;color:#1d1d1f;font-family:inherit;letter-spacing:-.02em;animation:beta-fade .25s ease}
html body dialog.bp-back::backdrop{background:rgba(18,18,24,.55);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
dialog.bp-back .beta-card{position:relative;box-sizing:border-box;width:min(700px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;border-radius:24px;background:#fff;box-shadow:0 30px 90px rgba(0,0,0,.35);animation:beta-pop .35s cubic-bezier(.2,.7,.2,1)}
dialog.bp-back .beta-art{position:relative;height:236px;background:linear-gradient(135deg,#fff1f4 0%,#f3f0ff 55%,#eaf4ff 100%);overflow:hidden;border-radius:24px 24px 0 0}
dialog.bp-back .beta-phone{position:absolute;right:40px;top:26px;width:300px;height:auto;max-width:none;border-radius:18px;box-shadow:0 18px 40px rgba(40,30,80,.25);transform:rotate(-4deg)}
dialog.bp-back .beta-cat{position:absolute;left:24px;bottom:-8px;width:200px;height:auto;max-width:none}
dialog.bp-back .beta-ribbon{position:absolute;left:24px;top:22px;padding:7px 14px;border-radius:999px;background:#1d1d1f;color:#fff;font-size:13px;font-weight:800;letter-spacing:.02em}
dialog.bp-back .beta-x{position:absolute;right:12px;top:12px;z-index:2;display:grid;place-items:center;width:38px;height:38px;min-height:0;padding:0;border-radius:50%!important;border:0;background:rgba(255,255,255,.92);color:#1d1d1f;font:inherit;font-size:18px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}
dialog.bp-back .beta-x:hover{background:#fff}
dialog.bp-back .beta-body{padding:22px 34px 24px;text-align:center}
dialog.bp-back .beta-eyebrow{margin:0;font-size:13px;font-weight:800;color:#c4305a;letter-spacing:.08em}
dialog.bp-back .beta-card h2{margin:8px 0 0;font-size:40px;line-height:1.18;font-weight:900;letter-spacing:-.05em;color:#1d1d1f;text-wrap:balance}
dialog.bp-back .beta-card h2 em{font-style:normal;color:#0071e3}
dialog.bp-back .beta-sub{margin:10px 0 0;font-size:16px;color:#6e6e73;line-height:1.55}
dialog.bp-back .beta-chips{display:flex;justify-content:center;gap:8px;margin:18px 0 0;flex-wrap:wrap}
dialog.bp-back .beta-chips span{padding:8px 14px;border-radius:12px;background:#f5f5f7;border:1px solid #e5e5ea;font-size:15px;font-weight:800;color:#1d1d1f}
dialog.bp-back .beta-chips span.beta-hot{background:#fff1f4;border-color:#ffc9d5;color:#c4305a}
dialog.bp-back .beta-how{margin:16px auto 0;max-width:520px;padding:10px 14px;border-radius:12px;background:#f3f7ff;border:1px solid #d6e4ff;font-size:14.5px;line-height:1.5;color:#1d3a6b}
dialog.bp-back .beta-how b{font-weight:800}
dialog.bp-back .beta-qr{display:flex;gap:16px;align-items:center;justify-content:center;margin:16px auto 0;padding:12px 18px;border-radius:16px;background:#f5f5f7;border:1px solid #e5e5ea;max-width:470px;text-align:left}
dialog.bp-back .beta-qr svg{flex:none;display:block;width:111px;height:111px;border-radius:8px;background:#fff}
dialog.bp-back .beta-qr-t{display:grid;gap:3px;min-width:0}
dialog.bp-back .beta-qr-t b{font-size:17px;font-weight:800;color:#1d1d1f}
dialog.bp-back .beta-qr-t span{font-size:13px;color:#6e6e73}
dialog.bp-back .beta-qr-t .beta-qr-url{font-size:19px;font-weight:900;color:#0066cc;letter-spacing:-.02em}
dialog.bp-back .beta-qr-t small{font-size:12px;color:#6e6e73}
dialog.bp-back .beta-actions{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:16px}
dialog.bp-back .beta-actions button{min-height:50px;padding:0 28px;border-radius:14px!important;font:inherit;font-size:16px;font-weight:800;letter-spacing:-.02em;cursor:pointer}
dialog.bp-back .beta-go{border:0;background:#1d1d1f;color:#fff;min-width:240px}
dialog.bp-back .beta-go:hover{background:#3a3a3c}
dialog.bp-back .beta-close,dialog.bp-back .beta-pc{border:1px solid #e5e5ea;background:#fff;color:#1d1d1f}
dialog.bp-back .beta-pc{min-width:156px}
dialog.bp-back .beta-close:hover,dialog.bp-back .beta-pc:hover{background:#f5f5f7}
dialog.bp-back .beta-card button:focus-visible{outline:3px solid #0071e3;outline-offset:3px}
dialog.bp-back .beta-foot{margin:14px 0 0;font-size:13px;color:#6e6e73}
@media (max-height:820px){
 dialog.bp-back .beta-art{height:196px}
 dialog.bp-back .beta-phone{width:250px;top:22px}
 dialog.bp-back .beta-cat{width:166px}
 dialog.bp-back .beta-body{padding:18px 34px 20px}
 dialog.bp-back .beta-card h2{font-size:34px}
 dialog.bp-back .beta-chips{margin-top:14px}
 dialog.bp-back .beta-how,dialog.bp-back .beta-qr,dialog.bp-back .beta-actions{margin-top:12px}
 dialog.bp-back .beta-foot{margin-top:10px}
}
@media (max-height:720px){
 dialog.bp-back .beta-art{height:150px}
 dialog.bp-back .beta-phone{width:196px;top:14px}
 dialog.bp-back .beta-cat{width:124px}
 dialog.bp-back .beta-ribbon{top:16px}
 dialog.bp-back .beta-body{padding:14px 30px 16px}
 dialog.bp-back .beta-card h2{font-size:30px}
 dialog.bp-back .beta-sub{margin-top:6px}
 dialog.bp-back .beta-chips,dialog.bp-back .beta-how,dialog.bp-back .beta-qr,dialog.bp-back .beta-actions{margin-top:10px}
 dialog.bp-back .beta-foot{margin-top:8px}
}
@media (max-width:600px){
 dialog.bp-back .beta-body{padding-left:20px;padding-right:20px}
 dialog.bp-back .beta-card h2{font-size:30px}
 dialog.bp-back .beta-phone{width:210px;right:14px}
 dialog.bp-back .beta-cat{width:140px;left:10px}
 dialog.bp-back .beta-qr{flex-wrap:wrap;text-align:center}
 dialog.bp-back .beta-go,dialog.bp-back .beta-pc{min-width:0;flex:1 1 100%}
 dialog.bp-back .beta-close{flex:1 1 100%}
}
@keyframes beta-fade{from{opacity:0}}@keyframes beta-pop{from{opacity:0;transform:translateY(18px) scale(.98)}}
@media (prefers-reduced-motion:reduce){html body dialog.bp-back[open],dialog.bp-back .beta-card{animation:none}}`;
function ensureCss(doc) {
  if (doc.getElementById?.(CSS_ID)) return;
  const s = doc.createElement('style'); s.id = CSS_ID; s.textContent = CSS;
  (doc.head || doc.body).append(s);
}
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (doc, cls, text) => { const b = el(doc, 'button', cls, text); b.type = 'button'; return b; };
const picture = (doc, cls, src, width, height) => { const i = el(doc, 'img', cls); i.src = src; i.alt = ''; i.width = width; i.height = height; i.decoding = 'async'; return i; };

// "휴대폰으로 신청해요" 칸: QR(먼치킨.com/beta) + 짧은 주소 글. QR 을 못 그리는 문서면 글만.
function phoneBox(doc) {
  const box = el(doc, 'div', 'beta-qr');
  const code = qrSvgElement(doc, BETA_QR, '먼치킨.com/beta 로 가는 QR 코드');
  if (code) box.append(code);
  const t = el(doc, 'div', 'beta-qr-t');
  t.append(el(doc, 'b', null, '휴대폰으로 신청해요'), el(doc, 'span', null, '카메라로 찍거나 주소를 열어요'),
    el(doc, 'strong', 'beta-qr-url', '먼치킨.com/beta'), el(doc, 'small', null, '박제 사진이 있는 휴대폰에서 하면 쉬워요'));
  box.append(t);
  return box;
}

// 큰 창을 띄운다(kind 'recruit'|'address'|'picked') → Promise<'apply'|'album'|'close'>. ✕·[닫기]·Esc 는 'close'. onApply·onAlbum: 누른 때 부를 것(없어도 됨 — 답으로도 안다)
//  'apply' = [이 PC에서 신청](모집) 또는 [주소 정하기](뽑힘 + 주소 아직) — 둘 다 먼치킨.com 베타 화면(account web go 'beta')
export function showBetaPoster({kind = 'recruit', status = null, doc = globalThis.document, onApply = null, onAlbum = null} = {}) {
  if (!doc?.createElement || !doc.body) return Promise.resolve('close');
  ensureCss(doc);
  // 'address' = 뽑힘 + 주소 정하기 창(betaChoice). 'picked' 로 불러도 needAddress 면 같은 창.
  const address = kind === 'address' || (kind === 'picked' && status?.mine?.needAddress === true), picked = address || kind === 'picked';
  const seats = positive(status?.seats, DEFAULT_SEATS), left = Number.isSafeInteger(status?.left) && status.left >= 0 ? status.left : null;
  const until = freeUntilText(), album = status?.mine?.album;
  const albumHost = typeof album?.host === 'string' && album.host ? album.host : '';

  const dlg = el(doc, 'dialog', 'bp-back');
  dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
  dlg.setAttribute('aria-labelledby', 'beta-title'); dlg.setAttribute('aria-describedby', 'beta-sub');
  const card = el(doc, 'section', 'beta-card');
  const art = el(doc, 'div', 'beta-art'); art.setAttribute('aria-hidden', 'true');
  art.append(el(doc, 'span', 'beta-ribbon', picked ? '베타테스터 선정' : '베타테스터 모집'),
    picture(doc, 'beta-phone', '/bot/album/hero.jpg', 960, 720), picture(doc, 'beta-cat', '/bot/mascot/peek-happy.webp', 800, 600));
  const x = button(doc, 'beta-x', '✕'); x.setAttribute('aria-label', '닫기'); x.title = '닫기';
  const body = el(doc, 'div', 'beta-body');
  const title = el(doc, 'h2'); title.id = 'beta-title';
  const sub = el(doc, 'p', 'beta-sub'); sub.id = 'beta-sub';
  const chips = el(doc, 'div', 'beta-chips');
  const actions = el(doc, 'div', 'beta-actions');
  const close = button(doc, 'beta-close', '닫기');
  let first = close, go = null, open = null;
  if (address) {
    // 뽑혔는데 아직 주소를 안 정함(서버 v2) — 주소를 정하면 앨범이 그때 만들어진다
    title.textContent = '🎉 추억앨범 베타테스터로 뽑혔어요';
    sub.textContent = `${until}까지 이용할 수 있어요`;
    go = button(doc, 'beta-go', '주소 정하기'); first = go;
    actions.append(go, close);
    body.append(el(doc, 'p', 'beta-eyebrow', '먼치킨 추억앨범'), title, sub, el(doc, 'p', 'beta-how', '주소를 정하면 내 앨범이 바로 만들어져요'), actions);
  } else if (picked) {
    title.textContent = '🎉 추억앨범 베타테스터로 뽑혔어요';
    sub.textContent = `${until}까지 이용할 수 있어요`;
    // 내 앨범 주소(이름 칸이 평범한 한글·영문 이름일 때만 — 퓨니코드는 보이지 않는다)
    const label = typeof album?.label === 'string' && /^[0-9a-z가-힣-]{1,40}$/i.test(album.label) && !/^xn--/i.test(album.label) ? album.label : '';
    if (label) chips.append(el(doc, 'span', null, `${label}.먼치킨.com`));
    if (albumHost) { open = button(doc, 'beta-go', '내 앨범 열기'); actions.append(open); first = open; }
    actions.append(close);
    body.append(el(doc, 'p', 'beta-eyebrow', '먼치킨 추억앨범'), title, sub);
    if (label) body.append(chips);
    body.append(actions);
  } else {
    title.append('추억앨범을 ', doc.createElement('br'), el(doc, 'em', null, '먼저'), ' 써 보세요');
    sub.textContent = `베타테스터 ${seats}명을 추가로 모집해요. 뽑히면 ${until}까지 이용할 수 있어요.`;
    chips.append(el(doc, 'span', null, `${seats}명 추가 모집`), el(doc, 'span', null, `${until}까지 이용`));
    if (left !== null) chips.append(el(doc, 'span', 'beta-hot', `남은 자리 ${left}`));
    const how = el(doc, 'p', 'beta-how');
    how.append('신청은 3단계: ', el(doc, 'b', null, '카카오로 시작 → 박제 사진 3장 → 스푼 닉네임'), '. 운영자가 보고 뽑아요.');
    go = button(doc, 'beta-pc', '이 PC에서 신청'); first = go;
    actions.append(go, close);
    body.append(el(doc, 'p', 'beta-eyebrow', '먼치킨 추억앨범'), title, sub, chips, how, phoneBox(doc), actions,
      el(doc, 'p', 'beta-foot', `닫으면 내일 다시 알려 드려요 · ${seats}명이 다 뽑히면 더 뜨지 않아요`));
  }
  card.append(art, x, body); dlg.append(card);
  first.autofocus = true;

  return new Promise((resolve) => {
    let done = false;
    const finish = (result) => {
      if (done) return; done = true;
      try { if (dlg.open) dlg.close(); } catch {}
      dlg.remove();
      const hook = result === 'apply' ? onApply : result === 'album' ? onAlbum : null;
      if (typeof hook === 'function') { try { void Promise.resolve(hook()).catch(() => {}); } catch {} }
      resolve(result);
    };
    x.addEventListener('click', () => finish('close'));
    close.addEventListener('click', () => finish('close'));
    go?.addEventListener('click', () => finish('apply'));
    open?.addEventListener('click', () => finish('album'));
    // Esc: 브라우저의 취소(cancel)도 · 키도 우리가 닫는다(답을 'close' 로 · 두 번 닫히지 않게)
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish('close'); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); finish('close'); } });
    dlg.addEventListener('close', () => finish('close'));
    doc.body.append(dlg);
    try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
    try { first.focus(); } catch {}
  });
}
