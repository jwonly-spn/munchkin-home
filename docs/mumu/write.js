// 무무스튜디오 주요공지 쓰기 — 운영자만(2026-12-21 지원 님 "공지사항 내가 직접 쓰고 고치고 사진도 넣고 삭제할 수 있고 고정도 할 수 있게 해줘").
//  로그인: 먼치킨.com 회원 로그인(album.js 와 같은 localStorage mk_session). 운영자 판정은 서버(bakje-notices → bj_members.is_admin).
//  쓰기·고치기·지우기·고정·사진 올리기 = 함수 bakje-notices. 무무 앱은 표 jl_mumu_notices 를 바로 읽어요(앱 업데이트 없음).
//  사진: 고른 사진을 이 브라우저에서 줄이고(긴 변 1600px · 위치 정보 빠짐) 서명 주소로 올린 뒤 글에 [사진: 주소] 한 줄을 넣어요. GIF 는 그대로.
//  미리 보기(이 PC 127.0.0.1 · ?mock=1): 가짜 서버로만 — 진짜 서버에 아무것도 보내지 않아요.
const SB = 'https://aksegkhhugqvvaidgvro.supabase.co';
const KEY = 'sb_publishable_45cIqG4dGLSlev-rmNiVDg_uG8szVzD';
const FN = SB + '/functions/v1/bakje-notices';
const BUCKET = 'mumu-notices';
const PUBLIC_BASE = `${SB}/storage/v1/object/public/${BUCKET}/`;
const MAX_TITLE = 80, MAX_BODY = 4000, MAX_PHOTOS = 20, MAX_SIDE = 1600, MAX_FILE = 5 * 1024 * 1024;
const LOCAL = typeof location !== 'undefined' && ['127.0.0.1', 'localhost'].includes(location.hostname);
const MOCK = LOCAL && new URLSearchParams(location.search).has('mock');
const PHOTO_LINE = /^\[사진\s*:\s*(\S+?)\s*\]$/;
const PHOTO_PATH = /^(?!.*\.\.)(?!\/)[A-Za-z0-9][A-Za-z0-9._/-]{0,199}\.(?:png|jpe?g|webp|gif)$/i;

const $main = typeof document === 'undefined' ? null : document.getElementById('nw-main');
const S = {token: '', notices: [], edit: null, dirty: false};

