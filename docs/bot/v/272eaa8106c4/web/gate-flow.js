// 먼치킨 웹(휴대폰) 처음 흐름 — 어느 단계를 보일지 고르는 것과 단계 글(2026-12-07, 웹 봇 계획 5 Task 6). 문서 없이 돈다(시험이 노드에서 부른다).
//  차례(2026-12-23 모바일 첫 길): 먼치킨.com 로그인 → 이용권(먼치킨 PRO) → 처음 안내(munchkin/guide — 스푼 연결 · 가져온 기록 · 인사/좋아요/후원 답 · 매니저 · 시작) → 관리 화면.
//   안내를 볼지, 어디부터 볼지는 서버의 /web/me guide 가 정한다(휴대폰을 바꿔도 이어진다). 쓰던 분(done)은 바로 관리 화면.
//  화면 그리기는 gate.js. 서버 약속은 기획\웹봇-20261207\웹먼저\API.md v0.4(VM /web/me) · 로그인은 먼치킨.com 추억앨범과 같은 bakje(member·kakao-start).

export const STEPS = Object.freeze(['login', 'pass', 'guide']);
export const STEP_NAMES = Object.freeze({login: '로그인', pass: '이용권', guide: '안내'});
export const TICKET_RE = /^[-_A-Za-z0-9]{43}$/;
const REASONS = new Set(['login', 'spoon', 'logout', 'manager', 'pass', 'guide']);

// 유료화 시각(2027-01-01 0시 한국 — 서버·PC munchkin-pass.cjs·album.js 와 같은 값) · 그 전 띠 글(사용자 글 그대로)
export const PAID_FROM = Date.parse('2027-01-01T00:00:00+09:00');
export const PAID_BANNER = '유료화는 1월 1일부터이며, 이전에 결제한 내역은 자동으로 1월 1일부터 사용됩니다.';

// 스푼 연결 단계 글 = 봇 시작 화면(app/public/bot-shell.js LINK_HERO_*) 그대로 — 시험이 같은지 본다
export const LINK_HERO_TITLE = '스푼 연결만 하면 끝나요';
export const LINK_HERO_AGAIN = '스푼 다시 연결만 하면 돼요';
export const LINK_HERO_TEXT = '방송하는 스푼 계정으로 로그인해 "허용"만 누르면 돼요. 그러면 방송을 켤 때 먼치킨이 들어와 인사·감사·명령어를 맡아요.';
export const LINK_HERO_LABEL = '스푼 연결하기';
export const LINK_HERO_WARN = '꼭 방송하는 스푼 계정으로 "허용"을 눌러 주세요. 봇 계정(먼치킨)이나 부계정으로 허용하면 봇이 방송에 들어가지 못해요.';
// PC 먼치킨이 기록을 맡는 동안(/web/me readOnly — API.md v0.9) · 서버 409 pc-owner · stateText 와 같은 한 문장
export const PC_READ_ONLY_TEXT = 'PC의 MUMU Studio나 먼치킨 BOT이 켜져 있어서 휴대폰에서는 볼 수만 있어요. 설정은 PC 에서 바꿔 주세요.';
// /web/me state "error"(다른 회원이 먼저 연결한 스푼 계정 · 방송에 못 들어가 잠깐 쉬는 중) — ready 가 true 여도 이것부터(API.md v0.5)
export const ERROR_TITLE = '먼치킨 모바일을 확인해 주세요';
export const WRONG_ACCOUNT_TEXT = '이미 다른 회원이 연결한 스푼 계정이에요.';
export const WRONG_ACCOUNT_NEXT = '방송하는 내 스푼 계정으로 다시 연결해 주세요.';
export const ERROR_FALLBACK_TEXT = '잠시 뒤 다시 확인해 주세요.';
// 서버 글(마침표가 없을 수 있음)을 문장으로 — 뒤에 다른 문장을 이어 붙일 때
export function endSentence(t) { const s = String(t ?? '').trim(); return !s || /[.?!…]$/.test(s) ? s : s + '.'; }

// 카카오 로그인에서 돌아온 오류(먼치킨.com album.js KAKAO_ERRORS 와 같은 글)
export const KAKAO_ERRORS = Object.freeze({
  cancel: '카카오 로그인을 그만뒀어요.',
  fail: '카카오 로그인을 하지 못했어요. 다시 해 주세요.',
  banned: '이용이 막힌 계정이에요.',
  setup: '카카오 로그인 준비 중이에요.',
  age14: '처음 가입하는 카카오 계정이에요. "만 14세 이상이에요"에 체크한 뒤 카카오 단추를 다시 눌러 주세요.'
});
export const AGE14_NEED = '"만 14세 이상이에요"에 체크해 주세요.';

