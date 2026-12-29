// 이벤트 안내 창의 포스터 받기(2026-12-26 지원 님 "이벤트 배너에 홍보포스터 올려서 사람들이 다운받아서 스푼 포스트에 올리게"):
//  서버 안내 창(server-popup.js)의 그림 이름(art)이 poster 또는 poster-<이름>이면 이 창을 그린다. 글(제목 · 내용)은 서버가 정한다.
//  이 창을 모르는 옛 판은 그림 없이 같은 글과 서버가 정한 단추(discord 등)를 보인다.
//  저장: PC 는 본체가 다운로드 폴더에(desktop/poster-save.cjs), 아이폰 · 아이패드는 공유 창("이미지 저장"), 안드로이드는 내려받기.
//  카카오톡 같은 앱 안 화면은 모두 막힐 수 있어 길게 누르라고 알린다.
export const POSTER = Object.freeze({src: '/bot/event/poster.png', file: '먼치킨-포스터.png', alt: '먼치킨 기능을 한 장에 모은 홍보 포스터'});
// art 가 poster 면 앱에 든 그림, poster-<이름>이면 우리 저장소의 그 그림(앱을 다시 만들지 않고 바꾼다). 주소는 앱이 정하고 서버는 이름만 고른다.
//  같은 규칙이 desktop/poster-save.cjs 에도 있다.
const REMOTE = 'https://aksegkhhugqvvaidgvro.supabase.co/storage/v1/object/public/event-poster/';
export const posterSrc = (art) => art === 'poster' ? POSTER.src : /^poster-[a-z0-9-]{1,23}$/.test(String(art)) ? REMOTE + art + '.png' : null;
export const SAVE_TEXT = Object.freeze({save: '이미지 저장하기', busy: '저장하는 중…', pc: '다운로드 폴더에 저장했어요.', down: '이미지를 내려받고 있어요.', hold: '이미지를 길게 눌러 저장해 주세요.', failed: '이미지를 저장하지 못했어요. 다시 눌러 주세요.'});

// 어떻게 저장할까: pc(본체가 저장) · hold(길게 누르기) · share(공유 창) · down(내려받기)
export function saveWay(win = globalThis.window) {
  const nav = win?.navigator, ua = String(nav?.userAgent || '');
  // 휴대폰 화면도 studioWindow 를 흉내 내므로 MUNCHKIN_WEB 으로 가른다
  if (typeof win?.studioWindow?.popups === 'function' && !win.MUNCHKIN_WEB) return 'pc';
  if (/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|; wv\)/i.test(ua)) return 'hold';
  // 아이패드는 자기를 맥이라고 알린다
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) return typeof nav.canShare === 'function' ? 'share' : 'hold';
  return 'down';
}
// blob 은 미리 받아 둔 것 — 아이폰은 누른 바로 그때 공유 창을 열어야 한다. → 알릴 글(그만뒀으면 빈 글)
export async function savePoster(blob, {art = 'poster', doc = globalThis.document, win = globalThis.window} = {}) {
  const way = saveWay(win);
  if (way === 'hold') return SAVE_TEXT.hold;
  if (way === 'pc') return (await win.studioWindow.popups('posters', {art}))?.ok === true ? SAVE_TEXT.pc : SAVE_TEXT.failed;
  if (way === 'share') {
    const nav = win.navigator, files = [new File([blob], POSTER.file, {type: 'image/png'})];
    if (!nav.canShare({files})) return SAVE_TEXT.hold;
    try { await nav.share({files}); return ''; }
    catch (e) { return e?.name === 'AbortError' ? '' : SAVE_TEXT.hold; }
  }
  const a = doc.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = POSTER.file; doc.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return SAVE_TEXT.down;
}
async function read(src) {
  const res = await fetch(src);
  if (!res.ok) throw Error(SAVE_TEXT.failed);
  return res.blob();
}