// ---------- 작은 도우미 ----------
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
}
const token = () => { try { return localStorage.getItem('mk_session') || ''; } catch { return ''; } };
const koreaDay = (ms = Date.now()) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
const dayText = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? `${+m[1] === +koreaDay().slice(0, 4) ? '' : m[1] + '년 '}${+m[2]}월 ${+m[3]}일` : ''; };
// 사진 줄 주소 → 보여 줄 주소(버킷 공개 주소 · 먼치킨.com/mumu/ 아래 그림만)
export function photoSrc(raw) {
  let p = String(raw || '').trim();
  if (p.startsWith(PUBLIC_BASE)) return PHOTO_PATH.test(p.slice(PUBLIC_BASE.length)) ? p : null;
  for (const o of ['https://xn--s22bu18a0ub.com/mumu/', 'https://먼치킨.com/mumu/']) if (p.startsWith(o)) { p = p.slice(o.length); break; }
  if (/^[a-z]+:/i.test(p) || p.startsWith('//')) return null;
  return PHOTO_PATH.test(p) ? '/mumu/' + p : null;
}
// 문장 끝(. ? ! 와 같은 끝맺음) 뒤에 글이 이어지면 줄을 바꿔요 — 사진 줄·빈 줄은 그대로
export function breakSentences(text) {
  return String(text || '').split('\n').map((line) => PHOTO_LINE.test(line.trim()) ? line : line.replace(/([.?!。？！…]+["')\]」』]*)[ \t]+(?=\S)/g, '$1\n')).join('\n');
}
export const photoCount = (body) => String(body || '').split('\n').filter((l) => PHOTO_LINE.test(l.trim())).length;
// 본문 → 미리 보기 덩이(무무 앱 게시판과 같은 규칙: 빈 줄로 문단, 사진 줄은 사진)
export function blocks(body) {
  const out = [];
  for (const para of String(body || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    let lines = [];
    for (const raw of para.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const m = PHOTO_LINE.exec(line);
      if (!m) { lines.push(line); continue; }
      if (lines.length) out.push({text: lines});
      lines = [];
      const src = photoSrc(m[1]);
      out.push(src ? {photo: src} : {bad: line});
    }
    if (lines.length) out.push({text: lines});
  }
  return out;
}

// ---------- 서버 ----------
async function call(action, body = {}) {
  if (MOCK) return mock(action, body);
  let res;
  try {
    res = await fetch(FN, {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'application/json', apikey: KEY, 'x-bj-session': S.token}, body: JSON.stringify({action, ...body})});
  } catch { throw Object.assign(Error('인터넷 연결을 확인해 주세요.'), {status: 0}); }
  let j = null;
  try { j = await res.json(); } catch { /* 아래에서 */ }
  if (!res.ok || !j?.ok) throw Object.assign(Error(j?.error || `잠깐 문제가 생겼어요 (${res.status}). 다시 해 주세요.`), {status: res.status});
  return j;
}
async function putPhoto(up, blob) {
  if (MOCK) return;
  let res;
  try {
    res = await fetch(`${SB}/storage/v1/object/upload/sign/${BUCKET}/${up.path}?token=${encodeURIComponent(up.token)}`, {
      method: 'PUT', body: blob, headers: {apikey: KEY, 'Content-Type': blob.type, 'cache-control': 'max-age=31536000', 'x-upsert': 'false'}});
  } catch { throw Error('사진을 올리지 못했어요. 인터넷 연결을 확인해 주세요.'); }
  if (!res.ok) throw Error(`사진을 올리지 못했어요 (${res.status}). 다시 해 주세요.`);
}
// 미리 보기용 가짜 서버(이 PC 에서 ?mock=1 일 때만)
const M = {rows: [
  {id: '20261221-hello1', date: koreaDay(), title: '주요공지를 직접 쓸 수 있어요', body: '이제 운영자가 이 화면에서 공지를 써요.\n앱 업데이트 없이 바로 보여요.', important: false, pinned: true, until: null},
  {id: '20261220-check2', date: '2026-12-20', title: '방송 전에 꼭 확인해 주세요', body: '마이크 연결을 먼저 확인해 주세요.', important: true, pinned: false, until: null}
]};
async function mock(action, b) {
  await new Promise((r) => setTimeout(r, 120));
  const sorted = () => M.rows.filter((r) => !r.deleted).sort((a, c) => (c.pinned - a.pinned) || (c.important - a.important) || c.date.localeCompare(a.date));
  if (action === 'me') return {ok: true, admin: true};
  if (action === 'list') return {ok: true, notices: sorted().map((r) => ({...r}))};
  if (action === 'save') {
    const row = {title: b.title.trim(), body: b.body.trim(), important: !!b.important, pinned: !!b.pinned, until: b.until || null, date: b.date || koreaDay()};
    if (b.id) { Object.assign(M.rows.find((r) => r.id === b.id), row); return {ok: true, notice: M.rows.find((r) => r.id === b.id)}; }
    const n = {id: row.date.replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 8), ...row}; M.rows.push(n); return {ok: true, notice: n};
  }
  if (action === 'pin') { const r = M.rows.find((x) => x.id === b.id); r.pinned = b.pinned; return {ok: true, notice: r}; }
  if (action === 'delete') { M.rows.find((x) => x.id === b.id).deleted = true; return {ok: true, id: b.id}; }
  if (action === 'photo') return {ok: true, upload: {path: 'n/mock.jpg', token: 't', publicUrl: '/mumu-mark.png'}};
  throw Error('모르는 일');
}

// ---------- 사진 줄이기 ----------
async function shrink(file) {
  if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name)) throw Error('사진 파일만 넣을 수 있어요.');
  if (file.type === 'image/gif') { if (file.size > MAX_FILE) throw Error('GIF 는 5MB 까지예요.'); return file; }
  let img;
  try { img = await createImageBitmap(file, {imageOrientation: 'from-image'}); }
  catch {
    img = await new Promise((ok, no) => { const i = new Image(); const u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(Error('이 사진은 열 수 없어요. 다른 사진으로 해 주세요.')); }; i.src = u; });
  }
  const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight;
  const k = Math.min(1, MAX_SIDE / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close?.();
  for (const q of [0.86, 0.75, 0.6]) {
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
    if (blob && blob.size <= MAX_FILE) return blob;
  }
  throw Error('사진이 너무 커요. 다른 사진으로 해 주세요.');
}

// ---------- 화면 ----------
function show(...kids) { $main.textContent = ''; $main.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); window.scrollTo(0, 0); }
const note = (text, kind = '') => h('p', {class: 'nw-note' + (kind ? ' is-' + kind : ''), role: kind === 'bad' ? 'alert' : 'status', text});
function chips(n) {
  return h('span', {class: 'nw-chips'},
    n.pinned ? h('span', {class: 'nw-chip is-pin', text: '고정'}) : null,
    n.important ? h('span', {class: 'nw-chip is-imp', text: '중요'}) : null,
    n.until ? h('span', {class: 'nw-chip', text: `${dayText(n.until)}까지`}) : null);
}
async function busy(btn, out, job) {
  if (btn.disabled) return;
  const label = btn.textContent;
  btn.disabled = true; btn.setAttribute('aria-busy', 'true');
  out.textContent = '';
  try { await job(); }
  catch (e) {
    if (e.status === 401) return needLogin();
    if (e.status === 403) return notAdmin();
    out.replaceChildren(note(e.message || '잠깐 문제가 생겼어요.', 'bad'));
  } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = label; }
}