// 아이디 회원가입(12/8 밤 사용자 "그냥 먼치킨 회원가입도 되잖아") — 먼치킨.com 가입 창(album.js signup)과 같은 검사·같은 글.
//  가입 = bakje member signup {loginId, password, agree, age14, role:'dj'} → 닉네임은 가입 뒤 member nickname 으로 따로(겹치면 다음에)
export const LOGIN_ID_RE = /^[a-z0-9_]{4,20}$/;
export const SIGNUP_TITLE = '회원가입';
export const SIGNUP_LEAD = '먼치킨 계정을 만들어요. 먼치킨 모바일·먼치킨 BOT·추억앨범에서 같이 써요.';
export const SIGNUP_LABEL = '아이디로 회원가입';
export const SIGNUP_AGREE_NEED = '이용약관과 개인정보 수집·이용에 동의해 주세요.';
// 로그인 화면 아래 한 줄 — 카카오만 말하지 않는다(카카오 로그인이 꺼져 있으면 아이디만)
export const joinText = (kakao) => (kakao ? '처음이면 카카오로 바로 가입하거나, 아이디로 가입할 수 있어요.' : '처음이면 아이디로 가입할 수 있어요.');
export const nickOf = (v) => String(v ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
// 아이디 칸: 치는 대로 소문자·숫자·_ 만 남긴다(album.js 와 같음)
export const idOf = (v) => String(v ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '');
// 가입 칸 검사(album.js 와 같은 순서) — 문제가 없으면 null, 있으면 {text, field: 초점 줄 칸 id}
export function signupProblem({loginId = '', pw = '', pw2 = '', nick = '', age = false, terms = false, privacy = false} = {}) {
  if (!LOGIN_ID_RE.test(String(loginId))) return {text: '아이디는 영어 소문자·숫자·_ 로 4~20자예요.', field: 'g-sid'};
  const n = [...String(pw)].length;
  if (n < 8 || n > 64) return {text: '비밀번호는 8~64자로 정해 주세요.', field: 'g-spw'};
  if (pw !== pw2) return {text: '비밀번호 두 칸이 서로 달라요.', field: 'g-spw2'};
  const k = [...nickOf(nick)].length;
  if (k < 2 || k > 12) return {text: '닉네임은 2~12자로 정해 주세요.', field: 'g-snick'};
  if (age !== true) return {text: AGE14_NEED, field: 'g-sage'};
  if (terms !== true || privacy !== true) return {text: SIGNUP_AGREE_NEED, field: 'g-sall'};
  return null;
}
// 가입은 됐는데 닉네임을 못 정함(겹침 등) — 로그인된 채로 다음 단계에서 한 번 알린다
export const nickLaterText = (reason) => ['가입했어요.', endSentence(reason), '닉네임은 먼치킨.com 내 정보에서 다시 정할 수 있어요.'].filter(Boolean).join(' ');

// 이 기기에서 방금 시작한 일인지 — 남이 보낸 링크(#bjlogin=<남의 표> · #logout)를 그대로 받지 않게(검토 12/7).
//  카카오 로그인은 [카카오로 로그인]을 누른 뒤 15분 · 스푼 동의는 [스푼 연결하기] 뒤 10분 · 로그아웃은 관리 화면 [로그아웃] 뒤 1분.
export const KAKAO_FRESH_MS = 15 * 60000;
export const SPOON_FRESH_MS = 10 * 60000;
export const LOGOUT_FRESH_MS = 60000;
// 주소만으로 로그아웃하지 않아요. 누른 표시를 확인할 수 없으면 여기서 다시 확인해요.
export function logoutStep(reason, asked, now, session) {
  if (reason !== 'logout' || !session) return 'none';
  return recent(asked, now, LOGOUT_FRESH_MS) ? 'logout' : 'confirm';
}
export function recent(at, now, ms) {
  const t = Number(at);
  if (!Number.isFinite(t) || t <= 0) return false;
  const d = now - t;
  return d < ms && d > -60000;
}
export const KAKAO_AGAIN_TEXT = '로그인을 처음부터 다시 해 주세요. 이 화면에서 [카카오로 로그인]을 눌러 주세요.';
// 안내를 보다가 로그인이 풀림
export const GUIDE_RESUME = '하던 안내 이어 하기';
export const RELOGIN_TEXT = '로그인이 풀렸어요. 다시 로그인하면 하던 곳부터 이어져요.';
// 스푼 동의에서 돌아온 뒤: check 로 3초마다 최대 1분(API.md 2절) "연결됨"을 기다린다
export const SPOON_WAIT_MS = 60000;
export const SPOON_EVERY_MS = 3000;
export const SPOON_WAIT_TEXT = '스푼 연결을 확인하는 중이에요…';
export const SPOON_LATE_TEXT = '아직 스푼 연결이 확인되지 않았어요. 스푼에서 "허용"을 눌렀는지 보고 다시 연결해 주세요.';
// 웹 봇이 잇기를 실패·시간 지남으로 끝냈으면 그 까닭(VM 글 — 한국어만). 아니면 ''.
//  12/8 아이폰: 스푼 "허용"은 됐는데 VM 이 이음 끝에서 실패 → 화면은 까닭 없이 1분 기다린 뒤 이 단계만 되풀이했다
export const LINK_FAIL_TEXT = '스푼 연결을 끝내지 못했어요. 잠시 뒤 다시 연결해 주세요.';
export function linkFailText(v) {
  if (!v || typeof v !== 'object' || v.linked === true || v.connecting !== false) return '';
  if (v.lastResult !== 'failed' && v.lastResult !== 'timeout') return '';
  return (typeof v.error === 'string' && /[가-힣]/.test(v.error) ? endSentence(v.error) : '') || LINK_FAIL_TEXT;
}
// 스푼 동의에서 돌아오는 쪽(먼치킨.com/spoon.html)이 적어 둔 끝: [거절]이거나 우리 서버가 거절했으면 기다려도 이어지지 않는다 → 1분 기다리지 않고 바로 알린다.
//  적힌 것이 없거나 모르는 값이면 ''(예전 spoon.html — 기다리면서 확인한다)
export const SPOON_DENIED_TEXT = '스푼에서 [허용]을 눌러야 연결돼요.';
export function returnFailText(end) {
  return end === 'denied' ? SPOON_DENIED_TEXT : end === 'failed' ? LINK_FAIL_TEXT : '';
}
// 기다리기: check 가 linked 면 'linked' · VM 이 실패로 끝냈으면 바로 'failed'(linkFailText) · 1분(20번) 지나면 'late' · alive() 가 false 가 되면(기다리는 중 [스푼 연결하기]를
//  다시 눌렀거나 다른 단계로 갔으면 — VM 은 시작 6초 뒤 다시 누르면 새 주소를 준다, API.md v0.4f) 더 묻지 않고 'stopped'.
export async function waitLinked({check, sleep, now, alive = () => true}) {
  const until = now() + SPOON_WAIT_MS;
  for (;;) {
    let v = null;
    try { v = await check(); } catch { /* 인터넷·VM 잠깐 — 다음에 다시 */ }
    if (!alive()) return 'stopped';
    if (v && v.linked === true) return 'linked';
    if (linkFailText(v)) return 'failed';
    if (now() + SPOON_EVERY_MS >= until) return 'late';
    await sleep(SPOON_EVERY_MS);
    if (!alive()) return 'stopped';
  }
}

// 주소 # 뒤: 카카오에서 돌아온 표(#bjlogin=<43자>) · 카카오 오류(#bjlogin-error=…) · 관리 화면이 보낸 까닭(#login·#spoon·#logout …)
export function parseReturn(hash) {
  const out = {ticket: '', loginError: '', reason: ''};
  const raw = String(hash || '').replace(/^#/, '');
  if (!raw) return out;
  if (REASONS.has(raw)) { out.reason = raw; return out; }
  let p;
  try { p = new URLSearchParams(raw); } catch { return out; }
  if (TICKET_RE.test(p.get('bjlogin') || '')) out.ticket = p.get('bjlogin');
  if (/^[-a-z0-9]{1,20}$/.test(p.get('bjlogin-error') || '')) out.loginError = p.get('bjlogin-error');
  return out;
}

// 서버의 안내 진행(/web/me guide — server/webbot/guide.mjs). 봇이 아직 없으면 처음 온 분, 칸이 없거나 모르면(옛 서버) done — 쓰던 분에게 안내가 뜨지 않는 쪽.
export const GUIDE_SCENES = Object.freeze(['link', 'records', 'join', 'start']);
// 2026-12-29 전에 적어 둔 장면 이름은 지금 장면으로 읽는다
const OLD_STEPS = {hello: 'link', like: 'join', gift: 'join', manager: 'start'};
const stepOf = (s) => (GUIDE_SCENES.includes(s) ? s : typeof s === 'string' && Object.hasOwn(OLD_STEPS, s) ? OLD_STEPS[s] : null);
export function guideOf(me) {
  const g = isObj(me) && isObj(me.guide) ? me.guide : null;
  if (!g) return {state: isObj(me) && me.bot !== true ? 'new' : 'done', from: null, step: null};
  return {state: ['new', 'moved'].includes(g.state) ? g.state : 'done', from: ['bot', 'studio', 'file'].includes(g.from) ? g.from : null, step: stepOf(g.step)};
}
function isObj(v) { return Boolean(v) && typeof v === 'object' && !Array.isArray(v); }
// 스푼이 이어져 있나(다른 회원이 이미 연결한 계정이면 아님 — 내 계정으로 다시 연결)
export function linkedNow(me) {
  const spoon = isObj(me) && isObj(me.spoon) ? me.spoon : {};
  return isObj(me) && me.bot === true && spoon.linked === true && me.state !== 'unlinked' && spoon.wrongAccount !== true;
}
// 한 번 이어졌던 분인가(‘다시 연결’이라고 해도 되나). 봇 자리(bot)는 [스푼 연결하기]를 누르기만 해도 생겨서, 자리가 있는 것만으로는 몰라요
export function relinkOf(me) {
  const spoon = isObj(me) && isObj(me.spoon) ? me.spoon : {};
  return spoon.relink === true || spoon.wrongAccount === true;
}

// 지금 보일 단계. session = 먼치킨.com 표 · member = bakje member me(모르면 null) · me = VM /web/me(API.md 1절)
//  error = VM /web/me 실패({status}) — 0 = 인터넷 · now = 지금 시각(1/1 0시가 지나면 누구나 무료 답도 막는다 — 시험용)
//  → login · pass · closed · trouble · spoon(쓰던 분이 스푼만 다시 연결) · guide(처음 안내) · enter(관리 화면으로)
export function pickStep({session = '', member = null, me = null, error = null, now = Date.now()} = {}) {
  if (!TICKET_RE.test(String(session || ''))) return 'login';
  if (error) {
    // VM 이 표를 못 알아봄: 먼치킨.com 은 로그인돼 있으면 되돌이(관리 화면 ↔ 처음 흐름) 없이 멈춰 알린다, 아니면 다시 로그인
    if (error.status === 401) return member ? 'trouble' : 'login';
    return 'trouble';
  }
  if (!isObj(me)) return 'trouble';
  // 휴대폰 먼치킨은 PRO·엠베서더·운영자만(API.md v0.7) — 공개 전엔 운영자 말고 모두 "아직 준비 중" · PRO 가 없으면 스푼 연결 전에 막는다
  //  (서버도 PRO 없는 새 휴대폰 봇의 [스푼 연결]을 403 no-pass·closed 로 막는다 — 스푼 화면까지 갔다 돌아오지 않게)
  if (me.pass && me.pass.closed === true) return 'closed';
  //  12/31 까지는 누구나 무료(pass.free — 12/8 밤 사용자)라 이 단계 없이 지나간다
  if (passBlocked(me, now)) return 'pass';
  if (guideOf(me).state !== 'done') return 'guide';
  return linkedNow(me) ? 'enter' : 'spoon';
}

// 안내에서 보일 장면과 이어 갈 장면. saved = 옮겨 온 기록의 설정({settings} — 모르면 null) 
//  back = 스푼에서 막 돌아옴(연결 장면에서 이어서 확인) · again = [도움]의 다시 보기
//  · 옮겨 온 분: 입장 인사 줄이 하나도 없을 때만 묻는다(꺼 둔 줄은 DJ 가 끈 것)
//  · PC 가 기록을 맡는 동안(readOnly)은 저장이 안 되므로 고치는 장면을 빼고 끝낸다
export function guidePlan({me, saved = null, back = false, again = false} = {}) {
  const g = guideOf(me), linked = linkedNow(me), fixed = isObj(me) && me.readOnly === true, moved = !again && g.state === 'moved';
  const empty = () => { const s = isObj(saved) && isObj(saved.settings) ? saved.settings : null; if (!s) return false; const list = s.autoSettings?.join; return !(Array.isArray(list) && list.length); };
  const scenes = GUIDE_SCENES.filter((k) => k !== 'join' || !fixed && (!moved || empty()));
  const after = (k) => scenes[scenes.indexOf(k) + 1];
  if (again || back || !linked) return {scenes, start: 'link'};
  // 적어 둔 장면이 이번엔 빠졌으면(예: PC 가 맡음) 그다음 장면부터
  const at = g.step && g.step !== 'link' ? GUIDE_SCENES.slice(GUIDE_SCENES.indexOf(g.step)).find((k) => scenes.includes(k)) : null;
  return {scenes, start: at || after('link')};
}
// 안내에서 보일 스푼 연결 상태. text 가 비면 안내의 기본 글
export function guideLink(me, {waiting = false, fail = ''} = {}) {
  if (linkedNow(me)) return {state: 'done'};
  if (fail) return {state: 'retry', text: fail};
  const spoon = isObj(me) && isObj(me.spoon) ? me.spoon : {};
  if (spoon.wrongAccount === true) return {state: 'retry', text: `${endSentence(typeof me.stateText === 'string' ? me.stateText : '') || WRONG_ACCOUNT_TEXT}\n${WRONG_ACCOUNT_NEXT}`};
  return waiting ? {state: 'waiting', text: SPOON_WAIT_TEXT} : {state: 'idle', text: ''};
}
export const FIRST_AIR = 'mk_bot_first_air';   // 이 휴대폰에서 첫 방송 매니저 안내를 띄울까(m/guide.js): '1' 띄움 · 'done' 끝
/** 첫 방송 때 매니저 안내를 볼 분인가. 봇을 쓰던 기록을 옮겨 온 분은 이미 알아요 */
export const newToManager = (me) => !['bot', 'file'].includes(guideOf(me).from);
export const END_TEXT = '방송을 켜고 먼치킨을 한 번 열어 주세요.\n매니저 지정하는 법을 알려 드려요.';
// 끝 장면의 한 줄: 방송을 켜도 바로 들어가지 못하는 때만(없으면 '' — 안내의 기본 글)
export function startText(me) {
  if (!isObj(me)) return '';
  if (me.pcIn === true) return '지금은 MUMU Studio 봇이 이 방송에 있어요.\n봇 연결을 끊으면 먼치킨 모바일이 들어가요.';
  if (me.owner === 'pc' || me.state === 'pc') return me.pcApp === 'studio' ? '지금은 MUMU Studio가 켜져 있어요.\n끄면 먼치킨 모바일이 들어가요.' : '지금은 PC에서 먼치킨 봇이 일하고 있어요.\nPC 봇을 끄면 먼치킨 모바일이 들어가요.';
  if (me.state === 'full' || me.seat?.full === true) return '지금은 봇 자리가 가득해요.\n자리가 나면 저절로 들어가요.';
  if (me.on === false || me.state === 'off') return '지금은 먼치킨 모바일이 꺼져 있어요.\n관리 화면에서 켜면 들어가요.';
  return '';
}

// 관리 화면이 바로 되돌려 보냈나: 들어간 지 15초 안에 까닭을 달고 돌아왔으면 또 들어가지 않고 멈춘다(두 화면 사이를 끝없이 오가지 않게)
export const BOUNCE_MS = 15000;
export const bounced = ({reason, enteredAt, now}) => Boolean(reason) && reason !== 'guide' && recent(enteredAt, now, BOUNCE_MS);

// 한국 날짜("1월 31일" · 해가 다르면 "2028년 1월 31일"). until 은 그 시각 "전까지" → 하루 앞 날짜까지
function dayText(until, now) {
  const f = new Intl.DateTimeFormat('ko-KR', {timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric'});
  const part = (t) => Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  const u = part(until - 1), n = part(now);
  return `${u.year !== n.year ? u.year + '년 ' : ''}${u.month}월 ${u.day}일`;
}
// 휴대폰 먼치킨 = 먼치킨 PRO(월 5,000원 — 먼치킨 + 추억앨범 + 휴대폰 먼치킨) · 엠베서더 · 운영자만(12/8 사용자 결정 · 12월도 같음).
//  PLUS = 먼치킨만 또는 추억앨범만(월 3,000원). 먼치킨.com 결제의 요금 코드는 그대로 — PRO = bundle(먼치킨 + 추억앨범)
export const PASS_TITLE = '먼치킨 PRO 이용권이 필요해요';
export const PASS_NEED_TEXT = '먼치킨 모바일은 먼치킨 PRO 이용권으로 쓸 수 있어요. PRO 는 먼치킨·추억앨범·먼치킨 모바일을 함께 쓰는 월 5,000원 이용권이에요.';
export const PASS_PRO_LABEL = 'PRO 보기';
// 공개 전(API.md v0.7 pass.closed — 운영자만 열림): 서버 403 closed 글과 같은 말
export const CLOSED_TITLE = '먼치킨 모바일은 아직 준비 중이에요';
export const CLOSED_TEXT = '열리면 알려 드릴게요.';
export const PRO_APPLY_URL = '/' + 'album/#go=apply&plan=bundle';   // 만들기 도구가 /bot/ 아래로 바꾸지 않게 '/' 와 따로
// 1/1 전 누구나 무료(12/8 밤 사용자 "1월 1일 전까진 PRO결제 안한 사람들도 모바일버젼 쓸 수 있게"):
//  서버 pass.free(옛 kind 'free' 도 같은 뜻) + ok true 면 12/31 까지 이용권 단계에서 막지 않고 이 한 줄 + 작은 [PRO 보기].
//  PRO·엠베서더·운영자는 free 가 같이 와도 원래 글. 1/1 0시가 지나면 서버가 ok false 로 주고, 서버가 아직 무료 답이어도 화면이 막는다.
//  서버에 그 칸이 없으면(v0.7 — PRO 가 아니면 ok false) 지금처럼 막힌다.
export const FREE_LINE = '12월 31일까지는 누구나 무료로 쓸 수 있어요. 1월 1일부터는 먼치킨 PRO 이용권이 있어야 해요.';
// 로그인 화면 한 줄: 1/1 뒤에는 로그인하기 전에 이용권이 필요한 것부터 알린다(2027-01-02 — 전에는 가입까지 마친 뒤에야 알았다)
export const PAID_LINE = '먼치킨 PRO 이용권으로 쓸 수 있어요.';
export const loginLine = (now = Date.now()) => (now < PAID_FROM ? FREE_LINE : PAID_LINE);
function freeAnswer(p) {
  if (!p || typeof p !== 'object' || p.ok !== true || !(p.free === true || p.kind === 'free')) return false;
  return !(p.plan === 'pro' || p.kind === 'ambassador' || p.kind === 'operator');
}
export const freeNow = (pass, now = Date.now()) => freeAnswer(pass) && now < PAID_FROM;
// 이용권 때문에 막힘?(처음 흐름 이용권 단계 · 관리 화면 띠 web-band 가 같이 씀) — 공개 전(closed)은 따로 본다
export function passBlocked(me, now = Date.now()) {
  if (!me || typeof me !== 'object') return false;
  const p = me.pass && typeof me.pass === 'object' ? me.pass : null;
  if (p && p.ok === false) return true;
  if (freeNow(p, now)) return false;
  if (freeAnswer(p)) return true;   // 1/1 0시가 지났는데 아직 누구나 무료 답(서버 기억 1분)
  return me.state === 'no-pass';
}
// 이용권 한 줄(VM /web/me pass — API.md 1절 · plan 'pro'|'plus'|'none'). 모르는 값은 빈 글
export function passLine(pass, now = Date.now()) {
  const p = pass && typeof pass === 'object' ? pass : null;
  if (!p) return '';
  const until = typeof p.until === 'string' || typeof p.until === 'number' ? Date.parse(String(p.until)) || Number(p.until) : NaN;
  if (freeNow(p, now)) return FREE_LINE;
  // 끝난 이용권이면 VM 이 ok=false 와 함께 끝난 때를 준다(API.md 1절) · 1/1 0시가 지난 누구나 무료 답도 막힌 글
  if (p.ok !== true || freeAnswer(p)) {
    if (p.plan === 'plus') return '지금 이용권은 먼치킨 PLUS예요.';
    return Number.isFinite(until) && until > 0 && until <= now ? `PRO 이용권이 ${dayText(until, now)}에 끝났어요.` : '아직 PRO 이용권이 없어요.';
  }
  if (p.kind === 'ambassador') return '엠베서더라 무료예요.';
  if (p.kind === 'operator') return '운영자 계정이라 무료예요.';
  if ((p.kind === 'paid' || p.kind === 'temp') && Number.isFinite(until) && until > 0) return `${dayText(until, now)}까지 ${p.kind === 'temp' ? '임시 ' : ''}PRO 이용권이 있어요.`;
  return '';
}

// 첫 화면에서 로그인이 풀렸을 때(web-shim.js 가 401 을 받으면 보내는 'mk-gate' 신호): 상태를 다시 물어 로그인 화면으로 간다(2026-12-23).
//  look = 상태를 묻고 단계를 다시 고르는 일. 그 물음도 401 이면 같은 신호를 내므로, 묻는 동안 온 신호는 듣지 않는다(끝없이 되풀이하지 않게).
export function gateWatch(look) {
  let asking = 0;
  const ask = async () => { asking++; try { return await look(); } finally { asking--; } };
  return {ask, heard: () => (asking ? null : ask())};
}

// 문장 끝(. ? !)마다 줄을 나눈다(먼치킨.com 글 규칙 — 문장마다 다음 줄)
// 뒤돌아보기 정규식은 iOS 16.4 전 사파리에서 문법 오류(파일 전체가 안 읽힘) — 문장 끝 뒤에 표시를 넣고 나눈다
export const sentences = (text) => String(text || '').replace(/([.?!])\s+/g, '$1\u0000').split('\u0000').filter(Boolean);

// ---------- PC 기록 옮기기(API.md v0.6-초안 1절 POST /web/import-pc · /web/me records) ----------
//  PC 먼치킨의 옮기기 파일(.munchkin · 예전 .json)을 올리면 VM 이 휴대폰 봇 기록으로 넣는다. 한 방향(PC → 휴대폰)만. 비밀(스푼 로그인·AI 키)은 안 옮긴다.
//  v0.6b: 90MB(94,371,840바이트 — 서버 메모리로 정한 한도) 넘는 파일은 VM 이 몸통을 안 읽고 연결을 닫아 "네트워크 오류"로 보인다 → 올리기 전에 크기를 본다.
//   오류 글은 VM 글(쉬운 한국어)을 먼저 — busy·wrong-account 는 같은 코드에 까닭이 여럿(글로 구분).
//  처음 흐름(gate.js)·관리 화면 ⋯ 메뉴(web-mode.js)가 같은 칸(web-import.js)을 쓴다.
export const IMPORT_PATH = '/' + 'web/import-pc';   // '/' + … = 만들기 도구가 /bot/ 아래로 바꾸지 않게(web-shim.js ME_PATH 와 같음)
export const IMPORT_MAX = 90 * 1024 * 1024;
export const IMPORT_ACCEPT = '.munchkin,.json';
export const IMPORT_TIMEOUT_MS = 15 * 60000;
export const RECORDS_TITLE = '예전 기록 파일 올리기';
export const RECORDS_ASK = '예전 기록 파일이 있어요';            // 안내의 스푼 연결 장면 아래 작은 단추
export const RECORDS_FIRST = '먼저 스푼을 연결해 주세요.\n연결되면 파일을 고르는 화면이 나와요.';
export const RECORDS_MENU = '다른 기기 기록 가져오기';   // 전체 메뉴 줄 이름(m/frame.js IMPORT_NAME)과 같아요
export const RECORDS_TEXT = '먼치킨 봇을 쓰고 있었다면 이사 파일을 올려 주세요. 통장·애청지수·키우기·설정 같은 기록을 먼치킨 모바일로 옮겨요.';
export const RECORDS_PLAIN = 'PC 기록은 그대로 남아요. 이사 파일에는 파일을 만든 때까지의 기록이 들어 있어요.';
// 처음 이을 때 어느 기록을 쓸지는 PC 화면에서 묻는다 — 휴대폰에서도 미리 알려 준다(2026-12-29 지원 님 “모바일 들어가서 기록잇기 할 때 안내를 해”)
export const FIRST_LINK_TITLE = 'PC와 처음 이을 때';
export const FIRST_LINK_TEXT = 'PC와 휴대폰 기록이 다르면 PC 화면에서 어느 기록을 쓸지 물어요. 두 기록은 합쳐지지 않고, 고른 쪽 기록으로 똑같이 맞춰져요. PC에서 쌓아 왔으면 PC 기록을 골라 주세요. 휴대폰에서 쌓아 왔으면 휴대폰 기록을 골라 주세요. MUMU Studio는 [설정]의 [휴대폰 연결]에서 골라요.';
export const RECORDS_SYNCED = 'PC 기록은 그대로 남아요. 방송이 끝나면 PC와 저절로 이어져요.';   // 서버가 이어지기를 켠 DJ(sync-on.js)
// 이사 파일 만드는 곳 = 새 봇 화면의 설정 → 데이터와 백업 → 기록 옮기기 → [이사 파일 만들기]. 무무는 같은 칸의 ‘설정을 먼치킨 봇으로 보내기’ [보내기](파일 모양은 둘 다 bot/backups.mjs packBackup)
export const RECORDS_HOW = Object.freeze([
  'PC에서 쓰던 먼치킨 봇이나 MUMU Studio를 켜요.',
  '[설정]에서 [데이터와 백업]을 눌러요.',
  '먼치킨 봇은 ‘기록 옮기기’에서 [이사 파일 만들기]를 눌러요. MUMU Studio는 ‘먼치킨 봇으로 보내기’에서 [보내기]를 눌러요.',
  '저장된 파일(이름 끝이 .munchkin)을 휴대폰으로 옮겨요. 카카오톡 나와의 채팅으로 보낸 뒤 휴대폰에 저장하면 돼요.'
]);
export const RECORDS_PICK = '이사 파일 고르기';
export const RECORDS_SKIP = '파일 없이 계속하기';
export const RECORDS_LATER = '나중에 [전체]의 [다른 기기 기록 가져오기]에서도 할 수 있어요.';
export const RECORDS_LIVE = '방송 중에는 옮길 수 없어요. 방송이 끝난 뒤 올려 주세요.';
export const IMPORT_SENDING = (pct) => `파일을 올리는 중이에요… ${Math.max(0, Math.min(99, Math.floor(Number(pct) || 0)))}%`;
export const IMPORT_WORKING = '기록을 옮기는 중이에요. 큰 파일이면 1~2분 걸려요.';
export const IMPORT_KEEP = '다 될 때까지 이 화면을 닫거나 끄지 마세요.';
export const REPLACE_TITLE = '먼치킨 모바일 기록을 바꿀까요?';
export const REPLACE_TEXT = '먼치킨 모바일에 이미 기록이 있어요. 바꾸면 지금 먼치킨 모바일 기록은 사라지고 이 파일의 기록으로 바뀌어요. 둘이 합쳐지지 않아요. PC에서 쌓아 왔으면 [파일 기록으로 바꾸기]를 눌러 주세요. 휴대폰에서 쌓아 왔으면 [그대로 두기]를 눌러 주세요. 바꾼 뒤에는 되돌릴 수 없어요.';
export const REPLACE_YES = '파일 기록으로 바꾸기';
export const REPLACE_NO = '그대로 두기';
export const IMPORT_TOO_BIG = '파일이 너무 커요. 90MB 까지 올릴 수 있어요.';
const IMPORT_TEXT = Object.freeze({
  'bad-file': '먼치킨 이사 파일이 아니거나 망가진 파일이에요. 먼치킨 봇에서 이사 파일을 다시 만들어 주세요.',
  'no-bot': '먼저 스푼을 연결해 주세요.',
  live: RECORDS_LIVE,
  'wrong-account': '다른 스푼 계정의 파일이에요. 먼치킨 모바일에 연결한 스푼 계정으로 쓰던 먼치킨 봇의 파일을 올려 주세요.',
  'erase-left': '먼치킨 봇에 못 끝낸 청취자 지우기가 남아 있어요. 먼치킨 봇을 켜서 지우기를 끝낸 뒤 이사 파일을 새로 만들어 올려 주세요.',
  busy: '지금은 옮길 수 없어요. 잠시 뒤 다시 해 주세요.',
  'pc-owner': PC_READ_ONLY_TEXT,
  'too-big': IMPORT_TOO_BIG,
  login: '먼치킨.com 에 다시 로그인해 주세요.'
});
const HANGUL = /[가-힣]/;
// 올리기 답 → 할 일. status 0 = 인터넷 · -1 = 너무 오래 걸림. 서버 글(한국어)이 있으면 그 글, 없으면 코드별 글.
//  {ok, people} · {replace} = 이미 기록 있음(바꿀지 묻기) · {login} · {spoon} · {text}
export function importResult({status, body}) {
  const b = body && typeof body === 'object' ? body : {};
  if (status === 200 && b.ok === true) return {ok: true, people: Number.isFinite(b.people) ? b.people : null};
  if (status === 0) return {text: '인터넷 연결을 확인하고 파일을 다시 골라 주세요.'};
  if (status === -1) return {text: '시간이 너무 오래 걸렸어요. 잠시 뒤 다시 들어와 기록이 옮겨졌는지 보고, 안 됐으면 다시 올려 주세요.'};
  const code = typeof b.code === 'string' ? b.code : status === 413 ? 'too-big' : status === 401 ? 'login' : '';
  if (code === 'has-records') return {replace: true};
  const said = typeof b.error === 'string' && HANGUL.test(b.error) ? endSentence(b.error) : '';
  const text = said || IMPORT_TEXT[code] || '옮기지 못했어요. 잠시 뒤 다시 해 주세요.';
  if (status === 401 || code === 'login') return {login: true, text};
  if (code === 'no-bot') return {spoon: true, text};
  return {text};
}
export const importDoneText = (people) => (Number.isFinite(people) && people >= 0 ? `청취자 ${people.toLocaleString('ko-KR')}명의 기록을 옮겼어요.` : '기록을 옮겼어요.');

/** ‘서버에 닿지 못했어요’에서 저절로 다시 물을 때까지(ms). 0 이면 안 물어요: 다른 화면 · 다시 로그인해야 하는 것(401) · 되돌려 보내진 것(bounce).
 *  서버가 막 켜졌을 때 모두 한꺼번에 오지 않게 9~13초로 조금씩 달라요 */
export function troubleWait({step, bounce, error} = {}, random = Math.random) {
  return step === 'trouble' && !bounce && error?.status !== 401 ? 9000 + Math.floor(random() * 4000) : 0;
}
/** wait() ms 뒤 ask(). 일하는 중 · 화면이 꺼진 동안(rest)에는 묻지 않고 차례만 넘겨요. 부를 때마다 앞 예약은 버려요 */
export function makeAgain({wait, ask, rest, setT = setTimeout, clearT = clearTimeout}) {
  let timer = null;
  const plan = () => {
    clearT(timer); timer = null;
    const ms = wait();
    if (ms) timer = setT(async () => { timer = null; if (!rest()) try { await ask(); } catch { /* 다음에 또 */ } if (timer === null) plan(); }, ms);
  };
  return plan;
}