const CSS = `
.svp-back .svp-event{outline:none!important}
.svp-back .svp-event .svp-body{padding-top:26px;padding-bottom:0!important}
.svp-event .svp-lines{display:block;white-space:pre-line}
.svp-event .svp-points{max-width:none;margin-top:12px}
.svp-event .svp-points li{background:#fff0c2!important;color:#1d1d1f;text-align:center;white-space:pre-line}
.svp-poster{display:block;width:clamp(200px,calc(94vh / var(--page-zoom,1) - 520px),360px);height:auto;aspect-ratio:1;margin:12px auto 0;box-sizing:border-box;border:1px solid #d2d2d7;border-radius:14px;background:#f5f5f7;-webkit-touch-callout:default}
.svp-foot{position:sticky;bottom:0;padding-bottom:18px;background:#fff}
.svp-event .svp-msg{margin:0;padding:4px 0;min-height:29px;box-sizing:border-box;line-height:21px}.svp-event .svp-msg:empty{display:block}
.svp-mark .svp.svp-event .svp-msg:not(.bad){color:var(--text,#3a3a3c)}
.svp-event .svp-save{display:block;width:100%;min-height:48px;border-radius:14px!important;font:inherit;font-size:15.5px;font-weight:800;cursor:pointer}
.svp-event .svp-actions{flex-wrap:nowrap;margin-top:8px}
.svp-event .svp-actions button{flex:1;min-height:44px;padding:0 8px}
@media (max-width:560px){
  .svp-back .svp-event .svp-body{padding:20px 20px 0!important}
  .svp-event h2{font-size:25px}
  .svp-event .svp-lines{margin-top:8px;font-size:15px;line-height:1.4}
  .svp-event .svp-points li{padding:8px 10px;font-size:14px}
  .svp-poster{width:clamp(180px,calc(94vh - 444px),300px)}
  .svp-foot{padding-bottom:12px}
}`;

// server-popup.js renderServerPopup 이 부른다 → {box, close, goButton}(다른 안내 창과 같은 모양)
export function renderPosters(popup, {doc, onClose, labels, rest = null, win = globalThis.window}) {
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const button = (cls, text, click) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', click); return b; };
  const back = el('div', 'svp-back svp-mark'), box = el('div', 'svp svp-event'), body = el('div', 'svp-body');
  back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'svp-title');
  let done = false;
  const finish = (snoozed = false) => {
    if (done) return; done = true;
    back.remove(); doc.removeEventListener('keydown', onKey);
    onClose?.({acted: false, ...(snoozed ? {snoozed: true} : {})});
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
  box.tabIndex = -1;
  const x = button('svp-x', '×', () => finish()); x.setAttribute('aria-label', labels.close);
  const title = el('h2', null, popup.title); title.id = 'svp-title';
  const msg = el('p', 'svp-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
  const src = posterSrc(popup.art), img = el('img', 'svp-poster');
  img.src = src; img.alt = POSTER.alt;
  let blob = null;
  const load = async () => (blob ||= await read(src));
  const direct = ['pc', 'hold'].includes(saveWay(win));
  if (!direct) void load().catch(() => {});
  const save = button('svp-go svp-save', SAVE_TEXT.save, async () => {
    if (save.disabled) return;
    save.disabled = true; save.textContent = SAVE_TEXT.busy; msg.textContent = '';
    let said;
    try { said = await savePoster(direct ? null : blob || await load(), {art: popup.art, doc, win}); } catch { said = SAVE_TEXT.failed; }
    msg.classList.toggle('bad', said === SAVE_TEXT.failed); msg.textContent = said;
    // 빠르게 두 번 눌러도 두 번 저장하지 않게 1초 쉰다
    save.textContent = SAVE_TEXT.save; setTimeout(() => { save.disabled = false; }, 1000);
  });
  const actions = el('div', 'svp-actions'), close = button('svp-close', labels.close, () => finish());
  // 다시 보지 않기(지원 님 12/26): 휴대폰에서도 내리지 않고 보이게 [닫기] 옆에 둔다
  if (rest) actions.append(button('svp-close', rest.label, () => { try { rest.run(popup.id); } catch {} finish(true); }));
  actions.append(close);
  if (popup.kicker) body.append(el('p', 'svp-kicker', popup.kicker));
  body.append(title);
  if (popup.body) body.append(el('p', 'svp-lines', popup.body));
  if (popup.points?.length) { const ul = el('ul', 'svp-points'); for (const t of popup.points) ul.append(el('li', null, t)); body.append(ul); }
  // 알리는 글과 단추는 창 아래에 붙여 둔다. 글자리는 미리 비워 두 번 눌러도 다른 단추가 눌리지 않게 한다
  const foot = el('div', 'svp-foot'); foot.append(msg, save, actions); body.append(img, foot);
  box.append(x, body); back.append(el('style', null, CSS), box);
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  setTimeout(() => { try { box.focus({preventScroll: true}); } catch {} }, 50);
  return {box: back, close: () => finish(), goButton: close};
}