function needLogin() {
  document.getElementById('nw-who').hidden = true;
  show(h('section', {class: 'nw-card nw-center'},
    h('h1', {class: 'nw-h1', text: '로그인이 필요해요'}),
    h('p', {class: 'nw-lead'}, '먼치킨.com 에서 운영자 계정으로 로그인해 주세요.', h('br'), '로그인한 뒤 이 페이지로 다시 오면 돼요.'),
    h('a', {class: 'nw-btn is-main', href: '/album/', text: '먼치킨.com 로그인하러 가기'})));
}
function notAdmin() {
  document.getElementById('nw-who').hidden = true;
  show(h('section', {class: 'nw-card nw-center'},
    h('h1', {class: 'nw-h1', text: '운영자만 쓸 수 있어요'}),
    h('a', {class: 'nw-btn', href: '/', text: '먼치킨.com 으로'})));
}

async function listView(msg) {
  S.edit = null; S.dirty = false;
  const out = h('div', {class: 'nw-out'});
  const newBtn = h('button', {class: 'nw-btn is-main', type: 'button', text: '새 공지 쓰기', onclick: () => editView(null)});
  const box = h('div', {class: 'nw-list'}, h('p', {class: 'nw-state', text: '불러오는 중이에요.'}));
  show(h('div', {class: 'nw-head'},
    h('div', null, h('h1', {class: 'nw-h1', text: '주요공지'}), h('p', {class: 'nw-sub', text: '무무스튜디오 주요공지 메뉴에 바로 보여요.'})),
    newBtn), msg ? note(msg, 'ok') : null, out, box);
  try {
    S.notices = (await call('list')).notices || [];
  } catch (e) {
    if (e.status === 401) return needLogin();
    if (e.status === 403) return notAdmin();
    box.replaceChildren(note(e.message, 'bad'), h('button', {class: 'nw-btn', type: 'button', text: '다시 불러오기', onclick: () => listView()}));
    return;
  }
  if (!S.notices.length) { box.replaceChildren(h('p', {class: 'nw-state', text: '아직 쓴 공지가 없어요.'})); return; }
  box.replaceChildren(...S.notices.map((n) => {
    const st = h('div', {class: 'nw-row-out'});
    const pinBtn = h('button', {class: 'nw-btn is-small', type: 'button', text: n.pinned ? '고정 풀기' : '맨 위에 고정',
      onclick: () => { const was = n.pinned === true; busy(pinBtn, st, async () => { await call('pin', {id: n.id, pinned: !was}); await listView(was ? '고정을 풀었어요.' : '맨 위에 고정했어요.'); }); }});
    const delBtn = h('button', {class: 'nw-btn is-small is-danger', type: 'button', text: '지우기',
      onclick: () => {
        if (!confirm(`"${n.title}" 공지를 지울까요?\n무무스튜디오 주요공지에서 바로 사라져요.`)) return;
        busy(delBtn, st, async () => { await call('delete', {id: n.id}); await listView('공지를 지웠어요.'); });
      }});
    return h('article', {class: 'nw-row' + (n.pinned ? ' is-pin' : '')},
      h('div', {class: 'nw-row-top'}, chips(n), h('span', {class: 'nw-date', text: dayText(n.date)})),
      h('h2', {class: 'nw-row-title', text: n.title}),
      h('p', {class: 'nw-row-body', text: n.body.split('\n').filter((l) => l.trim() && !PHOTO_LINE.test(l.trim())).slice(0, 2).join(' ') + (photoCount(n.body) ? `  · 사진 ${photoCount(n.body)}장` : '')}),
      h('div', {class: 'nw-row-acts'}, h('button', {class: 'nw-btn is-small', type: 'button', text: '고치기', onclick: () => editView(n)}), pinBtn, delBtn),
      st);
  }));
}

