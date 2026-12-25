import {markMenu,preview} from './plan-ui.js';
import {passView,PASS_VIEW_MS} from './pass-ui.js';
// 추억앨범 편지함 칸(송출 창 › 편지함 탭, 2026-12-09 — 기획\추억앨범편지함-20261209\설계.md·계획.md 과제 8).
//  청취자가 DJ 의 추억앨범에 보낸 편지(사진 1장 + 글 300자)를 송출에서 본다 → [배경으로] 한 번에 스푼 방송 배경으로(두 장이면 [다음 장]) ·
//  [원래 배경으로](편지로 바꾼 뒤 늘 보임 — 12/9 사용자 "배경 바꾼 뒤에는 원래 배경으로 돌아가기 버튼이 있어야") · [사진 저장](배경 폴더 "편지") · 지우기 · 막기 · 톱니(설정).
//  서버와 말하기·사진 받기·그림 저장은 본체(studio:letters — desktop/account.cjs letters · letter-save.cjs). 배경 바꾸기는 엔진의 잠깐 바꾼 배경 길
//  (/api/backgrounds/temporary · /restore — 둘째 장을 띄워도 되돌리면 편지 전 배경으로). 그림은 letter-draw.js(사이트와 같은 파일, 1080×1920 JPEG).
//  살피기: 방송 중 30초 · 아니면 5분마다 rpc bj_letters_box(함수 호출 없음) → 마지막 편지 때(last)가 바뀌었거나 칸을 열면 목록(list — 함수 호출).
//  새 편지 수는 jun-album-letters {count} 로 알린다(studio-layout.js 가 편지함 탭 배지에 스푼 새 편지와 더한다).
//  편지는 DJ 가 방송 중일 때만 받고 방송이 끝나면 서버가 지운다(12/9 사용자) — 송출은 방송 중 5분마다 'live' 로 "방송 중" 을 알린다
//  (봇 없이 송출만 켠 DJ 도 받게 · 봇이 켜져 있으면 서버가 봇 상태로도 안다).
//  스푼 편지함(spoon-play-ui.js)은 건드리지 않는다 — 칸 바꾸기는 두 칸의 hidden 만.
export const AL_TEXT = Object.freeze({
  login: '먼치킨 계정으로 로그인하면 추억앨범 편지를 볼 수 있어요.',
  noAlbum: '추억앨범이 있으면 편지함을 쓸 수 있어요.',
  expired: '추억앨범 이용 기간이 끝나 편지함이 닫혀 있어요.',
  unavailable: '추억앨범 편지함은 먼치킨 LIVE에서 쓸 수 있어요.',
  off: '지금은 편지함을 닫아 두었어요. 톱니에서 다시 열 수 있어요.',
  full: '편지함이 가득 찼어요. 다 본 편지를 지우면 다시 받아요.',
  loading: '편지를 불러오는 중…',
  empty: '아직 받은 편지가 없어요. 편지는 방송 중에만 받아요. 톱니에서 편지함 주소를 복사해 청취자에게 알려 주세요.',
  notLive: '방송 중에 쓸 수 있어요.',
  busy: '다른 배경을 바꾸는 중이에요. 잠깐 뒤에 다시 눌러 주세요.',
  gone: '이미 지워진 편지예요.',
  drawing: '그림을 만드는 중…',
  applyFail: '배경을 바꾸지 못했어요. 잠깐 뒤에 다시 눌러 주세요.',
  restoreFail: '원래 배경으로 돌리지 못했어요. 배경 목록에서 직접 골라 주세요.',
  restored: '원래 배경으로 돌렸어요.',
  onAirLetter: '편지를 방송 배경으로 띄우고 있어요.',
  onAirOther: '잠깐 바꾼 배경이 나가고 있어요.',
  saved: '배경 폴더 안 "편지" 폴더에 저장했어요. 배경 목록에 바로 나와요.',
  savedUnlinked: '사진 › JUN LIVE 박제 › 편지 폴더에 저장했어요. 이 폴더를 배경 폴더로 연결하면 배경 목록에 바로 나와요.',
  saveFail: '사진을 저장하지 못했어요. 다시 해 주세요.',
  copied: '편지함 주소를 복사했어요.'
});
export const BOX_LIVE_MS = 30000, BOX_IDLE_MS = 300000;
export const LIVE_PING_MS = 300000, LIVE_RETRY_MS = 30000;   // "방송 중" 알리기 5분마다 · 실패하면 30초 뒤
const KEEP_URL_MS = 3000000;   // 같은 편지 사진 주소를 50분 다시 쓴다(주소는 1시간짜리 — 같아야 받아 둔 사진을 씀)
const ALBUM_RE = /^[a-z][a-z0-9-]{1,30}$/;
const HOLD_MS = 5000, QUIET_MS = 3000;
// 송출 글꼴: 손글씨 JunPen(wg-studio-letters.css — 나눔손글씨 펜) · 본문 JunSans(Pretendard — broadcast-design.css)
const FONTS = Object.freeze({pen: 'JunPen', body: 'JunSans'});

