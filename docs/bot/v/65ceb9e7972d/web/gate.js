// 먼치킨 웹(휴대폰) 처음 흐름 화면(먼치킨.com/bot/ — index.html, 2026-12-07 웹 봇 계획 5 Task 6).
//  먼치킨.com 로그인 → 이용권 → 처음 안내(munchkin/guide/guide.js — 스푼 연결부터 첫 방송 준비까지) → 관리 화면. 쓰던 분은 바로 관리 화면(2026-12-23 모바일 첫 길).
//  · 안내를 볼지·어디부터 볼지는 서버(/web/me guide)가 쥔다 → 다른 휴대폰에서도 하던 곳부터. 관리 화면의 [이어 하기]·[처음 안내 다시 보기]는 /bot/#guide 로 온다.
//  · 단계 고르기·글은 gate-flow.js(문서 없이 — 시험), 여기는 그리기와 서버 부르기만.
//  · 로그인 = 먼치킨.com 추억앨범과 같은 서버(bakje member · kakao-start)·같은 열쇠(localStorage mk_session·mk_me) — /bot/ 은 먼치킨.com 과 같은 출처라 앨범에서 로그인했으면 그대로 이어진다.
//  · VM(/web/me · 스푼 연결 · 켜기 — API.md v0.4)은 얇은 층(web-shim.js MUNCHKIN_WEB)과 다리 흉내(web-bridge.js studioWindow.spoonLink)를 그대로 쓴다.
//  · 주소의 표(#bjlogin=…)는 읽자마자 주소에서 지운다.
import * as F from './gate-flow.js';
import {BOT_NAME_DEFAULT} from '../manager-note.js';
import {makeImport} from './web-import.js';
import {sameDj} from './same-dj.js';
// 문의 고르기 창(2026-12-12 — 디스코드 / 카카오톡. 주소는 web-bridge.js 가 쥔다)
import {chooseSupport} from '../support-choice.js';

// 먼치킨.com 로그인 서버(만들기 도구가 자리표를 바꿈 — 미리 보기는 가짜) · 공개 키(album.js 와 같은 값)
const BAKJE = 'https://aksegkhhugqvvaidgvro.supabase.co/functions/v1/bakje/';
const KEY = 'sb_publishable_45cIqG4dGLSlev-rmNiVDg_uG8szVzD';
const NO_SESSION = new Set(['signup', 'login', 'ticket']);
const LATER_KEY = 'mk_bot_guide_later';    // 이 기기에서 안내 [나중에 하기]를 누른 회원 — 열 때마다 다시 뜨지 않게(다른 휴대폰에서는 멈춘 곳부터 이어진다)
const FILE_AT = 'mk_bot_file_at';          // 안내에서 [예전 기록 파일이 있어요]를 누른 때 — 스푼에 다녀오면 파일 올리는 화면부터
const ENTER_AT = 'mk_bot_enter_at';        // 이 탭에서 관리 화면으로 넘긴 때(바로 되돌아오면 멈춘다 — gate-flow bounced)
const KAKAO_AT = 'mk_bot_kakao_at';        // [카카오로 로그인]을 누른 때 — 이 표시 없이 온 #bjlogin=… (남이 보낸 링크)은 받지 않는다
const SPOON_END = 'mk_bot_spoon_end';      // 스푼 동의가 연결 없이 끝났으면 spoon.html 이 적은 까닭(denied·failed) — 한 번 쓰고 지운다
const SPOON_AT = 'mk_bot_spoon_at';        // [스푼 연결하기]로 스푼 동의에 간 때(web-bridge.js 가 적음) — 돌아오면 "연결됨"을 기다린다
const LOGOUT_AT = 'mk_bot_logout';         // 관리 화면 [로그아웃]을 누른 때(이 탭 — web-bridge.js 가 적음)
const API_MS = 25000;                      // 안내가 설정을 읽고 적는 데 기다리는 시간(처음 켜는 봇은 준비에 몇 초 걸린다)
const FAIL = '잠시 문제가 생겼어요. 조금 뒤에 다시 해 주세요.';

const web = window.MUNCHKIN_WEB;
const bridge = window.studioWindow;
const root = document.getElementById('gate');
const ls = {
  get(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 그대로 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* 그대로 */ } }
};
// 이 탭에만 적은 것을 한 번 읽고 지운다
function takeTab(k) { try { const v = sessionStorage.getItem(k) || ''; sessionStorage.removeItem(k); return v; } catch { return ''; } }
const S = {step: '', bounce: false, member: null, me: null, error: null, reason: '', note: '', noteBad: false, ageNeed: false, idOpen: false, members: {password: true, kakao: true}, busy: false, waiting: false};
// 다시 그려도 적은 것이 남게(메모리에만 — 저장하지 않음): 만 14세 체크 · 아이디 · 비밀번호
const draft = {age: false, id: '', pw: '', su: {id: '', pw: '', pw2: '', nick: '', all: false, terms: false, privacy: false}};

// ---------- 작은 그리기 도구 ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid);
  return el;
}
// 문장마다 줄을 나눠 한 문단(먼치킨.com 글 규칙)
// 문장마다 줄(먼치킨.com 글 규칙)
const lines = (text) => F.sentences(text).flatMap((s, i) => (i ? [h('br'), s] : [s]));
const para = (cls, text) => h('p', {class: cls}, lines(text));
const button = (text, onclick, cls = 'g-btn') => h('button', {type: 'button', class: cls, onclick, disabled: S.busy || null}, text);
function kakaoMark() {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 18 18'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('class', 'g-kakao-mark');
  el.innerHTML = '<path fill="#000" d="M9 1.6C4.58 1.6 1 4.4 1 7.86c0 2.21 1.47 4.16 3.69 5.27l-.94 3.45c-.08.3.26.55.52.38l4.12-2.72c.2.02.4.02.61.02 4.42 0 8-2.8 8-6.4S13.42 1.6 9 1.6z"/>';
  return el;
}
function say(text, bad = false) { S.note = text || ''; S.noteBad = bad; paint(); }
async function busy(job) {
  if (S.busy) return;
  S.busy = true; S.note = ''; paint();
  try { await job(); } catch (e) { S.note = (e && e.message) || FAIL; S.noteBad = true; } finally { S.busy = false; paint(); }
}