function editView(n) {
  S.edit = n; S.dirty = false;
  const out = h('div', {class: 'nw-out'});
  const title = h('input', {id: 'nw-title', class: 'nw-input', maxlength: String(MAX_TITLE), autocomplete: 'off', placeholder: '예: 0.1.14 업데이트 안내', value: n?.title || ''});
  const body = h('textarea', {id: 'nw-body', class: 'nw-input nw-area', maxlength: String(MAX_BODY), rows: '12', placeholder: '쉬운 말로 짧게 써 주세요.\n문장이 끝나면 줄을 바꿔요.'});
  body.value = n?.body || '';
  const count = h('span', {class: 'nw-count', 'aria-live': 'polite'});
  const imp = h('input', {type: 'checkbox', id: 'nw-imp', checked: n?.important === true});
  const pin = h('input', {type: 'checkbox', id: 'nw-pin', checked: n?.pinned === true});
  const until = h('input', {type: 'date', id: 'nw-until', class: 'nw-input nw-date-in', value: n?.until || '', min: n?.date || koreaDay()});
  const file = h('input', {type: 'file', accept: 'image/*', multiple: true, class: 'nw-file', id: 'nw-file', tabindex: '-1', 'aria-hidden': 'true'});
  const photoOut = h('div', {class: 'nw-out'});
  const photoBtn = h('button', {class: 'nw-btn', type: 'button', text: '사진 넣기', onclick: () => file.click()});
  const tidyBtn = h('button', {class: 'nw-btn', type: 'button', text: '문장마다 줄 바꾸기',
    onclick: () => { const v = breakSentences(body.value); if (v !== body.value) { body.value = v; changed(); } }});
  const preview = h('div', {class: 'nw-preview', hidden: true});
  const prevBtn = h('button', {class: 'nw-btn', type: 'button', text: '미리 보기', 'aria-expanded': 'false',
    onclick: () => { const open = preview.hidden; preview.hidden = !open; prevBtn.setAttribute('aria-expanded', String(open)); prevBtn.textContent = open ? '미리 보기 닫기' : '미리 보기'; if (open) drawPreview(); }});
  function drawPreview() {
    const kids = [];
    for (const b of blocks(body.value)) {
      if (b.photo) { const img = h('img', {class: 'nw-pv-photo', src: b.photo, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer'}); img.addEventListener('error', () => img.replaceWith(note('사진을 불러오지 못했어요. 앱에서도 이 사진은 빠져요.', 'bad')), {once: true}); kids.push(img); }
      else if (b.bad) kids.push(note(`이 사진 줄은 앱에 안 보여요: ${b.bad}`, 'bad'));
      else kids.push(h('p', null, ...b.text.flatMap((l, i) => i ? [h('br'), l] : [l])));
    }
    preview.replaceChildren(
      h('p', {class: 'nw-pv-label', text: '무무스튜디오에서 이렇게 보여요'}),
      h('div', {class: 'nw-pv-meta'}, chips({pinned: pin.checked, important: imp.checked, until: until.value}), h('span', {class: 'nw-date', text: dayText(n?.date || koreaDay())})),
      h('h2', {class: 'nw-pv-title', text: title.value.trim() || '(제목)'}),
      h('div', {class: 'nw-pv-body'}, ...(kids.length ? kids : [h('p', {class: 'nw-state', text: '(글이 아직 없어요)'})])));
  }
  function changed() {
    S.dirty = true;
    const photos = photoCount(body.value);
    count.textContent = `${body.value.length.toLocaleString()} / ${MAX_BODY.toLocaleString()}자 · 사진 ${photos} / ${MAX_PHOTOS}장`;
    count.classList.toggle('is-over', body.value.length > MAX_BODY || photos > MAX_PHOTOS);
    if (!preview.hidden) drawPreview();
  }
  for (const x of [title, body]) x.addEventListener('input', changed);
  for (const x of [imp, pin, until]) x.addEventListener('change', changed);
  changed(); S.dirty = false;
  // 마지막 글자 커서 자리(사진 단추를 누르면 글 칸에서 커서가 빠지므로 미리 기억)
  let caret = null;
  for (const ev of ['input', 'keyup', 'click', 'select', 'blur']) body.addEventListener(ev, () => { caret = body.selectionEnd; });
  // 글자 커서 자리에 사진 줄을 한 줄로 넣어요(앞뒤 줄바꿈 맞춤)
  function insertLine(line) {
    const v = body.value, at = caret === null ? v.length : Math.min(caret, v.length);
    const before = v.slice(0, at), after = v.slice(at);
    const pre = before && !before.endsWith('\n') ? '\n' : '', post = after.startsWith('\n') ? '' : '\n';
    body.value = before + pre + line + post + after;
    const pos = (before + pre + line + post).length;
    body.setSelectionRange(pos, pos);
    caret = pos;
    changed();
  }
  file.addEventListener('change', () => {
    const files = [...file.files];
    file.value = '';
    if (!files.length) return;
    busy(photoBtn, photoOut, async () => {
      let i = 0;
      for (const f of files) {
        if (photoCount(body.value) >= MAX_PHOTOS) throw Error(`사진은 한 글에 ${MAX_PHOTOS}장까지예요.`);
        photoBtn.textContent = files.length > 1 ? `사진 올리는 중 (${++i}/${files.length})` : '사진 올리는 중';
        const blob = await shrink(f);
        const {upload} = await call('photo', {type: blob.type});
        await putPhoto(upload, blob);
        insertLine(`[사진: ${upload.publicUrl}]`);
      }
      photoOut.replaceChildren(note(files.length > 1 ? `사진 ${files.length}장을 넣었어요.` : '사진을 넣었어요.', 'ok'));
    });
  });
  const saveBtn = h('button', {class: 'nw-btn is-main', type: 'button', text: n ? '고친 내용 저장' : '공지 올리기',
    onclick: () => busy(saveBtn, out, async () => {
      if (!title.value.trim()) { title.focus(); throw Error('제목을 적어 주세요.'); }
      if (body.value.length > MAX_BODY) { body.focus(); throw Error(`글은 ${MAX_BODY}자까지예요.`); }
      const req = {title: title.value, body: body.value, important: imp.checked, pinned: pin.checked, until: until.value || null};
      if (n) Object.assign(req, {id: n.id, date: n.date});
      await call('save', req);
      S.dirty = false;
      await listView(n ? '고친 내용을 저장했어요.' : '공지를 올렸어요. 무무스튜디오에 30분 안에 보여요.');
    })});
  const back = h('button', {class: 'nw-btn is-ghost', type: 'button', text: '목록으로',
    onclick: () => { if (!S.dirty || confirm('저장하지 않은 글이 있어요. 목록으로 갈까요?')) listView(); }});
  show(
    h('div', {class: 'nw-head'}, h('h1', {class: 'nw-h1', text: n ? '공지 고치기' : '새 공지 쓰기'}), back),
    h('section', {class: 'nw-card nw-form'},
      h('label', {class: 'nw-label', for: 'nw-title', text: '제목'}), title,
      h('div', {class: 'nw-label-row'}, h('label', {class: 'nw-label', for: 'nw-body', text: '글'}), count), body,
      h('div', {class: 'nw-tools'}, photoBtn, tidyBtn, prevBtn), file, photoOut,
      h('p', {class: 'nw-hint'}, '사진은 글자 커서가 있는 자리에 한 줄로 들어가요.', h('br'), '[사진: …] 줄을 지우면 그 사진도 빠져요.'),
      h('div', {class: 'nw-checks'},
        h('label', {class: 'nw-check', for: 'nw-pin'}, pin, h('span', null, h('b', {text: '맨 위에 고정'}), h('small', {text: '목록 맨 위에 늘 보여요.'}))),
        h('label', {class: 'nw-check', for: 'nw-imp'}, imp, h('span', null, h('b', {text: '중요 표시'}), h('small', {text: '‘중요’ 표시가 붙어요.'})))),
      h('label', {class: 'nw-label', for: 'nw-until', text: '보이는 마지막 날 (비워 두면 계속 보여요)'}), until),
    preview, out,
    h('div', {class: 'nw-bar'}, saveBtn));
  title.focus({preventScroll: true});
}

if (typeof window !== 'undefined') window.addEventListener('beforeunload', (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

async function boot() {
  S.token = MOCK ? 'm'.repeat(43) : token();
  if (!/^[-_A-Za-z0-9]{43}$/.test(S.token)) return needLogin();
  try { await call('me'); }
  catch (e) {
    if (e.status === 401) return needLogin();
    if (e.status === 403) return notAdmin();
    show(h('section', {class: 'nw-card nw-center'}, note(e.message, 'bad'), h('button', {class: 'nw-btn', type: 'button', text: '다시 해 보기', onclick: () => boot()})));
    return;
  }
  document.getElementById('nw-who').hidden = false;
  listView();
}
if (typeof document !== 'undefined' && $main) boot();