// 보낸 사람 표시: 먼치킨 닉네임 ✓ · 직접 쓴 이름 · 익명
export function whoText(l) {
  const name = typeof l?.name === 'string' ? l.name.trim() : '';
  if (l?.kind === 'anon' || !name) return {name: '익명', tag: ''};
  return {name, tag: l.kind === 'nick' ? '✓' : '직접 쓴 이름'};
}
const lead = (text, n = 40) => { const s = [...String(text || '').replace(/\s+/g, ' ').trim()]; return s.length > n ? s.slice(0, n).join('') + '…' : s.join(''); };
export function engineText(data) {
  if (data?.code === 'BACKGROUND_BUSY') return AL_TEXT.busy;
  if (data?.code === 'BROADCAST_NOT_STREAMING') return AL_TEXT.notLive;
  return typeof data?.error === 'string' && data.error ? data.error : AL_TEXT.applyFail;
}
// 퓨니코드 주소 → 한글(xn--s22bu18a0ub.com → 먼치킨.com). 풀지 못하면 그대로.
function punyLabel(label) {
  if (!/^xn--/i.test(label)) return label;
  try {
    const src = label.slice(4).toLowerCase(), out = [];
    let n = 128, i = 0, bias = 72, at = 0;
    const cut = src.lastIndexOf('-');
    if (cut > 0) { for (let j = 0; j < cut; j++) out.push(src.charCodeAt(j)); at = cut + 1; }
    while (at < src.length) {
      const old = i;
      for (let w = 1, k = 36; ; k += 36) {
        if (at >= src.length) return label;
        const c = src.charCodeAt(at++);
        const d = c >= 48 && c <= 57 ? c - 22 : c >= 97 && c <= 122 ? c - 97 : 36;
        if (d >= 36) return label;
        i += d * w;
        const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
        if (d < t) break;
        w *= 36 - t;
      }
      const len = out.length + 1;
      let delta = old === 0 ? Math.floor((i - old) / 700) : (i - old) >> 1;
      delta += Math.floor(delta / len);
      let k = 0;
      while (delta > 455) { delta = Math.floor(delta / 35); k += 36; }
      bias = k + Math.floor((36 * delta) / (delta + 38));
      n += Math.floor(i / len); i %= len;
      out.splice(i++, 0, n);
    }
    return String.fromCodePoint(...out);
  } catch { return label; }
}
export const punyHost = (host) => String(host || '').split('.').map(punyLabel).join('.');

async function blobBase64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
async function decodeJpeg(base64) {
  const bin = atob(base64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return createImageBitmap(new Blob([u], {type: 'image/jpeg'}));
}
async function engineCall(path, body) {
  try {
    const r = await fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body || {})});
    return {ok: r.ok, status: r.status, data: await r.json().catch(() => ({}))};
  } catch { return {ok: false, status: 0, data: {}}; }
}
const bridge = () => (typeof window !== 'undefined' ? window.studioWindow : null) || null;
const defaultApi = () => ({
  letters: (action, payload) => bridge()?.letters?.(action, payload) ?? Promise.resolve({ok: false, unavailable: true, error: AL_TEXT.unavailable}),
  account: (action, payload) => bridge()?.account?.(action, payload) ?? Promise.resolve({loggedIn: false, unavailable: true}),
  engine: engineCall,
  copy: (text) => navigator.clipboard.writeText(text)
});
const defaultAsk = async (q, ok) => (await import('./dialogs.js')).confirmAction(q, ok);