// ---------- 먼치킨.com 로그인 서버(bakje) ----------
async function bakje(path, {method = 'GET', body, auth = false} = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  let res;
  try {
    const qs = method === 'GET' ? '?' + new URLSearchParams({apikey: KEY}) : '';
    const headers = method === 'GET' ? {} : {apikey: KEY, 'Content-Type': 'application/json'};
    if (auth && web.token()) headers['x-bj-session'] = web.token();
    res = await web.nativeFetch(BAKJE + path + qs, {method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal, cache: 'no-store', credentials: 'omit', mode: 'cors'});
  } catch {
    throw Object.assign(Error('인터넷 연결을 확인해 주세요.'), {status: 0});
  } finally { clearTimeout(timer); }
  let data = null;
  try { data = await res.json(); } catch { /* 아래 */ }
  if (!res.ok || !data || !data.ok) throw Object.assign(Error((data && typeof data.error === 'string' && data.error) || FAIL), {status: res.status});
  return data;
}
async function member(action, body = {}) {
  const auth = !NO_SESSION.has(action), used = auth ? web.token() : '';
  try { return await bakje('member', {method: 'POST', body: {action, ...body}, auth}); }
  catch (e) { if (auth && e.status === 401 && web.token() === used) dropSession(); throw e; }   // 묻는 사이 다른 탭에서 새로 로그인했으면 그 로그인은 지우지 않는다
}
function saveMe(m) { if (m && typeof m.id === 'string') ls.set('mk_me', JSON.stringify(m)); else ls.del('mk_me'); }
function savedMe() { try { const m = JSON.parse(ls.get('mk_me') || 'null'); return m && typeof m.id === 'string' ? m : null; } catch { return null; } }
// 로그인이 바뀌면 다음 /web/me 는 기억(3초)을 건너뛰고 새로 묻는다(옛 회원 상태가 잠깐 보이지 않게)
let meFresh = false;
function setSession(token, m) {
  if (!F.TICKET_RE.test(token || '')) throw Error('로그인을 처음부터 다시 해 주세요.');
  ls.set('mk_session', token); saveMe(m); S.member = m || null; meFresh = true;
}
function dropSession() { waitId++; S.waiting = false; ls.del('mk_session'); ls.del('mk_me'); S.member = null; S.me = null; draft.pw = ''; meFresh = true; importBox = null; }
let cfg = null;
async function loadMembersConfig() {
  try { const m = (await bakje('members-config')).members; S.members = {password: m?.password !== false, kakao: m?.kakao === true}; }
  catch { S.members = {password: true, kakao: true}; }
}
// 카카오로(먼치킨.com 과 같은 길 — 돌아올 곳은 /bot/). age14 = 처음 가입이면 꼭 필요한 "만 14세 이상이에요" 체크
function kakao(age14) {
  ls.set(KAKAO_AT, String(Date.now()));
  location.href =BAKJE + 'kakao-start?' + new URLSearchParams({apikey: KEY, h: location.host, r: web.base, ...(age14 ? {a: '1'} : {})});
}
async function logout() {
  const used = web.token();
  if (used) await member('logout').catch(() => {});
  if (web.token() && web.token() !== used) { meFresh = true; await refresh(); return; }   // 기다리는 사이 다른 탭에서 새로 로그인했으면 그 로그인은 지우지 않는다
  dropSession();
  if (web.token()) {
    S.reason = 'confirm-logout'; S.note = '로그아웃하지 못했어요. 다시 눌러 주세요.'; S.noteBad = true;
    return;
  }
  S.error = null; S.reason = ''; S.idOpen = false; S.signup = false; S.note = '';
}

