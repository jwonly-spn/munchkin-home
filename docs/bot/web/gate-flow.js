// 먼치킨 웹(휴대폰) 처음 흐름 — 어느 단계를 보일지 고르는 것과 단계 글(2026-12-07, 웹 봇 계획 5 Task 6). 문서 없이 돈다(시험이 노드에서 부른다).
//  차례: 먼치킨.com 로그인 → 이용권(먼치킨 PRO — 12/8 부터 스푼 연결 전에) → 스푼 연결 → (기록이 빈 휴대폰 봇이면) PC 기록 옮기기 → 봇 계정 고정 매니저 안내 → 준비됨("이제 방송을 켜면 먼치킨이 들어가요").
//  화면 그리기는 gate.js. 서버 약속은 기획\웹봇-20261207\웹먼저\API.md v0.4(VM /web/me) · 로그인은 먼치킨.com 추억앨범과 같은 bakje(member·kakao-start).

export const STEPS = Object.freeze(['login', 'pass', 'spoon', 'records', 'manager']);
export const STEP_NAMES = Object.freeze({login: '로그인', spoon: '스푼 연결', records: 'PC 설정 가져오기 (선택)', manager: '봇을 매니저로 지정', pass: '이용권'});
export const TICKET_RE = /^[-_A-Za-z0-9]{43}$/;
const REASONS = new Set(['login', 'spoon', 'logout', 'manager', 'pass']);

// 유료화 시각(2027-01-01 0시 한국 — 서버·PC munchkin-pass.cjs·album.js 와 같은 값) · 그 전 띠 글(사용자 글 그대로)
export const PAID_FROM = Date.parse('2027-01-01T00:00:00+09:00');
export const PAID_BANNER = '유료화는 1월 1일부터이며, 이전에 결제한 내역은 자동으로 1월 1일부터 사용됩니다.';

// 스푼 연결 단계 글 = 봇 시작 화면(app/public/bot-shell.js LINK_HERO_*) 그대로 — 시험이 같은지 본다
export const LINK_HERO_TITLE = '스푼 연결만 하면 끝나요';
export const LINK_HERO_AGAIN = '스푼 다시 연결만 하면 돼요';
export const LINK_HERO_TEXT = '방송하는 스푼 계정으로 로그인해 "허용"만 누르면 돼요. 그러면 방송을 켤 때 먼치킨이 들어와 인사·감사·명령어를 맡아요.';
export const LINK_HERO_LABEL = '스푼 연결하기';
export const LINK_HERO_WARN = '꼭 방송하는 스푼 계정으로 "허용"을 눌러 주세요. 봇 계정(먼치킨)이나 부계정으로 허용하면 봇이 방송에 들어가지 못해요.';
// 매니저 단계 글 = bot-shell.js MANAGER_STEP_TEXT 그대로(방법 세 줄은 manager-note.js managerHow)
export const MANAGER_STEP_TEXT = '먼치킨이 제대로 일하려면 꼭 해야 해요. 고정 매니저로 두면 방송마다 따로 지정하지 않아도 들어온 사람에게 바로 인사하고, 팔로우 감사도 나가요.';
export const READY_TITLE = '이제 방송을 켜면 먼치킨이 들어가요';
export const READY_OFF_TITLE = '준비가 끝났어요';
// PC 먼치킨이 기록을 맡는 동안(/web/me readOnly — API.md v0.9) · 서버 409 pc-owner · stateText 와 같은 한 문장
export const PC_READ_ONLY_TEXT = '먼치킨 BOT이 켜져 있어서 휴대폰에서는 볼 수만 있어요. 설정은 PC 에서 바꿔 주세요.';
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

// 받침이 있으면 a, 없으면 b(이름 끝 글자 — 한글이 아니면 b) — manager-note.js 와 같은 셈
const josa = (word, a, b) => { const c = String(word ?? '').normalize('NFC').trim().slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };
// bot-shell.js 시작하기 칸의 매니저 줄 제목과 같은 글
export const managerTitle = (name) => `스푼 앱에서 봇 계정 ‘${name}’${josa(name, '을', '를')} 고정 매니저로 두기`;