export function setupAlbumLetters(root, {api = defaultApi(), win = window, doc = document, draw = globalThis.LetterDraw, now = Date.now,
  setTimer = (f, ms) => setTimeout(f, ms), clearTimer = (t) => clearTimeout(t), decode = decodeJpeg, ask = defaultAsk} = {}) {
  if (!root) return null;
  const S = {phase: 'start', album: '', host: '', box: null, letters: [], settings: {on: true, mode: 'member'}, blocked: 0, full: false,
    view: 'list', current: null, live: false, ready: false, temp: false, tempHold: 0, quietUntil: 0, onAir: null, busy: false, timer: 0, stopped: false, liveNext: 0, pinging: false, readNext: 0};
  let cache = {id: '', pages: null};
  const urls = new Map();
  const el = (tag, props = {}, ...kids) => {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'al') n.dataset.al = v; else if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v;
      else if (k.startsWith('aria-') || k === 'role' || k === 'for') n.setAttribute(k, String(v)); else n[k] = v;
    }
    n.append(...kids.flat().filter((x) => x != null && x !== false));
    return n;
  };
  const say = (node, text, bad = false) => { node.textContent = text || ''; node.hidden = !text; node.classList.toggle('bad', Boolean(bad)); };

  // ── 뼈대 ──
  const gear = el('button', {al: 'gear', type: 'button', hidden: true, class: 'al-gear secondary', 'aria-label': '편지함 설정', title: '편지함 설정', text: '⚙ 설정'});
  const head = el('div', {class: 'al-head'}, el('p', {class: 'al-title', text: '청취자가 추억앨범으로 보낸 편지'}), gear);
  const state = el('p', {al: 'state', class: 'al-state hint', role: 'status', hidden: true});
  const onairText = el('span', {al: 'onair-text', class: 'al-onair-text'});
  const restoreBtn = el('button', {al: 'restore', type: 'button', class: 'al-restore', text: '원래 배경으로'});
  const onairMsg = el('p', {al: 'onair-msg', class: 'al-onair-msg', role: 'status', hidden: true});
  const onair = el('div', {al: 'onair', class: 'al-onair', hidden: true}, onairText, restoreBtn, onairMsg);
  const list = el('ul', {al: 'list', class: 'al-list'});
  const listBox = el('div', {al: 'list-box', class: 'al-list-box'}, list);
  const detail = el('div', {al: 'detail', class: 'al-detail', hidden: true});
  const settingsBox = el('div', {al: 'settings', class: 'al-settings', hidden: true});
  root.replaceChildren(head, onair, state, listBox, detail, settingsBox);

  const tell = () => {
    const count = S.letters.filter((l) => l.state === 'new').length;
    try { win.dispatchEvent(new CustomEvent('jun-album-letters', {detail: {count}})); } catch {}
  };
  const setView = (v) => { S.view = v; listBox.hidden = v !== 'list'; detail.hidden = v !== 'detail'; settingsBox.hidden = v !== 'settings'; gear.setAttribute('aria-pressed', String(v === 'settings')); };
  function stopWith(phase, text) {
    S.phase = phase; S.letters = []; list.replaceChildren(); setView('list'); say(state, text); tell(); clearTimer(S.timer); gear.hidden = true;
  }

  // ── 살피기·목록 ──
  function paintState() {
    if (S.phase !== 'ready') return;
    if (S.box && S.box.open === false) say(state, S.settings?.on === false ? AL_TEXT.off : AL_TEXT.expired);
    else if (S.full) say(state, AL_TEXT.full);
    else if (!S.letters.length) say(state, AL_TEXT.empty);
    else say(state, '');
  }
  const expired = () => S.box?.open === false && S.settings?.on !== false;
  function row(l) {
    const who = whoText(l);
    const thumb = l.photo?.url ? el('img', {class: 'al-thumb', src: l.photo.url, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer'})
      : el('span', {class: 'al-thumb al-paper-' + (l.paper || 'cream'), text: '✉'});
    const chip = l.state === 'new' ? el('span', {class: 'al-chip new', text: '새 편지'}) : l.state === 'used' ? el('span', {class: 'al-chip', text: '사용함'}) : null;
    const button = el('button', {al: 'row', type: 'button', class: 'al-row' + (l.state === 'new' ? ' new' : '')},
      thumb,
      el('span', {class: 'al-main'},
        el('span', {class: 'al-top'}, el('b', {text: who.name}), who.tag ? el('span', {class: who.tag === '✓' ? 'al-nick' : 'al-tag', text: who.tag, title: who.tag === '✓' ? '먼치킨 닉네임' : ''}) : null, chip),
        el('span', {class: 'al-lead', text: lead(l.text) || (l.photo ? '(사진만 보냈어요)' : '')}),
        el('span', {class: 'al-meta', text: draw?.when ? draw.when(l.at) : ''})));
    button.dataset.id = l.id;
    button.onclick = () => openLetter(l);
    return el('li', {}, button);
  }
  function paintList() { list.replaceChildren(...S.letters.map(row)); }
  async function loadList() {
    if (S.phase !== 'ready') return;
    const r = await api.letters('list', {album: S.album}).catch(() => null);
    if (!r?.ok) {
      if (r?.loggedOut) { stopWith('login', AL_TEXT.login); return; }
      say(state, r?.error || AL_TEXT.loading, true); return;
    }
    S.letters = Array.isArray(r.letters) ? r.letters : [];
    keepUrls(S.letters);
    S.settings = r.settings && typeof r.settings === 'object' ? r.settings : {on: true, mode: 'member'};
    S.blocked = Number(r.blocked) || 0; S.full = r.full === true;
    tell(); paintList(); paintState();
    if (S.view === 'detail' && S.current && !S.letters.some((l) => l.id === S.current.id)) setView('list');
    if (S.view === 'settings') paintSettings();
  }
  async function poll() {
    if (S.phase !== 'ready') return;
    const b = await api.letters('box', {album: S.album}).catch(() => null);
    if (!b?.ok) return;
    const changed = !S.box || b.last !== S.box.last || b.n !== S.box.n;
    S.box = b;
    if (changed) await loadList(); else paintState();
  }
  function keepUrls(letters) {
    const t = now();
    for (const l of letters) {
      if (!l?.photo?.url) continue;
      const kept = urls.get(l.id);
      if (kept && t - kept.at < KEEP_URL_MS) l.photo.url = kept.url; else urls.set(l.id, {url: l.photo.url, at: t});
    }
  }
  // 켤 때 로그인 전·앨범 없음·잠깐 실패였으면, 방송 중에는 방송을 켤 때 바로 · 그 뒤 5분마다 다시 읽는다
  //  (송출만 켠 DJ 는 이 칸이 "방송 중" 을 알려야 청취자가 편지를 보낼 수 있다 — 2026-12-09 마지막 검토)
  const RETRY = new Set(['login', 'noAlbum', 'error']);
  function retryRead() {
    if (S.stopped || !S.live || !RETRY.has(S.phase) || now() < S.readNext) return;
    S.readNext = now() + BOX_IDLE_MS;
    void read().catch(() => {});
  }
  // 방송 중 5분마다 서버에 "방송 중"(편지는 방송 중에만 받는다)
  function pingLive() {
    if (S.stopped || S.phase !== 'ready' || !S.live || S.pinging || now() < S.liveNext) return;
    S.pinging = true; S.liveNext = now() + LIVE_PING_MS;
    const retry = () => { S.liveNext = now() + LIVE_RETRY_MS; };
    Promise.resolve().then(() => api.letters('live', {album: S.album}))
      .then((r) => { if (r?.loggedOut) stopWith('login', AL_TEXT.login); else if (!r?.ok) retry(); }, retry)
      .finally(() => { S.pinging = false; });
  }
  function schedule() {
    clearTimer(S.timer);
    if (S.stopped || S.phase !== 'ready' || expired()) return;
    S.timer = setTimer(() => { void poll().finally(schedule); }, S.live ? BOX_LIVE_MS : BOX_IDLE_MS);
  }
  async function read() {
    if (typeof api.letters !== 'function' || typeof api.account !== 'function') { stopWith('unavailable', AL_TEXT.unavailable); return; }
    const st = await api.account('status').catch(() => null);
    if (st?.unavailable) { stopWith('unavailable', AL_TEXT.unavailable); return; }
    if (!st?.loggedIn) { stopWith('login', AL_TEXT.login); return; }
    const bill = await api.account('billing').catch(() => null);
    if (bill?.loggedOut) { stopWith('login', AL_TEXT.login); return; }
    if (!bill?.ok && !Array.isArray(bill?.albums)) { stopWith('error', bill?.error || AL_TEXT.applyFail); return; }
    const a = (Array.isArray(bill.albums) ? bill.albums : []).find((x) => x?.state === 'active' && ALBUM_RE.test(x?.id || ''));
    if (!a) { stopWith('noAlbum', AL_TEXT.noAlbum); return; }
    S.album = a.id; S.host = typeof a.host === 'string' ? a.host : ''; S.phase = 'ready'; gear.hidden = false;
    say(state, AL_TEXT.loading);
    S.box = null;
    await poll();
    schedule();
    pingLive();
  }

  // ── 크게 보기 ──
  async function mark(l, st) {
    const r = await api.letters('mark', {album: S.album, id: l.id, state: st}).catch(() => null);
    if (r?.status === 404) await gone();
    else if (r?.loggedOut) stopWith('login', AL_TEXT.login);
  }
  async function gone() { setView('list'); await loadList(); say(state, AL_TEXT.gone); }
  async function pagesOf(l) {
    if (cache.id === l.id && cache.pages) return cache.pages;
    if (!draw?.draw || !draw?.toJpeg) throw Error(AL_TEXT.applyFail);
    let photo = null;
    if (l.photo?.url) {
      const r = await api.letters('photo', {url: l.photo.url});
      if (r?.status === 404) throw Object.assign(Error(AL_TEXT.gone), {gone: true});
      if (!r?.ok) throw Error(r?.error || AL_TEXT.applyFail);
      photo = await decode(r.base64);
    }
    const drawn = await draw.draw({id: l.id, kind: l.kind, name: l.name, text: l.text, paper: l.paper, at: l.at}, {photo, fonts: FONTS});
    const pages = [];
    for (const p of drawn) { pages.push(await blobBase64(await draw.toJpeg(p.canvas))); try { p.canvas.width = 0; p.canvas.height = 0; } catch {} }
    try { photo?.close?.(); } catch {}
    cache = {id: l.id, pages};
    return pages;
  }
  const label = (l) => '편지 · ' + whoText(l).name;
  let refs = null;
  function paintButtons() {
    if (!refs) return;
    const can = S.live && S.ready;
    refs.apply.disabled = !can || S.busy;
    refs.save.disabled = S.busy;
    say(refs.liveNote, can ? '' : AL_TEXT.notLive);
    const pages = cache.id === refs.letter.id ? cache.pages?.length || 0 : 0;
    refs.apply.textContent = S.onAir?.id === refs.letter.id && S.onAir.page + 1 < pages ? '다음 장' : '배경으로';
  }
  function paintOnAir() {
    onair.hidden = !S.temp;
    onairText.textContent = S.onAir ? AL_TEXT.onAirLetter : AL_TEXT.onAirOther;
  }
  async function applyLetter(l, msg) {
    if (S.busy || !(S.live && S.ready)) return;
    S.busy = true; paintButtons(); say(msg, AL_TEXT.drawing);
    try {
      const pages = await pagesOf(l);
      const i = S.onAir?.id === l.id && S.onAir.page + 1 < pages.length ? S.onAir.page + 1 : 0;
      const r = await api.engine('/api/backgrounds/temporary', {base64: pages[i], label: label(l)});
      if (!r?.ok) { say(msg, engineText(r?.data), true); return; }
      S.onAir = {id: l.id, page: i}; S.temp = true; S.tempHold = now() + HOLD_MS;
      say(msg, pages.length > 1 ? `${pages.length}장 중 ${i + 1}장째를 배경으로 띄웠어요.` : '배경으로 띄웠어요.');
      if (l.state !== 'used') { l.state = 'used'; void mark(l, 'used'); }
    } catch (e) {
      if (e?.gone) { await gone(); return; }
      say(msg, e?.message || AL_TEXT.applyFail, true);
    } finally { S.busy = false; paintButtons(); paintOnAir(); }
  }
  async function saveLetter(l, msg) {
    if (S.busy) return;
    S.busy = true; paintButtons(); say(msg, AL_TEXT.drawing);
    try {
      const pages = await pagesOf(l);
      let last = null;
      for (const base64 of pages) {
        last = await api.letters('save', {base64, name: whoText(l).name});
        if (!last?.ok) throw Error(last?.error || AL_TEXT.saveFail);
      }
      say(msg, last?.linked ? AL_TEXT.saved : AL_TEXT.savedUnlinked);
      if (l.state !== 'used') { l.state = 'used'; void mark(l, 'used'); }
    } catch (e) {
      if (e?.gone) { await gone(); return; }
      say(msg, e?.message || AL_TEXT.saveFail, true);
    } finally { S.busy = false; paintButtons(); }
  }
  function openLetter(l) {
    S.current = l;
    const who = whoText(l);
    const msg = el('p', {al: 'msg', class: 'al-msg', role: 'status', hidden: true});
    const apply = el('button', {al: 'apply', type: 'button', class: 'al-apply', text: '배경으로'});
    const liveNote = el('span', {al: 'live-note', class: 'al-live-note hint', hidden: true});
    const save = el('button', {al: 'save', type: 'button', class: 'secondary', text: '사진 저장'});
    const block = el('button', {al: 'block', type: 'button', class: 'secondary al-danger', text: '막기'});
    const remove = el('button', {al: 'remove', type: 'button', class: 'secondary al-danger', text: '지우기'});
    apply.onclick = () => applyLetter(l, msg);
    save.onclick = () => saveLetter(l, msg);
    block.onclick = async () => {
      const whom = who.name === '익명' ? '이 편지를 보낸 사람' : `${who.name}님`;
      if (!await ask(`${whom}이 이 앨범에 편지를 보내지 못하게 할까요? 톱니(설정)에서 모두 풀 수 있어요.`, '막기')) return;
      const r = await api.letters('block', {album: S.album, id: l.id}).catch(() => null);
      if (r?.status === 404) { await gone(); return; }
      if (!r?.ok) { say(msg, r?.error || AL_TEXT.applyFail, true); return; }
      S.blocked += Number(r.n) > 0 ? 1 : 0; say(msg, '막았어요.');
    };
    remove.onclick = async () => {
      if (!await ask('이 편지를 지울까요? 되돌릴 수 없어요.', '지우기')) return;
      const r = await api.letters('remove', {album: S.album, id: l.id}).catch(() => null);
      if (r?.status === 404) { await gone(); return; }
      if (!r?.ok) { say(msg, r?.error || AL_TEXT.applyFail, true); return; }
      if (cache.id === l.id) cache = {id: '', pages: null};
      S.letters = S.letters.filter((x) => x.id !== l.id); tell(); paintList(); setView('list'); paintState();
    };
    const back = el('button', {al: 'back', type: 'button', class: 'al-back secondary', text: '← 목록'});
    back.onclick = () => { setView('list'); paintList(); };
    refs = {letter: l, apply, save, liveNote, msg};
    // 빈 칸(사진 없는 편지)은 빼고 넘긴다 — replaceChildren(null) 은 화면에 "null" 을 쓴다
    detail.replaceChildren(...[
      back,
      l.photo?.url ? el('img', {al: 'photo', class: 'al-photo', src: l.photo.url, alt: '보낸 사진', referrerPolicy: 'no-referrer'}) : null,
      el('div', {class: 'al-paper al-paper-' + (l.paper || 'cream')},
        el('p', {class: 'al-who'}, el('b', {text: who.name}), who.tag ? el('span', {class: who.tag === '✓' ? 'al-nick' : 'al-tag', text: who.tag}) : null,
          el('span', {class: 'al-when', text: draw?.when ? draw.when(l.at) : ''})),
        l.text ? el('p', {al: 'body', class: 'al-body', text: l.text}) : null),
      el('p', {class: 'al-left hint', text: '방송이 끝나면 지워져요'}),
      el('div', {class: 'al-actions'}, apply, save, block, remove),
      liveNote, msg].filter(Boolean));
    setView('detail');
    paintButtons();
    if (l.state === 'new') { l.state = 'read'; tell(); void mark(l, 'read'); }
  }

  // ── 톱니(설정) ──
  function paintSettings() {
    const on = el('input', {al: 'on', type: 'checkbox', id: 'alOn', class: 'al-switch', role: 'switch', checked: S.settings?.on !== false});
    const note = el('p', {al: 'settings-msg', class: 'hint', role: 'status', hidden: true});
    const put = async (change) => {
      const r = await api.letters('settings', {album: S.album, ...change}).catch(() => null);
      if (!r?.ok) { say(note, r?.error || AL_TEXT.applyFail, true); paintSettings(); return; }
      S.settings = r.settings || S.settings;
      if (S.box) S.box = {...S.box, open: S.settings.on !== false && !expired()};
      paintSettings(); paintState();
    };
    on.addEventListener('change', () => put({on: on.checked}));
    const mode = (k, text) => {
      const b = el('button', {al: 'mode-' + k, type: 'button', role: 'radio', 'aria-checked': String(S.settings?.mode === k), class: S.settings?.mode === k ? 'on' : '', text});
      b.onclick = () => { if (S.settings?.mode !== k) return put({mode: k}); };
      return b;
    };
    const unblock = S.blocked ? el('button', {al: 'unblock', type: 'button', class: 'secondary', text: '모두 풀기'}) : null;
    if (unblock) unblock.onclick = async () => {
      if (!await ask('막은 사람을 모두 풀까요?', '모두 풀기')) return;
      const r = await api.letters('unblock-all', {album: S.album}).catch(() => null);
      if (!r?.ok) { say(note, r?.error || AL_TEXT.applyFail, true); return; }
      S.blocked = 0; paintSettings();
    };
    const url = 'https://' + punyHost(S.host) + '/?letter';
    const copy = el('button', {al: 'copy', type: 'button', class: 'secondary', text: '주소 복사'});
    copy.onclick = async () => { try { await api.copy(url); say(note, AL_TEXT.copied); } catch { say(note, url); } };
    const back = el('button', {al: 'settings-back', type: 'button', class: 'al-back secondary', text: '← 목록'});
    back.onclick = () => setView('list');
    settingsBox.replaceChildren(
      back,
      el('label', {class: 'al-switch-row', for: 'alOn'}, el('span', {text: '편지 받기'}), on),
      el('p', {class: 'hint', text: S.settings?.on === false ? '새 편지를 받지 않아요. 받은 편지는 그대로 있어요.' : '청취자가 추억앨범으로 편지를 보낼 수 있어요.'}),
      el('p', {class: 'al-label', text: '누가 보낼 수 있나요'}),
      el('div', {class: 'al-seg', role: 'radiogroup', 'aria-label': '누가 보낼 수 있나요'}, mode('member', '로그인한 사람만'), mode('anyone', '누구나')),
      el('div', {al: 'blocks', class: 'al-blocks'}, el('span', {text: S.blocked ? `막은 사람 ${S.blocked.toLocaleString('ko-KR')}명` : '막은 사람이 없어요.'}), unblock),
      el('p', {class: 'al-label', text: '편지함 주소'}),
      el('div', {class: 'al-url'}, el('code', {text: url.replace(/^https:\/\//, '')}), copy),
      el('p', {class: 'hint', text: '이 주소로 들어오면 바로 편지 쓰기 창이 열려요. 방송 공지나 프로필에 올려 두세요.'}),
      note);
  }
  gear.onclick = () => { if (S.phase !== 'ready') return; if (S.view === 'settings') { setView('list'); return; } paintSettings(); setView('settings'); };
  restoreBtn.onclick = async () => {
    restoreBtn.disabled = true; say(onairMsg, '');
    try {
      const r = await api.engine('/api/backgrounds/restore', {});
      if (!r?.ok) { say(onairMsg, r?.data?.error || AL_TEXT.restoreFail, true); return; }
      S.temp = false; S.tempHold = 0; S.quietUntil = now() + QUIET_MS; S.onAir = null;
      if (refs) say(refs.msg, AL_TEXT.restored);
    } catch { say(onairMsg, AL_TEXT.restoreFail, true); }
    finally { restoreBtn.disabled = false; paintOnAir(); paintButtons(); }
  };

  // ── 방송 상태(app.js 가 1초마다 jun-input-status) ──
  win.addEventListener('jun-input-status', ({detail: s}) => {
    const live = s?.broadcast?.state === 'streaming', ready = Boolean(s?.bridge?.transportReady);
    const temp = s?.broadcast?.currentBackground?.temporary === true;
    const speed = live !== S.live;
    S.live = live; S.ready = ready;
    if (!live) { S.temp = false; S.onAir = null; S.liveNext = 0; S.readNext = 0; }
    else if (temp) { if (now() >= S.quietUntil) S.temp = true; }
    else if (now() >= S.tempHold) { S.temp = false; S.onAir = null; }
    paintOnAir(); paintButtons();
    if (speed) schedule();
    retryRead();
    pingLive();
  });

  return {
    read, poll, schedule,
    shown: () => { if (S.phase === 'ready') void loadList(); else if (S.phase !== 'start') void read().catch(() => {}); },
    phase: () => S.phase,
    stop: () => { S.stopped = true; clearTimer(S.timer); }
  };
}

// 송출 창: 편지함 탭 안 칸 바꾸기 [스푼 투표·편지함] [추억앨범 편지함] — 두 칸의 hidden 만 바꾼다.
if (typeof document !== 'undefined' && document.getElementById('albumLetters')) {
  const root = document.getElementById('albumLetters'), spoon = document.getElementById('spoonPlay');
  const tabSpoon = document.getElementById('lettersSpoonTab'), tabAlbum = document.getElementById('lettersAlbumTab');
  const count = tabAlbum?.querySelector('.al-count');
  const m = setupAlbumLetters(root);
  const pick = (album) => {
    root.hidden = !album; if (spoon) spoon.hidden = album;
    tabSpoon?.setAttribute('aria-selected', String(!album)); tabAlbum?.setAttribute('aria-selected', String(album));
    if (album) m.shown();
  };
  if (tabSpoon) tabSpoon.onclick = () => pick(false);
  const checkAlbum = async () => {
    const plan=(await passView())?.plan;
    markMenu(tabAlbum,'album',plan);
    if(plan?.album===false && !root.hidden)pick(false);
    return plan?.album!==false;
  };
  if(tabAlbum){
    tabAlbum.onclick=async()=>{if(await checkAlbum())pick(true);else preview('album');};
    void checkAlbum();
    setInterval(()=>void checkAlbum(),PASS_VIEW_MS);
  }
  addEventListener('jun-album-letters', (e) => { const n = Number(e?.detail?.count) || 0; if (count) { count.textContent = n ? String(n) : ''; count.hidden = !n; } });
  void m.read().then(() => { if (m.phase() === 'unavailable' && tabAlbum) { tabAlbum.hidden = true; pick(false); } }).catch(() => {});
}