// ---------- 지금 상태 묻기 → 단계 ----------
async function look() {
  S.error = null;
  if (!F.TICKET_RE.test(web.token())) { S.member = null; S.me = null; return decide(); }
  const used = web.token(), meOpts = meFresh ? {fresh: true} : {force: true};
  meFresh = false;
  const [m, v] = await Promise.allSettled([member('me'), web.me(meOpts)]);
  if (m.reason?.status === 401 || v.reason?.status === 401) await cfg;   // 로그인 화면은 어떤 로그인을 쓰는지(cfg) 안 뒤에 그려요
  if (web.token() && web.token() !== used) { meFresh = true; return look(); }   // 묻는 사이 새로 로그인했다: 옛 로그인의 답은 쓰지 않고 새 로그인으로 다시 묻는다
  if (m.status === 'fulfilled') { S.member = m.value.member || null; saveMe(S.member); }
  else S.member = m.reason?.status === 401 ? null : savedMe();   // 인터넷 문제면 기억해 둔 계정으로
  if (v.status === 'fulfilled') S.me = v.value;
  else {
    const status = Number(v.reason?.status) || 0;
    if (guide && status !== 401) return;   // 안내를 보는 중 잠깐 끊김 — 적던 것을 지우지 않는다
    S.me = null; S.error = {status};
  }
  decide();
}
// 로그인이 풀렸다는 신호(mk-gate — 스푼 연결 등을 부르다 401)가 오면 다시 물어 로그인 화면으로(전에는 듣는 곳이 없어 문장만 보였다)
const watch = F.gateWatch(look), refresh = watch.ask;
window.addEventListener('mk-gate', () => void watch.heard());
const myId = () => String((S.member && S.member.id) || '');
const guideLeft = () => F.guideOf(S.me).state !== 'done';
function enter() {
  try { sessionStorage.setItem(ENTER_AT, String(Date.now())); } catch { /* 그대로 */ }
  location.replace(web.base + web.screen);
}
function decide() {
  const was = S.step;
  if (S.reason === 'confirm-logout' && web.token()) {
    S.step = 'trouble'; S.bounce = true;
    closeGuide(); paint(true); return;
  }
  let step = F.pickStep({session: web.token(), member: S.member, me: S.me, error: S.error});
  const linked = F.linkedNow(S.me), back = F.recent(ls.get(SPOON_AT), Date.now(), F.SPOON_FRESH_MS);
  // 이 기기에서 [나중에 하기]를 눌렀으면 저절로 열지 않는다(부르면 연다)
  if (step === 'guide' && !guide && S.reason !== 'guide' && myId() && ls.get(LATER_KEY) === myId()) step = linked ? 'enter' : 'spoon';
  if (step === 'guide' && S.me?.spoon?.otherRecords === true) step = 'spoon';   // 안내보다 먼저: 고를 단추가 여기 있다(same-dj.js)
  // [도움]의 처음 안내 다시 보기
  if (step === 'enter' && (S.reason === 'guide' || guide?.again)) step = 'guide';
  // 예전 기록 파일을 올리려던 분은 연결된 뒤 파일부터
  if (step === 'guide' && linked && !guide && F.recent(ls.get(FILE_AT), Date.now(), F.SPOON_FRESH_MS)) step = 'records';
  if (S.step === 'records' && importBox && linked && (step === 'guide' || step === 'enter') && F.recent(ls.get(FILE_AT), Date.now(), F.IMPORT_TIMEOUT_MS)) step = 'records';
  if (step === 'enter') {
    let at = ''; try { at = sessionStorage.getItem(ENTER_AT) || ''; } catch { /* 그대로 */ }
    if (!F.bounced({reason: S.reason, enteredAt: at, now: Date.now()})) { closeGuide(); ls.del(SPOON_AT); enter(); return; }
    step = 'trouble'; S.bounce = true;
  } else S.bounce = false;
  S.step = step;
  if (step === 'login') {
    if (was === 'guide' && !S.note) { S.note = F.RELOGIN_TEXT; S.noteBad = false; }
  }
  if (step !== 'records' && !(importBox && importBox.busy())) importBox = null;   // 다음에 오면 새 칸으로
  if (step === 'guide') { void syncGuide(back); return; }
  closeGuide();
  paint(true);
  // 스푼 동의에서 막 돌아왔으면 "연결됨"을 기다린다(아니면 표시를 지운다)
  if (step !== 'spoon') ls.del(SPOON_AT);
  else if (!S.busy && !S.waiting && back) setTimeout(() => void waitSpoon(), 0);
  else if (!S.busy && !S.waiting && !failAsked && !S.note) { failAsked = true; void lastFail(); }
}