// 이 기기에서 방금 시작한 일인지 — 남이 보낸 링크(#bjlogin=<남의 표> · #logout)를 그대로 받지 않게(검토 12/7).
//  카카오 로그인은 [카카오로 로그인]을 누른 뒤 15분 · 스푼 동의는 [스푼 연결하기] 뒤 10분 · 로그아웃은 관리 화면 [로그아웃] 뒤 1분.
export const KAKAO_FRESH_MS = 15 * 60000;
export const SPOON_FRESH_MS = 10 * 60000;
export const LOGOUT_FRESH_MS = 60000;
export function recent(at, now, ms) {
  const t = Number(at);
  if (!Number.isFinite(t) || t <= 0) return false;
  const d = now - t;
  return d < ms && d > -60000;
}
export const KAKAO_AGAIN_TEXT = '로그인을 처음부터 다시 해 주세요. 이 화면에서 [카카오로 로그인]을 눌러 주세요.';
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
// 기다리기: check 가 linked 면 'linked' · VM 이 실패로 끝냈으면 바로 'failed'(linkFailText) · 1분(20번) 지나면 'late' · alive() 가 false 가 되면(기다리는 중 [스푼 연결하기]를
//  다시 눌렀거나 다른 단계로 갔으면 — VM 은 시작 15초 뒤 다시 누르면 새 주소를 준다, API.md v0.4f) 더 묻지 않고 'stopped'.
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

// 지금 보일 단계. session = 먼치킨.com 표 · member = bakje member me(모르면 null) · me = VM /web/me(API.md 1절)
//  managerOk = 이 기기에서 이 봇으로 매니저 안내 [확인했어요]를 눌렀다 · error = VM /web/me 실패({status}) — 0 = 인터넷
//  recordsSkipped = 이 기기에서 이 봇으로 PC 기록 옮기기 [건너뛰기]를 눌렀다
//  now = 지금 시각(1/1 0시가 지나면 누구나 무료 답도 막는다 — 시험용)
export function pickStep({session = '', member = null, me = null, managerOk = false, error = null, recordsSkipped = false, now = Date.now()} = {}) {
  if (!TICKET_RE.test(String(session || ''))) return 'login';
  if (error) {
    // VM 이 표를 못 알아봄: 먼치킨.com 은 로그인돼 있으면 되돌이(관리 화면 ↔ 처음 흐름) 없이 멈춰 알린다, 아니면 다시 로그인
    if (error.status === 401) return member ? 'trouble' : 'login';
    return 'trouble';
  }
  if (!me || typeof me !== 'object' || Array.isArray(me)) return 'trouble';
  // 휴대폰 먼치킨은 PRO·엠베서더·운영자만(API.md v0.7) — 공개 전엔 운영자 말고 모두 "아직 준비 중" · PRO 가 없으면 스푼 연결 전에 막는다
  //  (서버도 PRO 없는 새 휴대폰 봇의 [스푼 연결]을 403 no-pass·closed 로 막는다 — 스푼 화면까지 갔다 돌아오지 않게)
  if (me.pass && me.pass.closed === true) return 'closed';
  //  12/31 까지는 누구나 무료(pass.free — 12/8 밤 사용자)라 이 단계 없이 지나간다(스푼·준비됨 화면에 한 줄)
  if (passBlocked(me, now)) return 'pass';
  const spoon = me.spoon && typeof me.spoon === 'object' ? me.spoon : {};
  // 휴대폰 봇이 아직 없음 · 스푼 연결 안 됨 · 다른 회원이 이미 연결한 스푼 계정(다른 계정으로 다시 연결)
  if (me.bot !== true || spoon.linked !== true || me.state === 'unlinked' || spoon.wrongAccount === true) return 'spoon';
  // 기록이 빈 휴대폰 봇이면 PC 기록 옮기기를 한 번 묻는다(건너뛸 수 있음 — API.md v0.6-초안 records)
  //  PC 먼치킨이 기록을 맡는 동안(readOnly — API.md v0.9)은 묻지 않는다(기록은 PC 와 저절로 이어지고, 옮기기는 서버가 409 pc-owner)
  if (needRecords(me) && !recordsSkipped && me.readOnly !== true) return 'records';
  // 방송 중 봇 엔진이 "매니저 맞음"을 알면 안내를 건너뛴다
  if (!managerOk && !(me.manager && me.manager.state === 'ok')) return 'manager';
  return 'ready';
}

// 이 기기에서 "이 봇"을 가리키는 열쇠: 회원 + 연결한 스푼 계정(스푼 계정을 바꾸면 매니저 안내·준비됨을 다시 본다). 봇이 없으면 빈 글.
export function botKey(me, memberId) {
  const spoon = me && typeof me === 'object' && me.spoon && typeof me.spoon === 'object' ? me.spoon : null;
  if (!me || me.bot !== true || !spoon || spoon.linked !== true) return '';
  // spoon.nickname 은 회원 닉네임(API.md v0.4d — 스푼은 DJ 닉네임·태그를 안 줌)이라 열쇠에 넣지 않는다(닉네임을 바꿔도 매니저 안내가 다시 나오지 않게)
  return `${String(memberId || 'm')}:${String(spoon.tag || 'spoon')}`;
}

