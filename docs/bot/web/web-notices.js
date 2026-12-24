// 휴대폰 주요공지(2026-12-23): PC 본체의 app/desktop/major-notices.cjs 를 그대로 써요. 거르는 규칙 · 주소 · 읽은 표시 코드는 그 파일 하나예요.
//  만들기 도구(tools/build-web-screen.mjs)가 아래 자리표에 그 파일을 넣어요. 여기서는 PC 파일 저장 대신 휴대폰 저장소(localStorage)만 이어 줘요.
//  저장소가 막혀 있으면 이번에 켠 동안만 기억해요. web-bridge.js 가 root.MUNCHKIN_NOTICES 로 써요.
(function (root) {
  if (!root.MUNCHKIN_WEB) return;
  var KEY = 'munchkin-web:', temp = {};
  var disk = {
    mkdir: async function () {},
    writeFile: async function (file, text) { temp[file] = String(text); },
    rename: async function (from, to) { var text = temp[from]; delete temp[from]; temp[to] = text; root.localStorage.setItem(KEY + to, text); },
    readFile: async function (file) { var text = root.localStorage.getItem(KEY + file); if (text === null) throw Error('ENOENT'); return text; }
  };
  var parts = {
    'node:fs/promises': disk,
    'node:path': {join: function () { return [].slice.call(arguments).filter(Boolean).join('/'); }},
    // sha1 은 목록이 바뀌었는지 견주는 데만 써서 글 그대로 견줘요
    'node:crypto': {randomBytes: function () { return {toString: function () { return Math.random().toString(16).slice(2, 10); }}; },
      createHash: function () { var all = ''; return {update: function (s) { all += s; return this; }, digest: function () { return all; }}; }}
  };
  var module = {exports: {}};
  (function (module, exports, require) {
'use strict';
// 주요공지(2026-12-19 지원 님 "우리 무무스튜디오 프로그램에 주요공지 메뉴 하나 만들고 그곳에서 공지사항 볼 수 있게 해 공지사항 올릴 때 마다 업데이트 할 순 없으니까."): 무무스튜디오만(main.cjs startMajorNotices).
//  공지 글은 앱 밖, 먼치킨.com 의 정적 파일 하나(https://먼치킨.com/mumu/notices.json — GitHub Pages)에서 받는다. 새 공지는 그 파일에 한 덩이를 더하고 사이트만 올리면 된다(앱 업데이트 없음).
//  쓰는 법: 저장소 docs/20261219-major-notices.md.
//  "알려진 문제" 알림(notice-board.cjs — 서버가 자동으로 넣고 한 번 뜨는 창)과는 다른 것: 이것은 DJ가 메뉴를 열어 읽는 게시판이고, 저절로 뜨지 않는다(새 글 수만 단추에 보인다).
//  받은 목록은 기록 폴더 major-notices.json 에 남긴다 → 인터넷이 안 될 때도 마지막으로 받은 공지를 보여 준다. 읽은 공지 번호도 같은 파일(새 글 표시).
//  서버에 닿지 못하거나 답이 이상하면 조용히(던지지 않는다 — 지난 목록 그대로, offline 표시). 파일이 아직 없으면(404) 공지 없음.
//  사진(12/19 지원 님 "공지 게시판에 사진 올릴 수 있어?" → 시안 "아니 그런거 말고 그냥 게시판 형식 말이야" → "ㄱㄱ"):
//   글 안에 한 줄로 `[사진: img/파일.png]`(먼치킨.com/mumu/ 아래 경로, 또는 그 전체 주소)를 쓰면 그 자리에 사진이 들어간다.
//   사진은 먼치킨.com/mumu/ 아래 그림 파일(png·jpg·jpeg·webp·gif)만 — 다른 주소·틀린 줄은 빼 버린다(글로도 안 보인다). 한 글에 20장까지.
//   0.1.6 까지는 사진 줄을 글자로 보여 주므로, 사진이 든 글은 새 파일(notices-v2.json)에 두고 사이트 도구가 사진 줄을 뺀 notices.json 을 만든다.
//   새 파일이 아직 없으면(404) 예전 notices.json 을 읽는다.
//  운영자가 직접 쓰는 공지(12/21 지원 님 "공지사항 내가 직접 쓰고 고치고 사진도 넣고 삭제할 수 있고 고정도 할 수 있게 해줘"):
//   먼저 Supabase 표 jl_mumu_notices(공개 읽기 · 공개 키 account-config.json apiKey)를 읽고, 안 되면(표 없음·서버 문제·인터넷 없음) 위 정적 파일, 그것도 안 되면 기록 폴더에 남은 것.
//   쓰는 곳: 운영자 앱 한이준.com/ops/ "무무 공지" 탭(운영자만 · 함수 bakje-notices). 고정(pinned) 글은 맨 위에 '고정' 표시. 사진은 공지 사진 버킷(mumu-notices) 공개 주소도 받는다 — 다른 주소는 그대로 막는다.
//  값: 기다리는 시간 8초 · 답 크기 128KB · 공지 50개 · 제목 80자 · 글 4000자 · 사진 20장 · 읽은 번호 300개.
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const HOME = 'https://xn--s22bu18a0ub.com/mumu/';
const NOTICES_URL = HOME + 'notices-v2.json', OLD_NOTICES_URL = HOME + 'notices.json';
const SB = 'https://aksegkhhugqvvaidgvro.supabase.co';
// 공개 역할은 이 열만 읽을 수 있어요(박제관 이주 글 20261221_mumu_notices.sql 의 열 단위 권한). 지운 글은 표의 읽기 정책이 빼므로 deleted_at 으로 거르지 않아요(거르면 권한 오류).
const REST_URL = SB + '/rest/v1/jl_mumu_notices?select=id,date,title,body,important,pinned,program,until&order=pinned.desc,important.desc,date.desc,id.desc&limit=50';
const BUCKET_BASE = SB + '/storage/v1/object/public/mumu-notices/';
const API_KEY = (() => { try { const k = require('./account-config.json').apiKey; return typeof k === 'string' && /^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(k) ? k : ''; } catch { return ''; } })();
const MAX_PHOTOS = 20;
// 사진 줄: [사진: 경로] — 경로는 mumu/ 아래 상대 경로이거나 https://먼치킨.com/mumu/… 전체 주소
const PHOTO_LINE = /^\[사진\s*:\s*(\S+?)\s*\]$/;
const PHOTO_PATH = /^(?!.*\.\.)(?!\/)[A-Za-z0-9][A-Za-z0-9._\/-]{0,199}\.(?:png|jpe?g|webp|gif)$/i;
// 사진 줄의 경로 → 먼치킨.com/mumu/ 아래 전체 주소, 또는 공지 사진 버킷 공개 주소(틀리면 null)
function photoUrl(raw) {
  let p = String(raw || '').trim();
  if (p.startsWith(BUCKET_BASE)) { const rest = p.slice(BUCKET_BASE.length); return PHOTO_PATH.test(rest) ? BUCKET_BASE + rest : null; }
  for (const origin of ['https://xn--s22bu18a0ub.com/mumu/', 'https://먼치킨.com/mumu/']) if (p.startsWith(origin)) { p = p.slice(origin.length); break; }
  if (/^[a-z]+:/i.test(p) || p.startsWith('//')) return null;
  return PHOTO_PATH.test(p) ? HOME + p : null;
}
// 글 안 사진 줄을 바른 전체 주소로 바꾸고, 틀린 사진 줄·넘친 사진은 뺀다 → {body, photos}
function shapeBody(body) {
  let photos = 0;
  const lines = [];
  for (const line of body.split('\n')) {
    const m = PHOTO_LINE.exec(line.trim());
    if (!m) { lines.push(line); continue; }
    const url = photoUrl(m[1]);
    if (url && photos < MAX_PHOTOS) { photos++; lines.push(`[사진: ${url}]`); }
  }
  return {body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(), photos};
}
const FILE = 'major-notices.json', WAIT_MS = 8000, MAX_BYTES = 131072, MAX_ITEMS = 50, KEEP_READ = 300;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
// 프로그램마다 볼 글(2026-12-23 봇에도 줌): 무무는 studio·all(표시가 없는 옛 글도 무무 것), 봇은 bot·all 만
const PROGRAMS = {studio: new Set([undefined, 'studio', 'all']), bot: new Set(['bot', 'all'])};

// 제어 문자를 빼고(줄바꿈은 둔다) 길이를 자른다
const clean = (v, n) => String(v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
const validDate = (s) => {
  const m = DATE_RE.exec(String(s || ''));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};
// 파일 속 공지 한 덩이 → 화면에 넘길 모양(틀리면 null)
//  {id:"20261219-hello", date:"2026-12-19", title:"…", body:"…(사진 줄 [사진: img/a.png] 가능)", important?:true, program?:"studio"|"all", until?:"2027-01-31"}
function shapeNotice(r, program = 'studio') {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !ID_RE.test(r.id) || !validDate(r.date) || typeof r.title !== 'string') return null;
  if (!PROGRAMS[program].has(r.program)) return null;
  if (r.until !== undefined && r.until !== null && !validDate(r.until)) return null;
  const title = clean(r.title, 80), {body, photos} = shapeBody(typeof r.body === 'string' ? clean(r.body, 4000) : '');
  if (!title) return null;
  return {id: r.id, date: r.date, title, body, important: r.important === true, pinned: r.pinned === true, until: r.until || null, photo: photos > 0};
}
// 한국 날짜(YYYY-MM-DD) — 끝나는 날(until)은 그날까지 보인다
const koreaDay = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
// 받은 글 전체 → 공지 목록(고정 먼저, 그다음 중요, 그 안에서 새 날짜 먼저 · 같은 번호는 앞의 것만). 모양이 틀리면 null
function parseNotices(text, now = Date.now(), program = 'studio') {
  let d;
  try { d = JSON.parse(text); } catch { return null; }
  const rows = Array.isArray(d) ? d : Array.isArray(d?.notices) ? d.notices : null;
  if (!rows) return null;
  const today = koreaDay(now), seen = new Set(), out = [];
  for (const r of rows.slice(0, MAX_ITEMS * 2)) {
    const n = shapeNotice(r, program);
    if (!n || seen.has(n.id) || (n.until && n.until < today)) continue;
    seen.add(n.id); out.push(n);
  }
  return sortNotices(out).slice(0, MAX_ITEMS);
}
const sortNotices = (list) => [...list].sort((a, b) => ((b.pinned === true) - (a.pinned === true)) || (b.important - a.important) || b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

class MajorNotices {
  // dir: 기록 폴더(userData) · url: 공지 파일 주소 · restUrl·apiKey: 운영자 공지 표(빈 값이면 건너뜀) · fetchImpl·now: 시험용
  // program: 'studio'(무무) · 'bot'. 봇은 표에서 제 글만 달라고 한다(무무 글이 50개를 채워도 밀리지 않게)
  constructor({program = 'studio', dir, url = NOTICES_URL, oldUrl = OLD_NOTICES_URL, restUrl = REST_URL, apiKey = API_KEY, fetchImpl = fetch, now = Date.now}) {
    if (program === 'bot' && restUrl) restUrl += '&program=in.(bot,all)';
    Object.assign(this, {program, dir, url, oldUrl, restUrl, apiKey, fetch: fetchImpl, now});
    this.list = []; this.read = []; this.loaded = false; this.fetchedAt = 0; this.offline = false; this.asking = null;
  }
  file() { return path.join(this.dir, FILE); }
  async load() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const v = JSON.parse(await fsp.readFile(this.file(), 'utf8'));
      if (Array.isArray(v?.notices)) this.list = sortNotices(v.notices.map((n) => shapeNotice({...n, program: this.program}, this.program)).filter(Boolean)).slice(0, MAX_ITEMS);
      if (Array.isArray(v?.read)) this.read = v.read.filter((x) => typeof x === 'string' && ID_RE.test(x)).slice(-KEEP_READ);
      if (Number.isFinite(v?.fetchedAt)) this.fetchedAt = v.fetchedAt;
    } catch { /* 없거나 망가진 파일: 빈 목록으로(다음에 저장할 때 바뀐다) */ }
  }
  async save() {
    try {
      await fsp.mkdir(this.dir, {recursive: true});
      const tmp = this.file() + '.tmp-' + crypto.randomBytes(4).toString('hex');
      await fsp.writeFile(tmp, JSON.stringify({v: 1, fetchedAt: this.fetchedAt, notices: this.list, read: this.read}));
      await fsp.rename(tmp, this.file());
    } catch { /* 저장하지 못해도 이번 실행에서는 그대로 쓴다 */ }
  }
  // 서버에 묻는다 → {ok, changed}(changed: 목록이나 새 글 수가 바뀌었다 — 본체가 화면에 알린다). 겹쳐 부르면 하나만 돈다.
  refresh() {
    if (!this.asking) this.asking = this.ask().finally(() => { this.asking = null; });
    return this.asking;
  }
  async ask() {
    await this.load();
    const before = this.key();
    let list = await this.askTable();
    const fromTable = Array.isArray(list), tableUsed = Boolean(this.restUrl && this.apiKey);
    if (!list) try {
      const get = (url) => this.fetch(url, {method: 'GET', redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(WAIT_MS)});
      let response = await get(this.url);
      // 새 파일(사진 든 글)이 아직 없으면 예전 파일
      if (response.status === 404 && this.oldUrl && this.oldUrl !== this.url) response = await get(this.oldUrl);
      if (response.status === 404) list = [];
      else if (!response.ok) throw Error('HTTP ' + response.status);
      else {
        const text = await response.text();
        if (text.length > MAX_BYTES) throw Error('TOO_BIG');
        list = parseNotices(text, this.now(), this.program);
        if (!list) throw Error('BAD_FILE');
      }
    } catch {
      this.offline = true;
      return {ok: false, changed: false};
    }
    // 표를 읽으려다 못 했고(표가 기준) 정적 파일은 빈 목록이면, 받아 둔 공지를 비우지 않고 그대로 둔다(인터넷·서버 문제로 본다).
    //  표가 정상으로 빈 목록([])을 준 것은 진짜 '공지 없음'이라 위에서 그대로 비운다.
    if (!fromTable && tableUsed && !list.length && this.list.length) {
      this.offline = true;
      return {ok: false, changed: false};
    }
    this.offline = false; this.list = list; this.fetchedAt = this.now();
    await this.save();
    return {ok: true, changed: this.key() !== before};
  }
  // 운영자 공지 표(Supabase REST) → 목록, 안 되면 null(정적 파일로 넘어간다). 빈 표([])도 바른 답이다.
  async askTable() {
    if (!this.restUrl || !this.apiKey) return null;
    try {
      const response = await this.fetch(this.restUrl, {method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(WAIT_MS),
        headers: {apikey: this.apiKey, Accept: 'application/json'}});
      if (!response.ok) return null;
      const text = await response.text();
      if (text.length > MAX_BYTES) return null;
      return parseNotices(text, this.now(), this.program);
    } catch { return null; }
  }
  // 목록이 바뀌었는지 보는 열쇠: 번호·안 읽음뿐 아니라 고정·중요·제목·글이 바뀌어도(운영자가 고치면) 화면을 다시 그린다
  key() { return crypto.createHash('sha1').update(JSON.stringify(this.list.map((n) => [n.id, this.read.includes(n.id), n.pinned === true, n.important, n.title, n.body]))).digest('hex'); }
  // 지금 보일 것(끝나는 날이 지난 것은 뺀다)
  current() { const today = koreaDay(this.now()); return this.list.filter((n) => !n.until || n.until >= today); }
  // 화면에 넘기는 것: 공지 목록(새 글 표시 포함) · 새 글 수 · 받은 적 있는지 · 지금 인터넷이 안 되는지
  view() {
    const notices = this.current().map(({id, date, title, body, important, pinned, photo}) => ({id, date, title, body, important, pinned: pinned === true, photo: photo === true, unread: !this.read.includes(id)}));
    return {notices, unread: notices.filter((n) => n.unread).length, fetched: this.fetchedAt > 0, offline: this.offline};
  }
  // 오래됐으면(maxAgeMs 보다) 다시 묻고 view 를 돌려준다 — 메뉴를 열 때
  async open(maxAgeMs = 60000) {
    await this.load();
    if (!this.fetchedAt || this.offline || this.now() - this.fetchedAt > maxAgeMs) await this.refresh();
    return this.view();
  }
  // 읽음 표시(본문을 열었을 때). 모르는 번호는 무시
  async markRead(id) {
    await this.load();
    if (typeof id !== 'string' || !ID_RE.test(id) || this.read.includes(id) || !this.list.some((n) => n.id === id)) return this.view();
    this.read = [...this.read, id].slice(-KEEP_READ);
    await this.save();
    return this.view();
  }
}
module.exports = {MajorNotices, parseNotices, shapeNotice, photoUrl, NOTICES_URL, OLD_NOTICES_URL, REST_URL, BUCKET_BASE};

  })(module, module.exports, function (name) { if (parts[name]) return parts[name]; throw Error('없는 부품 ' + name); });
  root.MUNCHKIN_NOTICES = module.exports;
})(typeof window !== 'undefined' ? window : globalThis);