// ---------- 처음 안내 ----------
// 안내가 쓰는 봇 길(settings) — 처음 켜는 봇은 준비에 시간이 걸리지만 끝없이 기다리게 두지 않는다
async function botApi(route, body) {
  let timer = 0;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(Error('봇을 준비하는 데 시간이 걸리고 있어요.')), API_MS); });
  try {
    return await Promise.race([late, (async () => {
      const res = await fetch('/api/bot/' + route, body === undefined ? undefined : {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
      const v = await res.json().catch(() => null);
      if (!res.ok || !v) throw Error((v && typeof v.error === 'string' && v.error) || FAIL);
      return v;
    })()]);
  } finally { clearTimeout(timer); }
}
// 안내 진행 적기 — 못 적어도 안내는 이어진다. 자리가 없으면(연결 전) 적을 곳이 없다
async function tell(body) {
  if (!S.me || S.me.bot !== true) return false;
  try { return (await web.call('/' + 'web/guide', {method: 'POST', body: JSON.stringify(body)})).ok; } catch { return false; }
}
let guide = null;   // 열려 있는 안내 {ui, plan, drawn, again} · 여는 중이면 ui 가 없다
function closeGuide() {
  const g = guide; guide = null;
  if (!g) return;
  g.watch?.disconnect(); g.ui?.close();
}
// 옮겨 온 기록의 빈 답과 청취자 수(못 읽으면 빈 답이 없는 것으로 — 있는 설정을 다시 묻지 않는 쪽)
async function movedParts() {
  const g = F.guideOf(S.me);
  if (!F.linkedNow(S.me) || g.state !== 'moved') { if (F.linkedNow(S.me)) void botApi('settings').catch(() => {}); return {saved: null, records: null}; }
  const [saved, seen] = await Promise.all([S.me.readOnly === true ? null : botApi('settings').catch(() => null), botApi('guide').catch(() => null)]);
  const people = Number(seen?.records?.people) || (g.from === 'file' ? Number(S.me.records?.importedPeople) : 0) || 0;
  return {saved, records: people > 0 ? {people, from: g.from} : null};
}
async function syncGuide(back) {
  if (guide) { if (back && !S.waiting) void waitSpoon(); else if (guide.ui && !S.waiting && F.linkedNow(S.me) && !guide.linked) void linkedNow(); return; }
  const again = S.reason === 'guide' && !guideLeft();
  const mine = guide = {ui: null, plan: null, linked: false, again};
  S.reason = '';
  paint(true);
  const parts = await movedParts();
  if (guide !== mine) return;
  // 스푼에서 막 돌아왔으면 연결 장면에서 확인하는 모습부터 보인다
  await openAt(mine, F.guidePlan({me: S.me, saved: parts.saved, back, again}), parts.records, back ? {state: 'waiting', text: F.SPOON_WAIT_TEXT} : F.guideLink(S.me));
  if (guide !== mine) return;
  if (back) void waitSpoon();
  else if (!F.linkedNow(S.me) && !failAsked) { failAsked = true; void lastFail(); }
}
async function openAt(mine, plan, records, link) {
  let openGuide;
  try { ({openGuide} = await import('../munchkin/guide/guide.js')); }
  catch { if (guide === mine) { guide = null; S.step = 'trouble'; S.error = {status: 0}; paint(true); } return; }
  if (guide !== mine) return;
  mine.plan = plan; mine.linked = link.state === 'done';
  const drawn = new Promise((ok) => { mine.drawn = ok; }), fresh = !mine.again && F.newToManager(S.me);
  if (fresh && !ls.get(F.FIRST_AIR)) ls.set(F.FIRST_AIR, '1');
  mine.ui = openGuide({scenes: plan.scenes, start: plan.start, phone: true, endText: fresh ? F.END_TEXT : '', account: {name: (S.member && S.member.nickname) || ''}, link, records, api: botApi, botName: botName(),
    dark: () => document.body.dataset.theme === 'on',
    onLink: connect,
    onStep: (step) => tell({step}),
    onLater: async (step) => {
      const linked = F.linkedNow(S.me);
      mine.watch?.disconnect(); guide = null; waitId++; S.waiting = false;
      if (myId()) ls.set(LATER_KEY, myId());
      await Promise.race([tell({step}), new Promise((r) => setTimeout(r, 3000))]);
      if (linked) enter(); else { S.step = 'spoon'; paint(true); }
    },
    onDone: async () => {
      mine.watch?.disconnect(); guide = null;
      if (mine.again) return enter();
      const ok = await Promise.race([tell({done: true}), new Promise((r) => setTimeout(() => r(false), 5000))]);
      // 못 적었으면 이 기기에서라도 다시 뜨지 않게(다음에 홈의 [하던 안내 이어 하기]로 끝낼 수 있다)
      if (ok) ls.del(LATER_KEY); else if (myId()) ls.set(LATER_KEY, myId());
      enter();
    }});
  mine.watch = new MutationObserver(() => dressScene(mine));
  mine.watch.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-scene']});
  await Promise.race([drawn, new Promise((r) => setTimeout(r, 4000))]);
}
// 휴대폰에서만 필요한 것을 장면에 더한다: 연결 장면의 [예전 기록 파일이 있어요] · 끝 장면에서 바로 못 들어가는 까닭
function dressScene(mine) {
  const box = document.querySelector('dialog.mgGuide[data-scene]');
  if (guide !== mine || !box) return;
  mine.drawn();
  if (box.dataset.scene === 'link' && !box.querySelector('.g-file')) {
    const wanted = () => F.recent(ls.get(FILE_AT), Date.now(), F.SPOON_FRESH_MS);
    const small = h('p', {class: 'mgSmall g-file-note', role: 'status'});
    const hint = () => small.replaceChildren(...(wanted() ? F.RECORDS_FIRST.split('\n').flatMap((x, i) => (i ? [h('br'), x] : [x])) : []));
    const b = h('button', {type: 'button', class: 'mgPlain mgWide g-file', onclick: () => {
      ls.set(FILE_AT, String(Date.now()));
      if (F.linkedNow(S.me)) decideRecords(); else hint();
    }}, F.RECORDS_ASK);
    hint();
    box.querySelector('.mgMore')?.append(b, small);
  }
  if (box.dataset.scene === 'start' && F.linkedNow(S.me)) {
    const text = F.startText(S.me), p = box.querySelector('.mgEndText');
    if (text && p && p.textContent !== text) p.textContent = text;
  }
}
function decideRecords() { closeGuide(); waitId++; S.waiting = false; S.step = 'records'; paint(true); }
// 안내 도중 연결됨: 자리에 옮겨 온 기록이 있으면 장면이 달라진다 → 그 장면들로 다시 열고 "연결됐어요"를 보인 뒤 이어 간다
async function linkedNow() {
  const mine = guide;
  if (!mine || mine.linked) return;
  mine.linked = true;
  if (F.recent(ls.get(FILE_AT), Date.now(), F.SPOON_FRESH_MS)) return decideRecords();
  const parts = await movedParts();
  if (guide !== mine) return;
  const plan = F.guidePlan({me: S.me, saved: parts.saved, back: true, again: mine.again});
  if (plan.scenes.join() !== mine.plan.scenes.join()) {
    closeGuide();
    const next = guide = {ui: null, plan: null, linked: false, again: mine.again};
    await openAt(next, plan, parts.records, {state: 'waiting', text: F.SPOON_WAIT_TEXT});
    if (guide !== next) return;
    next.linked = true; next.ui.setLink({state: 'done'});
    return;
  }
  mine.ui.setRecords(parts.records); mine.ui.setLink({state: 'done'});
}
// 돌아온 표시 없이 스푼 단계를 보면(10분 넘게 지났거나 다른 탭) 페이지마다 한 번: 지난 잇기가 실패로 끝났으면 그 까닭을 보인다
let failAsked = false;
async function lastFail() {
  let v = null;
  try { v = await bridge.spoonLink('status'); } catch { return; }
  const text = F.linkFailText(v);
  if (!text || S.busy || S.waiting) return;
  if (S.step === 'spoon' && !S.note) say(text, true);
  else if (S.step === 'guide' && guide?.ui && !guide.linked) guide.ui.setLink({state: 'retry', text});
}
// check 로 3초마다 최대 1분(API.md 2절). 연결되면 다음 단계로, 아니면 다시 연결하라는 글.
//  기다리는 동안에도 [스푼 연결하기]는 누를 수 있다(스푼 화면을 닫고 돌아온 DJ — VM 은 시작 6초 뒤면 새 주소를 준다, API.md v0.4f).
let waitId = 0;
async function waitSpoon() {
  const told = F.returnFailText(ls.get(SPOON_END));
  ls.del(SPOON_AT); ls.del(SPOON_END);
  const id = ++waitId;
  const here = () => S.step === 'spoon' || S.step === 'guide';
  S.waiting = true;
  if (guide?.ui) guide.ui.setLink({state: 'waiting', text: F.SPOON_WAIT_TEXT}); else say(F.SPOON_WAIT_TEXT);
  let last = null;   // 마지막 답 — VM 이 실패로 끝냈으면 그 까닭 글을 보인다
  const end = told ? 'told' : await F.waitLinked({check: async () => (last = await bridge.spoonLink('check')), sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    now: Date.now, alive: () => id === waitId && here()});
  if (id !== waitId) return;   // 다시 연결을 눌러 새로 시작함
  if (end === 'stopped') { S.waiting = false; if (S.note === F.SPOON_WAIT_TEXT) S.note = ''; paint(); return; }   // 다른 단계로 감(로그아웃 등)
  meFresh = true;
  await refresh();
  if (id !== waitId) return;
  S.waiting = false;
  const bad = told || (end === 'failed' ? F.linkFailText(last) : F.SPOON_LATE_TEXT);
  if (S.step === 'guide' && guide?.ui) {
    if (F.linkedNow(S.me)) await linkedNow(); else guide.ui.setLink(F.guideLink(S.me, {fail: S.me?.spoon?.wrongAccount === true ? '' : bad}));
  } else if (S.step === 'spoon') say(bad, true);
  else if (S.note === F.SPOON_WAIT_TEXT) say('');
}
// [스푼 연결하기] — 동의 주소로 옮겨지면 하던 기다리기는 멈춘다(409 busy 면 VM 글을 보이고 기다리기는 그대로)
//  403 no-pass·closed(PRO 없음·공개 전 — API.md v0.7)면 상태를 다시 물어 이용권·준비 중 단계로(그 단계가 까닭을 보인다)
async function connect() {
  const at = S.step;
  try { await bridge.spoonLink('connect'); }
  catch (e) {
    if (e && e.status === 403 && (e.code === 'no-pass' || e.code === 'closed')) { await refresh(); if (S.step !== at) return; }
    throw e;
  }
  ls.del(LATER_KEY);   // 연결하러 간 분은 돌아와 안내를 이어 본다
  waitId++; S.waiting = false;
}
function connectSpoon() { void busy(connect); }
// 봇 계정 이름(방송 중에 VM 이 알면 그 이름 — 아니면 기본 "먼치킨")
const botName = () => (S.me && S.me.manager && typeof S.me.manager.botNick === 'string' && S.me.manager.botNick.trim()) || BOT_NAME_DEFAULT;

// ---------- 단계 화면 ----------
function stepsBar() {
  const at = F.STEPS.indexOf(S.step);
  if (at < 0) return null;
  return h('ol', {class: 'g-steps', 'aria-label': '준비 순서'}, F.STEPS.map((k, i) => h('li', {class: i < at ? 'done' : i === at ? 'now' : null, 'aria-current': i === at ? 'step' : null},
    h('span', {class: 'g-dot', 'aria-hidden': 'true'}, i < at ? '✓' : String(i + 1)), h('span', {class: 'g-step-name'}, F.STEP_NAMES[k]))));
}
const title = (text) => h('h1', {class: 'g-h1', tabindex: '-1'}, text);
const note = () => { const p = para('g-note' + (S.noteBad ? ' bad' : ''), S.note); p.setAttribute('role', S.noteBad ? 'alert' : 'status'); return p; };

// 아이디 회원가입(12/8 밤 — 먼치킨.com 가입 창 album.js signup 과 같은 칸·같은 검사). 다시 그려도 친 것은 draft.su 에 남는다
const TERMS = 'https://xn--hu5bi2af5y.com/terms.html';
const PRIVACY = 'https://xn--hu5bi2af5y.com/privacy.html';
function openSignup(on) { S.signup = on; S.note = ''; S.suBad = ''; paint(); setTimeout(() => document.getElementById(on ? 'g-sid' : 'g-age14')?.focus(), 0); }
function signupView() {
  const d = draft.su;
  // 틀린 칸 바로 아래 빨간 글(휴대폰은 맨 아래 글이 안 보임) · 다시 치면 다시 그리지 않고 글만 지운다(초점·자판 그대로)
  const err = (id) => (S.suBad === id && S.note ? h('small', {class: 'g-err', id: id + '-err', role: 'alert'}, S.note) : null);
  const calm = () => {
    if (!S.note) return;
    S.note = ''; S.suBad = '';
    for (const n of root.querySelectorAll('.g-err')) n.remove();
    for (const n of root.querySelectorAll('[aria-invalid="true"]')) { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); }
    root.querySelector('.g-note')?.replaceChildren();
  };
  const mark = (el, id) => { if (S.suBad === id && S.note) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', id + '-err'); } return el; };
  const input = (id, type, auto, max, key, extra = {}) => {
    const el = h('input', {type, id, autocomplete: auto, maxlength: max, ...extra});
    el.value = d[key];
    el.addEventListener('input', (e) => {
      if (key === 'id' && !e.isComposing) { const v = F.idOf(el.value); if (v !== el.value) el.value = v; }
      d[key] = el.value;
      calm();
    });
    return mark(el, id);
  };
  const field = (id, label, el, hint) => h('label', {class: 'g-field', for: id}, h('span', null, label), el, hint ? h('small', null, hint) : null, err(id));
  const box = (id, key) => {
    const el = h('input', {type: 'checkbox', id});
    el.checked = key === 'age' ? draft.age : d[key];
    el.addEventListener('change', () => {
      if (key === 'age') draft.age = el.checked; else d[key] = el.checked;
      if (key === 'all') { d.terms = d.privacy = el.checked; for (const x of ['g-sterms', 'g-sprivacy']) { const c = document.getElementById(x); if (c) c.checked = el.checked; } }
      else if (key === 'terms' || key === 'privacy') { d.all = d.terms && d.privacy; const a = document.getElementById('g-sall'); if (a) a.checked = d.all; }
      calm();
    });
    return mark(el, id);
  };
  const need = (text) => h('span', {class: 'g-need'}, h('em', null, '(필수)'), ' ' + text);
  const agreeRow = (id, key, text, href) => h('div', {class: 'g-agree-row'},
    h('label', {for: id}, box(id, key), need(text)),
    h('a', {href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': text.replace(/에 동의해요$/, '') + ' 보기'}, '보기'));
  const form = h('form', {class: 'g-form', onsubmit: (e) => {
    e.preventDefault();
    const v = {loginId: d.id.trim().toLowerCase(), pw: d.pw, pw2: d.pw2, nick: F.nickOf(d.nick), age: draft.age, terms: d.terms, privacy: d.privacy};
    const bad = F.signupProblem(v);
    if (bad) { S.suBad = bad.field; say(bad.text, true); setTimeout(() => document.getElementById(bad.field)?.focus(), 0); return; }
    S.suBad = '';
    void busy(async () => {
      let r;
      try { r = await member('signup', {loginId: v.loginId, password: v.pw, agree: true, age14: true, role: 'dj'}); }
      catch (e) { if (e && e.status === 409) S.suBad = 'g-sid'; throw e; }   // 이미 쓰는 아이디 → 아이디 칸 아래
      d.pw = d.pw2 = '';
      setSession(r.session, r.member);
      S.signup = false;
      // 닉네임은 가입 뒤 따로(album.js 와 같음) — 겹치거나 못 쓰는 닉네임이면 로그인된 채로 다음 단계에서 알린다
      let later = null;
      try { const n = await member('nickname', {nickname: v.nick}); if (n && n.member) { saveMe(n.member); S.member = n.member; } }
      catch (err) { later = F.nickLaterText(err && err.message); }
      await refresh();
      if (later) { S.note = later; S.noteBad = false; }
    }).then(() => { if (S.signup && S.suBad) document.getElementById(S.suBad)?.focus(); });
  }},
  field('g-sid', '아이디', input('g-sid', 'text', 'username', '20', 'id', {autocapitalize: 'none', spellcheck: 'false', inputmode: 'text'}), '영어 소문자·숫자·_ 로 4~20자'),
  field('g-spw', '비밀번호', input('g-spw', 'password', 'new-password', '64', 'pw'), '8자 이상'),
  field('g-spw2', '비밀번호 확인', input('g-spw2', 'password', 'new-password', '64', 'pw2')),
  field('g-snick', '닉네임', input('g-snick', 'text', 'nickname', '12', 'nick', {spellcheck: 'false'}), '한글·영문·숫자·_ 로 2~12자, 추억앨범 댓글에 보여요'),
  h('label', {class: 'g-check', for: 'g-sage'}, box('g-sage', 'age'), need('만 14세 이상이에요')),
  err('g-sage'),
  h('div', {class: 'g-agree'},
    h('label', {class: 'g-agree-all', for: 'g-sall'}, box('g-sall', 'all'), h('span', null, '모두 동의해요')),
    agreeRow('g-sterms', 'terms', '이용약관에 동의해요', TERMS),
    agreeRow('g-sprivacy', 'privacy', '개인정보 수집·이용에 동의해요', PRIVACY)),
  err('g-sall'),
  S.suBad ? null : note(),
  h('button', {type: 'submit', class: 'g-btn', disabled: S.busy || null}, '가입하기'));
  return [
    title(F.SIGNUP_TITLE),
    para('g-lead', F.SIGNUP_LEAD),
    form,
    button('로그인 화면으로', () => openSignup(false), 'g-link')
  ];
}

function loginView() {
  if (S.signup && S.members.password) return signupView();
  const age = h('input', {type: 'checkbox', id: 'g-age14'});
  age.checked = draft.age;
  if (S.ageNeed) age.setAttribute('aria-invalid', 'true');
  age.addEventListener('change', () => { draft.age = age.checked; if (age.checked && S.note === F.AGE14_NEED) say(''); });
  const go = () => {
    if (S.ageNeed && !age.checked) { say(F.AGE14_NEED, true); setTimeout(() => document.getElementById('g-age14')?.focus(), 0); return; }
    kakao(age.checked);
  };
  const id = h('input', {type: 'text', id: 'g-id', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', inputmode: 'text', maxlength: '20'});
  const pw = h('input', {type: 'password', id: 'g-pw', autocomplete: 'current-password', maxlength: '72'});
  id.value = draft.id; pw.value = draft.pw;
  id.addEventListener('input', () => { draft.id = id.value; });
  pw.addEventListener('input', () => { draft.pw = pw.value; });
  const form = h('form', {class: 'g-form', onsubmit: (e) => {
    e.preventDefault();
    const loginId = id.value.trim().toLowerCase();
    if (!loginId || !pw.value) { say('아이디와 비밀번호를 넣어 주세요.', true); (loginId ? pw : id).focus(); return; }
    const password = pw.value;
    void busy(async () => { const r = await member('login', {loginId, password}); draft.pw = ''; setSession(r.session, r.member); await refresh(); })
      .then(() => { if (S.noteBad && S.step === 'login') document.getElementById('g-pw')?.focus(); });   // 틀리면 비밀번호 칸으로(다시 그려 초점이 사라짐)
  }},
  h('label', {class: 'g-field', for: 'g-id'}, h('span', null, '아이디'), id),
  h('label', {class: 'g-field', for: 'g-pw'}, h('span', null, '비밀번호'), pw),
  h('button', {type: 'submit', class: 'g-btn', disabled: S.busy || null}, '로그인'));
  const showId = S.idOpen || !S.members.kakao;
  return [
    title('휴대폰으로 먼치킨 쓰기'),
    para('g-lead', '먼치킨.com 계정으로 로그인해 주세요. 추억앨범과 같은 계정이에요.'),
    Date.now() < F.PAID_FROM ? para('g-small', F.FREE_LINE) : null,
    S.members.kakao ? [
      h('label', {class: 'g-check', for: 'g-age14'}, age, h('span', null, '만 14세 이상이에요', h('small', null, '처음 가입할 때 꼭 체크해 주세요'))),
      h('button', {type: 'button', class: 'g-btn kakao', onclick: go, disabled: S.busy || null}, kakaoMark(), h('span', null, '카카오로 로그인'))
    ] : null,
    note(),
    showId ? form : button('아이디로 로그인', () => { S.idOpen = true; S.note = ''; paint(); setTimeout(() => document.getElementById('g-id')?.focus(), 0); }, 'g-link'),
    // 처음인 분: 카카오만 말하지 않는다(12/8 밤 사용자) — 아이디 가입은 이 화면 안에서
    S.members.password ? h('div', {class: 'g-join'}, para('g-small', F.joinText(S.members.kakao)), button(F.SIGNUP_LABEL, () => openSignup(true), 'g-link'))
    : S.members.kakao ? para('g-small', '처음이면 카카오로 바로 가입돼요.') : null
  ];
}

function spoonView() {
  const me = S.me || {}, spoon = me.spoon || {};
  const again = me.bot === true || spoon.relink === true;
  const wrong = spoon.wrongAccount === true;
  return [
    title(again ? F.LINK_HERO_AGAIN : F.LINK_HERO_TITLE),
    // 다른 회원이 이미 연결한 스푼 계정이면 그 까닭부터(VM stateText)
    wrong ? para('g-note bad', `${F.endSentence(typeof me.stateText === 'string' ? me.stateText : '') || F.WRONG_ACCOUNT_TEXT} ${F.WRONG_ACCOUNT_NEXT}`) : null,
    para('g-lead', F.LINK_HERO_TEXT),
    para('g-warn', F.LINK_HERO_WARN),
    note(),
    button(again ? '스푼 다시 연결하기' : F.LINK_HERO_LABEL, connectSpoon),
    sameDj(me, web, {para, button, busy, paint, refresh}),
    guideLeft() ? button(F.GUIDE_RESUME, () => { S.reason = 'guide'; decide(); }, 'g-link') : null,
    freeBox(me.pass)
  ];
}

// 예전 기록 파일 올리기 — 칸(web-import.js)은 한 번 만들어 다시 그려도 그대로 둔다(올리는 중인 것이 사라지지 않게). 끝나거나 건너뛰면 안내를 이어 간다
let importBox = null;
function recordsView() {
  const go = () => { ls.del(FILE_AT); meFresh = true; S.step = ''; importBox = null; void busy(refresh); };
  if (!importBox) {
    importBox = makeImport({web, me: S.me || {},
      cls: {btn: 'g-btn', line: 'g-btn line', danger: 'g-btn danger', note: 'g-note', small: 'g-small', lead: 'g-lead', title: 'g-h2', how: 'g-how', box: 'g-import'},
      skip: {label: F.RECORDS_SKIP, hint: F.RECORDS_LATER, onClick: go},
      next: {label: '다음', onClick: go},
      onLogin: (used) => { if (web.token() && web.token() !== used) { meFresh = true; importBox = null; void refresh(); return; } dropSession(); decide(); },
      onSpoon: () => { ls.del(FILE_AT); void refresh(); }});
  } else importBox.setMe(S.me || {});
  return [title(F.RECORDS_TITLE), importBox.el];
}

const paidBanner = () => (Date.now() < F.PAID_FROM ? para('g-band', F.PAID_BANNER) : null);
// 12/31 까지 누구나 무료(PRO 없는 분) — 한 줄 + 작은 [PRO 보기](스푼 연결·준비됨 화면)
const freeBox = (pass) => (F.freeNow(pass) ? [para('g-band', F.FREE_LINE), button(F.PASS_PRO_LABEL, () => { location.href = F.PRO_APPLY_URL; }, 'g-link small')] : null);
function passView() {
  const me = S.me || {};
  const line = F.passLine(me.pass);
  return [
    title(F.PASS_TITLE),
    para('g-lead', F.PASS_NEED_TEXT),
    line ? para('g-small', line) : null,
    paidBanner(),
    note(),
    button(F.PASS_PRO_LABEL, () => { location.href = F.PRO_APPLY_URL; }),
    button('다시 확인하기', () => void busy(refresh), 'g-btn line')
  ];
}

// 공개 전(운영자만 열림 — API.md v0.7 pass.closed): 이용권과 상관없이 기다림
function closedView() {
  return [
    title(F.CLOSED_TITLE),
    para('g-lead', F.CLOSED_TEXT),
    note(),
    button('다시 확인하기', () => void busy(refresh), 'g-btn line')
  ];
}

function troubleView() {
  if (S.reason === 'confirm-logout') return [
    title('로그아웃할까요?'),
    para('g-lead', '아직 로그인돼 있어요. 로그아웃하려면 한 번 더 눌러 주세요.'),
    note(),
    button('로그아웃', () => void busy(async () => { await logout(); decide(); })),
    button('그만두기', () => { S.reason = ''; void busy(refresh); }, 'g-btn line')
  ];
  // 관리 화면이 바로 되돌려 보냄 — 또 넘기지 않고 서버 글과 다시 여는 단추를 보인다
  if (S.bounce) {
    return [
      title(F.ERROR_TITLE),
      para('g-lead', F.endSentence(S.me && typeof S.me.stateText === 'string' ? S.me.stateText : '') || F.ERROR_FALLBACK_TEXT),
      note(),
      button('먼치킨 관리 화면 열기', enter),
      button('문의하기', () => void chooseSupport({notify: (m) => say(m)}), 'g-link')
    ];
  }
  const relogin = S.error && S.error.status === 401;
  return [
    title(relogin ? '로그인을 다시 확인할게요' : '먼치킨 서버에 닿지 못했어요'),
    para('g-lead', relogin ? '먼치킨.com에는 로그인돼 있는데, 먼치킨 모바일에서 로그인을 확인하지 못했어요. 로그아웃한 뒤 다시 로그인해 주세요.'
      : S.error && S.error.status === 0 ? '서버가 잠깐 쉬는 중이거나 인터넷이 끊겼어요. 잠시 뒤 [다시 해 보기]를 눌러 주세요.' :'잠시 뒤 다시 해 주세요. 계속 안 되면 문의하기로 알려 주세요.'),
    note(),
    relogin ? button('다시 로그인하기', () => void busy(async () => { await logout(); decide(); })) : null,
    button('다시 해 보기', () => void busy(refresh), relogin ? 'g-btn line' : 'g-btn'),
    button('문의하기', () => void chooseSupport({notify: (m) => say(m)}), 'g-link')
  ];
}

const VIEWS = {login: loginView, spoon: spoonView, records: recordsView, pass: passView, closed: closedView, trouble: troubleView};   // guide 는 창 전체(뒤에는 '불러오는 중')
let painted = '';
// 서버를 다시 켜는 동안 연 분: 서버가 켜지면 누르지 않아도 넘어가요
const againLater = F.makeAgain({wait: () => F.troubleWait(S), ask: refresh, rest: () => document.hidden || S.busy || S.waiting});
function paint(moved = false) {
  againLater();
  const who = S.member && web.token() ? h('div', {class: 'g-who'}, h('span', null, (S.member.nickname || '먼치킨 회원') + ' 님'),
    button('로그아웃', () => void busy(async () => { await logout(); decide(); }), 'g-link small')) : null;
  const view = VIEWS[S.step];
  // 다시 그리면 제목이 새로 만들어진다 → 제목에 있던 초점은 새 제목으로 옮긴다(일 끝난 뒤 다시 그릴 때 초점이 페이지 맨 위로 날아가지 않게)
  const titleFocused = Boolean(document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('g-h1'));
  root.replaceChildren(...[
    h('header', {class: 'g-top'}, h('a', {class: 'g-brand', href: web.base, 'aria-label': '먼치킨 모바일'}, h('img', {class: 'g-logo-l', src: '/bot/brand/lockup-mobile-light.png', alt: ''}), h('img', {class: 'g-logo-d', src: '/bot/brand/lockup-mobile-dark.png', alt: ''})), who),
    stepsBar(),
    h('section', {class: 'g-card', 'aria-busy': S.busy || !view ? 'true' : null}, view ? view() : [h('p', {class: 'g-wait', role: 'status'}, '불러오는 중이에요…')])
  ].filter(Boolean));
  // 단계가 바뀌면 제목으로 초점(화면 읽기 프로그램이 새 단계를 읽는다)
  if (moved && painted !== S.step) { painted = S.step; root.querySelector('.g-h1')?.focus({preventScroll: true}); }
  else if (titleFocused) root.querySelector('.g-h1')?.focus({preventScroll: true});
}

async function start() {
  const back = F.parseReturn(location.hash);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);   // 표·오류를 주소에서 바로 지운다
  S.reason = back.reason;
  if (back.reason === 'guide') closeGuide();
  paint();
  cfg = loadMembersConfig();
  // 로그아웃은 이 탭의 [로그아웃] 단추로 온 것만(남이 보낸 #logout 링크로 로그아웃되지 않게)
  const asked = takeTab(LOGOUT_AT);
  const action = F.logoutStep(back.reason, asked, Date.now(), web.token());
  if (action === 'logout') await logout();
  else if (action === 'confirm') { S.reason = 'confirm-logout'; return decide(); }
  // 카카오에서 돌아온 표는 이 기기에서 [카카오로 로그인]을 누른 뒤에 온 것만(남의 표로 로그인되지 않게)
  const kakaoAt = ls.get(KAKAO_AT);
  if (back.ticket || back.loginError) ls.del(KAKAO_AT);
  if (back.ticket && !F.recent(kakaoAt, Date.now(), F.KAKAO_FRESH_MS)) { S.note = F.KAKAO_AGAIN_TEXT; S.noteBad = true; }
  else if (back.ticket) {
    try { const r = await member('ticket', {ticket: back.ticket}); setSession(r.session, r.member); }
    catch (e) { S.note = e.message; S.noteBad = true; }
  }
  if (back.loginError) {
    S.note = F.KAKAO_ERRORS[back.loginError] || F.KAKAO_ERRORS.fail;
    S.noteBad = back.loginError !== 'cancel';
    S.ageNeed = back.loginError === 'age14';
  }
  // 로그인한 분은 기다리지 않아요: cfg 는 로그인 화면에만 쓰여서, 다시 오실 때마다 한 번 더 오가던 것을 없앴어요(12/24)
  if (!F.TICKET_RE.test(web.token())) await cfg;
  await refresh();
}

// 처음부터 다시 보기 — 겹치면 하나 끝난 뒤 한 번 더(같은 표를 두 번 쓰지 않게)
let starting = null, startAgain = false;
function restart() {
  if (starting) { startAgain = true; return; }
  starting = start().catch(() => {}).finally(() => { starting = null; if (startAgain) { startAgain = false; restart(); } });
}
// 같은 페이지에서 # 만 바뀌어도(#login·#spoon …) 처음부터 다시 본다
window.addEventListener('hashchange', () => { if (location.hash) restart(); });
// 다른 탭에서 먼치킨.com 에 로그인·로그아웃하면 이 탭도 따라간다
window.addEventListener('storage', (e) => { if (e.key === 'mk_session' || e.key === null) restart(); });

// 스푼 앱·다른 탭에서 돌아오면 다시 묻는다(스푼 허용을 마쳤을 수 있다)
let lastLook = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !S.step || S.step === 'login' || S.busy || S.waiting || (importBox && importBox.busy()) || Date.now() - lastLook < 3000) return;
  lastLook = Date.now();
  void refresh();
});

if (web && root) restart();