// 준비됨을 이미 한 번 본 기기면 관리 화면으로 바로(관리 화면이 까닭을 달고 돌려보냈으면 멈춘다 — 되돌이 없음)
export const autoEnter = ({step, reason, seen, key}) => step === 'ready' && !reason && Boolean(key) && seen === key;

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
export const RECORDS_TITLE = '먼치킨 BOT 기록이 있나요?';
export const RECORDS_MENU = 'PC 기록 옮겨 오기';
export const RECORDS_TEXT = '먼치킨 BOT을 쓰고 있었다면 이사 파일을 올려 주세요. 통장·애청지수·키우기·설정 같은 기록을 먼치킨 모바일로 옮겨요.';
export const RECORDS_ONE_WAY = 'PC 기록은 그대로 남아요. 옮긴 뒤 먼치킨 모바일에 쌓이는 기록은 PC 로 가지 않아요.';
// 이사 파일 만드는 곳 = PC 설정 이사 창(app/public/settings-move-ui.js "이사 파일 (전부)" · [이사 파일 만들기] · 파일 이름 "먼치킨 기록 옮기기 …") — 2026-12-12 사용성 점검 51: 백업 창은 그 창으로 보내기만
export const RECORDS_HOW = Object.freeze([
  '먼치킨 BOT을 켜요.',
  '오른쪽 위 ⋯ 메뉴에서 [설정 이사·내보내기]를 눌러요. ("백업·설정 이사"를 펼치면 있어요)',
  '"이사 파일 (전부)" 칸의 [이사 파일 만들기]를 눌러요.',
  '저장된 파일(먼치킨 기록 옮기기 날짜.munchkin)을 휴대폰으로 옮겨요. 카카오톡 나와의 채팅으로 보낸 뒤 휴대폰에 저장하면 돼요.'
]);
export const RECORDS_PICK = '이사 파일 고르기';
export const RECORDS_SKIP = '건너뛰기';
export const RECORDS_LATER = '나중에 관리 화면 ⋯ 메뉴의 [PC 기록 옮겨 오기]에서도 할 수 있어요.';
export const RECORDS_LIVE = '방송 중에는 옮길 수 없어요. 방송이 끝난 뒤 올려 주세요.';
export const IMPORT_SENDING = (pct) => `파일을 올리는 중이에요… ${Math.max(0, Math.min(99, Math.floor(Number(pct) || 0)))}%`;
export const IMPORT_WORKING = '기록을 옮기는 중이에요. 큰 파일이면 1~2분 걸려요.';
export const IMPORT_KEEP = '다 될 때까지 이 화면을 닫거나 끄지 마세요.';
export const REPLACE_TITLE = '먼치킨 모바일 기록을 바꿀까요?';
export const REPLACE_TEXT = '먼치킨 모바일에 이미 기록이 있어요. 바꾸면 지금 먼치킨 모바일 기록은 사라지고 이 파일의 기록으로 바뀌어요. 둘이 합쳐지지 않아요.';
export const REPLACE_YES = '파일 기록으로 바꾸기';
export const REPLACE_NO = '그대로 두기';
// 기록이 빈 휴대폰 봇인지(서버가 records 칸을 줄 때만 — 없으면 묻지 않는다)
export function needRecords(me) {
  const r = me && typeof me === 'object' ? me.records : null;
  return Boolean(r && typeof r === 'object' && r.has === false && r.importedAt == null);
}
export const IMPORT_TOO_BIG = '파일이 너무 커요. 90MB 까지 올릴 수 있어요.';
const IMPORT_TEXT = Object.freeze({
  'bad-file': '먼치킨 이사 파일이 아니거나 망가진 파일이에요. 먼치킨 BOT에서 이사 파일을 다시 만들어 주세요.',
  'no-bot': '먼저 스푼을 연결해 주세요.',
  live: RECORDS_LIVE,
  'wrong-account': '다른 스푼 계정의 파일이에요. 먼치킨 모바일에 연결한 스푼 계정으로 쓰던 먼치킨 BOT의 파일을 올려 주세요.',
  'erase-left': '먼치킨 BOT에 못 끝낸 청취자 지우기가 남아 있어요. 먼치킨 BOT을 켜서 지우기를 끝낸 뒤 이사 파일을 새로 만들어 올려 주세요.',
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
