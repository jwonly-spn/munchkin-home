// 먼치킨.com/album — 먼치킨 계정 가입·로그인 · 추억앨범 신청(주소 이름·앨범 이름·기간·계좌이체) · 내 정보.
// 계정은 하나: 먼치킨 계정 = 추억앨범 계정(서버 bakje 회원 — 모든 DJ 앨범 공통). 먼치킨 프로그램(봇·송출)도 이 계정으로 로그인한다.
// 서버: bakje(회원·카카오·앨범 사이 로그인 이어 주기) · bakje-billing(이용권·추억앨범 신청). 로그인 표는 이 주소의 localStorage(mk_session)에만.
// 주소로 들어오는 것:
//  #bjlogin=<표>      카카오 로그인·먼치킨 프로그램(web-ticket)이 로그인된 채 열 때 → 표를 세션으로 바꾼다
//  #go=apply|me|find  그 화면으로(프로그램의 [신청하기]·[내 정보 관리]·[아이디·비밀번호 찾기])
//  #go=beta           옛 주소(추억앨범 베타테스터 신청 — 2026-12-09 사용자 "베타테스터 신청도 전부 없애고"로 없앰) → 신청 화면(#go=apply)으로.
//                     옛 봇·송출 [신청하기]·옛 짧은 주소 먼치킨.com/beta(docs/beta/index.html)·카카오에서 돌아온 ?go=beta 도 같은 곳으로
//  #go=life           인생게임(먼치킨 채팅 게임) 연결 번호(2026-11-28 — 짧은 주소 먼치킨.com/life · 화면은 life.js). 로그인 전에도 열고(설명·3단계),
//                     카카오에서 돌아올 주소에 ?go=life 를 싣고, 로그인한 뒤 닉네임 창 없이 이 화면으로.
//  ?app=<자리>        먼치킨 프로그램 카카오 로그인 — 여기서 로그인한 뒤 "먼치킨 프로그램에서 로그인할까요?" [로그인] → app-approve
//  ?pay=<신청 번호>   휴대폰 카드 결제에서 돌아옴(포트원이 paymentId·code·message 를 붙임)
//  ?sub=<구독 번호>   휴대폰 카드 등록(자동 갱신)에서 돌아옴(포트원이 billingKey·code·message 를 붙임 — 떼어 두고 바로 주소에서 지운다)
//  ?app=<자리>&kakao=1  (2026-11-06 쉬운 로그인) 먼치킨이 띄운 카카오 로그인 창: 로그인이 안 돼 있으면 바로 카카오로 넘기고,
//                     로그인되면 묻지 않고 승인한다 — 단, 그 창의 preload 가 준 표시(window.munchkinLogin — inApp·같은 자리 번호)가 있을 때만.
//                     보통 브라우저에는 그 표시가 없어 예전처럼 묻는다(남이 보낸 ?app= 링크로 내 계정이 남의 프로그램에 로그인되지 않게).
//  ?bjverify=1&…      휴대폰 본인인증에서 돌아온 자리(포트원)
// 회원 흐름은 추억앨범 사이트(박제관 docs/app.js)와 같게. 만 14세는 가입할 때 체크로 받는다(아이디 가입 age14 · 카카오 첫 가입 kakao-start a=1).
// 휴대폰 본인인증(2026-12-18 다시 켬 — 11/18 사용자 "가입할 때 한 번만", KG이니시스 통합인증 · 포트원 V2 SDK 는 결제와 같은 loadPortOne):
//  새 회원은 가입 때 한 번, 인증 없이 가입한 회원은 다음 로그인 때 한 번(이미 로그인해 있으면 이 브라우저에서 처음 열 때 한 번).
//  먼치킨 프로그램 로그인 창(?app= · inApp)에서는 띄우지 않는다 — 봇·무무스튜디오 로그인은 본인인증 없이 그대로.

const SB = 'https://aksegkhhugqvvaidgvro.supabase.co';
const KEY = 'sb_publishable_45cIqG4dGLSlev-rmNiVDg_uG8szVzD';
const API = SB + '/functions/v1/bakje/';
const BILL = SB + '/functions/v1/bakje-billing';
const TERMS = '/terms.html';
const PRIVACY = '/privacy.html';
const SUFFIX = '먼치킨.com';
const APP_RE = /^app-[a-z2-9]{20}$/;
const TICKET_RE = /^[-_A-Za-z0-9]{43}$/;
const LOGIN_ID_RE = /^[a-z0-9_]{4,20}$/;
const LABEL_RE = /^[가-힣a-z0-9](?:[가-힣a-z0-9-]{0,13}[가-힣a-z0-9])?$/;
const NO_SESSION = new Set(['signup', 'login', 'ticket', 'find-start', 'find-done', 'reset']);
// 신청 코드는 그대로 두고 PLUS와 PLUS 추억앨범을 구분해요.
const PLAN_NAME = { munchkin: '먼치킨 PLUS', album: '먼치킨 PLUS 추억앨범', bundle: '먼치킨 PRO', 'add-album': 'PRO로 올리기 (추억앨범 더하기)', 'add-munchkin': 'PRO로 올리기 (PLUS 더하기)' };
const PLAN_STATE = { paid: '확인됐어요', rejected: '거절됐어요', canceled: '취소했어요', pending: '확인 기다리는 중', test: '테스트 결제(실제 결제 아님)' };
// 카드 결제(2026-11-23, 포트원 V2 → KG이니시스 결제창): 서버 info.card = {show, canPay, mode, storeId, channelKey}.
//  show = 모두에게 [카드로 결제]를 보임 · canPay = 실제로 결제창을 열 수 있음(테스트 채널 동안은 심사 계정·운영자만 — 서버가 정함). 아니면 단추를 끄고 CARD_CLOSED.
//  카드 번호는 KG 결제창이 받는다. 결제하는 분 이름·휴대폰·이메일은 결제창으로만 넘기고 어디에도 저장하지 않는다(PAYER — 이 페이지의 메모리에만).
const PORTONE_SDK = 'https://cdn.portone.io/v2/browser-sdk.esm.js';
const CARD_TEST = '🧪 테스트 결제예요 — 실제로 돈이 나가지 않고 이용권도 생기지 않아요';
const CARD_CLOSED = '카드 결제와 정기결제는 준비 중이에요. 지금은 계좌이체로 결제할 수 있어요.';
const CARD_WAIT = '카드 결제를 아직 마치지 않았어요.';
const CARD_FAIL = '결제를 마치지 못했어요. 다시 결제하거나 신청을 취소해 주세요.';
const CARD_CHECK = '결제를 확인하고 있어요. 잠시 뒤 [결제 다시 확인]을 눌러 주세요.';
// 카드 자동 갱신(2026-11-24 정기결제 — 서버 bakje-billing v7): info.card.sub = {show, canPay, channelKey, agreeVer} · info.subs = 내 자동 갱신(최근 것부터).
//  체크 상자는 기본 꺼짐(사용자 결정 2) · 금액·다음 결제일·카드 이름은 서버 값만(sub-quote·subs — 화면은 날짜를 글로만 바꾼다, monthDay).
//  카드 번호는 KG 카드 등록 창만 받는다. 화면이 서버로 보내는 것은 빌링키 글자 하나와 결제하는 분 셋뿐(저장하지 않음).
//  휴대폰 돌아옴의 billingKey 는 주소에서 떼어 메모리에서 한 번 쓰고 버린다(localStorage·sessionStorage·console 에 두지 않음).
//  끄는 곳은 켜는 곳과 같은 화면(내 정보 › 이용권 바로 아래 자동 갱신 칸)·확인 한 번.
const SUB_PLANS = ['munchkin', 'bundle']; // 신규 정기결제. 기존 album 구독 표시·해지·환불은 별도 유지.
// 화면 글은 "정기결제"(2026-12-11 KG 카드 심사 — 결제 방법 [1개월 이용권 · 1회 결제] [1개월 정기결제 · 매월 자동결제] [1년 이용권 · 1회 결제]를 따로 고름).
//  코드·서버 이름(sub·renew·자동 갱신)은 그대로 둔다.
// 동의 글 판(전체 검토 고침 8): 이 화면이 보여 주는 동의 글(subConsent) 판 — 서버 bakje-billing SUB_AGREE_VER 와 같은 글자. 동의 글을 고치면 같이 올린다
//  (서버 판과 다르면 sub-start 가 409 — 이 화면이 본 글을 기록하게, info 값을 되돌려 보내지 않음)
const SUB_AGREE_VER = 'sub-3';   // sub-3(12/30): 한 달을 달력대로 · sub-2(2026-12-11 KG 2단계): 결제하며 시작하면 "첫 달 ○원이 지금 바로 결제돼요"·이용 기간을 밝힌 글
const DAY = 86400000;
const SUB_SOON = 7 * DAY;                            // 결제 7일 전 알림(설계안 — 그 안이면 "곧"·띠)
const SUB_STOP = '카드 등록을 마치지 못했어요. 다시 해 주세요.';
const SUB_ENDED_ALL = '정기결제가 멈췄어요. 이용 기간은 원래 끝나는 날까지 써요.';
const SUB_FAILS = '자동 결제가 3번 안 돼 정기결제가 멈췄어요. 이용 기간은 원래 끝나는 날까지 써요.';
// 엠베서더가 된 뒤 남은 구독(2026-12-07 main 합침 — 서버 renew-run 이 결제하지 않고 끔)
const SUB_AMB_NOTE = '엠베서더라서 결제하지 않아요. 다음 결제 차례에 정기결제가 저절로 꺼져요. 지금 꺼도 돼요.';
// 엠베서더라 서버가 끈 자동 갱신(까닭 'amb' — 합침 고침 라운드 1): 꺼짐 아래 한 줄
const SUB_AMB_OFF = '엠베서더라서 정기결제를 껐어요.';
// 멈춘 까닭(서버 lastError) → 글. account·모르는 까닭은 SUB_ENDED_ALL(사전 점검 S3)
const SUB_STOPPED = { card: SUB_FAILS, customer: SUB_FAILS, price: '이용권 가격이 바뀌어 정기결제가 멈췄어요.', album: '추억앨범을 찾을 수 없어 정기결제가 멈췄어요.', key: '등록한 카드가 지워져 정기결제가 멈췄어요.' };
// 이용권·결제 화면 맨 위 띠(2026-11-23 사용자 글 그대로) — 유료가 시작되는 때(2027-01-01 0시 한국, 서버 munchkinPaidFrom 이 있으면 그 값) 뒤엔 안 보인다
const PAID_FROM = Date.parse('2027-01-01T00:00:00+09:00');
const PAID_BANNER = 'BOT·무무스튜디오 기본은 무료예요. 미리 결제한 이용권은 2027년 1월 1일부터 시작해요.';
const KAKAO_ERRORS = {
  cancel: '카카오 로그인을 그만뒀어요.',
  fail: '카카오 로그인을 하지 못했어요. 다시 해 주세요.',
  banned: '이용이 막힌 계정이에요.',
  setup: '카카오 로그인 준비 중이에요.',
  'sso-none': '다른 추억앨범에서 로그인한 기록이 없어요. 여기서 로그인해 주세요.',
  // 처음 카카오로 가입하는데 만 14세 체크 없이 왔을 때(서버 kakao — 계정은 만들지 않았다)
  age14: '처음 가입하는 카카오 계정이에요. "만 14세 이상이에요"에 체크한 뒤 카카오 단추를 다시 눌러 주세요.'
};
const AGE14_NEED = '"만 14세 이상이에요"에 체크해 주세요.';
const VERIFY_TEXT = '악플을 막고 신청한 분을 확인하려고 휴대폰 본인인증을 한 번 해요. 이름·전화번호·생년월일은 저장하지 않아요. 만 14세 이상만 가입할 수 있어요.';
const WAIT_ALBUM = '운영자가 입금을 확인하면 앨범이 만들어져요(최대 24시간).';
const WAIT_PLAN = '운영자가 입금을 확인하면 이용 기간이 늘어나요(최대 24시간).';
const SSO_FRESH_MS = 50 * 86400000;
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// 먼치킨.com 첫 페이지에 붙을 때(2026-11-23 사용자 "메인 화면에서도 결제 창 볼 수 있게, 회원가입 로그인도"): #app 대신 머리줄(#mk-auth)과 이용권 칸(#mk-pay)만 그린다.
//  같은 주소(먼치킨.com)라 로그인 표(localStorage mk_session)를 그대로 같이 쓴다. 신청 화면·내 정보는 album/ 로 넘어간다.
const HOME = !document.getElementById('app') && Boolean(document.getElementById('mk-pay'));
const ALBUM_URL = HOME ? 'album/' : './';
// 12월 무료 추억앨범 띠·단추가 여는 곳(2026-12-09): 첫 페이지에서는 album/ 신청 화면으로 · 추억앨범 페이지 안에서는 onclick 으로 go('apply')
const FREE_PAGE = HOME ? 'album/#go=apply' : '#go=apply';
// 추억앨범 #app의 초기 가격표 — 서버 가격을 아직 못 받았거나 못 받으면 이것을 그대로 보인다(첫 그리기 전에 떠 둔다)
const STATIC_PRICES = (() => { const ul = document.querySelector('#app .boot-prices ul'); return ul ? ul.cloneNode(true) : null; })();

// ---------- 저장 ----------
const store = (pick) => ({
  get: (k) => { try { return pick().getItem(k); } catch { return null; } },
  set: (k, v) => { try { pick().setItem(k, v); } catch { /* 막힌 브라우저 */ } },
  del: (k) => { try { pick().removeItem(k); } catch { /* 막힌 브라우저 */ } }
});
const ls = store(() => localStorage), ss = store(() => sessionStorage);
const parse = (v) => { try { return JSON.parse(v || 'null'); } catch { return null; } };

// 미리 보기(이 PC 127.0.0.1)에서만: ?mock=1 이면 가짜 서버(mock.js — 올리는 파일에는 없다)
if (LOCAL && (new URLSearchParams(location.search).has('mock') || ss.get('mk_mock'))) {
  ss.set('mk_mock', '1');
  try { await import('./mock.js'); } catch { /* 없으면 그대로 */ }
}

// ---------- 주소로 들어온 값 — 맨 먼저 떼어 두고 주소를 깨끗하게 ----------
const RETURN = (() => {
  const out = { ticket: '', loginError: '', sso: '', go: '', app: '', kakao: false, pay: null, sub: null, plan: '', months: 0, way: '', verify: null };
  try {
    const hp = new URLSearchParams(location.hash.slice(1));
    if (TICKET_RE.test(hp.get('bjlogin') || '')) out.ticket = hp.get('bjlogin');
    if (/^[-a-z0-9]{1,20}$/.test(hp.get('bjlogin-error') || '')) out.loginError = hp.get('bjlogin-error');   // age14 처럼 숫자도
    if (/^[a-z]{1,10}$/.test(hp.get('bjsso') || '')) out.sso = hp.get('bjsso');
    if (['apply', 'me', 'find', 'life'].includes(hp.get('go'))) out.go = hp.get('go');
    if (hp.get('go') === 'beta') out.go = 'apply';   // 옛 베타 신청 주소(2026-12-09 없앰) → 신청 화면(12월엔 무료로 만들기가 맨 위)
    if (['munchkin', 'album', 'bundle'].includes(hp.get('plan'))) out.plan = hp.get('plan');   // #go=apply&plan=munchkin — 3번 칸에서 미리 고를 이용권
    if (['1', '12'].includes(hp.get('months'))) out.months = Number(hp.get('months'));          // &months=1|12 — 첫 화면에서 고른 기간
    if (hp.get('way') === 'sub') out.way = 'sub';                                                // &way=sub — 첫 화면에서 고른 "1개월 정기결제"(2026-12-11)
    const q = new URLSearchParams(location.search);
    if (!out.go && q.get('go') === 'beta') out.go = 'apply';                                 // 옛 베타 신청 길에서 카카오로 돌아옴(?go=beta) → 신청 화면
    if (!out.go && q.get('go') === 'life') { out.go = 'life'; out.goBack = true; }          // 카카오에서 돌아옴(?go=life — 인생게임 연결 번호, 2026-11-28)
    if (APP_RE.test(q.get('app') || '')) out.app = q.get('app');
    out.kakao = Boolean(out.app) && q.get('kakao') === '1';
    // 휴대폰 카드 결제에서 돌아옴: ?pay=<신청 번호>(서버 redirectUrl) + 포트원이 붙인 paymentId·code·message — 주소를 지우기 전에 떼어 둔다
    const pay = q.get('pay') || '';
    if (/^o[a-z0-9]{11}$/.test(pay) && (!q.get('paymentId') || q.get('paymentId') === 'mk-' + pay)) out.pay = { id: pay, code: q.get('code') || '', message: q.get('message') || '' };
    // 휴대폰 카드 등록(자동 갱신)에서 돌아옴: ?sub=<구독 번호>(서버 redirectUrl) + 포트원이 붙인 billingKey·code·message — 주소를 지우기 전에 떼어 둔다(아래에서 주소째 지움)
    const sub = q.get('sub') || '';
    if (/^s[a-z0-9]{11}$/.test(sub)) {
      const key = q.get('billingKey') || '';
      out.sub = { id: sub, billingKey: /^[!-~]{1,200}$/.test(key) ? key : '', code: q.get('code') || '', message: q.get('message') || '' };
    }
    // 휴대폰 본인인증에서 돌아옴(?bjverify=1 — 본인인증 창은 늘 album/ 로 돌려보낸다)
    if (q.get('bjverify') === '1') {
      const saved = parse(ss.get('mk_verify'));
      ss.del('mk_verify');
      const id = q.get('identityVerificationId') || '';
      out.verify = {
        mode: saved?.mode === 'find' ? 'find' : 'join', savedId: typeof saved?.id === 'string' ? saved.id : '',
        id: /^[-_A-Za-z0-9]{4,80}$/.test(id) ? id : '', code: q.get('code') || '', message: (q.get('message') || '').slice(0, 200)
      };
    }
  } catch { /* 이상한 주소 — 그냥 첫 화면 */ }
  if (HOME) {
    // 카드 등록 돌아옴은 album/ 로만 오지만, 첫 페이지 주소에 실려 와도 빌링키를 주소에 남기지 않는다
    const dirty = /[?&](sub|billingKey)=/.test(location.search);
    if (out.ticket || out.loginError || out.sso || dirty) { try { history.replaceState(null, '', location.pathname + (dirty ? '' : location.search)); } catch { /* 그대로 */ } }
    return { ...out, go: '', app: '', kakao: false, pay: null, sub: null, plan: '', months: 0, way: '', verify: null };
  }
  try { history.replaceState(null, '', location.pathname + (out.app ? '?app=' + out.app : '')); } catch { /* 그대로 */ }
  return out;
})();

// ---------- 상태 ----------
const S = {
  session: ls.get('mk_session') || '',
  me: parse(ls.get('mk_me')),
  members: null,                 // members-config: {password, kakao, verify:{storeId, channelKey}|null}
  info: null, infoAt: 0, infoError: '',
  view: RETURN.go === 'life' && !RETURN.app ? RETURN.go : 'home',   // 인생게임 주소면 첫 그림부터 그 화면(2026-11-27 — 상품 화면이 먼저 보였다가 바뀌던 것)
  app: RETURN.app,               // 먼치킨 프로그램 카카오 로그인 자리
  appDone: '',                   // 'ok' · 오류 글
  appAge: false,                 // 먼치킨 안의 카카오 창: 처음 가입이라 "만 14세 이상이에요" 체크가 필요함(서버 #bjlogin-error=age14)
  next: null,                    // 로그인한 뒤 갈 화면
  draft: { label: '', name: '', plan: 'bundle', months: 1, album: '', sub: false, ...(parse(ss.get('mk_draft')) || {}) },   // sub = 결제 방법 "1개월 정기결제"(months 1 일 때만)
  labelOk: null,                 // {label, host} — album-name 이 쓸 수 있다고 한 것
  pub: null,                     // 로그인 전 이용권·가격(세션 없이 묻는 prices — 서버가 주면) · 못 받으면 {failed: true}
  payDone: null,                 // 카드 결제 결과 {state: checking·paid·test, order, sub?}
  payNote: null,                 // 결제 안 끝난 카드 신청에 보일 글 {id, text, bad}
  subAgree: false,               // 정기결제 칸의 (필수) 동의 체크(기본 꺼짐 — 화면을 바꾸면 다시 꺼짐)
  subQ: {},                      // sub-quote 답(서버 값) {[이용권·기간·앨범·start]: {amount, nextAt, soon, start} | {error}}
  subNote: null,                 // 정기결제 칸(내 정보)·정기결제 결제 칸에 보일 글 {text, bad}
  subWait: null                  // 휴대폰 카드 등록에서 돌아왔는데 로그인 전 — 아이디로 로그인하면 이어서(메모리에만)
};
ss.del('mk_beta_preview');       // 옛 베타 신청 미리 보기 기억(2026-12-09 베타를 없애며)
// 결제하는 분(카드 결제창에 넘김) — 저장하지 않는다(localStorage·sessionStorage 에도 안 씀). 화면을 다시 그려도 쓴 글이 남게 메모리에만.
const PAYER = { name: '', phone: '', email: '' };
if (RETURN.plan) S.draft.plan = RETURN.plan;
if (RETURN.months) { S.draft.months = RETURN.months; S.draft.sub = RETURN.months === 1 && RETURN.way === 'sub'; }
// 단독 상품 링크나 임시 선택으로 유료 신청을 이어가지 않아요.
const oldChoice = S.draft.plan === 'album';
if (oldChoice) { S.draft.plan = 'bundle'; S.draft.months = 1; S.draft.sub = false; }
if (!TICKET_RE.test(S.session)) { S.session = ''; S.me = null; }
const saveDraft = () => ss.set('mk_draft', JSON.stringify(S.draft));

// 먼치킨 프로그램이 띄운 카카오 로그인 창인가(2026-11-06): 그 창의 preload 만 window.munchkinLogin 을 준다(보통 브라우저·다른 사이트는 못 만든다 —
//  페이지 글은 contextBridge 로 준 이 값을 바꿀 수 없다). 주소의 ?app= 과 그 창을 열 때 정한 자리 번호가 같을 때만 "창 안"으로 본다.
const IN_APP = (() => {
  try { const m = window.munchkinLogin; return m && m.inApp === true && typeof m.app === 'string' && APP_RE.test(m.app) ? m : null; } catch { return null; }
})();
const inApp = () => Boolean(IN_APP && S.app && S.app === IN_APP.app);
if (inApp()) { S.view = 'app'; S.appDone = 'wait'; document.documentElement.classList.add('in-app'); }

// ---------- 작은 도구 ----------
const $ = (sel, root = document) => root.querySelector(sel);
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'value') el.value = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (typeof v === 'boolean') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}
const ICONS = {
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  out: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l4-4-4-4M14 12H4"/>',
  ext: '<path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  pin: '<path d="M9 4h6l-1 6 3 3v1.5H7V13l3-3-1-6zM12 14.5V21"/>',
  shield: '<path d="M12 3.5l7 3v5.2c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.5l7-3z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  album: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 15l4.5-4 3.5 3 3-2.5 6 5"/><circle cx="15.5" cy="8.5" r="1.6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
  heart: '<path d="M12 20.3s-7.4-4.5-9.2-9.1C1.5 7.9 3.5 4.6 7 4.6c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.5 0 5.5 3.3 4.2 6.6-1.8 4.6-9.2 9.1-9.2 9.1z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8.5 20h7M12 16v4"/>',
  spin: '<path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5"/>'
};
function icon(name) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('class', 'ico');
  el.innerHTML = ICONS[name] || '';
  return el;
}
const won = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';
// 날짜 글은 늘 한국 날짜(합침 고침 라운드 1 — 1/1 미리 해 보기 ③ #12: 예전엔 브라우저 시간대라 외국 시간대면 하루 다르게 보였다)
const dayText = (ms) => { const d = new Date(Number(ms) + 9 * 3600000); return `${d.getUTCFullYear()}. ${d.getUTCMonth() + 1}. ${d.getUTCDate()}.`; };
// 끝나는 날 글(합침 고침 라운드 1 — 1/1 미리 해 보기 ③ #6·#12): 이용권·앨범 기간은 "그 순간까지"라 끝 − 1ms 의 한국 날짜로 보인다
//  (1/1 전 1개월 = 1/31 0시에 끝 → "2027. 1. 30.까지" · 12/31 23:59:59 끝 → "12. 31.") · 폰·PC 시간대와 상관없이 · 먼치킨홈 album.js·app.js·ops.js 같은 글
const endDay = (ms) => { const d = new Date(Number(ms) - 1 + 9 * 3600000); return `${d.getUTCFullYear()}. ${d.getUTCMonth() + 1}. ${d.getUTCDate()}.`; };
// 입금 확인 전 임시 이용권(합침 고침 라운드 1 D — 서버 info.tempUntil): "입금했어요" 뒤 48시간 · 1/1 뒤에만 서버가 줌 · 시는 내림(끝보다 늦게 보이지 않게) · 한국 시각
const tempText = (ms) => { const d = new Date(Number(ms) + 9 * 3600000); return `입금 확인 전에도 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시까지 먼저 쓸 수 있어요.`; };
// 내 정보 이용권 칸의 먼치킨 줄(고침 라운드 2 — 컨트롤러 사진 확인: "없음" 아래 따로 붙은 한 줄이 어긋나 보임 → 줄 자체를 이 글로) · 먼치킨홈 album.js·app.js 같은 글
const tempRow = (ms) => { const d = new Date(Number(ms) + 9 * 3600000); return `입금 확인 중 · ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시까지 먼저 써요`; };
const MUNCHKIN_IN = ['munchkin', 'bundle', 'add-munchkin'];   // 먼치킨이 든 신청(서버 MUNCHKIN_PLANS)
const tempOf = (info) => (Number(info?.tempUntil) > Date.now() ? Number(info.tempUntil) : 0);
const planPeriod = (o) => (o.months ? (o.months === 12 ? '1년' : o.months + '개월') : `${endDay(o.until_to)}까지`);
let toastTimer = 0;
function toast(message, bad = false) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = message; t.className = bad ? 'bad' : ''; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3600);
}
async function copyLine(text, label) {
  try { await navigator.clipboard.writeText(text); toast(`${label} 복사했어요`); } catch { prompt(`${label} 복사해 주세요`, text); }
}
const statusEl = () => h('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
function say(el, message, bad = false, good = false) { el.textContent = message || ''; el.classList.toggle('bad', !!bad); el.classList.toggle('good', !!good); }
async function busy(btn, st, fn) {
  if (btn.dataset.busy) return;
  const had = document.activeElement === btn;   // 누른 단추에 초점이 있었나(꺼지는 동안 초점이 문서 처음으로 빠진다)
  btn.dataset.busy = '1'; btn.disabled = true; if (st) say(st, '');
  try { await fn(); } catch (e) { if (st) say(st, e.message, true); else toast(e.message, true); } finally {
    delete btn.dataset.busy; btn.disabled = false;
    // 화면이 그대로이고 초점이 아무 데도 없으면 그 단추로 돌려준다(키보드로 쓰는 분이 자리를 잃지 않게 — 2026-11-24 검토)
    if (had && btn.isConnected && (!document.activeElement || document.activeElement === document.body)) btn.focus({ preventScroll: true });
  }
}
function field(id, label, input, hint) {
  if (hint) input.setAttribute('aria-describedby', id + '-hint');
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), input, hint ? h('p', { class: 'hint', id: id + '-hint', text: hint }) : null);
}
const input = (id, props = {}) => h('input', { class: 'input', id, ...props });
const pwInput = (id, auto) => input(id, { type: 'password', autocomplete: auto, maxlength: '64' });
const linkBtn = (text, onclick) => h('button', { class: 'link-btn', type: 'button', text, onclick });
function checkNewPassword(pw, pw2) {
  const n = [...pw.value].length;
  if (n < 8 || n > 64) { pw.focus(); return '비밀번호는 8~64자로 정해 주세요.'; }
  if (pw.value !== pw2.value) { pw2.focus(); return '비밀번호 두 칸이 서로 달라요.'; }
  return '';
}
const nickOf = (v) => v.normalize('NFC').trim().replace(/\s+/g, ' ');

// 한글 주소 보이기: 퓨니코드(xn--…)를 글자로(RFC 3492 풀기) — 예 xn--qh3bm70b.xn--s22bu18a0ub.com → 밤톨.먼치킨.com
function punyDecode(input) {
  const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700;
  const digit = (c) => (c >= 48 && c < 58 ? c - 22 : c >= 65 && c < 91 ? c - 65 : c >= 97 && c < 123 ? c - 97 : base);
  const adapt = (delta, points, first) => {
    let k = 0;
    delta = first ? Math.floor(delta / damp) : delta >> 1;
    delta += Math.floor(delta / points);
    for (; delta > ((base - tMin) * tMax) >> 1; k += base) delta = Math.floor(delta / (base - tMin));
    return Math.floor(k + ((base - tMin + 1) * delta) / (delta + skew));
  };
  const out = [];
  let b = input.lastIndexOf('-'); if (b < 0) b = 0;
  for (let j = 0; j < b; j++) out.push(input.charCodeAt(j));
  let n = 128, bias = 72, i = 0;
  for (let at = b > 0 ? b + 1 : 0; at < input.length;) {
    const old = i;
    for (let w = 1, k = base; ; k += base) {
      if (at >= input.length) throw Error('bad');
      const d = digit(input.charCodeAt(at++));
      if (d >= base) throw Error('bad');
      i += d * w;
      const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
      if (d < t) break;
      w *= base - t;
    }
    const len = out.length + 1;
    bias = adapt(i - old, len, old === 0);
    n += Math.floor(i / len);
    i %= len;
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
const hostText = (host) => String(host || '').split('.').map((p) => { if (!p.startsWith('xn--')) return p; try { return punyDecode(p.slice(4)); } catch { return p; } }).join('.');

// ---------- 서버 ----------
async function call(path, { method = 'GET', body, query = {}, timeout = 25000, session = false, base = API } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  const sent = session ? S.session : '';   // 이 요청에 실은 로그인 표 — 401 이 늦게 와도 어느 로그인의 답인지 안다
  const sess = sent ? { 'x-bj-session': sent } : {};
  let res;
  try {
    const qs = method === 'GET' ? '?' + new URLSearchParams({ apikey: KEY, ...query }) : '';
    res = await fetch(base + path + qs, {
      method, signal: ctl.signal, cache: 'no-store',
      headers: method === 'GET' ? sess : { apikey: KEY, 'Content-Type': 'application/json', ...sess },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw Object.assign(Error('인터넷 연결을 확인해 주세요.'), { status: 0 });
  } finally { clearTimeout(timer); }
  let data = null;
  try { data = await res.json(); } catch { /* 아래 */ }
  if (!res.ok || !data?.ok) throw Object.assign(Error(data?.error || '잠시 문제가 생겼어요. 조금 뒤에 다시 해 주세요.'), { status: res.status, data, sent });
  return data;
}
async function memberCall(action, body = {}) {
  const auth = !NO_SESSION.has(action);
  try { return await call('member', { method: 'POST', body: { action, ...body }, session: auth, base: API }); }
  catch (e) { if (auth && e.status === 401 && /다시 로그인/.test(e.message)) expireSession(e.sent); throw e; }   // 비밀번호를 틀린 401 은 로그인을 풀지 않는다
}
async function billCall(action, body = {}) {
  try { return await call('', { method: 'POST', body: { action, ...body }, session: true, base: BILL }); }
  catch (e) { if (e.status === 401) expireSession(e.sent); throw e; }
}
async function loadMembersConfig() {
  try {
    const m = (await call('members-config')).members;
    const v = m?.verify;
    S.members = {
      password: m?.password !== false, kakao: m?.kakao === true,
      verify: v && typeof v.storeId === 'string' && v.storeId && typeof v.channelKey === 'string' && v.channelKey ? { storeId: v.storeId, channelKey: v.channelKey } : null
    };
  } catch { S.members = { password: true, kakao: false, verify: null, failed: true }; }
}
async function loadInfo() {
  const who = S.session, info = await billCall('info');
  if (S.session !== who) return S.info;   // 그 사이 다른 로그인으로 바뀌었으면 옛 계정의 이용권을 보이지 않는다
  S.info = info;
  S.infoAt = Date.now(); S.infoError = '';
  return S.info;
}
// 로그인 전 신청 화면: 세션 없이 prices 를 물어 이용권·가격·위 띠 시각을 받는다(화면에 가격을 따로 적지 않는다 — 못 받으면 로그인하라는 안내만)
//  답: {open, prices, year, months, albumOpen, munchkinPaidFrom, now, card}
let pubJob = null;
function ensurePub() {
  if (S.session || S.pub || pubJob) return;
  pubJob = call('', { method: 'POST', body: { action: 'prices' }, base: BILL })
    .then((r) => { S.pub = r?.prices ? r : { failed: true }; })
    .catch(() => { S.pub = { failed: true }; })
    .finally(() => { pubJob = null; paint(); });
}
let infoJob = null, infoErrAt = 0;
function ensureInfo(force = false) {
  if (!S.session || infoJob) return;
  if (!force && S.info && Date.now() - S.infoAt < 20000) return;
  if (!force && !S.info && S.infoError && Date.now() - infoErrAt < 30000) return;   // 계속 실패하면 저절로 다시 묻지 않는다(다시 불러오기 단추로)
  const who = S.session;
  infoJob = loadInfo().catch((e) => { if (S.session !== who) return; S.infoError = e.message; infoErrAt = Date.now(); }).finally(() => { infoJob = null; paint(); });
}

// ---------- 로그인 표 ----------
// 이 브라우저에 적힌 로그인이 이 탭의 로그인과 같은가 — 다른 탭에서 새로 로그인했으면 거기 적힌 것을 이 탭이 고치거나 지우지 않는다
const ownsStore = () => (ls.get('mk_session') || '') === S.session;
function saveMe(member) {
  S.me = member && typeof member.id === 'string' ? member : null;
  if (!ownsStore()) return;
  if (S.me) ls.set('mk_me', JSON.stringify(S.me)); else ls.del('mk_me');
}
function setSession(token, member) {
  if (!TICKET_RE.test(token || '')) throw Error('로그인을 처음부터 다시 해 주세요.');
  S.session = token;
  ls.set('mk_session', token);
  saveMe(member);
  S.info = null;
}
// 로그아웃·다른 계정으로 로그인: 이 브라우저의 로그인을 지운다
function dropSession() {
  ls.del('mk_session');
  forgetSession();
}
function forgetSession() {
  S.session = ''; S.info = null; S.labelOk = null;
  saveMe(null);
}
// 서버가 "로그인이 끝났다"(401)고 한 표(sent)만 푼다(2026-12-25 — 박제관 app.js 와 같게): 늦게 온 옛 답이 그 사이 새로 한 로그인을 지우지 않게.
//  다른 탭에서 새로 로그인했으면 그 로그인은 그대로 두고, 같은 계정이면 이 탭도 이어서 쓴다(다른 계정이면 이 탭만 로그인 전으로)
let leaving = false;   // 로그아웃하는 중 — 다른 탭의 로그인을 이어받지 않는다(로그아웃을 눌렀는데 로그인이 남지 않게)
function expireSession(sent) {
  if (!sent || sent !== S.session) return;
  const saved = ls.get('mk_session') || '';
  if (saved === sent || !TICKET_RE.test(saved)) { dropSession(); return; }
  if (leaving || !S.me || parse(ls.get('mk_me'))?.id !== S.me.id) { forgetSession(); return; }
  S.session = saved; S.info = null;
}
async function loadMe() {
  if (!S.session) return;
  const who = S.session;
  try { const r = await memberCall('me'); if (S.session !== who) return; saveMe(r.member); S.banned = r.banned === true; }
  catch { /* 401 이면 이미 로그아웃, 인터넷 문제면 기억해 둔 계정으로 */ }
  // 닉네임이 없는 회원(카카오로 가입하며 안 정함 — 11/28 밤 사용자 "닉네임 없는 사람들 닉네임 만들라고 (DJ 이름으로)"): 들어올 때 이 탭에서 한 번, DJ 이름으로 정하게 묻는다
  //  먼치킨 프로그램 안의 로그인 창(inApp)·다른 창이 떠 있으면 묻지 않는다 · [나중에 정할게요]로 닫을 수 있다
  if (S.me && !S.me.nickname && !inApp() && !ss.get('mk_nick_ask')) { ss.set('mk_nick_ask', '1'); setTimeout(() => { if (!sheet && S.me && !S.me.nickname) openSheet('nickname', { dj: true }); }, 600); }
}
// 로그아웃 = 모든 곳에서(서버가 이 계정의 세션을 모두 지운다 — 다른 추억앨범·먼치킨 프로그램도)
async function logoutAll() {
  const who = S.session;
  leaving = true;
  await call('member', { method: 'POST', body: { action: 'logout' }, session: true, base: API }).catch(() => {}).finally(() => { leaving = false; });
  if (S.session && S.session !== who) return;   // 기다리는 사이 새로 로그인했으면 그 로그인은 그대로
  dropSession();
  ls.del('mk_sso_at'); ss.set('mk_sso_tried', '1');
}
// 앨범 사이 로그인 이어 주기(박제관 app.js 와 같게): 서버 주소의 쿠키(bj_sso)로 다른 앨범 주소에서도 저절로 로그인
async function trySso() {
  if (S.session || ss.get('mk_sso_tried')) return false;
  ss.set('mk_sso_tried', '1');
  try {
    const r = await fetch(API + 'sso-check?' + new URLSearchParams({ h: location.host }), { credentials: 'include', cache: 'no-store' }).then((x) => x.json());
    if (!r?.ticket || S.session) return false;
    const t = await memberCall('ticket', { ticket: r.ticket });
    if (S.session) return false;   // 그 사이 직접 로그인했으면 그 로그인을 쓴다
    setSession(t.session, t.member);
    ls.set('mk_sso_at', String(Date.now()));
    toast('다른 추억앨범에서 로그인한 계정으로 이어서 로그인했어요');
    return true;
  } catch { return false; }
}
// 로그인한 뒤 한 번: 서버에 쿠키를 맡겨 둔다(없으면 서버 주소에 잠깐 들렀다 돌아온다 — 50일에 한 번쯤).
//  신청 중이거나 프로그램 로그인 중에는 하지 않는다(화면이 바뀌면 안 되니까). 첫 페이지 이용권 칸에서 결제 중일 때도(ptPick).
async function ssoRemember() {
  if (!S.session || S.app || S.view === 'apply' || S.view === 'life' || (HOME && S.ptPick) || $('dialog[open]')) return;
  if (Date.now() - Number(ls.get('mk_sso_at') || 0) < SSO_FRESH_MS) return;
  try {
    const r = await fetch(API + 'sso-check?' + new URLSearchParams({ h: location.host, peek: '1' }), { credentials: 'include', cache: 'no-store' }).then((x) => x.json());
    if (r?.has) { ls.set('mk_sso_at', String(Date.now())); return; }
    if (!r?.ok) return;
    const t = await memberCall('sso-ticket');
    ss.set('mk_after_sso', HOME ? 'pay' : S.view);
    location.href = API + 'sso-set?' + new URLSearchParams({ t: t.ticket, h: location.host, r: location.pathname });
  } catch { /* 다음에 다시 */ }
}
function ssoContinue() {
  if (S.next) ss.set('mk_next', S.next);
  location.href = API + 'sso?' + new URLSearchParams({ h: location.host, r: location.pathname + location.search });
}
// age14: 가입 화면에서 "만 14세 이상이에요"에 체크함(a=1) — 서버는 처음 카카오로 가입할 때만 본다(없으면 #bjlogin-error=age14)
//  인생게임 연결 번호(life)로 가던 중이면 돌아올 주소에 ?go=life 를 싣는다 — 이 탭 기억(mk_next)은 카카오에서 다른 탭·브라우저로 돌아오면 잃는다(2026-11-28)
function kakaoLogin(age14 = false) {
  if (S.next) ss.set('mk_next', S.next);
  const back = inApp() ? '' : ['life'].find((v) => S.next === v || (!S.next && S.view === v)) || '';
  location.href = API + 'kakao-start?' + new URLSearchParams({ apikey: KEY, h: location.host, r: location.pathname + (back ? '?go=' + back : location.search), ...(age14 ? { a: '1' } : {}) });
}

// 먼치킨 안의 카카오 로그인 창: 로그인돼 있으면 묻지 않고 승인한다(그 창을 연 프로그램의 자리 번호만 — inApp()).
//  승인하면 창에 알리고(approved — 프로그램이 바로 받아 가고 창을 닫는다) "로그인했어요"를 보인다. 세션이 끝났으면 카카오로 다시.
let approving = false;
async function autoApprove() {
  if (!inApp() || approving) return;
  if (!S.session) { S.appDone = ''; S.view = 'app'; paint(); return; }
  approving = true; S.appDone = 'wait'; S.view = 'app'; paint();
  try {
    await memberCall('app-approve', { id: S.app });
    S.appDone = 'ok';
    try { IN_APP.approved?.(); } catch { /* 프로그램이 2초마다 묻는다 */ }
  } catch (e) { S.appDone = e.status === 401 ? '' : e.message; }
  finally { approving = false; }
  paint();
}
// 창 안에서 카카오로(한 번만 저절로 — 그 뒤에는 단추로). age14: 처음 가입이라 만 14세 체크를 하고 다시 갈 때
function inAppKakao(age14 = false) { ss.set('mk_app_kakao:' + S.app, '1'); kakaoLogin(age14); }

// 로그인을 마친 뒤: 프로그램 로그인 승인 → 가려던 화면 → (닉네임이 없으면 먼저 닉네임)
function afterLogin(message) {
  if (message) toast(message);
  closeSheet();
  if (inApp()) { autoApprove(); return; }
  if (S.app) { go('app'); return; }
  // 휴대폰 카드 등록에서 돌아왔는데 로그인 전이었으면 이어서 마친다(이 페이지 안에서 로그인했을 때만 — 빌링키는 메모리에만 있으니까)
  if (S.subWait) { const p = S.subWait; S.subWait = null; S.next = null; ss.del('mk_next'); subReturn(p); return; }
  // 인생게임 연결 번호 길에서는 닉네임 창을 건너뛴다(번호에는 닉네임이 필요 없음 — 2026-11-28)
  const nextOf = S.next || ss.get('mk_next');
  // 본인인증 전이면 먼저 본인인증(인증 없이 가입했던 회원도 이번 로그인 때 한 번 — 2026-12-18)
  if (S.me && !S.me.verified && nextOf !== 'life') { verifyAsked(); openSheet('verify', {}); return; }
  if (S.me && !S.me.nickname && nextOf !== 'life') { openSheet('nickname', { join: true }); return; }
  continueNext();
}
// 이미 로그인해 있는데 본인인증 전인 회원(11/18~12/18 사이 가입): 이 브라우저에서 한 번만 본인인증 창을 띄운다(계정마다 · 프로그램 로그인 창 제외)
const verifyAskedKey = () => 'mk_verify_asked:' + (S.me?.id || '');
function verifyAsked() { if (S.me) ls.set(verifyAskedKey(), '1'); }
function askVerifyOnce() {
  if (inApp() || S.app || !S.session || !S.me || S.me.verified || sheet || ls.get(verifyAskedKey()) === '1') return;
  verifyAsked();
  openSheet('verify', {});
}

// ---------- 포트원 본인인증(결제와 같은 loadPortOne — 누를 때만 불러온다) ----------
// mode: 'join'(내 계정 본인인증) · 'find'(아이디·비밀번호 찾기). PC 는 끝난 번호를 돌려주고,
//  휴대폰은 본인인증 창으로 넘어갔다가 album/?bjverify=1 로 돌아온다(이 함수는 끝나지 않는다).
async function portoneVerify(mode) {
  const cfg = S.members?.verify;
  if (!cfg) throw Error('본인인증 준비 중이에요. 조금 뒤에 다시 해 주세요.');
  const sdk = loadPortOne().then((p) => {
    if (typeof p?.requestIdentityVerification !== 'function') throw Error('sdk');
    return p;
  }).catch(() => { throw Error('본인인증 창을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); });
  sdk.catch(() => {});
  const { id } = await memberCall(mode === 'find' ? 'find-start' : 'verify-start');
  const PortOne = await sdk;
  ss.set('mk_verify', JSON.stringify({ mode, id, at: Date.now() }));
  const back = new URL(ALBUM_URL, location.href);
  back.search = '?bjverify=1'; back.hash = '';
  let res;
  try {
    res = await PortOne.requestIdentityVerification({
      storeId: cfg.storeId, identityVerificationId: id, channelKey: cfg.channelKey,
      redirectUrl: back.href,
      // KG이니시스 통합인증(실채널 2026-12-18): 고객 정보를 미리 채우지 않음(flgFixedUser 는 꼭 넣어야 함). 만 14세는 서버가 생년월일로 다시 본다.
      bypass: { inicisUnified: { flgFixedUser: 'N' } }
    });
  } catch (e) {
    ss.del('mk_verify');
    throw Error(e?.message || '본인인증 창을 열지 못했어요. 다시 해 주세요.');
  }
  ss.del('mk_verify');
  if (!res) throw Error('본인인증 결과를 받지 못했어요. 다시 해 주세요.');
  if (res.code != null) throw Error(res.message || '본인인증을 마치지 못했어요. 다시 해 주세요.');
  return id;
}
function continueNext() {
  const n = S.next || ss.get('mk_next');
  S.next = null; ss.del('mk_next');
  // 첫 페이지 이용권 [신청하기]에서 로그인했으면 그 신청을 이어서(2026-11-28 흐름 점검 — 예전엔 로그인 뒤 [신청하기]를 한 번 더 눌러야 했음)
  //  카카오에서 돌아와도 이 탭 기억(mk_next = pt:<종류>)으로 이어진다 · 추억앨범이 들어가면 album/ 로 넘어가니 쿠키 맡기기(ssoRemember)는 거기서
  const pt = HOME ? /^pt:(album|munchkin|bundle)$/.exec(n || '') : null;
  if (pt) { ptApply(pt[1]); if (pt[1] !== 'munchkin') return; }
  else if (n === 'apply' || n === 'me' || n === 'life') go(n);
  else paint();
  ssoRemember();
}
// 로그인이 필요한 화면은 로그인부터
function go(view) {
  if (HOME) {
    // 결제 방법 "1개월 정기결제"를 골랐으면 &way=sub 로 신청 화면까지 그대로(2026-12-11)
    if (view === 'apply' || view === 'me' || view === 'life') location.href = ALBUM_URL + '#go=' + view + (view === 'apply' ? `&plan=${S.draft.plan}&months=${S.draft.months}${S.draft.months === 1 && S.draft.sub ? '&way=sub' : ''}` : '');
    else paint();
    return;
  }
  // 먼치킨 안의 창은 로그인 화면(app) 밖으로 가지 않는다
  if (inApp()) { S.view = 'app'; paint(); return; }
  // 다른 화면으로 가면 정기결제 동의 체크는 다시 꺼짐(기본 꺼짐)·남은 글도 지움
  if (view !== S.view) { S.subAgree = false; S.subNote = null; S.subQ = {}; }
  // 신청 화면은 로그인 전에도 연다(위 띠·이용권·가격 — 신청·결제는 로그인한 뒤, 2026-11-23)
  if (view === 'apply' && !S.session) {
    S.view = 'apply'; S.payDone = null; S.payNote = null;
    ensurePub();
    paint();
    window.scrollTo({ top: 0 });
    return;
  }
  // 인생게임 연결 번호는 로그인 전에도 연다(설명·3단계부터 — 로그인은 그 화면의 [카카오로 시작하기], 2026-11-28)
  if (view === 'life' && !S.session) {
    S.view = view;
    paint();
    window.scrollTo({ top: 0 });
    return;
  }
  if ((view === 'apply' || view === 'me' || view === 'app') && !S.session) {
    if (view !== 'app') S.next = view;
    S.view = view === 'app' ? 'app' : S.view;
    paint();
    openSheet('login');
    return;
  }
  S.view = view;
  if (view !== 'apply') { S.payDone = null; S.payNote = null; }
  if (view === 'apply' || view === 'me') ensureInfo(true);
  paint();
  window.scrollTo({ top: 0 });
}

// ---------- 창(로그인·가입·찾기·닉네임·비밀번호) ----------
let sheet = null;   // {d, box}
function openSheet(step, data = {}) {
  if (!sheet) {
    const box = h('div', { class: 'sheet-in' });
    const d = h('dialog', { class: 'sheet', 'aria-label': '먼치킨 계정' }, box);
    d.addEventListener('close', () => { d.remove(); if (sheet?.d === d) sheet = null; });
    // 바깥(어두운 곳)을 눌러도 닫지 않는다 — 가입하다 쓴 글이 날아가지 않게(2026-11-18 사용자 요청, 추억앨범 acct-sheet 의 sticky 와 같게). 닫기는 X 단추·Esc.
    document.body.append(d);
    d.showModal();
    sheet = { d, box };
  }
  const v = (STEPS[step] || STEPS.login)(data);
  const head = h('div', { class: 'sheet-head' },
    v.back ? h('button', { class: 'icon-btn', type: 'button', 'aria-label': '뒤로', onclick: () => openSheet(v.back, v.backData || {}) }, icon('left')) : h('span', { class: 'icon-gap' }),
    h('h2', { text: v.title }),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': '닫기', onclick: () => closeSheet() }, icon('close')));
  sheet.box.replaceChildren(head, h('div', { class: 'sheet-body' }, v.body));
  breakSentences(sheet.box);
  sheet.d.setAttribute('aria-label', v.title);
  if (v.focus && !matchMedia('(pointer: coarse)').matches) setTimeout(() => v.focus.focus(), 30);
  v.after?.();
}
// 닫자마자 sheet 를 비운다 — close 이벤트는 늦게 와서, 바로 이어 연 창(가입 뒤 본인인증 등)이 닫히는 창에 그려져 사라지던 것(2026-12-18)
function closeSheet() { const s = sheet; sheet = null; s?.d.close(); }

function kakaoSymbol() {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 18 18');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('class', 'kakao-sym');
  el.innerHTML = '<path fill="#000" d="M9 1.6C4.58 1.6 1 4.4 1 7.86c0 2.21 1.47 4.16 3.69 5.27l-.94 3.45c-.08.3.26.55.52.38l4.12-2.72c.2.02.4.02.61.02 4.42 0 8-2.8 8-6.4S13.42 1.6 9 1.6z"/>';
  return el;
}
// 카카오 로그인 단추(카카오 디자인 안내: 노란 #FEE500 · 검은 말풍선 · 글자 85% 검정)
const kakaoButton = (text = '카카오 로그인', onclick = () => kakaoLogin()) => h('button', { class: 'kakao-btn', type: 'button', onclick }, kakaoSymbol(), h('span', { text }));
const orLine = (text = '또는') => h('p', { class: 'or' }, h('span', { text }));
// 가입할 때 "만 14세 이상이에요" 체크 칸(아이디 가입·카카오 첫 가입 둘 다 — 서버도 다시 본다)
function ageBox(id) {
  const box = h('input', { type: 'checkbox', id });
  const wrap = h('div', { class: 'agree' }, h('label', { class: 'check', for: id }, box, h('span', null, h('em', { text: '(필수)' }), ' 만 14세 이상이에요')));
  return { box, wrap };
}

const STEPS = {
  login() {
    const id = input('l-id', { name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: '20' });
    const pw = pwInput('l-pw', 'current-password');
    const st = statusEl();
    const btn = h('button', { class: 'btn main block', type: 'submit', text: '로그인' });
    const form = h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      const loginId = id.value.trim().toLowerCase();
      if (!loginId || !pw.value) { say(st, '아이디와 비밀번호를 넣어 주세요.', true); (loginId ? pw : id).focus(); return; }
      busy(btn, st, async () => {
        const r = await memberCall('login', { loginId, password: pw.value });
        setSession(r.session, r.member);
        afterLogin('로그인했어요');
      });
    } }, field('l-id', '아이디', id), field('l-pw', '비밀번호', pw), st, btn);
    return {
      title: '먼치킨 계정 로그인', focus: id,
      body: [
        h('p', { class: 'lead-s', text: S.app ? '먼치킨 프로그램에 로그인하려면 먼저 여기서 먼치킨 계정으로 로그인해 주세요.' : '먼치킨 계정 하나로 먼치킨 프로그램과 모든 추억앨범을 써요.' }),
        // 이용권 [신청하기]에서 열렸으면 로그인 뒤 어디로 가는지 한 줄(2026-11-28 흐름 점검)
        !S.app && (S.next === 'apply' || /^pt:/.test(S.next || '')) ? h('p', { class: 'hint', text: '로그인하면 고른 이용권 신청으로 바로 이어져요.' }) : null,
        S.members?.kakao ? [kakaoButton(), orLine()] : null,
        form,
        h('button', { class: 'link-btn sso-link', type: 'button', onclick: () => ssoContinue() }, '다른 DJ 앨범에서 이미 로그인했어요'),
        h('div', { class: 'links' }, linkBtn('회원가입', () => openSheet('signup')), h('span', { class: 'sep', 'aria-hidden': 'true' }), linkBtn('아이디·비밀번호 찾기', () => openSheet('find')))
      ]
    };
  },

  signup(x) {
    // 만 14세 체크는 맨 위 한 칸 — 카카오 가입과 아이디 가입 둘 다 이것을 본다
    const age = ageBox('s-age14');
    const kst = statusEl();
    if (x.kakaoAge) say(kst, KAKAO_ERRORS.age14, true);
    age.box.addEventListener('change', () => { if (age.box.checked) say(kst, ''); });
    const kakaoJoin = () => {
      if (!age.box.checked) { say(kst, AGE14_NEED, true); age.box.focus(); return; }
      kakaoLogin(true);
    };
    const id = input('s-id', { name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
    const format = '영어 소문자·숫자·_만 사용 (4~20자)';
    const idField = field('s-id', '아이디', id, format);
    const hint = idField.querySelector('.hint');
    hint.setAttribute('aria-live', 'polite');
    function checkId(submit = false) {
      const invalid = [...new Set(id.value.match(/[^a-z0-9_]/gu) || [])].map(c => /\s/.test(c) ? '공백' : c);
      const valid = LOGIN_ID_RE.test(id.value);
      const warn = !valid && (submit || invalid.length > 0 || id.value.length > 20);
      id.setAttribute('aria-invalid', String(warn));
      if (invalid.length) {
        const chars = invalid.slice(0, 6).join(', ') + (invalid.length > 6 ? ' 외' : '');
        hint.replaceChildren('다음 글자를 고쳐 주세요 (' + chars + ')', h('br'), format);
      } else {
        hint.textContent = warn ? '아이디는 4~20자로 입력해 주세요.' : format;
      }
      return valid;
    }
    id.addEventListener('input', e => { if (!e.isComposing) checkId(); });
    id.addEventListener('compositionend', () => checkId());
    const pw = pwInput('s-pw', 'new-password'), pw2 = pwInput('s-pw2', 'new-password');
    const nk = input('s-nick', { maxlength: '12', autocomplete: 'nickname', spellcheck: 'false' });
    const all = h('input', { type: 'checkbox', id: 'agree-all' });
    const terms = h('input', { type: 'checkbox', id: 'agree-terms' });
    const privacy = h('input', { type: 'checkbox', id: 'agree-privacy' });
    all.addEventListener('change', () => { terms.checked = privacy.checked = all.checked; });
    for (const c of [terms, privacy]) c.addEventListener('change', () => { all.checked = terms.checked && privacy.checked; });
    const agreeRow = (box, forId, text, href) => h('div', { class: 'agree-row' },
      h('label', { class: 'check', for: forId }, box, h('span', null, h('em', { text: '(필수)' }), ' ' + text)),
      h('a', { class: 'agree-view', href, target: '_blank', rel: 'noopener', text: '보기', 'aria-label': text.replace(/에 동의해요$/, '') + ' 보기' }));
    const st = statusEl();
    const btn = h('button', { class: 'btn main block', type: 'submit', text: '가입하기' });
    const form = h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      if (!checkId(true)) { id.focus(); return; }
      const loginId = id.value;
      const bad = checkNewPassword(pw, pw2);
      if (bad) { say(st, bad, true); return; }
      const nick = nickOf(nk.value);
      if ([...nick].length < 2 || [...nick].length > 12) { say(st, '닉네임은 2~12자로 정해 주세요.', true); nk.focus(); return; }
      if (!age.box.checked) { say(st, AGE14_NEED, true); age.box.focus(); return; }
      if (!terms.checked || !privacy.checked) { say(st, '이용약관과 개인정보 수집·이용에 동의해 주세요.', true); return; }
      busy(btn, st, async () => {
        const r = await memberCall('signup', { loginId, password: pw.value, agree: true, age14: true, role: 'dj' });
        setSession(r.session, r.member);
        // 닉네임은 가입 뒤 따로 정한다 — 겹치거나 못 쓰는 닉네임이면 닉네임 단계에서 다시
        try { saveMe((await memberCall('nickname', { nickname: nick })).member); }
        catch (err) { toast('가입했어요'); openSheet('nickname', { join: true, value: nick, error: err.message }); return; }
        afterLogin('가입했어요');
      });
    } },
      idField,
      field('s-pw', '비밀번호', pw, '8자 이상'),
      field('s-pw2', '비밀번호 확인', pw2),
      field('s-nick', '닉네임', nk, '한글·영문·숫자·_ 로 2~12자, 추억앨범 댓글에 보여요'),
      h('div', { class: 'agree' },
        h('label', { class: 'check agree-all', for: 'agree-all' }, all, h('span', { text: '모두 동의해요' })),
        agreeRow(terms, 'agree-terms', '이용약관에 동의해요', TERMS),
        agreeRow(privacy, 'agree-privacy', '개인정보 수집·이용에 동의해요', PRIVACY)),
      st, btn);
    return {
      title: '회원가입', back: 'login', focus: x.kakaoAge ? age.box : id,
      body: [
        h('p', { class: 'lead-s' }, '먼치킨 계정을 만들어요.', h('br'), '먼치킨 프로그램과 추억앨범에서 같이 써요.'),
        age.wrap,
        S.members?.kakao ? [kakaoButton('카카오로 시작하기', kakaoJoin), kst, orLine('또는 아이디로 가입')] : kst,
        form
      ]
    };
  },

  nickname(x) {
    if (!S.me) return STEPS.login();
    const had = S.me.nickname || '';
    const nk = input('n-nick', { maxlength: '12', value: x.value || had, autocomplete: 'nickname', spellcheck: 'false' });
    const st = statusEl();
    if (x.error) say(st, x.error, true);
    const btn = h('button', { class: 'btn main block', type: 'submit', text: had ? '바꾸기' : '정하기' });
    const form = h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      const v = nickOf(nk.value);
      if ([...v].length < 2 || [...v].length > 12) { say(st, '닉네임은 2~12자로 정해 주세요.', true); nk.focus(); return; }
      busy(btn, st, async () => {
        if (v !== had) { saveMe((await memberCall('nickname', { nickname: v })).member); toast(had ? '닉네임을 바꿨어요' : '닉네임을 정했어요'); }
        closeSheet();
        if (x.join) continueNext(); else paint();
      });
    } }, field('n-nick', '닉네임', nk, '한글·영문·숫자·_ 로 2~12자예요. 가운데 빈칸도 쓸 수 있어요.'), st, btn);
    return {
      title: had ? '닉네임 바꾸기' : '닉네임 정하기', focus: nk,
      body: [
        h('p', { class: 'lead-s', text: had ? '추억앨범 댓글에는 닉네임만 보여요. 입금자명에도 닉네임이 들어가요.' : '스푼에서 쓰는 DJ 이름으로 정해 주세요(꾸밈 글자는 빼고). 추억앨범 댓글·입금자명에 이 이름이 보여요.' }),
        form,
        x.join ? h('div', { class: 'links' }, linkBtn('나중에 정할게요', () => { closeSheet(); continueNext(); }))
          : x.dj ? h('div', { class: 'links' }, linkBtn('나중에 정할게요', () => closeSheet())) : null
      ]
    };
  },

  password() {
    if (!S.me) return STEPS.login();
    const old = pwInput('p-old', 'current-password'), pw = pwInput('p-new', 'new-password'), pw2 = pwInput('p-new2', 'new-password');
    const st = statusEl();
    const btn = h('button', { class: 'btn main block', type: 'submit', text: '비밀번호 바꾸기' });
    const form = h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      if (!old.value) { say(st, '지금 비밀번호를 넣어 주세요.', true); old.focus(); return; }
      const bad = checkNewPassword(pw, pw2);
      if (bad) { say(st, bad, true); return; }
      busy(btn, st, async () => {
        await memberCall('password', { old: old.value, password: pw.value });
        closeSheet();
        toast('비밀번호를 바꿨어요. 다른 곳의 로그인은 풀렸어요');
      });
    } },
      h('input', { type: 'text', class: 'hidden', autocomplete: 'username', value: S.me.loginId || '', tabindex: '-1', 'aria-hidden': 'true' }),
      field('p-old', '지금 비밀번호', old), field('p-new', '새 비밀번호', pw, '8자 이상'), field('p-new2', '새 비밀번호 확인', pw2), st, btn);
    return { title: '비밀번호 바꾸기', focus: old, body: [h('p', { class: 'lead-s', text: '바꾸면 이 브라우저 말고 다른 곳(다른 추억앨범·먼치킨 프로그램)의 로그인은 풀려요.' }), form] };
  },

  // 휴대폰 본인인증(가입 바로 뒤 · 인증 없이 가입한 회원은 로그인 때 한 번 · 내 정보의 [본인인증하기])
  verify(x) {
    if (!S.me) return STEPS.login();
    const next = () => {
      if (x.from === 'me') { closeSheet(); paint(); return; }
      if (!S.me?.nickname) { openSheet('nickname', { join: true }); return; }
      closeSheet(); continueNext();
    };
    if (S.me.verified) return {
      title: '본인인증',
      body: [h('p', { class: 'lead-s', text: '이미 본인인증했어요.' }), h('button', { class: 'btn main block', type: 'button', text: '확인', onclick: next })]
    };
    const cfg = S.members?.verify;
    const st = statusEl();
    const btn = h('button', { class: 'btn main block', type: 'button', text: '휴대폰 본인인증하기', disabled: !cfg });
    const conflict = h('div', { class: 'notice', hidden: true });
    const finish = async (id) => {
      say(st, '본인인증 결과를 확인하는 중…');
      try {
        const r = await memberCall('verify-done', { id });
        saveMe(r.member);
        toast('본인인증을 마쳤어요');
        next();
      } catch (e) {
        // 같은 사람이 이미 다른 계정으로 인증했다 → 그 계정을 알려 준다(아이디는 일부만)
        if (e.status === 409 && e.data?.hint) {
          const hint = e.data.hint;
          say(st, '');
          btn.hidden = true;
          conflict.hidden = false;
          conflict.replaceChildren(...[
            h('strong', { text: e.data.error || '이미 본인인증한 계정이 있어요. 그 계정으로 로그인해 주세요.' }),
            hint.loginId ? h('p', null, '그 계정의 아이디: ', h('b', { text: hint.loginId })) : null,
            hint.kakao ? h('p', { text: '그 계정은 카카오로 가입했어요.' }) : null,
            h('button', { class: 'btn main small', type: 'button', text: '로그아웃하고 그 계정으로 로그인', onclick: async () => { await logoutAll(); openSheet('login'); } })
          ].filter(Boolean));
          return;
        }
        throw e;
      }
    };
    btn.addEventListener('click', () => busy(btn, st, async () => { await finish(await portoneVerify('join')); }));
    if (!cfg) say(st, '본인인증 준비 중이에요. 조금 뒤에 다시 해 주세요.');
    else if (x.error) say(st, x.error, true);
    return {
      title: '본인인증',
      body: [
        h('p', { class: 'lead-s', text: VERIFY_TEXT }),
        h('p', { class: 'hint', text: '가입할 때 한 번만 하면 돼요. 한 사람은 계정을 하나만 만들 수 있어요.' }),
        conflict, st, btn,
        x.from === 'me' ? null : h('div', { class: 'links' }, linkBtn('나중에 할게요', () => { if (!S.me?.nickname) openSheet('nickname', { join: true }); else { closeSheet(); continueNext(); } }))
      ],
      after: () => {
        if (cfg) loadPortOne().catch(() => {});
        if (x.pendingId) busy(btn, st, () => finish(x.pendingId));
      }
    };
  },

  // 아이디·비밀번호 찾기(프로그램의 #go=find 도 여기로): 가입한 계정에 했던 휴대폰 본인인증을 다시 하면 아이디를 알려 주고 비밀번호를 새로 정한다
  find(x = {}) {
    const cfg = S.members?.verify;
    const st = statusEl();
    const btn = h('button', { class: 'btn main block', type: 'button', text: '휴대폰 본인인증하기', disabled: !cfg });
    const done = async (id) => {
      say(st, '본인인증 결과를 확인하는 중…');
      const r = await memberCall('find-done', { id });
      openSheet('found', { account: r.account || {}, reset: typeof r.reset === 'string' ? r.reset : null });
    };
    btn.addEventListener('click', () => busy(btn, st, async () => { await done(await portoneVerify('find')); }));
    if (!cfg) say(st, '본인인증 준비 중이에요. 조금 뒤에 다시 해 주세요.');
    else if (x.error) say(st, x.error, true);
    return {
      title: '아이디·비밀번호 찾기', back: S.session ? null : 'login',
      body: [
        h('p', { class: 'lead-s', text: '가입한 계정에 했던 휴대폰 본인인증을 다시 하면 아이디를 알려 드리고, 비밀번호를 새로 정할 수 있어요.' }),
        st, btn,
        h('p', { class: 'hint' }, '본인인증을 한 번도 하지 않은 계정은 찾을 수 없어요. 그때는 운영자(', h('a', { href: 'mailto:likegorogoro@naver.com', text: 'likegorogoro@naver.com' }), ')에게 알려 주세요.'),
        S.members?.kakao && !S.session ? [h('p', { class: 'hint', text: '카카오로 가입했다면 카카오 로그인을 눌러 주세요.' }), kakaoButton()] : null,
        h('div', { class: 'links' }, linkBtn('회원가입', () => openSheet('signup')))
      ],
      after: () => {
        if (cfg) loadPortOne().catch(() => {});
        if (x.pendingId) busy(btn, st, () => done(x.pendingId));
      }
    };
  },

  found(x) {
    const a = x.account || {};
    const parts = [];
    if (a.loginId) {
      parts.push(h('div', { class: 'found-id' }, h('span', { text: '내 아이디' }), h('strong', { text: a.loginId })));
      if (x.reset && !S.session) {
        const pw = pwInput('r-pw', 'new-password'), pw2 = pwInput('r-pw2', 'new-password');
        const st = statusEl();
        const btn = h('button', { class: 'btn main block', type: 'submit', text: '새 비밀번호로 로그인' });
        parts.push(h('form', { class: 'stack', onsubmit: (e) => {
          e.preventDefault();
          const bad = checkNewPassword(pw, pw2);
          if (bad) { say(st, bad, true); return; }
          busy(btn, st, async () => {
            const r = await memberCall('reset', { reset: x.reset, password: pw.value });
            setSession(r.session, r.member);
            afterLogin('비밀번호를 바꾸고 로그인했어요');
          });
        } },
          h('p', { class: 'lead-s', text: '비밀번호를 새로 정하면 바로 로그인돼요. 10분 안에 해 주세요.' }),
          h('input', { type: 'text', class: 'hidden', autocomplete: 'username', value: a.loginId, tabindex: '-1', 'aria-hidden': 'true' }),
          field('r-pw', '새 비밀번호', pw, '8자 이상'), field('r-pw2', '새 비밀번호 확인', pw2), st, btn));
        parts.push(h('div', { class: 'links' }, linkBtn('지금 비밀번호로 로그인할게요', () => openSheet('login'))));
      } else if (!S.session) parts.push(h('button', { class: 'btn main block', type: 'button', text: '로그인하러 가기', onclick: () => openSheet('login') }));
    }
    if (a.kakao) parts.push(h('p', { class: 'lead-s', text: '카카오로 가입한 계정이에요. 카카오 로그인을 눌러 주세요.' }), S.members?.kakao && !S.session ? kakaoButton() : null);
    if (!a.loginId && !a.kakao) parts.push(h('p', { class: 'lead-s', text: '계정을 찾지 못했어요.' }));
    return { title: '계정 찾기', back: S.session ? null : 'login', body: parts };
  },

  // 정기결제만 켜기(내 정보 › 정기결제 › [정기결제 켜기] — 설계안 3-2, 결제 없음): 이용권(그 제품 기간이 다 남은 것만) → 결제하는 분
  //  → 동의 글(서버 sub-quote 값) → (필수) 동의 체크(2026-12-11 KG 카드 심사 — 결제 칸과 같은 글) → [정기결제 켜기] → sub-start(start key)
  //  → 이 창을 닫고 KG 카드 등록 창 → sub-key → 정기결제 칸. 기간은 1개월만(12/9 KG 검수 — 서버 SUB_MONTHS)
  'renew-on'(x) {
    const info = S.info;
    const plans = info ? renewChoices(info) : [];
    if (!info || !subCanPay() || !plans.length) return { title: '정기결제 켜기', body: [h('p', { class: 'lead-s', text: !subCanPay() ? SUB_CLOSED : '지금 쓰는 이용권이 없어요. 결제하면서 켜 주세요.' }), h('div', { class: 'links' }, linkBtn('닫기', () => closeSheet()))] };
    const plan = plans.includes(x.plan) ? x.plan : plans[0];
    const months = 1;   // 정기결제는 1개월만(12/9 KG 검수 — 서버 SUB_MONTHS)
    const albums = info.albums || [];
    const album = plan !== 'munchkin' && albums.length ? (albums.find((a) => a.id === x.album) || albums[0]).id : null;
    const qBody = { plan, months, ...(album ? { album } : {}), start: 'key' };
    const qKey = JSON.stringify(qBody);
    const st = statusEl();
    const payer = payerBox('r', st, true);
    const terms = h('div', { id: 'renew-terms', 'aria-live': 'polite' });
    if (!x.seg) S.subAgree = false;   // 창을 새로 열면 동의 체크는 꺼짐(이용권 종류만 바꿔 다시 그릴 때는 그대로)
    const agree = subAgreeBox('sub-agree-r', 'renew-terms', qKey);
    const btn = h('button', { class: 'btn main block big', type: 'submit', text: '정기결제 켜기', disabled: true, 'aria-describedby': 'renew-terms' });
    const draw = () => { const q = S.subQ[qKey]; terms.replaceChildren(subQuoteView(q)); if (!btn.dataset.busy) btn.disabled = !q?.amount || !S.subAgree; };
    agree.box.addEventListener('change', () => { S.subAgree = agree.box.checked; say(st, ''); draw(); });
    const again = (patch, seg) => openSheet('renew-on', { plan, months, album, ...patch, seg });
    const segs = [
      segOf(plans.map((k) => [k, PLAN_NAME[k]]), plan, (v) => again({ plan: v }, '이용권 종류'), '이용권 종류'),
      album && albums.length > 1 ? segOf(albums.map((a) => [a.id, a.name || hostText(a.host)]), album, (v) => again({ album: v }, '정기결제할 앨범'), '정기결제할 앨범') : null];
    const form = h('form', { class: 'stack', noValidate: true, onsubmit: (e) => {
      e.preventDefault();
      busy(btn, st, async () => {
        if (!S.subQ[qKey]?.amount) return;
        if (!S.subAgree) { agree.box.focus(); throw Error('정기결제에 동의해 주세요.'); }
        const customer = payer.read();
        if (!customer) return;
        const sdk = loadPortOne();
        sdk.catch(() => {});
        const r = await billCall('sub-start', { ...qBody, agree: true, agreeVer: SUB_AGREE_VER });
        closeSheet();
        await subKeyFlow(sdk, r.sub.id, r.issue, customer, 'key');
      });
    } }, testBadge(), payer.el, h('div', { class: 'agree' }, terms, agree.el), st, btn);
    return {
      title: '정기결제 켜기',
      focus: x.seg ? null : segs[0].querySelector('[aria-pressed="true"]'),
      body: [h('p', { class: 'lead-s', text: '지금 쓰는 이용권이 끝나기 전에 카드로 1개월씩 매월 자동결제해요.' }), segs, form],
      after: () => {
        subDraw = draw;
        if (!S.subQ[qKey] && !subQuoting.has(qKey)) loadQuote(qKey, qBody);
        draw();
        if (x.seg) sheet?.box.querySelector(`[aria-label="${x.seg}"] [aria-pressed="true"]`)?.focus();
      }
    };
  },

  // 카드 바꾸기(내 정보 › 정기결제 › [카드 바꾸기] — 설계안 3-5): 결제하는 분 → [새 카드 등록하기] → sub-card → 이 창을 닫고 KG 카드 등록 창 → sub-key(바꾸기)
  //  실패 중이면 서버가 새 카드로 바로 한 번 결제한다 — 그 금액(서버 charge)을 미리 보인다
  'renew-card'(x) {
    const s = subNow(S.info);
    if (!s || s.id !== x.id) return { title: '카드 바꾸기', body: [h('p', { class: 'lead-s', text: '켜져 있는 정기결제가 없어요.' }), h('div', { class: 'links' }, linkBtn('닫기', () => closeSheet()))] };
    const st = statusEl();
    const payer = payerBox('c', st, true);
    const btn = h('button', { class: 'btn main block big', type: 'submit', text: '새 카드 등록하기' });
    const form = h('form', { class: 'stack', noValidate: true, onsubmit: (e) => {
      e.preventDefault();
      busy(btn, st, async () => {
        const customer = payer.read();
        if (!customer) return;
        const sdk = loadPortOne();
        sdk.catch(() => {});
        const r = await billCall('sub-card', { id: s.id });
        closeSheet();
        await subKeyFlow(sdk, s.id, r.issue, customer, 'card');
      });
    } }, payer.el, st, btn);
    return {
      title: '카드 바꾸기', focus: payer.el.querySelector('input'),
      body: [
        h('p', { class: 'lead-s', text: '새 카드를 등록하면 다음 자동 결제부터 그 카드로 해요.' }),
        s.state === 'failing' ? h('p', { class: 'notice warn', text: `자동 결제가 안 된 상태라 새 카드를 등록하면 바로 ${won(s.charge)}을 결제해요.` }) : null,
        testBadge(),
        form]
    };
  }
};

// 줄바꿈(2026-11-23 사용자 "글들이 줄바꿈 없이 난해해 보여 — PC 에서도 모바일에서도 깔끔하게"): 문장이 둘 이상인 긴 문단은
//  문장마다 줄을 나눈다(글은 그대로 — <br class="br-s"> 만 넣는다). 첫 페이지 처음 HTML 도 같은 규칙으로 미리 나눠 두었다.
//  문단 40자 이상 · 한 덩어리 글 12자 이상(링크 앞 문장 끝에서도 나눔) · 앞 문장이 3자 이하("네.")면 안 나눔 · 링크·단추·굵은 글 안과 상태 글·숫자 칸은 건드리지 않는다.
const SENT_END = /([가-힣][.?!]+)[ \t\n]+(?=\S|$)/g;
const BREAK_SKIP = '.status, .amount, .pt-price, .pt-sub, .pt-badge, .chip, .eyebrow, .kicker, .who, .why-year';
// 문장마다 줄바꿈(11/23 규칙 · 11/28 사용자 "마침표 했으면 다음줄에 쓰라고"): 짧은 글도 문장이 둘이면 <br class="br-s"> 로 나눠요
//  (breakSentences 는 40자 넘는 <p> 만 나눠요 — 처음 화면의 짧은 글·목록 글은 이걸로). 앞 문장이 "네."처럼 3자 이하면 그대로.
function brLines(t) {
  t = String(t); const out = []; let last = 0;
  for (const m of t.matchAll(SENT_END)) {
    const end = m.index + m[1].length;
    if (t.slice(last, end).replace(/\s/g, '').length <= 3 || !t.slice(m.index + m[0].length).trim()) continue;
    out.push(t.slice(last, end), h('br', { class: 'br-s' })); last = m.index + m[0].length;
  }
  out.push(t.slice(last)); return out;
}
function breakSentences(root) {
  if (!root) return;
  for (const el of root.querySelectorAll('p, .ih-why span')) {
    if (el.matches(BREAK_SKIP) || el.closest('button, a, .seg, #toast') || (el.textContent || '').length < 40) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement.closest('a, button, b, strong, kbd, abbr, label') && n.parentElement !== el) continue;
      if (n.nodeValue.trim().length >= 12) nodes.push(n);
    }
    for (const n of nodes) {
      const t = n.nodeValue, frag = [];
      let last = 0, cut = 0;
      for (const m of t.matchAll(SENT_END)) {
        const end = m.index + m[1].length;
        if (t.slice(last, end).replace(/\s/g, '').length <= 3) continue;   // "네." 같은 짧은 첫 마디
        frag.push(document.createTextNode(t.slice(last, end)), h('br', { class: 'br-s' }));
        last = m.index + m[0].length; cut++;
      }
      if (!cut) continue;
      frag.push(document.createTextNode(t.slice(last)));
      n.replaceWith(...frag);
    }
  }
}

// ---------- 화면 ----------
const app = $('#app');
function paint() {
  if (HOME) { paintHome(); return; }
  // 모양만: 어느 화면인지 CSS 가 알게 이름을 적어 둔다(view-home · view-apply · view-me · view-app · view-life)
  const name = S.view === 'app' ? 'app' : S.view === 'apply' || S.view === 'life' || (S.view === 'me' && S.session) ? S.view : 'home';
  document.body.classList.toggle('a-home', name === 'home');   // 2026-12-12 새 옷: 예전 body.home(../home.css·site.css .home) 대신
  const main = h('main', { class: 'page view-' + name, id: 'main' }, viewBody());
  app.replaceChildren(...(inApp() ? [] : [h('a', { class: 'skip', href: '#main' }, '본문으로 바로 가기')]), topbar(), main, footer());
  breakSentences(main);
}
function viewBody() {
  if (S.view === 'app') return appView();
  if (S.view === 'apply' && S.session) return applyView();
  if (S.view === 'apply') return applyGuest();
  if (S.view === 'me' && S.session) return meView();
  if (S.view === 'life') return lifeBody();
  return homeView();
}
// 인생게임 연결 번호 화면(#go=life)은 life.js — 열 때만 불러온다(lifeView 가 album.js 의 도구를 받아 그림)
let lifeMod = null, lifeJob = null, lifeFail = false;
function lifeBody() {
  if (lifeMod) return lifeMod.lifeView({ h, icon, call, S, go, toast, paint, openSheet, expireSession, busy, say, statusEl,
    login: () => { S.next = 'life'; openSheet('login'); }, kakao: (age14) => { S.next = 'life'; kakaoLogin(age14 === true); }, kakaoButton, ageBox, age14Need: AGE14_NEED });
  if (!lifeJob && !lifeFail) lifeJob = import('./life.js?v=4').then((m) => { lifeMod = m; }, () => { lifeFail = true; }).finally(() => { lifeJob = null; paint(); });
  return h('section', { class: 'sect narrow' }, h('p', { class: lifeFail ? 'status bad' : 'muted', text: lifeFail ? '화면을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고침해 주세요.' : '불러오는 중이에요…' }));
}
// 12월 무료 추억앨범(2026-12-09 사용자 "12월 31일까지 모두가 무료로 사용할 수 있게 · 베타테스터 신청도 전부 없애고"):
//  서버(bakje-billing v22 info·prices freeAlbum)가 무료 기간이라고 할 때만 그린다 — 12/31 23:59:59 까지 누구나 앨범 하나를 돈 없이 바로(amb-album).
//  자리는 옛 베타 모집 띠·큰 단추 자리 그대로(첫 페이지 #mk-free 띠 · 첫 페이지 추억앨범 칸 · /album 첫 칸). 이미 앨범이 있는 분에게는 그리지 않는다.
//  로그인 전에는 공개 prices 답(S.pub)으로, 로그인했으면 info(S.info)로 본다. 서버 답을 아직 못 받았으면 그리지 않는다(깜빡임·옛 서버 대비).
function freeOn() {
  const src = S.session ? S.info : S.pub;
  if (S.session && !S.info) ensureInfo(); else if (!S.session) ensurePub();
  return src?.freeAlbum === true && !ownsAlbum();
}
const freeGo = (e) => { if (HOME) return; e.preventDefault(); go('apply'); };
function freeStrip() {
  if (!freeOn()) return null;
  return h('a', { class: 'free-strip', href: FREE_PAGE, onclick: freeGo },
    h('span', { class: 'bs-tag', text: '12월 무료' }),
    h('span', { class: 'bs-text' }, '추억앨범 12월 31일까지 누구나 무료', h('span', { class: 'bs-more', text: ' · 돈 없이 바로 만들어요' })),
    h('span', { class: 'bs-go' }, '만들기', icon('right')));
}
function freeCta() {
  if (!freeOn()) return null;
  return h('a', { class: 'free-cta', href: FREE_PAGE, onclick: freeGo },
    h('span', { class: 'bc-text' },
      h('span', { class: 'bc-tag' }, h('i', { text: '12월 무료' }), '12월 31일까지 누구나'),
      h('b', { text: '추억앨범을 무료로 만들어 보세요' }),
      h('small', { text: '주소 이름만 정하면 바로 만들어져요' })),
    h('span', { class: 'bc-go' }, '무료로 만들기', icon('right')));
}
function topbar() {
  // 먼치킨 안의 카카오 로그인 창: 이름표만(다른 화면으로 가는 단추 없음)
  if (inApp()) return h('header', { class: 'top on-night' }, h('div', { class: 'wrap top-in' },
    h('span', { class: 'brand' }, h('img', { src: '../mk-logo-white.svg', alt: '', width: '30', height: '30' }), h('span', null, '먼치킨 ', h('em', { text: '로그인' })))));
  // 머리줄(2026-12-12 새 옷): 먼치킨.com 첫 페이지와 같은 밝은 머리줄(../renew.css .rn-top) —
  //  이용권 · 도구 · 추억앨범(지금 이 페이지) · 키우기(새 창) · 먼치킨 모바일 · 로그인·회원가입(로그인했으면 내 정보) · PC 먼치킨 받기(첫 페이지 받기 칸으로).
  //  인생게임 화면에서 로그인하면 그 화면으로 돌아와요(S.next). [추억앨범]은 이 페이지 처음 화면으로(프로그램 로그인 화면이면 그 표시를 지우고).
  const keepNext = () => { if (S.view === 'life') S.next = S.view; };
  const auth = S.session && S.me
    ? h('button', { class: 'btn line sm', type: 'button', text: '내 정보', onclick: () => go('me') })
    : [h('button', { class: 'btn line sm', type: 'button', text: '로그인', onclick: () => { keepNext(); openSheet('login'); } }),
      h('button', { class: 'btn line sm join', type: 'button', text: '회원가입', onclick: () => { keepNext(); openSheet('signup'); } })];
  return h('header', { class: 'rn-top top' }, h('div', { class: 'rn-wrap rn-top-in' },
    h('a', { class: 'rn-logo', href: '../' }, h('img', { src: '../mk-logo.svg', alt: '', width: '32', height: '32' }), '먼치킨'),
    h('nav', { class: 'rn-menu', 'aria-label': '주 메뉴' },
      // [이용권]: 이 페이지에도 이용권 칸이 있으니 첫 페이지로 넘기지 않고 이 페이지 이용권 칸으로(2026-11-28 흐름 점검)
      //  신청·내 정보 화면이면 처음 화면으로 돌아와 이용권 칸으로 · 프로그램 로그인 화면(app)이면 예전처럼 첫 페이지 이용권 칸
      h('a', { href: '../#pay', onclick: (e) => {
        if (S.view === 'app') return;
        e.preventDefault();
        if (S.view !== 'home') go('home');
        setTimeout(() => { $('#pay')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#pay-title')?.focus({ preventScroll: true }); }, 60);
      } }, '이용권'),
      h('a', { href: '../tools/' }, '도구'),
      h('a', { href: './', 'aria-current': 'page', onclick: (e) => {
        e.preventDefault();
        if (S.view === 'app') { S.app = ''; S.appDone = ''; try { history.replaceState(null, '', location.pathname); } catch { /* 그대로 */ } }
        go('home');
      } }, '추억앨범'),
      // 키우기.com 에는 먼치킨.com 으로 돌아오는 길이 없어 새 창으로(디스코드·약관처럼 — 2026-11-28 흐름 점검)
      h('a', { href: 'https://www.xn--ok0bp87bn6g.com/', target: '_blank', rel: 'noopener' }, '키우기', h('span', { class: 'sr', text: '(새 창)' }))),
    h('a', { class: 'rn-webbot', href: '../bot/' }, h('span', { text: '먼치킨 ' }), '모바일'),
    h('div', { class: 'mk-auth' }, auth),
    h('a', { class: 'btn main sm header-get', href: '../#get', text: '먼치킨 받기' })));
}
function footer() {
  if (inApp()) return h('footer', { class: 'foot' }, h('div', { class: 'wrap' },
    h('p', { class: 'muted small', text: '먼치킨 프로그램의 로그인 창이에요. 로그인하면 이 창은 저절로 닫혀요.' }),
    h('p', { class: 'muted small', text: '먼치킨과 추억앨범은 스푼(Spoon)이 만든 서비스가 아니고, 스푼과 제휴 관계도 아니에요.' })));
  // 바닥(2026-12-12 새 옷): 첫 페이지와 같은 .site-footer
  const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text, h('span', { class: 'sr', text: '(새 창)' }), icon('ext'));
  return h('footer', { class: 'site-footer' }, h('div', { class: 'wrap' },
    h('div', { class: 'footer-top' },
      h('a', { class: 'brand', href: '../' }, h('img', { src: '../mk-logo.svg', alt: '', width: '26', height: '26' }), '먼치킨'),
      h('nav', { class: 'footer-links', 'aria-label': '바닥 메뉴' }, out(TERMS, '이용약관'), out(PRIVACY, '개인정보처리방침'), out('/live-terms.html', '무무스튜디오 이용약관'), out('/live-privacy.html', '무무스튜디오 개인정보 처리방침'), out('https://discord.gg/XjfyZDfBtW', '디스코드'))),
    S.view === 'home' ? h('p', { class: 'h-foot-note' }, brLines('서아와 팬들의 이름과 사연은 예시예요. 프로필과 일상 사진은 AI로 만들었어요.')) : null,
    h('p', { class: 'indep' }, '먼치킨과 추억앨범은 스푼(Spoon)이 만든 서비스가 아니며, 스푼과 ', h('span', { class: 'nw', text: '제휴 관계가' }), ' 없는 독립 서비스예요.'),
    // 사업자 정보는 열지 않아도 바로 읽을 수 있게 둬요.
    h('section', { class: 'foot-biz' },
      h('h3', { text: '사업자 정보' }),
      h('p', null, ['뉴비랩 (NEWVIE Lab)', '대표 이지원', '사업자등록번호 748-15-02934', '통신판매업 신고번호 제2026-대구수성구-1478호'].map((t) => h('span', { text: t }))),
      h('p', null, ['대구광역시 수성구 동대구로 336', '전화번호 0505-008-0032', 'likegorogoro@naver.com'].map((t) => h('span', { text: t }))),
      h('p', null, h('span', { text: '호스팅 서비스 제공자 · GitHub, Inc. (GitHub Pages)' }))),
    h('p', { class: 'copyright', text: '© MUNCHKIN · 작은 친구, 더 즐거운 방송.' })));
}
const sectionHead = (eyebrow, title, lead) => h('div', { class: 'head' }, eyebrow ? h('p', { class: 'eyebrow', text: eyebrow }) : null, h('h2', { text: title }), lead ? h('p', { class: 'lead', text: lead }) : null);
// 추억앨범 베타(2026-11-05 사용자 "추억앨범은 아직 다른 디제이들은 이용할 수 없어 — 베타테스트 중이라 추후 공개 예정 · 미리보기 버튼 → 한이준.com"):
//  서버(bakje-billing info albumOpen)가 새 앨범 신청을 받을 때만 신청하기. 아니면 안내 + 미리 보기. 이미 앨범이 있는 DJ(시범)는 연장 그대로.
//  2026-11-23 사용자 "모든 사람들이 볼 수 있게" — 서버 기본이 열림(운영자가 albumOpen:false 로 끌 수 있음), 로그인 전에는 열린 것으로 본다.
const PREVIEW_URL = 'https://xn--hu5bi2af5y.com/';
const BETA_TEXT = '추억앨범은 지금 베타 테스트 중이에요. 다른 DJ분들께는 추후 공개할 예정이에요.';
// 카드 결제: cardOn = [카드로 결제]를 보임(모두) · cardCanPay = 실제로 결제창을 열 수 있음(아니면 단추를 끄고 CARD_CLOSED)
const cardOn = () => S.info?.card?.show === true;
const cardCanPay = () => { const c = S.info?.card; return Boolean(c && c.show === true && c.canPay === true && c.storeId && c.channelKey); };
// 자동 갱신: subCanPay = 켜는 단추를 보임(서버 card.sub.canPay — 테스트 동안은 심사 계정·운영자만) · subNow = 켜진 것(active·failing) · subLast = 맨 앞이 멈춘 것
//  엠베서더는 이용권이 무료라 켜는 단추를 숨긴다(서버도 sub-start·sub-card 를 400 으로 막고 card.sub.canPay 를 거짓으로 줌 — 2026-12-07 main 합침)
const subCanPay = () => S.info?.ambassador !== true && S.info?.card?.sub?.canPay === true && cardCanPay();
const subNow = (info) => (info?.subs || []).find((s) => s.state === 'active' || s.state === 'failing') || null;
const subLast = (info) => { const s = info?.subs?.[0]; return s?.state === 'stopped' ? s : null; };
// 서버 시각(info.now + 받은 뒤 지난 시간 — PC 시계가 틀려도) — 7일 안인지 보는 데만 쓴다
const serverNow = () => (Number(S.info?.now) > 0 ? Number(S.info.now) + (Date.now() - S.infoAt) : Date.now());
// 날짜 글(한국 시각): monthDay(ms) = "1월 28일" · monthDay(ms, true) = "2027년 1월 28일" — 서버가 준 값을 글로만 바꾼다
const monthDay = (ms, year = false) => { const d = new Date(Number(ms) + 9 * 3600000); return `${year ? d.getUTCFullYear() + '년 ' : ''}${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
// 결제 7일 안 띠(신청 화면·내 정보·첫 화면 이용권 칸 — 로그인했을 때, 유료화 띠 아래)
function renewSoonBand(info) {
  if (info?.ambassador === true) return null;   // 엠베서더는 결제하지 않음(차례가 오면 서버가 끔) — 자동 갱신 칸의 안내만
  const s = subNow(info);
  if (!s || s.state !== 'active' || !s.nextAt || serverNow() < s.nextAt - SUB_SOON) return null;
  return h('p', { class: 'notice', role: 'note', text: `정기결제: ${monthDay(s.nextAt)}에 ${won(s.charge)}이 결제돼요. 내 정보 › 이용권에서 끌 수 있어요.` });
}
// 자동 갱신만 켤 수 있는 이용권(설계안 3-2): 그 이용권의 제품 기간이 모두 남았고(추억앨범이 들어가면 가진 앨범도) 가격이 있는 것 — 서버(sub-quote·sub-start)가 다시 본다
function renewChoices(info) {
  const ents = info?.ents || {}, t = serverNow(), owns = (info?.albums || []).length > 0;
  const has = (p) => Number(ents[p]) > t;
  return SUB_PLANS.filter((k) => info?.prices?.[k] > 0 && (k === 'munchkin' ? has('munchkin') : owns && has('munchkin') && has('album')));
}
// 새 앨범 신청 문(2026-11-23 모두에게 염): 로그인했으면 서버 albumOpen 대로, 로그인 전에는 열린 것으로 본다(서버 기본이 열림 — 운영자가 끄면 로그인 뒤 안내)
const albumBeta = () => (S.info ? S.info.albumOpen !== true : S.pub?.prices ? S.pub.albumOpen === false : false);
// 맨 위 띠: 유료가 시작되기 전까지만(서버 시각 now 가 있으면 그것으로 — PC 시계가 틀려도)
function paidBanner() {
  const src = S.session ? S.info : S.pub;
  const from = Number(src?.munchkinPaidFrom) || PAID_FROM;
  const now = Number(src?.now) || Date.now();
  return now < from ? h('p', { class: 'notice paid-banner', role: 'note', text: PAID_BANNER }) : null;
}
const ownsAlbum = () => Boolean(S.session && S.info?.albums?.length);
const previewBtn = (cls = 'btn main') => h('a', { class: cls, href: PREVIEW_URL, target: '_blank', rel: 'noopener' }, icon('album'), '미리 보기 · 한이준 추억앨범');
const betaBox = () => h('div', { class: 'card beta-box' },
  h('p', { class: 'eyebrow', text: '베타 테스트 중' }),
  h('p', { class: 'lead-s', text: BETA_TEXT }),
  h('p', { class: 'muted small', text: '어떤 모습인지는 한이준 추억앨범에서 미리 볼 수 있어요.' }),
  previewBtn());

// 처음 화면 = 추억앨범 상품 상세 페이지(2026-11-23 사용자 "추억앨범은 별도의 서비스에 가깝고, 먼치킨을 이용하지 않는 특히 모바일로만
//  방송하는 사람들도 예비 고객 — 실제 상품 상세페이지 같은 느낌으로"). 휴대폰 먼저, 구역마다 큰 실제 화면 + 굵은 제목 + 한두 줄.
//  흐름(2026-11-28 밤 새 흐름 — 장면마다 제목 → 그림 하나 → 한 줄): 첫 화면(눌러 보는 앨범) → 스푼 포스트 vs 추억앨범 → 댓글 → 악플 → 이것도
//   → 먼치킨 봇과 함께 쓰면(봇 이야기는 여기에만) → 뽑기판 LIVE → 이용권 → 결제 전에 확인해 보세요 → 만드는 법 → 묻고 답하기 → 마지막 신청. (homeView 위 설명)
//  사진: 실제 한이준 추억앨범(shots/album-*.webp — 로그인하지 않고 찍음) · 스푼 포스트(사용자 본인 포스트, spoon-post.webp)
//   · 피드 비교·뽑기판 예시(feed-mdc.webp · pick-*.webp — 실제 앨범 사이트를 숨은 창으로 열고 그 창 안에서만 지어낸 DJ "먼치"·지어낸 글로 바꿔 찍음)
//   · 눌러 보는 앨범의 피드 사진(feed-cafe.webp — 사용자가 준 카페 사진, 2026-11-27 "ai로 만든이미지 너무 별로야" → AI 그림 feed-cat 은 뺌).
//  글은 코드에서 확인한 것만(박제관 docs/app.js · 약관 · 봇 features/firstboard.mjs·pick.mjs). 송출의 "자동 박제"(후원 모션 찍기)는 앨범에 올라가지 않는다 —
//  여기서 말하는 자동 박제는 봇의 최초 박제판 이름 넣기다. 박제 편지 종류는 예전 글을 고칠 때만 있다 → "박제편지 사진은 박제판으로 올려요".
const photoShots = new Set(["letter-phone","letter-list","letter-bg-photo","letter-bg-text","album-home","demo-boards","album-calendar","pick-phone","feed-mdc","spoon-post"]);
const shot = (name, w, hh, alt, lazy = true) => h('img', { src: photoShots.has(name) ? '../media/radio-'+name+'.jpg' : 'shots/'+name+'.webp', width: String(w), height: String(hh), alt, decoding: 'async', loading: lazy ? 'lazy' : null });
const previewLink = (cls = 'btn line') => h('a', { class: cls, href: PREVIEW_URL, target: '_blank', rel: 'noopener' },
  '실제 앨범 둘러보기', h('span', { class: 'sr', text: '(새 창)' }), icon('ext'));
// 함께 쓰는 이용권 보기: 이용권 칸에서 [먼치킨 + 추억앨범]을 골라 둔 채로 내려간다
function showBundle() {
  S.draft.plan = 'bundle'; saveDraft(); paint();
  setTimeout(() => { const p = $('#pay'); p?.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#pay-title')?.focus({ preventScroll: true }); }, 50);
}
// 앨범을 포함하는 PRO 월 요금
const albumMonth = () => { const p = (S.session ? S.info : S.pub)?.prices?.bundle; return Number(p) > 0 ? Number(p) : 5000; };
// 처음 화면 = 추억앨범 상품 페이지(2026-12-12 새 옷 — 지원 님 "유용한 도구 탭이랑 추억앨범 탭도 먼치킨.com 메인 디자인이랑 같이, 이번에 업데이트 된 기능들 까지 상세 설명에 넣어서").
//  옷은 첫 페이지와 같은 밝은 옷(../renew.css 의 rn- 이름 + ../sub.css). 흐름: 첫 화면(눌러 보는 앨범) → 상태 줄 → 편지함(12/9 새로) → 스푼 포스트 vs 추억앨범
//   → 먼치킨 봇과 함께 쓰면(최초 박제판 저절로 · 뽑기판 LIVE) → 댓글·악플 → 이것도 → 세 단계 → 이용권 → 자주 묻는 질문 · 결제 전에 확인 → 마지막.
//  글은 확인한 것만: 편지함 = 봇 소식 0.24.17 · 박제관 bakje-letter · 12월 무료 = bakje-billing v22 · 나머지는 예전 글 그대로(박제관 app.js · 봇 firstboard.mjs·pick.mjs).
//  결제·로그인·12월 무료 만들기·엠베서더 동작(payBox · freeCta · freeStrip · 신청 단추)은 그대로. 다시 그려도(paint) 고른 탭·하트·펼친 칸은 그대로.
const FAQ_OPEN = new Set();
const chk = () => { const el = icon('check'); el.setAttribute('class', 'ico'); return el; };
function homeView() {
  const mine = S.session && S.info?.albums?.length ? S.info.albums : null;
  if (S.session && !S.info) ensureInfo();
  const beta = albumBeta() && !mine;
  const month = won(albumMonth());
  const applyBtn = (cls) => h('button', { class: cls, type: 'button', onclick: () => { S.draft.plan = 'bundle'; saveDraft(); go('apply'); } }, icon('album'), mine ? 'PRO 신청하기' : '추억앨범 신청하기');
  const cta = (cls = 'rn-btn rn-btn-pc') => (beta ? previewLink(cls) : applyBtn(cls));
  const freeBox = mine ? null : freeCta();
  const previewBtn2 = () => h('a', { class: 'rn-btn rn-btn-ph', href: PREVIEW_URL, target: '_blank', rel: 'noopener' }, '실제 앨범 둘러보기', h('span', { class: 'sr', text: '(새 창)' }), icon('ext'));
  const sec = (id, cls, ...kids) => h('section', { class: ('rn-sec sub-sec ' + cls).trim(), id, 'aria-labelledby': id + '-t' }, h('div', { class: 'rn-wrap' }, kids));
  const head = (id, tag, title, sub) => h('div', { class: 'sub-head' }, tag ? h('p', { class: 'rn-tag', text: tag }) : null, h('h2', { id: id + '-t' }, title), sub ? h('p', { class: 'rn-sub' }, brLines(sub)) : null);
  const two = (a, b) => [a, h('br'), b];
  const point = (b, span, chip) => h('li', null, h('b', null, b, chip || null), h('span', null, brLines(span)));
  const newChip = (t = '새로') => h('span', { class: 'sub-chip', text: t });
  const card = cardCanPay();
  const faqs = [...(beta ? [['지금 신청할 수 있나요?', '아직은 베타 테스트 중이라 신청을 받지 않아요. 추후 공개할 예정이에요. 어떤 모습인지는 한이준 추억앨범(한이준.com)에서 미리 볼 수 있어요.']] : []),
    ['휴대폰만 있어도 되나요?', '네, 가입과 신청, 글 올리기까지 휴대폰에서 다 할 수 있어요. 먼치킨 계정으로 로그인만 하면 돼요.'],
    ['먼치킨 프로그램을 안 써도 되나요?', '네, PRO로 만든 앨범은 프로그램을 켜지 않아도 볼 수 있어요. 먼치킨 봇을 함께 쓰면 최초 박제판이 저절로 올라가고, 뽑기판도 앨범에서 실시간으로 보여요.'],
    ['주소는 어떻게 정하나요?', '신청할 때 주소 이름을 적어요. 먼치라고 적으면 먼치.먼치킨.com이 돼요. 이미 쓰는 이름이면 다른 이름으로 정해요.'],
    ['청취자도 가입해야 하나요?', '앨범은 누구나 볼 수 있어요. 댓글을 달 때만 가입하면 돼요.'],
    ['편지는 언제 받고, 언제 지워지나요?', '편지는 DJ가 방송 중일 때만 받아요. 방송이 끝나면 저절로 지워져요. 로그인한 사람만 받을지, 누구나 받을지는 DJ가 편지함 설정에서 정해요.'],
    ['먼치킨 프로그램과는 어떻게 이어지나요?', '먼치킨에서 같은 먼치킨 계정으로 로그인하면 저절로 이어져요. 앨범이 생길 때 그 계정으로 로그인한 먼치킨이 있으면 그것도 바로 이어져요.'],
    ['이용 기간이 끝나면 앨범은 어떻게 되나요?', '앨범은 그대로 남고 보기만 할 수 있어요. 새 글 올리기와 저절로 올리기는 멈춰요.']];
  const folds = (list, openSet) => h('div', { class: 'rn-folds' }, list.map(([q, a], i) => {
    const key = typeof q === 'string' ? q : i;
    const d = h('details', null, h('summary', { text: q }), h('p', null, typeof a === 'string' ? brLines(a) : a));
    d.open = openSet.has(key);
    d.addEventListener('toggle', () => { if (d.open) openSet.add(key); else openSet.delete(key); });
    return d;
  }));
  return [
    freeStrip(),
    mine ? h('section', { class: 'mine-strip' }, h('div', { class: 'rn-wrap mine-row' }, mine.map(albumMini))) : null,
    // 1. 첫 화면 — 글 + 눌러 보는 앨범
    h('section', { class: 'rn-hero sub-hero a-hero2', 'aria-labelledby': 'a-title' }, h('div', { class: 'rn-wrap sub-split' },
      h('div', { class: 'sub-hero-copy' },
        h('p', { class: 'rn-onair', text: beta ? '먼치킨 추억앨범 · 베타 테스트 중' : '먼치킨 추억앨범 · 휴대폰만 있어도 돼요' }),
        h('h1', { id: 'a-title' }, '방송의 추억을,', h('br'), '나만의 앨범으로.'),
        h('p', { class: 'rn-lead' }, brLines('박제판과 일상 사진을 인스타그램처럼 모아 두는 나만의 사이트예요.'), h('br', { class: 'br-s' }), '주소는 ', h('b', { class: 'nw', text: '내이름.먼치킨.com' }), '이에요.'),
        freeBox,
        h('div', { class: 'rn-cta' }, cta(freeBox ? 'rn-btn rn-btn-ph' : 'rn-btn rn-btn-pc'), beta ? null : previewBtn2()),
        h('p', { class: 'rn-mini' }, beta ? brLines(BETA_TEXT) : ['추억앨범은 ', h('b', { text: 'PRO · 월 ' + month }), '에 포함돼요.'])),
      albumDemo())),
    h('div', { class: 'rn-status' }, h('div', { class: 'rn-wrap rn-status-in' },
      h('ul', { 'aria-label': '추억앨범 한눈에' }, [freeOn() ? '12월 31일까지 누구나 무료' : '내이름.먼치킨.com 주소', '사진 10장까지 · 비율 그대로', '사진 넣는 편지함'].map((t) => h('li', null, chk(), t))))),
    // 2. 편지함(2026-12-09 새로 — 봇·송출 0.24.17 · 박제관 bakje-letter: 사진 1장 · 글 300자 TEXT_MAX · 방송 중에만 · 끝나면 지움)
    //  2026-12-12 지원 님 "스푼의 편지함은 사진도 못넣고 글자수 제한도 작은데 우리는 사진도 넣을 수 있고 글자수 제한도 널널하고 송출 프로그램과 함께 쓰면 배사로도 바로 변경가능하다 … 예시 이미지들과 함께 어필하자"
    //  스푼 편지함 글자 수는 확인하지 못해 숫자를 쓰지 않는다(사진을 못 넣는 것만 — 기획\추억앨범편지함-20261209\설계.md).

    sec('letter', '',
      head('letter', '추억앨범 편지함', two('사진 한 장과 긴 사연이,', '방송 배경이 돼요.'), '청취자가 내 앨범에서 사진 한 장과 글 300자까지 보내요. 무무스튜디오와 함께 쓰면 [배경으로] 한 번에 방송 배경 사진(배사)이 바뀌어요.'),
      h('ul', { class: 'a-vsl', 'aria-label': '편지함 비교' },
        h('li', null, h('b', { text: '스푼 편지함' }), h('span', { text: '글만 보낼 수 있어요' })),
        h('li', { class: 'on' }, h('b', { text: '추억앨범 편지함' }), h('span', { text: '사진 한 장 + 글 300자 · 배경으로 바로' }))),
      h('ol', { class: 'a-flow' },
        h('li', null, h('div', { class: 'a-flow-pic a-flow-phone' }, shot('letter-phone', 390, 844, '여울 님이 한강 노을 사진과 함께 서아에게 사연을 쓰는 예시')),
          h('b', { text: '청취자는 앨범에서 보내요' }), h('span', null, brLines('사진 한 장과 글 300자까지예요. 이름은 닉네임·익명·직접 쓰기 중에 골라요.'))),
        h('li', null, h('div', { class: 'a-flow-pic a-flow-win' }, shot('letter-list', 472, 551, 'MUMU Studio에서 여울 님의 노을 사진과 다른 편지를 확인하는 예시')),
          h('b', { text: 'DJ는 무무스튜디오에서 받아요' }), h('span', null, brLines('방송 화면 옆 편지함에 바로 들어와요. 새 편지는 숫자로 알려 줘요.'))),
        h('li', null, h('div', { class: 'a-flow-pic a-flow-bg' },
            shot('letter-bg-photo', 540, 960, '여울 님이 보낸 한강 노을 사진을 방송 배경으로 적용한 모습'),
            shot('letter-bg-text', 540, 960, '분홍 편지지에 담은 여울 님의 사연과 한강 노을 사진')),
          h('b', { text: '[배경으로] 한 번이면 배사로' }), h('span', null, brLines('사진과 함께 글이 길면 두 장으로 만들어요. [다음 장]으로 넘기고, 다 보면 [원래 배경으로]를 눌러요.')))),
      h('ul', { class: 'sub-grid', 'aria-label': '편지함 알아 둘 것' },
        point('방송 중에만 받아요', '방송이 끝나면 편지는 저절로 지워져요.'),
        point('받을 사람은 DJ가 정해요', '로그인한 사람만, 또는 누구나 받을지 편지함 설정에서 골라요.'),
        point('휴대폰으로 방송해도 돼요', '추억앨범에서 [사진 저장]을 누르면 사진첩에 들어가요. 스푼 앱에서 배경으로 골라요.'),
        point('채팅 !편지', '청취자가 !편지 를 치면 봇이 편지함 주소를 알려 줘요.')),
      h('p', { class: 'rn-mini' }, brLines('배경으로 바로 바꾸기는 무무스튜디오(PC 방송)에서 돼요. 화면 속 이름과 글은 지어낸 예시예요.'))),
    // 3. 스푼 포스트 vs 추억앨범(사용자 말 그대로의 불편 — 새 주장은 넣지 않는다)
    sec('post', 'sub-alt',
      h('div', { class: 'sub-split' },
        h('div', null,
          head('post', '', two('스푼 포스트,', '불편하지 않으셨나요?'), '홍보글은 스푼 포스트에, 일상과 박제판은 추억앨범에.'),
          h('ul', { class: 'rn-points' },
            point('사진 10장까지', '스푼 포스트는 3장까지예요.'),
            point('비율 그대로', '사진을 자르지 않고 그대로 보여 줘요.'),
            point('내 이름 주소', '내이름.먼치킨.com 하나로 모든 추억을 모아요.')),
          h('p', { class: 'rn-mini' }, brLines('같은 사진과 글을 올렸을 때의 예시예요.'))),
        h('div', { class: 'a-vs2' },
          h('figure', null, h('div', { class: 'a-vs-spoon' }, shot('spoon-post', 516, 586, '스푼 포스트에서 방송 책상과 노을 사진 두 장이 나란히 보이는 예시')),
            h('figcaption', null, h('b', { text: '스푼 포스트' }), h('span', { text: '사진 3장까지 · 잘려 보여요' }))),
          h('figure', null, h('div', { class: 'a-vs-card' }, shot('feed-mdc', 787, 1436, '추억앨범에서 노을 사진과 글을 함께 보는 예시')),
            h('figcaption', null, h('b', { text: '추억앨범' }), h('span', { text: '사진 10장까지 · 비율 그대로' })))))),
    // 4. 먼치킨 봇과 함께 쓰면 — 후원 → 박제판 칸에 닉네임 → 앨범 게시물(봇 features/firstboard.mjs) + 뽑기판 LIVE(pick.mjs)
    sec('auto', '',
      head('auto', '먼치킨 봇과 함께 쓰면', two('후원이 오면,', '앨범이 저절로 채워져요.'), '같은 스푼 수의 최초 박제판 칸에 봇이 닉네임을 적고, 그 판이 앨범 게시물에 저절로 올라가요.'),
      h('div', { class: 'sub-stage a-stage' },
        flowOnce(h('div', { class: 'a-chain', role: 'img', 'aria-label': '예시. 여울 님이 100스푼을 후원하면 최초 박제판의 100스푼 칸에 여울가 적히고, 그 판이 앨범 게시물로 올라가 채운 칸이 3칸에서 4칸으로 바뀌어요.' },
          h('div', { class: 'a-step' }, h('div', { class: 'stagebox' }, h('div', { class: 'giftcard' }, '여울', h('b', { text: '100스푼' }))), h('p', { text: '후원이 오면' })),
          h('i', { class: 'a-arrow', 'aria-hidden': 'true', text: '→' }),
          h('div', { class: 'a-step' }, h('div', { class: 'stagebox' }, h('div', { class: 'board' },
            [[50, '소금빵'], [100, '여울', 'new'], [300, ''], [500, '']].map(([n, name, cls]) => h('i', { class: cls || null }, String(n), h('b', { text: name }))))),
            h('p', { text: '박제판 칸에 닉네임' })),
          h('i', { class: 'a-arrow', 'aria-hidden': 'true', text: '→' }),
          h('div', { class: 'a-step' }, h('div', { class: 'stagebox' }, h('div', { class: 'tilecard' },
            h('div', { class: 'pic' }, [1, 1, 1, 2, 0, 0, 0, 0].map((v) => h('u', { class: v === 2 ? 'on late' : v ? 'on' : null }))),
            h('div', { class: 'meta' }, h('b', { text: '12월 박제판' }), h('div', { class: 'bar' }, h('s')),
              h('span', { class: 'cnt' }, h('span', { class: 'b4', text: '3 / 8칸' }), h('span', { class: 'a5', text: '4 / 8칸' }))))),
            h('p', { text: '앨범에 올라가요' }))))),

      h('div', { class: 'sub-split sub-split-rev a-pick2' },
        h('figure', { class: 'rn-mobile-view' }, h('div', { class: 'rn-phone-in' }, shot('pick-phone', 780, 1688, '서아의 추억앨범에 12월 행운 뽑기 36칸이 열린 예시'))),
        h('div', null,
          h('h3', { class: 'a-h3', text: '청취자가 뽑기판을 앨범에서 실시간으로 봐요' }),
          h('p', { class: 'rn-sub' }, brLines('먼치킨 봇에서 뽑기판을 시작하면 앨범 프로필 아래에 "지금 뽑기판 LIVE"가 떠요. 칸이 열릴 때마다 몇 초 안에 바뀌어요.')),
          h('p', { class: 'rn-mini' }, brLines('저절로 올리기와 뽑기판 LIVE는 PC에 켜 둔 먼치킨 봇이 해요. 추억앨범은 휴대폰만 있어도 돼요.')),
          beta ? null : h('button', { class: 'rn-btn rn-btn-ph a-link', type: 'button', onclick: showBundle }, '먼치킨 PRO 이용권 보기', icon('right'))))),
    // 5. 댓글 · 악플(표시는 서버 bakje-social 이 정함 — 박제관 app.js ROLE_ICON · 악플은 박제관 bakje/index.ts 에서 확인한 것만)
    sec('talk', 'sub-alt',
      h('div', { class: 'sub-split' },
        h('div', null,
          head('talk', '', two('청취자도, 다른 DJ도', '댓글을 달아요.'), '이름 옆 표시로 리스너인지 DJ인지 보여요.'),
          h('h3', { class: 'a-h3', text: '악플 걱정은 덜어 두세요' }),
          h('ul', { class: 'rn-points a-guard2' },
            point('본인인증한 사람만', '먼치킨 계정으로 로그인하고 휴대폰 본인인증을 한 번 해야 댓글을 달 수 있어요.'),
            point('신고·지우기·막기', '본인인증한 사람은 누구나 신고할 수 있고, DJ는 지우거나 그 사람을 막아요. 댓글을 닫을 수도 있어요.'),
            point('막힌 계정', '운영자가 막은 계정은 로그인부터 안 돼요.'),
            point('같은 명의 다시 가입', '운영자가 막은 사람은 새 계정을 만들어도 본인인증이 되지 않아요.'))),
        h('figure', { class: 'a-talk2' },
          h('div', { class: 'sheet' },
            h('div', { class: 'sheet-post' },
              h('div',{class:'radio-cafe photo-mini',role:'img','aria-label':'딸기 케이크와 라테'}),
              h('div', null, h('b', { text: '서아' }), h('span', { text: '딸기 케이크 먹으면서 선곡 중 🍓' }))),
            h('div', { class: 'sheet-count', text: '댓글 5개 중 3개' }),
            demoThread(2)),
          h('figcaption', { class: 'rn-cap' }, brLines('예시 화면이에요. 이름은 지어낸 거예요.'))))),
    // 6. 이것도 들어 있어요(박제관 app.js 에 있는 것만)
    sec('more', 'rn-basic',
      head('more', '', '이것도 들어 있어요'),
      h('ul', { class: 'rn-checks' }, ['박제판 D-day', '후원자 닉네임', '날짜로 찾는 달력', '새 하트·댓글 알림', '중요한 글 고정', '내 이름 주소', '편지함', '뽑기판 LIVE'].map((t) => h('li', { text: t })))),
    // 7. 세 단계
    sec('start', '',
      head('start', '', beta ? '공개되면 세 단계예요' : '세 단계면 끝나요'),
      h('ol', { class: 'a-steps' },
        h('li', null, h('b', { text: '먼치킨 계정으로 로그인' }), h('span', null, brLines('없으면 1분이면 가입해요. 카카오로도 돼요.'))),
        h('li', null, h('b', { text: '신청하기' }), h('span', null, brLines(card ? '주소 이름·앨범 이름·기간을 고르고 카드나 계좌이체로 결제해요.' : '주소 이름·앨범 이름·기간을 고르고 계좌로 이체해요.'))),
        h('li', null, h('b', { text: '바로 열려요' }), h('span', null, brLines(card ? '카드는 결제하면 바로, 계좌이체는 운영자가 입금을 확인하면(최대 24시간) 앨범과 주소가 만들어져요.' : '운영자가 입금을 확인하면(최대 24시간) 앨범과 주소가 만들어져요.')))),
      freeOn() ? h('p', { class: 'rn-mini' }, brLines('12월 31일까지는 주소 이름만 정하면 돈 없이 바로 만들어져요.')) : null,
      beta ? h('p', { class: 'rn-mini' }, brLines('지금은 베타 테스트 중이라 신청을 받지 않아요.')) : null),
    // 8. 이용권(2026-11-23 사용자 "추억앨범 화면에서도 결제 창·회원가입·로그인" — 로그인 전에도 종류·기간·금액이 보인다) — #pay 모양은 ../renew.css
    h('section', { class: 'h-scene h-solo h-wide pay-home', id: 'pay', 'aria-labelledby': 'pay-title' }, h('div', { class: 'wrap' },
      h('div', { class: 'h-head' }, h('h2', { id: 'pay-title', tabindex: '-1', text: '이용권' }), h('p', { class: 'h-one' }, brLines('기본 기능은 무료예요. 추억앨범은 PRO에 포함돼요.'))),
      h('div', { class: 'h-pic' }, h('div', { class: 'pt pay-box', id: 'mk-pay' }, payBox()), saleGuide()))),
    // 9. 자주 묻는 질문 · 결제 전에 확인해 보세요
    h('section', { class: 'rn-sec rn-faq', id: 'faq', 'aria-labelledby': 'faq-t' }, h('div', { class: 'rn-wrap rn-faq-in' },
      h('div', { class: 'rn-faq-head' }, h('h2', { id: 'faq-t', text: '자주 묻는 질문' }), h('img', { class: 'rn-cat rn-cat-faq', src: '../art/cat-c.webp', width: '420', height: '419', alt: '', 'aria-hidden': 'true', loading: 'lazy' })),
      folds(faqs, FAQ_OPEN),
      sureSection())),
    // 10. 마지막
    h('section', { class: 'rn-sec rn-last', 'aria-labelledby': 'end-t' }, h('div', { class: 'rn-wrap' },
      h('h2', { id: 'end-t' }, '오늘 방송의 추억부터,', h('br'), '모아 볼까요?'),
      h('div', { class: 'rn-cta' }, cta(), beta ? null : previewBtn2()),
      h('p', { class: 'rn-mini' }, brLines(beta ? BETA_TEXT : '추억앨범은 PRO(월 ' + month + ')에 포함돼요.'))))
  ];
}
// ── 눌러 보는 앨범(첫 화면 휴대폰 틀): 탭 네 개 + 하트. 서버에 아무것도 보내지 않는다 — 고른 탭·하트는 이 화면에만 남는다(다시 그려도 그대로).

//  댓글 모양은 실제 추억앨범(박제관 docs/app.js commentItem): 이름 앞 작은 그림 + 이름 뒤 배지(DJ = 앨범 주인·이용권 결제 회원 / 리스너 = 결제하지 않은 회원) + 답글.
const DEMO_SVG = {
  feed: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M4 20h16"/>',
  posts: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  boards: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9.5" cy="9.5" r="1.6"/><path d="M5 18l5-5 3 3 2.5-2.5L20 18"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
  talk: '<path d="M20.5 11.5a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.5a8.4 8.4 0 1 1 15.4-4.5z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4.5" height="6.5" rx="1.5"/><rect x="16" y="14" width="4.5" height="6.5" rx="1.5"/>'
};
function demoIco(name) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('class', 'ico');
  el.innerHTML = DEMO_SVG[name] || '';
  return el;
}
const demoRole = (r) => h('span', { class: 'dc-role r-' + r, 'aria-hidden': 'true' }, demoIco(r === 'fan' ? 'headphones' : 'mic'));
// 예시 댓글(모두 지어낸 이름): r = owner 앨범 주인 · dj 이용권을 결제한 다른 DJ · fan 리스너
const DEMO_COMMENTS = [
  { r: 'fan', nick: '여울', ago: '1시간 전', text: '퇴근길 노을 봤어요? 오늘은 잔잔한 곡 한 표!',
    re: [{ r: 'owner', nick: '서아', ago: '54분 전', text: '사진 봤어요 ㅎㅎ 오늘 배경으로 써도 돼요?' }] },
  { r: 'dj', nick: '하루끝', ago: '47분 전', text: '저번에 들려준 그 피아노곡 또 듣고 싶어요' },
  { r: 'fan', nick: '소금빵', ago: '32분 전', text: '저기 딸기 케이크 진짜 맛있는데 ㅋㅋ' },
  { r: 'fan', nick: '윤슬', ago: '10분 전', text: '오늘도 열한 시에 출석할게요 ☾' }
];
function demoComment(c) {
  return h('li', { class: 'dc-item' },
    h('div', { class: 'dc-head' }, demoRole(c.r), h('b', { text: c.nick }),
      h('span', { class: 'dc-tag t-' + c.r, text: c.r === 'fan' ? '리스너' : 'DJ' }),
      h('span', { class: 'dc-time', text: c.ago })),
    h('div', { class: 'dc-text', text: c.text }),
    c.re ? h('ul', { class: 'dc-re' }, c.re.map(demoComment)) : null);
}
// n 을 주면 앞에서 n 개만(답글은 함께) — 댓글 칸의 큰 종이는 리스너·주인 답글·다른 DJ 세 개만 보여 준다
const demoThread = (n = DEMO_COMMENTS.length) => h('ul', { class: 'dc-list' }, DEMO_COMMENTS.slice(0, n).map(demoComment));
const DEMO_TABS = [['feed', '피드'], ['posts', '게시물'], ['boards', '박제판'], ['cal', '달력']];
const DEMO_REAL = '가상의 DJ 서아와 팬들의 앨범 예시예요.';
const DEMO_CAPS = {feed:'가상의 DJ 서아의 앨범이에요. 아래로 내려 댓글도 읽어 보세요.',posts:DEMO_REAL,boards:DEMO_REAL,cal:DEMO_REAL};
const DEMO = { tab: 'feed', heart: false };
function albumDemo() {
  const HEARTS = 24, ALL = 73;
  const cap = h('figcaption', { 'aria-live': 'polite' }, brLines(DEMO_CAPS[DEMO.tab]));
  const all = h('b', { text: String(ALL + (DEMO.heart ? 1 : 0)) });
  const post = h('span', { text: String(HEARTS + (DEMO.heart ? 1 : 0)) });
  const heart = h('button', { type: 'button', class: 'ab-heart', 'aria-pressed': String(DEMO.heart), 'aria-label': '하트', onclick: () => {
    DEMO.heart = !DEMO.heart;
    heart.setAttribute('aria-pressed', String(DEMO.heart));
    post.textContent = String(HEARTS + (DEMO.heart ? 1 : 0)); all.textContent = String(ALL + (DEMO.heart ? 1 : 0));
    heart.classList.remove('pop'); void heart.offsetWidth; if (DEMO.heart) heart.classList.add('pop');
  } }, demoIco('heart'));
  const crop = (k, name, w, hh, alt) => h('div', { class: 'ab-crop c-' + k }, shot(name, w, hh, alt, false));
  const panels = {
    feed: [
      h('div', { class: 'ab-post-h' }, h('img', { src: '../media/dj-rina.png', width: '26', height: '26', alt: '' }), h('b', { text: '서아' }), '2시간 전'),
      h('div', { class: 'ab-photo' }, h('div',{class:'radio-cafe',role:'img','aria-label':'창가에 놓인 딸기 케이크와 아이스 라테'})),
      h('div', { class: 'ab-act' }, heart, h('button', { type: 'button', class: 'ab-talk', 'aria-label': '댓글 보기', onclick: () => {
        const list = view.querySelector('.ab-cm');
        if (list) view.scrollTo({ top: list.offsetTop - view.offsetTop - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      } }, demoIco('talk'))),
      h('div', { class: 'ab-txt' },
        h('b', { 'aria-live': 'polite' }, '하트 ', post, '개'),
        h('div', null, h('b', { text: '서아' }), ' 딸기 케이크 먹으면서 선곡 중 🍓', h('br'), '오늘 첫 곡 뭐 들을까요?'),
        h('div', { class: 'ab-cm', text: '댓글 5개' })),
      demoThread()],
    posts: [crop('posts', 'album-home', 786, 1056, '서아가 올린 카페, 방송 책상, 바닷가 사진과 글 세 개')],
    boards: [crop('boards', 'demo-boards', 786, 1020, '여울, 소금빵, 달콩 등 여섯 닉네임이 붙은 박제판 예시')],
    cal: [crop('cal', 'album-calendar', 786, 944, '12월 달력에 날짜별 사진이 보이는 예시')]
  };
  const view = h('div', { class: 'ab-view', tabindex: '0', role: 'region', 'aria-label': '앨범 미리 보기' });
  const tabs = DEMO_TABS.map(([k, name]) => h('button', { type: 'button', role: 'tab', id: 'ab-tab-' + k, 'aria-controls': 'ab-pan-' + k, dataset: { k } }, demoIco(k), name));
  const pans = DEMO_TABS.map(([k]) => h('div', { role: 'tabpanel', id: 'ab-pan-' + k, 'aria-labelledby': 'ab-tab-' + k }, panels[k]));
  const show = (k) => {
    DEMO.tab = k;
    tabs.forEach((t, i) => { const on = t.dataset.k === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; pans[i].hidden = !on; });
    view.scrollTop = 0; cap.replaceChildren(...brLines(DEMO_CAPS[k]));
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.dataset.k));
    t.addEventListener('keydown', (e) => {
      const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n == null) return;
      e.preventDefault();
      const next = tabs[(n + tabs.length) % tabs.length];
      show(next.dataset.k); next.focus();
    });
  });
  view.append(...pans);
  show(DEMO.tab);
  return h('figure', { class: 'demo' },
    h('p', { class: 'demo-hint', text: '탭과 하트를 눌러 보세요' }),
    h('div', { class: 'phone' }, h('div', { class: 'scr' },
      h('div', { class: 'ab-bar' }, h('b', { text: '서아의 추억앨범' }), h('span', { text: '먼치킨 계정으로 로그인' })),
      h('div', { class: 'ab-prof' },
        h('span', { class: 'ab-av' }, h('img', { src: '../media/dj-rina.png', width: '72', height: '72', alt: '' })),
        h('div', null, h('b', { text: '서아' }),
          h('div', { class: 'ab-nums' }, h('span', null, h('b', { text: '3' }), '게시물'), h('span', null, h('b', { text: '6' }), '박제판'), h('span', null, all, '하트')))),
      h('div', { class: 'ab-bio', text: '밤 11시, 잠들기 전 한 곡 더 ☾' }),
      h('div', { class: 'ab-tabs', role: 'tablist', 'aria-label': '추억앨범 탭' }, tabs),
      view)),

    cap);
}
// 봇 세 걸음 그림의 움직임: 화면에 들어올 때 한 번 시작해 두 바퀴만 돌고 멈춘다(CSS .flow.go — 다시 그려져도 다시 돌지 않는다)
function flowOnce(el) {
  if (DEMO.flowDone || !('IntersectionObserver' in window)) return el;
  const io = new IntersectionObserver((list) => {
    if (!list.some((e) => e.isIntersecting)) return;
    io.disconnect(); DEMO.flowDone = true; el.classList.add('go');
  }, { threshold: 0.3 });
  io.observe(el);
  return el;
}
// 결제 전에 확인해 보세요 — 먼치킨.com 첫 화면(../index.html 의 #sure 칸)과 글·모양이 같아야 한다(한쪽을 고치면 다른 쪽도).
//  다른 곳 하나: 추억앨범은 스푼에 연결하지 않아서 넷째 줄만 "먼치킨 봇은 스푼 공식 API로 연결해요"(11/28 검토).
//  제목만 보이고 눌러 펼쳐요(첫 화면과 같게). 펼친 칸은 다시 그려도 그대로.
const SURE_OPEN = new Set();
function sureSection() {
  const rows = [
    ['정식 사업자예요', ['뉴비랩(NEWVIE Lab) · 사업자등록번호 748-15-02934 · ',
      h('a', { href: 'https://www.ftc.go.kr/bizCommPop.do?wrkr_no=7481502934', target: '_blank', rel: 'noopener' }, '공정거래위원회에서 확인할 수 있어요', h('span', { class: 'sr', text: '(새 창)' })), '.']],
    ['통신판매업을 신고했어요', ['신고번호 제2026-대구수성구-1478호']],
    ['현금영수증을 받을 수 있어요', brLines('계좌이체로 결제할 때 개인(소득공제)이나 사업자(지출증빙) 현금영수증을 신청해요. 자세한 세금 처리는 세무사나 국세청(☎126)에 물어봐 주세요.')],
    ['먼치킨 봇은 스푼 공식 API로 연결해요', ['허용은 스푼 화면에서 누르고, 스푼 비밀번호는 먼치킨에 적지 않아요.']],
    ['물어볼 곳이 있어요', ['고객안내 0505-008-0032 · 디스코드 「먼치킨 DJ 모임」']]
  ];
  // 2026-12-12 새 옷: 자주 묻는 질문 아래 접는 칸(../renew.css .rn-folds)
  return h('div', { class: 'a-sure', id: 'sure' },
    h('h3', { id: 'sure-t', text: '결제 전에 확인해 보세요' }),
    h('div', { class: 'rn-folds' }, rows.map(([t, body], i) => {
      const d = h('details', null, h('summary', { text: t }), h('p', null, body));
      d.open = SURE_OPEN.has(i);
      d.addEventListener('toggle', () => { if (d.open) SURE_OPEN.add(i); else SURE_OPEN.delete(i); });
      return d;
    })));
}
// 남은 기간 글
function leftOf(a) {
  if (a.state && a.state !== 'active') return { text: '보기만 할 수 있어요 — 운영자에게 문의해 주세요', bad: true };
  if (!a.paidUntil) return { text: '시범 이용 중', bad: false };
  const d = Math.ceil((a.paidUntil - Date.now()) / 86400000);
  if (d <= 0) return { text: '기간이 끝났어요 · 지금은 보기만 돼요', bad: true };
  return { text: `D-${d} · ${endDay(a.paidUntil)}까지`, bad: d <= 3 };
}
// 엠베서더면 가진 앨범(막히지 않은 것)은 끝나는 날 대신 "엠베서더 · 무료"(합침 고침 라운드 1 — 1/1 미리 해 보기 ③ #7: /album 맨 위 "내 앨범" 띠·신청 화면 앨범 칸도 내 정보와 같게)
const albumLeft = (a) => (isAmb() && (!a.state || a.state === 'active') ? { text: '엠베서더 · 무료', bad: false } : leftOf(a));
function albumMini(a) {
  const left = albumLeft(a);
  return h('a', { class: 'album-mini', href: a.site || '#', target: '_blank', rel: 'noopener' },
    h('span', { class: 'album-mini-ico' }, icon('album')),
    h('span', { class: 'album-mini-txt' }, h('b', { text: a.name || '내 추억앨범' }), h('span', { text: hostText(a.host) })),
    h('span', { class: 'chip' + (left.bad ? ' bad' : ''), text: left.text }));
}

// 신청 화면
function stepper(done) {
  const items = ['주소 이름', '앨범 이름', '기간', cardOn() ? '결제' : '입금'];
  return h('ol', { class: 'stepper', 'aria-label': '신청 단계' }, items.map((t, i) => h('li', { class: done[i] ? 'done' : '' }, h('b', null, done[i] ? icon('check') : String(i + 1)), h('span', { text: t }))));
}
const kvRow = (k, ...v) => h('div', { class: 'kv-row' }, h('dt', { text: k }), h('dd', null, ...v));
// 먼치킨 엠베서더(2026-11-28, 서버 info.ambassador): 운영자가 고른 DJ — 엠베서더인 동안 먼치킨·추억앨범·송출 무료.
//  이용권 칸은 "엠베서더 · 모두 무료", 가진 앨범은 끝나는 날 대신 "엠베서더 · 무료", 앨범이 없으면 내 정보에서 돈 없이 바로 만든다(amb-album).
const AMB_LINE = '🎖️ 먼치킨 엠베서더 · 모두 무료';
const AMB_NOTE = '먼치킨 엠베서더라서 먼치킨·추억앨범·송출을 모두 무료로 써요. 이용권을 따로 사지 않아도 돼요.';
const isAmb = () => Boolean(S.session && S.info?.ambassador === true);
// 12월 무료(2026-12-09): 로그인했고 서버가 무료 기간이라고 하면(info.freeAlbum) 엠베서더가 아니어도 같은 칸으로 돈 없이 바로 만든다
const freeAlbumNow = () => Boolean(S.session && (S.info?.freeAlbum === true || giftAlbumNow()));
// PRO 를 선물받았고 앨범이 없는 분(2026-12-29, 서버 info.giftAlbum): 1/1 뒤에도 같은 칸으로 만든다
const giftAlbumNow = () => Boolean(S.session && S.info?.giftAlbum === true);
const GIFT_NOTE = 'PRO를 선물받아서 추억앨범을 돈 없이 바로 만들 수 있어요. PRO가 끝나는 날까지 새 글을 올릴 수 있어요.';
const FREE_NOTE = '12월 31일까지는 누구나 추억앨범을 돈 없이 바로 만들 수 있어요. 1월 1일부터는 PRO로 새 글을 올릴 수 있어요. 만든 앨범과 글은 그대로 남아요.';
// 운영자 계정(서버 info.admin — 합침 고침 라운드 1 · 1/1 미리 해 보기 ③ #11): 봇·송출은 서버가 늘 이용권 있음으로 답한다(munchkin-pass) — 내 정보도 "없음" 대신 이 한 줄
const ADMIN_LINE = '운영자 · 무료';
const isAdmin = () => Boolean(S.session && S.info?.admin === true);
function ambAlbumForm() {
  const me = S.me || {};
  const out = statusEl(), st = statusEl();
  const labelIn = input('amb-label', { maxlength: '15', value: S.draft.label || '', placeholder: '예: 먼치', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'off', inputmode: 'text', 'aria-describedby': 'amb-label-hint' });
  labelIn.addEventListener('input', (e) => { if (!e.isComposing) checkLabel(labelIn.value, out); });
  labelIn.addEventListener('compositionend', () => checkLabel(labelIn.value, out));
  const nameIn = input('amb-name', { maxlength: '40', autocomplete: 'off', placeholder: `${me.nickname || 'DJ'} 추억앨범` });
  const btn = h('button', { class: 'btn main block', type: 'button', text: '이 주소로 앨범 만들기', onclick: () => busy(btn, st, async () => {
    const label = (labelIn.value || '').normalize('NFC').trim().toLowerCase();
    if (!label) { labelIn.focus(); throw new Error('주소 이름을 적어 주세요.'); }
    if (!LABEL_RE.test(label)) { labelIn.focus(); throw new Error('한글·영어 소문자·숫자로 1~15자예요. - 는 가운데에만 쓸 수 있어요.'); }
    const name = nickOf(nameIn.value || '');
    if (name && ([...name].length < 2 || [...name].length > 40)) { nameIn.focus(); throw new Error(`앨범 이름은 2~40자로 정해 주세요. 비우면 "${me.nickname || 'DJ'} 추억앨범"이 돼요.`); }
    await billCall('amb-album', { label, ...(name ? { name } : {}) });
    S.draft.label = ''; S.labelOk = null; saveDraft();
    toast('앨범을 만들었어요');
    await loadInfo().catch(() => {});
    if (S.view === 'apply') go('me'); else paint();   // 신청 화면에서 만들었으면 내 정보(만든 앨범·[앨범 열기])로 — 2026-12-09
  }) });
  if (S.draft.label) setTimeout(() => checkLabel(S.draft.label, out), 0);
  return [h('p', { class: 'notice', text: isAmb() ? '먼치킨 엠베서더라서 추억앨범을 돈 없이 바로 만들 수 있어요.' : giftAlbumNow() ? GIFT_NOTE : FREE_NOTE }),
    h('div', { class: 'field' }, h('label', { for: 'amb-label', text: '주소 이름' }),
      h('div', { class: 'addr' }, h('span', { class: 'addr-pre', text: 'https://' }), labelIn, h('span', { class: 'addr-suf', text: '.' + SUFFIX })),
      out,
      h('p', { class: 'hint', id: 'amb-label-hint', text: '한글·영어 소문자·숫자로 1~15자, - 는 가운데에만. 앨범이 만들어진 뒤에는 바꾸기 어려워요.' })),
    field('amb-name', '앨범 이름(선택)', nameIn, `사이트 맨 위와 링크 미리 보기에 보여요. 비우면 "${me.nickname || 'DJ'} 추억앨범"`),
    st, btn];
}
const copyChip = (text, label) => h('button', { class: 'copy-chip', type: 'button', onclick: () => copyLine(text, label) }, icon('copy'), '복사');
// ---------- 카드 결제(포트원 V2 → KG이니시스 결제창) ----------
// 결제 단추를 누를 때만 SDK 를 불러온다. 미리 보기(이 PC 의 mock.js)는 가짜 결제창(window.__mkMockPortOne)을 쓴다 — 실제 포트원에 아무것도 보내지 않는다.
let portoneJob = null;
function loadPortOne() {
  if (LOCAL && window.__mkMockPortOne) return Promise.resolve(window.__mkMockPortOne);
  portoneJob ||= import(PORTONE_SDK).then((m) => {
    const p = m.default?.requestPayment ? m.default : m;
    // 카드 1회 결제창(requestPayment)과 자동 갱신 카드 등록 창(requestIssueBillingKey)이 둘 다 있어야
    if (typeof p?.requestPayment !== 'function' || typeof p?.requestIssueBillingKey !== 'function') throw Error('sdk');
    return p;
  }).catch(() => { portoneJob = null; throw Error('결제창을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); });
  return portoneJob;
}
// [다시 결제]용: 카드 신청을 만들 때 보낸 내용(이용권·기간·앨범 — 결제하는 분 정보는 없음). 없으면 신청 줄에서 다시 만든다.
const cardBodies = () => parse(ss.get('mk_card_body')) || {};
function keepCardBody(id, body) { const all = cardBodies(); all[id] = body; ss.set('mk_card_body', JSON.stringify(all)); }
function dropCardBody(id) { const all = cardBodies(); if (!(id in all)) return; delete all[id]; ss.set('mk_card_body', JSON.stringify(all)); }
function cardBodyOf(o) {
  const kept = cardBodies()[o.id];
  if (kept && typeof kept.plan === 'string') return kept;
  const body = { plan: o.plan, ...(o.months ? { months: o.months } : {}) };
  if (o.album) body.album = o.album;
  if (o.newAlbum) body.newAlbum = { label: o.newAlbum.label, name: o.newAlbum.name };
  return body;
}
const testBadge = () => (cardCanPay() && S.info.card.mode === 'test' ? h('p', { class: 'notice warn', text: CARD_TEST }) : null);
// 결제하는 분 칸(KG PC 결제창에 꼭 필요한 이름·휴대폰·이메일). key 는 같은 화면에 여러 벌 있을 때 칸 이름을 나누는 글자.
//  sub = 자동 갱신 길(켜기 창·카드 바꾸기 창 — 결제 칸은 체크를 켤 때 hint(true)): 그 길에서는 sub-key 로 먼치킨 서버를 거쳐 가서 안내 글이 다르다(전체 검토 고침 11 ①)
const PAYER_NOTE = '카드 결제창에 넘기는 정보예요. 결제 회사로만 보내고 먼치킨은 저장하지 않아요.';
const PAYER_NOTE_SUB = '카드 결제창에 넘기는 정보예요. 먼치킨 서버가 결제 회사로 넘기기만 하고 저장하지 않아요.';
function payerBox(key, st, sub = false) {
  const id = (k) => `pay-${key}-${k}`;
  const mk = (k, props) => {
    const el = input(id(k), { value: PAYER[k], 'aria-required': 'true', dataset: { payer: k }, ...props });
    el.addEventListener('input', () => {
      PAYER[k] = el.value; el.removeAttribute('aria-invalid');
      for (const x of document.querySelectorAll(`input[data-payer="${k}"]`)) if (x !== el) x.value = el.value;   // 다른 칸도 같은 글로
    });
    return el;
  };
  const name = mk('name', { autocomplete: 'name' });
  const phone = mk('phone', { type: 'tel', autocomplete: 'tel', inputmode: 'tel' });
  const email = mk('email', { type: 'email', autocomplete: 'email', inputmode: 'email', autocapitalize: 'none', spellcheck: 'false' });
  st.id = id('status');
  const note = h('p', { class: 'hint', id: id('note'), text: sub ? PAYER_NOTE_SUB : PAYER_NOTE });
  const el = h('fieldset', { class: 'payer', 'aria-describedby': id('note') },
    h('legend', { text: '결제하는 분' }),
    note,
    field(id('name'), '이름', name), field(id('phone'), '휴대폰 번호', phone), field(id('email'), '이메일', email));
  // 안내 글 바꾸기(결제 칸의 자동 갱신 체크를 켜고 끌 때) — 같은 글이면 그대로 · 줄바꿈은 다시(breakSentences)
  let now = sub;
  const hint = (on) => { if (on === now) return; now = on; note.textContent = on ? PAYER_NOTE_SUB : PAYER_NOTE; breakSentences(el); };
  // 결제창에 넘길 값 — 빠졌으면 그 칸에 초점과 글(글은 칸과 이어 둔다)
  const read = () => {
    const bad = (box, message) => { box.setAttribute('aria-invalid', 'true'); box.setAttribute('aria-describedby', st.id); say(st, message, true); box.focus(); return null; };
    const fullName = name.value.trim(), phoneNumber = phone.value.replace(/[\s-]/g, ''), mail = email.value.trim();
    if (!fullName) return bad(name, '결제하는 분 이름을 넣어 주세요.');
    if (!phoneNumber) return bad(phone, '휴대폰 번호를 넣어 주세요.');
    if (!/^[0-9]+$/.test(phoneNumber)) return bad(phone, '휴대폰 번호는 숫자로 넣어 주세요.');
    if (!mail) return bad(email, '이메일을 넣어 주세요.');
    if (!email.checkValidity()) return bad(email, '이메일 주소를 다시 봐 주세요.');
    return { fullName, phoneNumber, email: mail };
  };
  return { el, read, hint };
}
// 현금영수증 받기(선택, 2026-11-25): 계좌이체 "입금했어요" 위의 접힌 칸 — 펼치면 개인(소득공제)·사업자(지출증빙) 고르기 + 번호 칸.
//  기본은 접힘·비어 있음. 접혀 있거나 번호가 비어 있으면 보내지 않는다(전과 같음). 번호 검사는 서버가 — 틀리면 서버 글을 이 칸 아래에(bad).
//  추억앨범 app.js receiptBox 와 같은 글자. 번호는 이 페이지의 메모리에만(RECEIPT — localStorage·sessionStorage 에 안 씀, 화면을 다시 그려도 남게).
const RECEIPT_KINDS = [['personal', '개인(소득공제)', '휴대폰 번호 또는 현금영수증 카드 번호'], ['business', '사업자(지출증빙)', '사업자등록번호']];
const RECEIPT = {};   // 신청 번호 → {open, kind, number}
function receiptBox(key) {
  const id = (k) => `rc-${key}-${k}`;
  const mem = (RECEIPT[key] ||= { open: false, kind: RECEIPT_KINDS[0][0], number: '' });
  const st = statusEl();
  st.id = id('status');
  const num = input(id('no'), { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '30', value: mem.number });
  const box = field(id('no'), RECEIPT_KINDS.find((x) => x[0] === mem.kind)[2], num);
  const label = box.querySelector('label');
  const calm = () => { num.removeAttribute('aria-invalid'); num.removeAttribute('aria-describedby'); say(st, ''); };
  num.addEventListener('input', () => { mem.number = num.value; calm(); });
  const pick = (v) => {
    mem.kind = v;
    for (const b of btns) { const on = b.dataset.kind === v; b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', String(on)); }
    label.textContent = RECEIPT_KINDS.find((x) => x[0] === v)[2];
    calm();
  };
  const btns = RECEIPT_KINDS.map(([v, text]) => h('button', { type: 'button', class: v === mem.kind ? 'on' : '', 'aria-pressed': String(v === mem.kind), dataset: { kind: v }, onclick: () => pick(v) }, text));
  const el = h('details', { class: 'more receipt', open: mem.open },
    h('summary', { text: '현금영수증 받기(선택)' }),
    h('fieldset', { class: 'payer', 'aria-label': '현금영수증', 'aria-describedby': id('note') },
      h('div', { class: 'seg', role: 'group', 'aria-label': '현금영수증 종류' }, btns),
      box,
      h('p', { class: 'hint', id: id('note'), text: '입금을 확인한 뒤 발급해 드려요.' }),
      st));
  el.addEventListener('toggle', () => { mem.open = el.open; });
  const read = () => {
    const number = num.value.replace(/[\s-]+/g, '');
    return el.open && number ? { kind: mem.kind, number } : null;
  };
  const bad = (message) => { el.open = true; num.setAttribute('aria-invalid', 'true'); num.setAttribute('aria-describedby', st.id); say(st, message, true); num.focus(); };
  return { el, read, bad };
}
// 결제 안 끝난 카드 신청으로 화면을 옮기고 [다시 결제](또는 [결제 다시 확인])에 초점
function showOrder(id, focusSel = 'button[type="submit"]') {
  setTimeout(() => {
    const card = $('#order-' + id);
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card.querySelector(focusSel)?.focus({ preventScroll: true });
  }, 50);
}
function cardStopped(id, text) {
  S.payDone = null; S.payNote = { id, text, bad: true };
  toast(text, true);
}
// 카드로 결제: card-start(서버가 금액·주문 이름·결제 번호를 정함) → KG 결제창 → card-done(서버가 포트원에 물어 마무리).
//  휴대폰은 결제창으로 페이지가 넘어갔다가 ?pay= 로 돌아온다(payReturn). 결제창에서 그만두거나 실패하면 신청은 그대로(다시 결제·취소).
async function payWithCard(body, st, payer) {
  const customer = payer.read();
  if (!customer) return;
  const sdk = loadPortOne();
  sdk.catch(() => {});
  S.payDone = null; S.payNote = null;
  const r = await billCall('card-start', body);
  const o = r.order, p = r.pay || {};
  keepCardBody(o.id, body);
  let PortOne, res;
  try { PortOne = await sdk; } catch (e) { cardStopped(o.id, e.message); await loadInfo().catch(() => {}); paint(); showOrder(o.id); return; }
  say(st, '결제창을 여는 중이에요…');
  try {
    res = await PortOne.requestPayment({ storeId: p.storeId, channelKey: p.channelKey, paymentId: p.paymentId, orderName: p.orderName, totalAmount: p.totalAmount,
      currency: p.currency, payMethod: p.payMethod, redirectUrl: p.redirectUrl, customer });
  } catch (e) { res = { code: 'ERROR', message: e?.message || '' }; }
  if (!res || res.code != null) { cardStopped(o.id, res?.message || CARD_FAIL); await loadInfo().catch(() => {}); paint(); showOrder(o.id); return; }
  say(st, '결제를 확인하는 중이에요…');
  await finishCard(o.id);
}
// 서버에 결제 마무리를 묻는다 → paid(이용권 생김) · test(테스트 결제 — 이용권 없음) · pending(아직) · failed(message)
async function finishCard(id) {
  let r;
  try { r = await billCall('card-done', { id }); }
  catch (e) { cardStopped(id, e.message); await loadInfo().catch(() => {}); paint(); showOrder(id); return; }
  if (r.state === 'paid' || r.state === 'test') {
    S.payDone = { state: r.state, order: r.order }; S.payNote = null;
    dropCardBody(id);
    PAYER.name = PAYER.phone = PAYER.email = '';   // 결제를 마쳤으면 결제하는 분 칸도 비운다
    S.draft = { label: '', name: '', plan: 'bundle', months: 1, album: '', sub: false }; saveDraft(); S.labelOk = null;
    toast(r.state === 'test' ? '테스트 결제를 마쳤어요' : '결제했어요');
  } else if (r.state === 'failed') cardStopped(id, r.message || CARD_FAIL);
  else {
    // pending: 방금 결제했는데 포트원 쪽 반영이 늦을 수 있다 — 다시 결제하라고 하지 않고, 신청 카드의 [결제 다시 확인]으로 다시 묻게 한다
    S.payDone = null; S.payNote = { id, text: CARD_CHECK, bad: false, check: true };
    toast(CARD_CHECK);
  }
  await loadInfo().catch(() => {});
  paint();
  // 결제를 마쳤으면 결과 카드로(초점은 [내 정보 보기] — 누른 단추가 화면에서 사라졌으니) · 확인 중이면 [결제 다시 확인]에
  if (S.payDone) setTimeout(() => { const d = $('#pay-done'); d?.scrollIntoView({ behavior: 'smooth', block: 'start' }); d?.querySelector('button')?.focus({ preventScroll: true }); }, 50);
  else showOrder(id, S.payNote?.check ? '.pay-check' : 'button[type="submit"]');
}
// 휴대폰 카드 결제에서 돌아옴(?pay=): code 가 있으면(그만둠·실패) 그 글을 보이고 신청은 그대로, 없으면 card-done 으로 마무리
async function payReturn(p) {
  if (!S.session) { S.next = 'apply'; openSheet('login'); return; }
  S.view = 'apply';
  if (!p.code) { S.payDone = { state: 'checking' }; paint(); await finishCard(p.id); return; }
  paint();
  await loadInfo().catch((e) => { S.infoError = e.message; });
  // 내 결제 안 끝난 카드 신청일 때만 주소에 실려 온 글을 보인다(남이 만든 주소의 글을 그대로 띄우지 않게)
  const o = (S.info?.orders || []).find((x) => x.id === p.id && x.pay === 'card' && x.state === 'pending');
  if (o) cardStopped(o.id, p.message || CARD_FAIL);
  paint();
  if (o) showOrder(o.id);
}

// ---------- 카드 정기결제(코드 이름 자동 갱신·sub — 포트원 V2 빌링키 → KG이니시스 카드 등록 창) ----------
// 정기결제 동의 글(설계안 9-2 — 금액·다음 결제일·끝은 서버 sub-quote 값). 다음 결제가 7일 안이면(미리 알릴 수 없음) "곧(○월 ○일)"
//  판 sub-2(2026-12-11 KG 2단계 — 서버 SUB_AGREE_VER 와 같아야 함): q.start 가
//   pay(결제하며 시작 — sub-start 가 카드 등록 직후 첫 달을 바로 결제) → "첫 달 ○원이 지금 바로 결제돼요" · 이용 기간 · 그 뒤 매월 자동 결제
//   key(내 정보 [정기결제 켜기] — 지금 결제 없음) → "지금은 결제하지 않아요." + 예전 글
function subConsent(q) {
  const soon = q.soon === true || q.nextAt - serverNow() < SUB_SOON;
  const next = h('li', null, '다음 결제: ', soon ? h('b', { text: `곧(${monthDay(q.nextAt)})` }) : [h('b', { text: monthDay(q.nextAt, true) }), ' · 결제 7일 전에 날짜와 금액을 알려 드려요.']);
  const tail = [h('li', { text: '내 정보 › 이용권 › [정기결제 끄기]로 언제든 끌 수 있고, 끄면 남은 기간은 그대로 써요.' }),
    h('li', { text: '가격이 오르면 30일 전에 알려 드리고, 동의하지 않으면 정기결제가 멈춰요.' })];
  if (q.start === 'pay') return h('ul', { class: 'hint stack sub-consent' },
    h('li', null, '카드를 등록하면 첫 달 ', h('b', { text: won(q.amount) }), '이 지금 바로 결제돼요.'),
    h('li', null, '이용 기간: ', h('b', { text: subPeriodText(q, S.info?.ents) })),
    h('li', null, '그 뒤로는 이용 기간이 끝나기 3일 전에 이 카드로 ', h('b', { text: won(q.amount) }), '을 1개월마다 자동 결제해요.'),
    next, ...tail);
  // key 인데 이용 기간이 3일 안으로 남았으면 서버가 다음 결제를 "지금"으로 잡아 예약 작업(10분마다)이 곧 결제한다(재검토 중간 1)
  const payNow = q.nextAt - serverNow() < 3600000;
  return h('ul', { class: 'hint stack sub-consent' },
    payNow ? h('li', null, '카드를 등록하면 곧바로(10분 안에) ', h('b', { text: won(q.amount) }), '이 결제돼요.') : h('li', { text: '지금은 결제하지 않아요.' }),
    h('li', null, '정기결제를 시작하면 이용 기간이 끝나기 3일 전에 이 카드로 ', h('b', { text: won(q.amount) }), '을 1개월마다 저절로 결제해요.'),
    next, ...tail);
}
// 첫 달 이용 기간(동의 글 sub-2): 서버 sub-quote 의 end(첫 달을 결제한 뒤 가장 먼저 끝나는 때) · from 이 그 첫날 — 서버 셈
//  (제품마다 지금·지금 끝·1/1 중 늦은 날부터 달력으로 한 달)과 같다. 묶음(PRO)처럼 제품마다 지금 끝나는 날이 달라 시작을 확실히 모르면 끝날만("~ ○월 ○일까지").
const SUB_PRODUCTS = { munchkin: ['munchkin'], album: ['album'], bundle: ['munchkin', 'album'] };
const kstDayNo = (ms) => Math.floor((Number(ms) + 9 * 3600000) / DAY);
function subPeriodText(q, ents) {
  const last = Number(q.end) - 1, start = Number(q.from);
  const sure = (SUB_PRODUCTS[q.plan] || []).every((p) => kstDayNo(Math.max(start, Number(ents?.[p]) || 0)) === kstDayNo(start));
  if (!q.from || !sure) return `~ ${monthDay(last, true)}까지`;
  const sameYear = new Date(start + 9 * 3600000).getUTCFullYear() === new Date(last + 9 * 3600000).getUTCFullYear();
  return `${monthDay(start, true)} ~ ${monthDay(last, !sameYear)}`;
}
// sub-quote(값 보기 — 아무것도 바꾸지 않음)를 한 번 묻고 답을 S.subQ 에 둔다 → 그린 칸(subDraw)을 다시 그림
const subQuoting = new Set();
let subDraw = null, subReady = () => true;
function loadQuote(k, body) {
  if (subQuoting.has(k)) return;
  subQuoting.add(k); S.subQ[k] = null;
  billCall('sub-quote', body)
    .then((r) => { S.subQ[k] = { amount: r.amount, nextAt: r.nextAt, end: r.end, from: r.from, soon: r.soon === true, start: body.start, plan: body.plan }; })
    .catch((e) => { S.subQ[k] = { error: e.message }; })
    .finally(() => { subQuoting.delete(k); subDraw?.(); });
}
const subQuoteView = (q) => (q?.amount ? subConsent(q) : q?.error ? h('p', { class: 'status bad', text: q.error }) : h('p', { class: 'status', text: '불러오는 중이에요…' }));
// 정기결제 (필수) 동의 체크 글(2026-12-11 KG 카드 심사) — 결제 칸(subActions)과 내 정보 [정기결제 켜기] 창이 같이 쓴다
const SUB_AGREE_TEXT = '결제 금액, 결제 주기, 해지 방법을 확인했으며 매월 자동결제에 동의합니다.';
const SUB_CLOSED = '정기결제는 준비 중이에요.';
//  동의는 본 금액·이용권 그대로일 때만 — 이용권·기간·앨범(qKey)이 바뀌면 체크를 다시 끈다(다른 금액에 한 동의가 남지 않게)
let subAgreeKey = '';
function subAgreeBox(id, terms, qKey) {
  if (subAgreeKey !== qKey) { S.subAgree = false; subAgreeKey = qKey; }
  const box = h('input', { type: 'checkbox', id, checked: S.subAgree, 'aria-required': 'true', 'aria-describedby': terms });
  return { box, el: h('label', { class: 'check sub-agree', for: id }, box, h('span', null, SUB_AGREE_TEXT + ' ', h('em', { text: '(필수)' }))) };
}
// 결제 방법 "1개월 정기결제"의 결제 칸(2026-12-11 KG 카드 심사 — 1회 결제와 길을 나눔, 예전 결제 칸 안 자동 갱신 체크 상자 subChoice 를 대신함):
//  카드만(계좌이체 없음) · 금액 + "매월 자동결제 (첫 달은 오늘 결제)" · 결제하는 분 · 동의 글(서버 sub-quote 값 — 판 sub-2) · (필수) 동의 체크 → [카드 등록하고 ○원 결제 · 정기결제 시작]
//  (체크하고 동의 글을 받은 뒤에만 눌림) → subWithCard(sub-start start 'pay'·agree·agreeVer → KG 카드 등록 창 → sub-key 첫 결제).
//  엠베서더 · 이미 정기결제 중 · 단추가 닫힘(subCanPay 아님 — 심사 전·보통 계정)이면 안내만(닫힘이면 꺼진 단추도 보임).
//  body = 서버에 보낼 신청 내용(months 1) · ready = 지금 신청할 수 있나 · key = 칸 이름을 나누는 글자
function subActions({ amount, body, ready, notReady, key }) {
  orderReady = ready; orderBtnRef = null; payBtnRef = null; subReady = () => true; subDraw = null;
  const lead = h('p', { class: 'sub-lead' }, h('b', { text: won(amount) }), h('span', { text: !subCanPay() ? ' · 정기결제 준비 중' : ' · 매월 자동결제 (첫 달은 오늘 결제)' }));
  const btnText = `카드 등록하고 ${won(amount)} 결제 · 정기결제 시작`;
  if (isAmb()) return [lead, h('p', { class: 'notice', text: '엠베서더는 무료라 정기결제가 필요 없어요.' })];
  if (subNow(S.info)) return [lead, h('p', { class: 'notice' }, brLines('정기결제 중이에요. 내 정보에서 끌 수 있어요.')),
    h('button', { class: 'btn line block', type: 'button', text: '내 정보 보기', onclick: () => go('me') })];
  const how = h('p', { class: 'hint' }, brLines('정기결제는 카드로만 해요. 계좌이체는 1회 결제(1개월 이용권·1년 이용권)에서 할 수 있어요.'));
  if (!subCanPay()) return [lead,
    h('button', { class: 'btn line block', type: 'button', text: '정기결제 준비 중', disabled: true, 'aria-describedby': 'sub-closed-' + key }),
    h('p', { class: 'hint', id: 'sub-closed-' + key, text: SUB_CLOSED }), how];
  const st = statusEl();
  const payer = payerBox(key, st, true);
  const b0 = body();
  const qBody = { plan: b0.plan, months: 1, ...(b0.album ? { album: b0.album } : {}), start: 'pay' };
  const qKey = JSON.stringify(qBody);
  const tid = 'sub-terms-' + key;
  const terms = h('div', { id: tid, 'aria-live': 'polite' });
  const agree = subAgreeBox('sub-agree-' + key, tid, qKey);
  const btn = h('button', { class: 'btn main block big', type: 'submit', text: btnText, disabled: true });
  payBtnRef = btn;
  subReady = () => S.subAgree && Boolean(S.subQ[qKey]?.amount);
  const draw = () => { terms.replaceChildren(subQuoteView(S.subQ[qKey])); if (terms.isConnected) refreshOrderBtn(); };
  agree.box.addEventListener('change', () => { S.subAgree = agree.box.checked; S.subNote = null; say(st, ''); refreshOrderBtn(); });
  subDraw = draw;
  if (!S.subQ[qKey] && !subQuoting.has(qKey)) loadQuote(qKey, qBody);
  draw();
  if (S.subNote) say(st, S.subNote.text, S.subNote.bad);
  return [
    lead,
    testBadge(),
    h('form', { class: 'stack', noValidate: true, onsubmit: (e) => {
      e.preventDefault();
      busy(btn, st, async () => {
        if (!ready()) throw notReady();
        if (!S.subAgree) { agree.box.focus(); throw Error('정기결제에 동의해 주세요.'); }
        if (!S.subQ[qKey]?.amount) return;
        await subWithCard(body(), st, payer);
      });
    } }, payer.el, h('div', { class: 'agree' }, terms, agree.el), st, btn),
    how
  ];
}
// 카드 등록 창(포트원 requestIssueBillingKey → KG): 서버가 준 issue 칸을 하나씩 넘긴다(customerId 는 customer 안에만 — 사전 점검 S9).
//  답 {billingKey} 또는 {stop: 보일 글}. 휴대폰은 페이지가 넘어갔다가 ?sub= 로 돌아온다(subReturn).
async function issueWindow(sdk, issue, customer) {
  let PortOne;
  try { PortOne = await sdk; } catch (e) { return { stop: e.message }; }
  const i = issue || {};
  let res;
  try {
    res = await PortOne.requestIssueBillingKey({ storeId: i.storeId, channelKey: i.channelKey, billingKeyMethod: i.billingKeyMethod, issueId: i.issueId, issueName: i.issueName,
      displayAmount: i.displayAmount, currency: i.currency, redirectUrl: i.redirectUrl, offerPeriod: i.offerPeriod,
      customer: { fullName: customer.fullName, phoneNumber: customer.phoneNumber, email: customer.email, customerId: i.customerId } });
  } catch (e) { res = { code: 'ERROR', message: e?.message || '' }; }
  if (!res || res.code != null || typeof res.billingKey !== 'string' || !res.billingKey) return { stop: res?.message || SUB_STOP };
  return { billingKey: res.billingKey };
}
// sub-key 답 마무리: {state: active|test|failed|pending, sub, order?, message?}
//  from = pay(결제하고 켜기 — 신청 화면·첫 페이지) · key(자동 갱신만 켜기) · card(카드 바꾸기) · back(휴대폰 돌아옴)
async function subDone(k, from) {
  S.subQ = {};
  const ok = k.state === 'active' || k.state === 'test';
  if (ok && k.order && from !== 'card') {
    // 첫 결제까지 마침 — 카드 1회 결제를 마친 때와 같게(결제하는 분 칸·신청 내용 비움)
    S.subAgree = false; S.subNote = from === 'back' ? { text: '정기결제를 시작했어요.' } : null;
    PAYER.name = PAYER.phone = PAYER.email = '';
    S.draft = { label: '', name: '', plan: 'bundle', months: 1, album: '', sub: false }; saveDraft(); S.labelOk = null;
    if (from !== 'back') S.payDone = { state: k.state === 'test' ? 'test' : 'paid', order: k.order, sub: k.sub };
    toast(k.state === 'test' ? '테스트 결제를 마쳤어요' : '결제했어요');
  } else if (ok) {
    PAYER.name = PAYER.phone = PAYER.email = '';
    S.subNote = { text: from === 'card' ? (k.order ? '카드를 바꾸고 결제했어요.' : '카드를 바꿨어요.') : '정기결제를 시작했어요.' };
    toast(S.subNote.text.replace(/\.$/, ''));
  } else {
    S.subNote = { text: k.message || (k.state === 'pending' ? '결제를 확인하고 있어요. 잠시 뒤 내 정보 › 이용권에서 확인해 주세요.' : SUB_STOP), bad: k.state === 'failed' };
    toast(S.subNote.text, S.subNote.bad);
  }
  await loadInfo().catch(() => {});
  paint();
  if (S.payDone) setTimeout(() => { const d = $('#pay-done'); d?.scrollIntoView({ behavior: 'smooth', block: 'start' }); d?.querySelector('button')?.focus({ preventScroll: true }); }, 50);
  else focusSub();
}
// 글을 보인 뒤 초점: 내 정보의 자동 갱신 칸 제목 · 결제 칸이면 그 상태 글 옆 결제 단추
function focusSub() {
  setTimeout(() => {
    const box = $('#sub-box');
    if (box) { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.querySelector('h3')?.focus({ preventScroll: true }); return; }
    const b = document.querySelector('input[id^="sub-"][type="checkbox"]');
    if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.focus({ preventScroll: true }); }
  }, 50);
}
// 결제하고 자동 갱신 켜기(설계안 3-1): sub-start(동의 — 서버가 금액·첫 회차 신청·등록 창 값을 정함) → KG 카드 등록 창 → sub-key(서버가 카드 확인·첫 결제) → 결과.
//  등록 창에서 그만두거나 안 되면 그 글만(켜다 만 자동 갱신과 첫 신청은 서버가 정리 — 다음 켜기 때나 하루 뒤). 휴대폰은 ?sub= 로 돌아온다(subReturn).
async function subWithCard(body, st, payer) {
  const customer = payer.read();
  if (!customer) return;
  const sdk = loadPortOne();
  sdk.catch(() => {});
  S.payDone = null; S.payNote = null; S.subNote = null;
  const r = await billCall('sub-start', { ...body, start: 'pay', agree: true, agreeVer: SUB_AGREE_VER });
  say(st, '카드 등록 창을 여는 중이에요…');
  const res = await issueWindow(sdk, r.issue, customer);
  if (res.stop) {
    // 켜다 만 자동 갱신(카드 등록 전 ready)은 조용히 끈다 — 서버가 그 첫 신청도 정리해 새 앨범 신청·주소가 하루 동안 막히지 않게(전체 검토 고침 7). 안 돼도 글만
    await billCall('sub-cancel', { id: r.sub.id }).catch(() => {});
    say(st, res.stop, true); toast(res.stop, true); return;
  }
  say(st, '카드를 확인하고 결제하는 중이에요…');
  const k = await billCall('sub-key', { id: r.sub.id, billingKey: res.billingKey, customer });
  await subDone(k, 'pay');
}
// 내 정보에서 자동 갱신만 켜기·카드 바꾸기: 창(sheet)을 닫은 뒤 등록 창을 연다(창 위에 겹쳐 열면 등록 창이 눌리지 않음).
//  이 뒤의 글은 내 정보 자동 갱신 칸(S.subNote)·알림으로 — 오류도 여기서 다 받는다.
async function subKeyFlow(sdk, id, issue, customer, from) {
  S.subNote = { text: '카드 등록 창을 여는 중이에요…' }; paint();
  const res = await issueWindow(sdk, issue, customer);
  if (res.stop) {
    // 자동 갱신만 켜기를 그만둠 — 켜다 만 구독은 조용히 끈다(고침 7). 카드 바꾸기(켜진 구독)는 끄지 않는다
    if (from !== 'card') { await billCall('sub-cancel', { id }).catch(() => {}); await loadInfo().catch(() => {}); }
    S.subNote = { text: res.stop, bad: true }; toast(res.stop, true); paint(); focusSub(); return;
  }
  S.subNote = { text: '카드를 확인하는 중이에요…' }; paint();
  let k;
  try { k = await billCall('sub-key', { id, billingKey: res.billingKey, customer }); }
  catch (e) { S.subNote = { text: e.message, bad: true }; toast(e.message, true); await loadInfo().catch(() => {}); paint(); focusSub(); return; }
  await subDone(k, from);
}
// 휴대폰 카드 등록에서 돌아옴(?sub=): 주소는 맨 처음에 이미 지웠다(RETURN.sub — billingKey 는 메모리에서 한 번 쓰고 비움).
//  로그인 전이면 로그인 창(이 페이지에서 아이디로 로그인하면 이어서) · code 면 그 글(내 켜다 만 자동 갱신일 때만 주소에 실려 온 글)
//  · 아니면 sub-key(customer 없음 — 서버가 카드 조회 답의 결제하는 분을 씀, 계획 P7) → 내 정보.
async function subReturn(p) {
  if (!S.session) { S.subWait = p; S.next = 'me'; openSheet('login'); return; }
  const key = p.billingKey; p.billingKey = '';
  S.view = 'me'; S.subNote = null; S.subAgree = false;
  paint();
  await loadInfo().catch((e) => { S.infoError = e.message; });
  const was = (S.info?.subs || []).find((s) => s.id === p.id) || null;
  if (p.code || !key) {
    if (was?.state === 'ready') {
      // 휴대폰에서 등록 창을 그만둠 — 카드를 받기 전(카드 이름 없음)인 켜다 만 자동 갱신은 조용히 끈다(전체 검토 고침 7 — PC 와 같게)
      if (!was.cardLabel) { await billCall('sub-cancel', { id: p.id }).catch(() => {}); await loadInfo().catch(() => {}); }
      S.subNote = { text: p.message || SUB_STOP, bad: true }; toast(S.subNote.text, true);
    }
    paint(); focusSub(); return;
  }
  S.subNote = { text: '카드를 확인하는 중이에요…' }; paint();
  let k;
  try { k = await billCall('sub-key', { id: p.id, billingKey: key }); }
  catch (e) { S.subNote = { text: e.message, bad: true }; toast(e.message, true); await loadInfo().catch(() => {}); paint(); focusSub(); return; }
  await subDone(k, was && (was.state === 'active' || was.state === 'failing') ? 'card' : 'back');
}
// 자동 갱신 끄기(설계안 3-4 — 확인 한 번): sub-cancel → 남은 기간은 그대로. 결제 중이면 서버 글(409 "1분 뒤 다시")이 상태 글로
async function subCancel(s) {
  if (!confirm('정기결제를 끌까요? 남은 기간은 그대로 써요.')) return;
  S.subNote = null;
  await billCall('sub-cancel', { id: s.id });
  toast('정기결제를 껐어요');
  S.subQ = {};
  await loadInfo().catch(() => {});
  paint();
  focusSub();
}
// 내 정보 › 이용권 바로 아래 "자동 갱신" 칸: 켜짐(다음 결제·금액·카드 + [카드 바꾸기] [자동 갱신 끄기] 같은 크기) · 실패 중(빨간 띠) · 멈춤 · 켜는 중 · 꺼짐(기간이 있으면 [자동 갱신 켜기])
//  켜진 것이 있으면 단추가 닫혀 있어도(subCanPay 아님) 늘 보인다 — 끄기는 언제든.
function subBox(info) {
  if (!info) return null;
  const live = subNow(info), last = live ? null : subLast(info);
  const head = info.subs?.[0];
  const ready = !live && head?.state === 'ready' && head.cardLabel ? head : null;   // 카드를 받고 첫 결제를 확인하는 중(카드 이름이 있음 — 등록 창을 닫은 것은 꺼짐으로 봄)
  const ambOff = !live && !last && !ready && head?.state === 'canceled' && head.lastError === 'amb';
  const choices = subCanPay() ? renewChoices(info) : [];
  if (!live && !last && !ready && !ambOff && !choices.length) return null;
  const st = statusEl();
  if (S.subNote) say(st, S.subNote.text, S.subNote.bad);
  const onBtn = () => h('div', { class: 'row-btns' }, h('button', { class: 'btn line', type: 'button', text: '정기결제 켜기', onclick: () => openSheet('renew-on', {}) }));
  let body;
  if (live) {
    const off = h('button', { class: 'btn line', type: 'button', text: '정기결제 끄기', onclick: (e) => busy(e.currentTarget, st, () => subCancel(live)) });
    // 엠베서더가 된 뒤 남은 구독: 결제하지 않고 다음 결제 차례에 서버가 저절로 끔(지금 꺼도 됨) — 카드 바꾸기는 서버가 막아 단추를 뺌
    if (isAmb()) body = [h('p', { class: 'notice', role: 'note', text: SUB_AMB_NOTE }), st, h('div', { class: 'row-btns' }, off)];
    else body = [
      live.plan === 'album' ? h('p', {text:'먼치킨 PLUS 추억앨범 · 기존 이용권'}) : null,
      // 실패 띠: 다음 시도 날짜는 서버 nextAt 그대로("내일"은 실패한 날에만 맞아서 — 전체 검토 고침 11 ②)
      live.state === 'failing' && live.nextAt ? h('p', { class: 'notice bad', role: 'note', text: `${monthDay(live.nextAt - DAY)} 자동 결제가 안 됐어요. ${monthDay(live.nextAt)}에 다시 해요(남은 ${live.triesLeft}번). 카드를 바꿀 수 있어요.` }) : null,
      // "켜짐 · 다음 결제 ○월 ○일 · ○○원 · ○○카드 ****1234" — 상태는 초록 굵게(.good), 카드 이름은 한 줄로(.nobr)
      //  실패 중이면 초록 "켜짐" 대신 경고 글자(.bad) "실패 중"(위 빨간 띠와 부딪히지 않게 — 고침 11 ③)
      h('p', null, live.state === 'failing' ? h('b', { class: 'bad', text: '실패 중' }) : h('b', { class: 'good', text: '켜짐' }),
        [live.nextAt ? `다음 결제 ${monthDay(live.nextAt)}` : '', won(live.charge)].filter(Boolean).map((t) => ' · ' + t).join(''),
        live.cardLabel ? [' · ', h('span', { class: 'nobr', text: live.cardLabel })] : null),
      live.testOnly ? h('p', { class: 'notice warn', text: CARD_TEST }) : null,
      st,
      h('div', { class: 'row-btns even' }, h('button', { class: 'btn line', type: 'button', text: '카드 바꾸기', onclick: () => openSheet('renew-card', { id: live.id }) }), off)];
  } else if (ready) body = [h('p', { class: 'notice', text: '정기결제를 시작하는 중이에요. 결제를 확인하고 있어요.' }), st];
  else body = [last ? h('p', { class: 'notice warn', role: 'note', text: SUB_STOPPED[last.lastError] || SUB_ENDED_ALL }) : h('p', { class: 'muted', text: '꺼짐' }),
    ambOff ? h('p', { class: 'notice', role: 'note', text: SUB_AMB_OFF }) : null, st, choices.length ? onBtn() : null];
  return h('article', { class: 'card', id: 'sub-box', 'aria-labelledby': 'sub-box-title' }, h('h3', { id: 'sub-box-title', tabindex: '-1', text: '정기결제' }), body);
}
// 카드 결제 결과(결제를 마친 뒤 신청 화면 맨 위)
function payResult() {
  const d = S.payDone;
  if (!d) return null;
  if (d.state === 'checking') return h('article', { class: 'card', id: 'pay-done' }, h('p', { class: 'status', role: 'status', text: '카드 결제를 확인하는 중이에요…' }));
  const o = d.order || {}, test = d.state === 'test';
  return h('article', { class: 'card pay' + (test ? '' : ' sent'), id: 'pay-done' },
    h('div', { class: 'pay-top' },
      h('span', { class: 'chip ' + (test ? 'wait' : 'ok'), text: test ? '🧪 테스트 결제' : '결제했어요' }),
      h('span', { class: 'muted small', text: dayText(o.payAt || Date.now()) })),
    h('p', { class: 'pay-title', text: `${PLAN_NAME[o.plan] || o.plan || ''} · ${planPeriod(o)}` }),
    o.newAlbum ? h('p', { class: 'pay-album' }, icon('album'), h('span', null, h('b', { text: `${o.newAlbum.label}.${SUFFIX}` }), ' · ' + o.newAlbum.name)) : null,
    h('p', { class: 'amount', text: won(o.amount) }),
    // 결제하면서 자동 갱신을 켰으면(서버 sub 가 active) 다음 결제일도
    d.sub?.state === 'active' && d.sub.nextAt ? h('p', null, h('b', { text: `정기결제 켜짐 · 다음 결제 ${monthDay(d.sub.nextAt)}` })) : null,
    h('p', { class: 'notice' + (test ? ' warn' : ''), text: test ? '테스트 결제를 마쳤어요. 실제로 돈이 나가지 않았고 이용권도 생기지 않아요.'
      : o.newAlbum ? '결제를 마쳤어요. 내 추억앨범은 내 정보에서 볼 수 있어요.' : '결제를 마쳤어요. 늘어난 이용 기간은 내 정보에서 볼 수 있어요.' }),
    h('button', { class: 'btn line block', type: 'button', text: '내 정보 보기', onclick: () => go('me') }));
}
// 결제 안 끝난 카드 신청: 계좌·입금자명 대신 "카드 결제를 아직 마치지 않았어요" + [다시 결제] [신청 취소]
function cardOrderCard(o) {
  const st = statusEl(), na = o.newAlbum, can = cardCanPay();
  const note = S.payNote?.id === o.id ? S.payNote : null;
  if (note) say(st, note.text, note.bad);
  const payer = can ? payerBox('o' + o.id, st) : null;
  const again = can ? h('button', { class: 'btn main', type: 'submit', text: '다시 결제' }) : null;
  const cancel = h('button', { class: 'btn line', type: 'button', text: '신청 취소', onclick: (e) => busy(e.currentTarget, st, async () => {
    if (!confirm('이 신청을 취소할까요?')) return;
    const r = await billCall('cancel', { id: o.id });
    dropCardBody(o.id); S.payNote = null;
    toast(!r.order || r.order.state === 'canceled' ? '신청을 취소했어요' : '이미 결제된 신청이라 취소하지 않았어요');
    await loadInfo(); paint();
  }) });
  const btns = h('div', { class: 'row-btns' }, cancel, again);
  // 결제 확인이 늦을 때(card-done pending): 다시 결제하지 않고 서버에 다시 묻는 길
  const recheck = note?.check ? h('div', { class: 'links' }, h('button', { class: 'link-btn pay-check', type: 'button', text: '결제 다시 확인', onclick: (e) => busy(e.currentTarget, st, () => finishCard(o.id)) })) : null;
  return h('article', { class: 'card pay', id: 'order-' + o.id },
    h('div', { class: 'pay-top' },
      h('span', { class: 'chip wait', text: '카드 결제를 기다리고 있어요' }),
      h('span', { class: 'muted small', text: dayText(o.created) })),
    h('p', { class: 'pay-title', text: `${PLAN_NAME[o.plan] || o.plan} · ${planPeriod(o)}` }),
    na ? h('p', { class: 'pay-album' }, icon('album'), h('span', null, h('b', { text: `${na.label}.${SUFFIX}` }), ' · ' + na.name)) : null,
    h('p', { class: 'amount', text: won(o.amount) }),
    h('p', { class: 'notice', text: can ? `${CARD_WAIT} 다시 결제하거나 신청을 취소할 수 있어요.` : `${CARD_WAIT} 신청을 취소할 수 있어요.` }),
    can ? [testBadge(), h('form', { class: 'stack', noValidate: true, onsubmit: (e) => { e.preventDefault(); busy(again, st, () => payWithCard(cardBodyOf(o), st, payer)); } }, payer.el, st, btns)]
      : [st, btns],
    recheck);
}

// 확인을 기다리는 신청: 계좌·금액·입금자명 + [입금했어요] [신청 취소]
function orderCard(o, info) {
  if (o.pay === 'card') return cardOrderCard(o);
  const st = statusEl(), bank = info.bank;
  const na = o.newAlbum;
  const rc = o.sent ? null : receiptBox(o.id);
  return h('article', { class: 'card pay' + (o.sent ? ' sent' : ''), id: 'order-' + o.id },
    h('div', { class: 'pay-top' },
      h('span', { class: 'chip ' + (o.sent ? 'ok' : 'wait'), text: o.sent ? '입금 알림 보냄 · 확인 기다리는 중' : '이체를 기다리고 있어요' }),
      h('span', { class: 'muted small', text: dayText(o.created) })),
    h('p', { class: 'pay-title', text: `${PLAN_NAME[o.plan] || o.plan} · ${planPeriod(o)}` }),
    na ? h('p', { class: 'pay-album' }, icon('album'), h('span', null, h('b', { text: `${na.label}.${SUFFIX}` }), ' · ' + na.name)) : null,
    h('p', { class: 'amount', text: won(o.amount) }),
    bank ? h('dl', { class: 'kv' },
      kvRow('은행', bank.bank),
      kvRow('계좌', h('span', { class: 'mono', text: bank.number }), copyChip(bank.number.replace(/[^0-9]/g, ''), '계좌번호')),
      kvRow('예금주', bank.holder),
      kvRow('입금자명', h('b', { class: 'mono', text: o.payer }), copyChip(o.payer, '입금자명'))) : null,
    o.sent ? h('p', { class: 'notice', text: `입금했다고 알렸어요. ${na ? WAIT_ALBUM : WAIT_PLAN}${tempOf(info) && MUNCHKIN_IN.includes(o.plan) ? ' ' + tempText(tempOf(info)) : ''}` })
      : h('p', { class: 'hint', text: '이체할 때 받는 분에게 보이는 이름(입금자명)을 위 글자 그대로 적어 주세요. 이체한 뒤 "입금했어요"를 눌러 주세요.' }),
    rc?.el,
    st,
    h('div', { class: 'row-btns' },
      h('button', { class: 'btn line', type: 'button', text: '신청 취소', onclick: (e) => busy(e.currentTarget, st, async () => {
        if (!confirm('이 신청을 취소할까요? 이미 이체했다면 취소하지 말고 "입금했어요"를 눌러 주세요.')) return;
        await billCall('cancel', { id: o.id }); toast('신청을 취소했어요'); await loadInfo(); paint();
      }) }),
      !o.sent ? h('button', { class: 'btn main', type: 'button', text: '입금했어요', onclick: (e) => busy(e.currentTarget, st, async () => {
        // 현금영수증(선택): 펼쳐서 번호를 적었으면 함께 보낸다 — 번호가 틀리면(400) 서버 글을 그 칸 아래에
        const receipt = rc.read();
        try { await billCall('sent', { id: o.id, ...(receipt ? { receipt } : {}) }); }
        catch (err) { if (receipt && err.status === 400) { rc.bad(err.message); return; } throw err; }
        delete RECEIPT[o.id];
        toast(receipt ? '운영자에게 알렸어요. 현금영수증도 신청했어요' : '운영자에게 알렸어요'); await loadInfo(); paint();
      }) }) : null));
}
const segOf = (items, cur, on, label) => h('div', { class: 'seg', role: 'group', 'aria-label': label || null }, items.map(([v, label, ok = true]) =>
  h('button', { type: 'button', class: v === cur ? 'on' : '', 'aria-pressed': String(v === cur), disabled: !ok, onclick: () => on(v) }, label)));

let labelTimer = 0, labelSeq = 0, orderBtnRef = null, payBtnRef = null, orderReady = () => false, stepperRef = null, stepperDone = () => [];
// 쓰는 동안(화면을 다시 그리지 않고) 신청 단추와 단계 표시만 고친다
function refreshOrderBtn() {
  if (orderBtnRef) orderBtnRef.disabled = !orderReady();
  if (payBtnRef) payBtnRef.disabled = !orderReady() || !subReady();   // 자동 갱신을 켰으면 동의 글(서버 값)을 받은 뒤에만
  if (stepperRef?.isConnected) { const fresh = stepper(stepperDone()); stepperRef.replaceWith(fresh); stepperRef = fresh; }
}
// 주소 이름 바로 확인(album-name — 400ms 쉬면 묻는다)
function checkLabel(v, out) {
  clearTimeout(labelTimer);
  const label = v.normalize('NFC').trim().toLowerCase();
  S.draft.label = label; saveDraft();
  if (S.labelOk?.label !== label) S.labelOk = null;
  refreshOrderBtn();
  if (!label) { say(out, ''); return; }
  if (!LABEL_RE.test(label)) { say(out, '한글·영어 소문자·숫자로 1~15자예요. - 는 가운데에만 쓸 수 있어요.', true); return; }
  if (S.labelOk) { say(out, `${label}.${SUFFIX} 은 쓸 수 있어요`, false, true); return; }
  say(out, '쓸 수 있는지 보는 중…');
  const seq = ++labelSeq;
  labelTimer = setTimeout(async () => {
    try {
      const r = await billCall('album-name', { label });
      if (seq !== labelSeq) return;
      if (r.free) { S.labelOk = { label: r.label, host: r.host }; say(out, `${r.label}.${SUFFIX} 은 쓸 수 있어요`, false, true); }
      else { S.labelOk = null; say(out, r.reason || '쓸 수 없는 이름이에요. 다른 이름을 골라 주세요.', true); }
    } catch (e) { if (seq === labelSeq) say(out, e.message, true); }
    refreshOrderBtn();
  }, 400);
}

// ---------- 이용권 종류·기간·금액·할인 · 결제 단추 (신청 화면과 첫 화면 이용권 칸이 같이 쓴다 — 2026-11-23) ----------
// 할인 표시(사용자 "n% sale"): 서버 가격으로 계산하고 내림(부풀리지 않기). 0 이하이거나 값이 없으면 안 보임
const pct = (whole, val) => (whole > 0 && val > 0 && val < whole ? Math.floor(((whole - val) * 100) / whole) : 0);
const sale = (n) => (n > 0 ? [' ', h('span', { class: 'chip sale', text: `${n}% 할인` })] : null);   // 앞 빈칸: 화면 읽기가 "1년 16% 할인"으로 띄어 읽게
// 결제 방법 세 갈래(2026-12-11 KG 카드 심사 — 1개월 일반결제(1회)와 정기결제를 나눔 · 「1년 이용권은 정기결제되지 않는 1회 단건결제임을 명시」):
//  [1개월 이용권 · 1회 결제] [1개월 정기결제 · 매월 자동결제] [1년 이용권 · 1회 결제]. S.draft 의 months·sub 로 셈(sub 는 months 1 일 때만).
//  첫 페이지 가격표 · 추억앨범 첫 화면 이용권 칸 · 신청 화면 3번 칸이 같이 쓴다. 정기결제 결제 칸은 subActions, 1회 결제는 payActions.
const WAYS = [['once', '1개월 이용권', '1회 결제'], ['sub', '1개월 정기결제', '매월 자동결제'], ['year', '1년 이용권', '1회 결제']];
const WAY_NAME = Object.fromEntries(WAYS.map(([v, name]) => [v, name]));
const wayOf = (d) => (d.months === 12 ? 'year' : d.sub ? 'sub' : 'once');
// 결제 방법을 바꾸면 정기결제 (필수) 동의 체크는 꺼진다(다시 고르면 다시 읽고 체크 — 2026-12-11 검토)
const setWay = (d, w) => { if (wayOf(d) !== w) S.subAgree = false; d.months = w === 'year' ? 12 : 1; d.sub = w === 'sub'; };
// "1개월 정기결제" 안내(첫 달은 시작할 때 바로 결제 — 동의 글 sub-2 와 같은 뜻 · 약관 3번·14번 · 첫 페이지 상품 안내와 같은 글)
const SUB_WAY_NOTE = '1개월 정기결제는 카드로 매월 자동결제돼요. 정기결제를 시작할 때 첫 달 값이 바로 결제되고, 그 뒤로는 이용 기간이 끝나기 3일 전에 다음 한 달 값이 결제돼요. 2027년 1월 1일 전에 시작하면 이용 기간은 2027년 1월 1일부터 1월 31일까지예요. 결제 7일 전에 날짜와 금액을 알려 드려요. 내 정보 › 이용권 › [정기결제 끄기]로 언제든 끌 수 있고, 이미 결제한 기간은 끝까지 이용해요. 정기결제는 할부가 안 돼요.';
// 고르기 단추 셋(1년 단추 옆 할인 표시는 yearChip) — 고르면 그 칸(anchor)이 제자리에 있게(pickKeep)
function waySeg(d, anchor, yearChip) {
  const seg = segOf(WAYS.map(([v, name, how]) => [v, [h('span', { class: 'way-name' }, name, v === 'year' ? yearChip : null), ' ', h('span', { class: 'way-how', text: how })]]),
    wayOf(d), pickKeep(anchor, '결제 방법', (v) => setWay(d, v)), '결제 방법');
  seg.classList.add('ways');
  return seg;
}
// 고른 결제 방법 안내(고르기 바로 아래)
const wayNote = (way) => h('p', { class: 'once-note' }, brLines(way === 'year'
  ? '1년 이용권은 한 번만 결제하는 1회 결제예요. 1년(12개월) 동안 쓰고, 자동으로 연장되거나 다시 결제되지 않아요.'
  : way === 'sub' ? SUB_WAY_NOTE
    : '1개월 이용권은 한 번만 결제하는 1회 결제예요. 1월 10일에 결제하면 2월 9일까지 쓰고, 자동으로 다시 결제되지 않아요.'));
// 지금 고른 것이 정기결제 길인가: 결제 방법 "1개월 정기결제" · 정기결제 이용권(더하기 add-* 는 1회 결제만)
const subPicked = (d, m) => !m.quote && d.months === 1 && d.sub === true && SUB_PLANS.includes(d.plan);
const munchkinOpen = (info) => info.prices?.munchkin > 0 && Date.now() >= (Number(info.munchkinFrom) || 0);
// 고를 수 있는 이용권과 금액. info = 서버 info(로그인) 또는 prices(로그인 전) · d = S.draft(고른 것 — 고를 수 없으면 plan·months 를 고친다)
function planModel(info, d, { owner = false, albumOk = true, addons = {} } = {}) {
  const P = info.prices || {}, Y = info.year || {};

  // 신규 신청은 PLUS·PRO와 기존 이용자의 기간 맞추기만 제공해요.
  const plans = [['munchkin', 'PLUS', munchkinOpen(info)],
    ['bundle', 'PRO', albumOk && P.bundle > 0]];
  if (addons['add-album']) plans.push(['add-album', 'PRO로 올리기(PLUS 끝나는 날까지)', owner || albumOk]);
  if (owner && addons['add-munchkin']) plans.push(['add-munchkin', 'PRO로 올리기(앨범 끝나는 날까지)', true]);
  const any = plans.some(([, , ok]) => ok);
  if (!plans.some(([k, , ok]) => k === d.plan && ok)) d.plan = (plans.find(([, , ok]) => ok) || plans[0])[0];
  if (![1, 12].includes(d.months)) d.months = 1;
  if (d.months !== 1) d.sub = false;
  const quote = addons[d.plan] || null;
  const amount = quote ? quote.amount : d.months === 12 ? (Y[d.plan] || 0) : (P[d.plan] || 0) * d.months;
  const full = (P[d.plan] || 0) * 12;
  // 같은 상품의 월 요금 12회와 비교해요.

  const yearSale = pct(full, Y[d.plan] || 0);
  return { plans, quote, amount, full, yearSale, any };
}
// 종류·기간을 바꾸면 위 칸이 접히거나 펼쳐질 수 있으니, 그 칸(anchor)이 화면에서 제자리에 있게 하고 고른 단추에 초점을 돌려준다
const pickKeep = (anchor, seg, apply) => (v) => {
  const top = $(anchor)?.getBoundingClientRect().top;
  apply(v); saveDraft(); paint();
  const now = $(anchor);
  if (now && top != null) window.scrollBy(0, now.getBoundingClientRect().top - top);
  now?.querySelector(`[aria-label="${seg}"] [aria-pressed="true"]`)?.focus({ preventScroll: true });
};
// [종류] [기간] 고르기 + 금액 + 아낀 돈·도움말
function planBlock(m, d, anchor) {
  return [
    segOf(m.plans, d.plan, pickKeep(anchor, '이용권 종류', (v) => { d.plan = v; }), '이용권 종류'),
    m.quote ? h('p', { class: 'small', text: `${d.plan === 'add-album' ? '쓰고 있는 먼치킨' : '추억앨범'}이 끝나는 ${endDay(m.quote.until)}까지 함께 써요(${m.quote.days}일 · 한 달 ${won(m.quote.perMonth)} 기준).` })
      : waySeg(d, anchor, sale(m.yearSale)),
    h('p', { class: 'amount', text: won(m.amount) }),
    m.quote ? null : wayNote(wayOf(d)),


      !m.quote && d.months === 12 && m.full > m.amount ? h('p', { class: 'small good', text: `한 달씩보다 ${won(m.full - m.amount)} 아껴요 (한 달 ${won(Math.round(m.amount / 12))}꼴)` }) : null,
    d.plan === 'bundle' ? h('p', { class: 'hint', text: '먼치킨 PRO는 PLUS의 모든 기능과 추억앨범, 먼치킨 모바일을 함께 써요.' }) : null,
    d.plan === 'munchkin' ? h('p', { class: 'hint', text: '무료 기능에 녹화·재방송, 지난 방송 통계, 자동화 조합과 무제한 명령어를 더하는 PLUS예요. 추억앨범은 만들지 않아요.' }) : null,
    m.amount > 0 ? null : h('p', { class: 'hint', text: '이 이용권은 아직 준비 중이에요.' })
  ];
}
// 1회 결제 단추 묶음: [카드로 결제](card.show — 결제창은 canPay 일 때만, 아니면 꺼 두고 CARD_CLOSED) + 계좌이체(card.show 가 꺼져 있으면 예전 "신청하기" 하나)
//  body = 서버에 보낼 신청 내용 · ready = 지금 신청할 수 있나 · key = 결제하는 분 칸 이름을 나누는 글자
//  정기결제는 여기에 없다(2026-12-11 — 결제 방법 "1개월 정기결제"를 고르면 subActions)
function payActions({ amount, body, ready, notReady, wantAlbum, key }) {
  const card = cardOn(), canPay = cardCanPay();
  const st = statusEl();
  const bankLead = `신청하면 계좌와 입금자명이 나와요. 이체한 뒤 "입금했어요"를 누르면 돼요. ${wantAlbum ? WAIT_ALBUM : WAIT_PLAN}`;
  orderReady = ready; payBtnRef = null; subReady = () => true; subDraw = null;
  // 카드로 결제할 수 있으면 계좌이체는 보조 단추. 카드 단추가 꺼져 있으면(심사 중) 계좌이체가 주 단추.
  const btn = h('button', { class: canPay ? 'btn line block' : 'btn main block big', type: 'button', text: canPay ? '계좌이체로 신청' : card ? `${won(amount)} 계좌이체로 신청` : `${won(amount)} 신청하기`, disabled: true, onclick: () => busy(btn, st, async () => {
    if (!ready()) throw notReady();
    const r = await billCall('order', body());
    toast('신청했어요. 계좌로 이체해 주세요');
    S.draft = { label: '', name: '', plan: 'bundle', months: 1, album: '', sub: false }; saveDraft(); S.labelOk = null;
    // 먼치킨.com 첫 페이지에서 신청했으면 이 자리(이용권 칸)에 계좌·입금자명·[입금했어요] 카드를 바로 보여 준다
    //  (2026-11-28 사용자 "굳이 추억앨범 페이지에서 다시 열리던데 이거 좀 최적화 안되나?" — 예전엔 album/ 신청 화면으로 넘겼다)
    if (HOME) {
      S.ptPick = null; await loadInfo(); paint();
      setTimeout(() => $('#order-' + r.order.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      return;
    }
    await loadInfo(); S.view = 'apply'; paint();
    setTimeout(() => $('#order-' + r.order.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }) });
  orderBtnRef = btn;
  if (!card) return [h('p', { class: 'lead-s', text: bankLead }), st, btn];
  const cst = statusEl();
  const payer = canPay ? payerBox(key, cst) : null;
  const payBtn = h('button', { class: canPay ? 'btn main block big' : 'btn line block', type: canPay ? 'submit' : 'button', text: `${won(amount)} 카드로 결제`, disabled: true, 'aria-describedby': canPay ? null : 'card-closed-' + key });
  if (canPay) payBtnRef = payBtn;
  // 카드 결제창을 못 여는 분(심사 끝나기 전 손님): 지금 되는 계좌이체를 맨 위 큰 단추로, 카드는 아래에 "준비 중"으로
  //  (2026-11-28 사용자 "이미 결제하려는 사람이 있어 … 다른 사람들은 이게 뭐지 싶잖아" — 예전엔 꺼진 카드 단추가 맨 먼저 보였다.
  //   카드 자리는 KG 심사 때 보이도록 숨기지 않는다)
  if (!canPay) return [h('p', { class: 'lead-s', text: bankLead }), st, btn, orLine('카드 결제는 준비 중'), payBtn, h('p', { class: 'hint', id: 'card-closed-' + key, text: CARD_CLOSED })];
  return [
    canPay ? [
      h('p', { class: 'lead-s', text: wantAlbum ? '카드로 결제하면 바로 앨범이 만들어져요.' : '카드로 결제하면 바로 이용 기간이 늘어나요.' }),
      testBadge(),
      h('form', { class: 'stack', noValidate: true, onsubmit: (e) => {
        e.preventDefault();
        busy(payBtn, cst, async () => {
          if (!ready()) throw notReady();
          await payWithCard(body(), cst, payer);
        });
      } }, payer.el, cst, payBtn)
    ] : [payBtn, h('p', { class: 'hint', id: 'card-closed-' + key, text: CARD_CLOSED })],
    orLine('또는 계좌이체'),
    canPay ? null : h('p', { class: 'lead-s', text: bankLead }),
    st, btn,
    canPay ? h('p', { class: 'hint', text: `계좌이체는 ${bankLead}` }) : null
  ];
}
// 추억앨범 첫 화면 이용권 칸(2026-11-23 사용자 "이용권 신청 쪽이 좀 부자연스럽다" → 상품 상세 페이지의 "옵션 고르기"처럼):
//  맨 위 띠(글 그대로) → [1개월 | 1년] 한 줄 → 추억앨범 상품 카드 둘(추억앨범만 · 먼치킨 + 추억앨범 — 첫 페이지 가격표 .pt 모양) → 먼치킨만은 작은 링크.
//  값·할인은 신청 화면·첫 페이지 가격표와 같은 planModel(서버 가격 — 숫자를 새로 박지 않는다). 신청 단추는 카드마다 하나:
//  로그인 전이면 로그인 창(가입 길은 그 안과 아래 작은 글), 로그인했으면 고른 종류·기간 그대로 신청 화면(주소·앨범 이름 → 결제).
//  먼치킨.com 첫 페이지(HOME)는 priceTable(카드 셋)을 따로 쓴다 — 여기는 추억앨범 페이지만.
const ALBUM_PLANS = [['munchkin', '먼치킨 PLUS', '', '방송 자동화와 녹화·재방송 · 앨범 미포함'], ['bundle', '먼치킨 PRO', '', 'PLUS의 모든 기능 + 추억앨범 + 먼치킨 모바일']];
function albumApply(k) {
  if (!SUB_PLANS.includes(k)) return;
  S.subAgree = false; S.draft.plan = k; saveDraft();
  if (!S.session) { S.next = 'apply'; openSheet('login'); return; }
  go('apply');
}
function saleGuide() {
  const dest = (id, label) => h('a', {href: TERMS + '#' + id, target:'_blank', rel:'noopener', text:label});
  return h('section', {class:'sale-guide'},
    h('h3', {text:'신청 전에 확인하세요'}),
    h('p', null, brLines('카드 결제와 정기결제는 준비 중이에요. 지금은 1회 결제만 계좌이체로 신청할 수 있어요.')),
    h('p', null, brLines('1개월 1회 결제는 한 달(1월 10일에 결제하면 2월 9일까지), 1년 1회 결제는 12개월 동안 써요. 둘 다 자동 연장되거나 다시 결제되지 않아요. 정기결제는 할부가 안 돼요. 1년권 5만 원 이상은 BC카드 3개월, 그 밖의 카드는 6개월까지 할부할 수 있어요.')),
    h('p', null,brLines(SUB_WAY_NOTE)),
    h('p', null,brLines('결제 확인 후 먼치킨 계정에 적용해요. 계좌이체는 입금 확인 후 최대 24시간 걸려요. 2026년 12월 31일까지 유료 기능은 무료예요. 미리 결제한 이용권은 2027년 1월 1일부터 시작해요.')),
    h('h3',{text:'환불 조건'}),
    h('p',null,brLines('1회 결제는 이용 시작일부터 3일 안에 전액, 이후에는 남은 날만큼 돌려 드려요. 1년권은 할인 전 값으로 계산해요.')),
    h('p',null,brLines('정기결제는 결제일부터 7일 안이고 한 번도 쓰지 않았으면 그 회차 전액을 돌려 드려요. 그 밖에는 그 회차는 환불되지 않고 다음 결제부터 끌 수 있어요.')),
    h('nav',{class:'refund-links','aria-label':'환불 약관'},dest('refund','약관 4번 · 1회 결제'),dest('renew','약관 14번 · 정기결제')));
}

function payBox() {
  const src = S.session ? S.info : S.pub;
  if (S.session) ensureInfo(); else ensurePub();
  const out = [paidBanner(), h('p',{class:'way-status',text:'카드 결제와 정기결제는 준비 중이에요. 지금은 계좌이체로 1회 결제만 신청할 수 있어요.'}), S.session ? renewSoonBand(S.info) : null];
  if (isAmb()) return [...out, h('p', { class: 'notice', text: AMB_NOTE }), h('button', { class: 'btn line block', type: 'button', text: '내 정보 보기', onclick: () => go('me') })];
  if (S.payDone) out.push(payResult());
  const join = () => S.session ? null : h('p', { class: 'pt-join' }, '계정이 없나요?', h('br', { class: 'br-s' }), linkBtn('1분이면 가입해요', () => openSheet('signup')));
  // 서버 가격을 아직 못 받았거나 못 받았으면: 처음 HTML 의 가격 글을 그대로(불러오는 동안 깜빡이지 않게 · 서버가 답하지 않아도 가격이 보이게)
  if (!src?.prices) {
    const list = STATIC_PRICES ? Object.assign(STATIC_PRICES.cloneNode(true), { className: 'orders' }) : h('p', { class: 'muted', text: '이용권을 불러오는 중이에요…' });
    if (!S.session) return [...out, list, h('button', { class: 'btn main block', type: 'button', text: '로그인하고 신청하기', onclick: () => { S.next = 'apply'; openSheet('login'); } }), join()];
    return [...out, list, S.infoError && !src ? [h('p', { class: 'status bad', text: S.infoError }), h('button', { class: 'btn line', type: 'button', text: '다시 불러오기', onclick: () => ensureInfo(true) })] : null];
  }
  if (src.open === false) return [...out, h('p', { class: 'notice', text: '신청을 준비하고 있어요. 조금 뒤에 다시 와 주세요.' })];
  if (S.session) {
    const waiting = (S.info.orders || []).filter((o) => o.state === 'pending' && !o.sub).length;   // 자동 갱신 회차 신청은 서버만 다룸 — 빼고 셈
    if (waiting) out.push(h('p', { class: 'notice' }, h('span', { text: `확인을 기다리는 신청이 ${waiting}개 있어요.` }), linkBtn('신청 화면에서 보기', () => go('apply'))));
    if (S.payNote) out.push(h('p', { class: 'status' + (S.payNote.bad ? ' bad' : ''), role: 'status', text: S.payNote.text }));
  }
  const d = S.draft;
  if (![1, 12].includes(d.months)) d.months = 1;
  const year = d.months === 12, way = wayOf(d);
  const albumOk = src.albumOpen !== false;

  // 카드마다 따로 계산한다(S.draft.plan 은 건드리지 않는다 — #go=apply&plan=munchkin 으로 온 사람의 고른 것 그대로)
  const at = (k, months) => planModel(src, { plan: k, months }, { albumOk });
  const okOf = (m, k) => Boolean(m.plans.find(([kk]) => kk === k)?.[2]);
  const best = Math.max(0, ...ALBUM_PLANS.map(([k]) => { const m = at(k, 12); return okOf(m, k) ? m.yearSale : 0; }));
  // 결제 방법 세 갈래(2026-12-11 — 1년 단추 옆 "최대 N% 할인")
  const toggle = waySeg(d, '#mk-pay', best > 0 ? [' ', h('span', { class: 'chip sale', text: `최대 ${best}% 할인` })] : null);
  const cardOf = ([k, name, tag, desc]) => {
    const m = at(k, d.months), y = at(k, 12), ok = okOf(m, k);

    const off = year ? m.yearSale : 0;
    const label = way === 'sub' && !subCanPay() ? '정기결제 안내' : '신청하기';
    return h('article', { class: 'card pt-card' + (k === 'bundle' ? ' pt-main' : '') },


      h('h3', null, name, tag ? [' ', h('span', { class: 'chip', text: tag })] : null),
      h('p', { class: 'hint', text: desc }),
      h('p', { class: 'pt-price' }, h('b', { text: ok ? won(m.amount) : '—' }), h('span', { text: year ? ' / 1년' : ' / 월' })),
      h('p', { class: 'pt-sub' }, ok ? (year ? `한 달 ${won(Math.round(m.amount / 12))}꼴` : way === 'sub' ? (subCanPay() ? '매월 자동결제' : '매월 자동결제 · 준비 중') : `1년 결제 시 ${won(y.amount)}`) : '준비 중이에요', off > 0 && ok ? [' ', h('span', { class: 'chip sale', text: `${off}% 할인` })] : null),
      h('button', { class: 'btn block ' + (k === 'bundle' ? 'main' : 'line'), type: 'button', text: ok ? label : '준비 중', disabled: !ok, 'aria-label': `${name}${tag ? ' ' + tag : ''} ${WAY_NAME[way]} ${ok ? label : '준비 중'}`, onclick: () => albumApply(k) }));
  };
  const c = src.card;

  out.push(h('div', { class: 'pt-top' }, toggle), wayNote(way), h('div', { class: 'pt-grid two' }, ALBUM_PLANS.map(cardOf)),

    h('p', { class: 'hint pt-how', text: c?.show ? (c.mode === 'live' ? '결제는 카드나 계좌이체로 해요.' : CARD_CLOSED) : '결제는 계좌이체로 해요.' }),
    join());
  return out;
}

function applyView() {
  const info = S.info;
  const me = S.me || {};
  if (!info) {
    ensureInfo();
    return h('section', { class: 'sect narrow' }, paidBanner(), sectionHead('추억앨범 신청', '추억앨범 신청하기'),
      h('div', { class: 'card' }, S.infoError ? [h('p', { class: 'status bad', text: S.infoError }), h('button', { class: 'btn line', type: 'button', text: '다시 불러오기', onclick: () => ensureInfo(true) })] : h('p', { class: 'muted', text: '불러오는 중이에요…' })));
  }
  if (info.ambassador) {
    const wait = (info.orders || []).filter((o) => o.state === 'pending');
    return h('section', { class: 'sect narrow' }, sectionHead('먼치킨 엠베서더', '이용권을 사지 않아도 돼요', '엠베서더인 동안 먼치킨·추억앨범·송출을 모두 무료로 써요.'),
      wait.length ? h('div', { class: 'stack' }, h('h3', { class: 'sub', text: '확인을 기다리는 신청' }), wait.map((o) => orderCard(o, info))) : null,
      (info.albums || []).length || wait.some((o) => o.newAlbum) ? null : h('article', { class: 'card' }, h('h3', { text: '추억앨범 만들기' }), ambAlbumForm()),
      h('button', { class: 'btn main block', type: 'button', text: '내 정보 보기', onclick: () => go('me') }));
  }
  const albums = info.albums || [];
  const owner = albums.length > 0;
  // 확인을 기다리는 신청 — 자동 갱신 회차 신청(o.sub)은 서버만 다루니 빼고(다시 결제·취소할 수 없음)
  const pending = (info.orders || []).filter((o) => o.state === 'pending' && !o.sub);
  const pendingNew = pending.find((o) => o.newAlbum);
  const card = cardOn(), canPay = cardCanPay();
  payBtnRef = null;
  // 맨 위 띠(유료화 1월 1일부터 — 2026-11-23 · 그 아래 자동 갱신 7일 안 띠) · 머리(parts[1] — 아래에서 바꿀 수 있음)
  const parts = [[paidBanner(), renewSoonBand(info)], sectionHead(owner ? '추억앨범 연장' : '추억앨범 신청', owner ? '추억앨범이 포함된 PRO 신청하기' : '추억앨범 신청하기',
    owner ? '쓰고 있는 기간이 남아 있으면 그 끝에 이어서 늘어나요. 한 달은 달력대로 세요. 1월 10일부터면 2월 9일까지예요.'
      : canPay ? '주소 이름·앨범 이름·기간을 고르고 카드로 결제하면 앨범이 바로 만들어져요. 계좌이체도 돼요.' : '주소 이름·앨범 이름·기간을 고르고 계좌로 이체하면, 운영자가 확인한 뒤 앨범이 바로 만들어져요.')];
  if (oldChoice) parts.push(h('p', {class:'notice', text:'추억앨범 단독 상품은 신규 판매가 끝났어요. 이용권과 결제 방법을 다시 확인해 주세요.'}));
  if (S.payDone) parts.push(payResult());

  // 확인을 기다리는 신청
  if (pending.length) parts.push(h('div', { class: 'stack' }, h('h3', { class: 'sub', text: '확인을 기다리는 신청' }), pending.map((o) => orderCard(o, info))));
  if (!info.open) { parts.push(h('div', { class: 'card' }, h('p', { class: 'notice', text: '신청을 준비하고 있어요. 조금 뒤에 다시 와 주세요.' }))); return h('section', { class: 'sect narrow' }, parts); }
  // 기본 PLUS와 앨범이 포함된 PRO를 구분해요.
  //  albumClosed = 새 앨범 신청을 받지 않음(운영자가 albumOpen:false) · albumBlocked = 새 앨범 신청이 이미 기다리는 중 → 그때는 먼치킨만 고를 수 있다
  const albumClosed = !owner && info.albumOpen !== true;
  const albumBlocked = !owner && Boolean(pendingNew);
  // 12월 무료(2026-12-09): 앨범이 없고 기다리는 새 앨범 신청도 없으면 맨 위에서 돈 없이 바로 만든다 — 아래 이용권 칸은 먼치킨만(앨범은 만든 뒤 연장으로)
  const albumFree = !owner && !albumClosed && !albumBlocked && (info.freeAlbum === true || info.giftAlbum === true);
  const albumOk = !albumClosed && !albumBlocked && !albumFree;
  if (albumFree) {
    parts[1] = info.giftAlbum === true ? sectionHead('PRO 선물', '추억앨범 만들기', '주소 이름만 정하면 돈 없이 바로 만들어져요.') : sectionHead('12월 무료', '추억앨범 무료로 만들기', '12월 31일까지는 주소 이름만 정하면 돈 없이 바로 만들어져요.');
    parts.splice(2, 0, h('article', { class: 'card free-make' }, ambAlbumForm()));
  }
  const munchkinOk = munchkinOpen(info);
  if (albumClosed) {
    parts[1] = munchkinOk ? sectionHead('이용권 신청', '먼치킨 이용권 신청하기') : sectionHead('추억앨범 신청', '아직 신청을 받지 않아요');
    parts.push(betaBox());
    if (!munchkinOk) return h('section', { class: 'sect narrow' }, parts);
  }

  // 신청 화면에는 본인인증 단계를 두지 않는다(2026-12-18 — 본인인증은 가입·로그인 때 한 번, 결제 서버 bakje-billing 은 그대로)
  if (!me.nickname) {
    parts.push(h('article', { class: 'card' }, h('h3', { text: '닉네임을 먼저 정해 주세요' }), h('p', { class: 'lead-s', text: '입금자명과 앨범 이름에 닉네임이 쓰여요.' }),
      h('button', { class: 'btn main block', type: 'button', text: '닉네임 정하기', onclick: () => openSheet('nickname', {}) })));
    return h('section', { class: 'sect narrow' }, parts);
  }

  const d = S.draft;
  const addons = info.addons || {};
  // 종류·기간·금액·할인은 첫 화면 이용권 칸과 같은 planModel
  if (d.plan === 'bundle' && !albumOk && !owner) {
    const why = albumFree ? '먼저 무료 추억앨범을 만들어 주세요. 만든 뒤 내 정보에서 PRO를 신청할 수 있어요.' : albumBlocked ? '이미 신청한 앨범이 있어요. 신청 내역을 확인해 주세요.' : '지금은 새 앨범을 만들 수 없어 PRO 신청을 기다려 주세요.';
    parts.push(h('article',{class:'card'},h('h3',{text:'먼치킨 PRO'}),h('p',{class:'notice',text:why}),
      munchkinOk ? h('button',{type:'button',class:'btn line block',text:'앨범 없이 PLUS 보기',onclick:()=>{d.plan='munchkin';d.sub=false;S.subAgree=false;saveDraft();paint()}}):null),saleGuide());
    return h('section',{class:'sect narrow'},parts);
  }
  const m = planModel(info, d, { owner, albumOk, addons });
  const { quote, amount } = m;
  const album = owner ? (albums.find((a) => a.id === d.album) || albums[0]) : null;
  // 먼치킨만(먼치킨 더하기)은 앨범이 필요 없다 — 주소 이름·앨범 이름 칸을 접는다
  const wantAlbum = !owner && d.plan !== 'munchkin' && d.plan !== 'add-munchkin';

  const nameIn = input('a-name', { maxlength: '40', value: d.name, placeholder: `${me.nickname} 추억앨범` });
  nameIn.addEventListener('input', () => { d.name = nameIn.value; saveDraft(); refreshOrderBtn(); });
  const nameOk = () => { const n = [...(d.name.trim() || `${me.nickname} 추억앨범`)].length; return n >= 2 && n <= 40; };
  const ready = () => amount > 0 && (!wantAlbum || (S.labelOk && S.labelOk.label === d.label && nameOk()));
  const orderBody = () => {
    const body = { plan: d.plan, ...(quote ? {} : { months: d.months }) };
    if (owner && album && d.plan !== 'munchkin') body.album = album.id;
    if (wantAlbum) body.newAlbum = { label: d.label, name: d.name.trim() };
    return body;
  };
  const notReady = () => Error(wantAlbum && !S.labelOk ? '주소 이름을 먼저 정해 주세요.' : '신청 내용을 다시 봐 주세요.');

  const cards = [];
  if (owner) {
    if (d.plan !== 'munchkin') cards.push(h('article', { class: 'card' }, h('h3', { text: albums.length > 1 ? '연장할 앨범' : '내 추억앨범' }),
      albums.length > 1 ? segOf(albums.map((a) => [a.id, a.name || hostText(a.host)]), album.id, (v) => { d.album = v; saveDraft(); paint(); }, '연장할 앨범') : null,
      albumMini(album)));
  } else if (!wantAlbum) {
    // 앨범 칸(1·2)을 한 칸으로 접는다: 새 앨범 신청이 기다리는 중이면 그 안내, 아니면 "먼치킨만은 앨범이 필요 없어요"(운영자가 앨범 신청을 껐으면 위 베타 안내로 충분)
    if (albumBlocked) cards.push(h('article', { class: 'card' }, h('p', { class: 'notice', text: pendingNew.pay === 'card'
      ? `${pendingNew.newAlbum.label}.${SUFFIX} 신청의 카드 결제를 아직 마치지 않았어요. 다른 주소로 새로 신청하려면 그 신청을 먼저 취소해 주세요.`
      : `${pendingNew.newAlbum.label}.${SUFFIX} 신청이 확인을 기다리고 있어요. 다른 주소로 새로 신청하려면 그 신청을 먼저 취소해 주세요.` })));
    else if (albumFree) cards.push(h('h3', { class: 'sub', text: '먼치킨 PLUS 이용권' }), h('article', { class: 'card' },
      h('p', { class: 'notice', text: '추억앨범은 위에서 먼저 무료로 만들어 주세요. 만든 뒤에는 1월부터 쓸 기간을 연장으로 미리 살 수 있어요.' })));
    else if (!albumClosed) cards.push(h('article', { class: 'card' }, h('h3', { text: '1·2. 주소 이름·앨범 이름' }),
      h('p', { class: 'notice', text: '먼치킨 PLUS는 앨범이 필요 없어요. 추억앨범도 함께 쓰려면 아래 3번에서 "PRO"를 골라 주세요.' })));
  } else {
    // 1. 주소 이름 · 2. 앨범 이름
    const out = statusEl();
    const labelIn = input('a-label', { maxlength: '15', value: d.label, placeholder: '예: 먼치', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'off', inputmode: 'text' });
    labelIn.addEventListener('input', (e) => { if (!e.isComposing) checkLabel(labelIn.value, out); });
    labelIn.addEventListener('compositionend', () => checkLabel(labelIn.value, out));
    cards.push(
      h('article', { class: 'card' }, h('h3', { text: '1. 주소 이름' }),
        h('p', { class: 'lead-s', text: '내 앨범 주소가 돼요. 한글도 돼요.' }),
        h('div', { class: 'addr' }, h('span', { class: 'addr-pre', text: 'https://' }), labelIn, h('span', { class: 'addr-suf', text: '.' + SUFFIX })),
        out,
        h('p', { class: 'hint', text: '한글·영어 소문자·숫자로 1~15자, - 는 가운데에만. 앨범이 만들어진 뒤에는 바꾸기 어려워요.' })),
      h('article', { class: 'card' }, h('h3', { text: '2. 앨범 이름' }),
        field('a-name', '앨범 이름', nameIn, `사이트 맨 위와 링크 미리 보기에 보여요. 비우면 "${me.nickname} 추억앨범"`)));
    if (d.label) setTimeout(() => checkLabel(d.label, out), 0);
  }
  // 3. 이용권·기간
  cards.push(h('article', { class: 'card', id: 'plan-card' }, h('h3', { text: owner || albumFree ? '이용권·기간' : '3. 이용권·기간' }), planBlock(m, d, '#plan-card'), saleGuide()));
  // 4. 결제(card.show — 모두에게 [카드로 결제], 결제창은 canPay 일 때만) · 4. 신청하고 이체하기(card.show 가 꺼져 있으면 예전 그대로)
  //  결제 방법 "1개월 정기결제"면 4. 정기결제(카드만 — subActions, 2026-12-11)
  const sub = subPicked(d, m);
  cards.push(h('article', { class: 'card' }, h('h3', { text: sub ? (owner || albumFree ? '정기결제' : '4. 정기결제') : card ? (owner || albumFree ? '결제' : '4. 결제') : (owner || albumFree ? '신청' : '4. 신청하고 이체하기') }),
    sub ? subActions({ amount, body: orderBody, ready, notReady, key: 'a' }) : payActions({ amount, body: orderBody, ready, notReady, wantAlbum, key: 'a' })));
  stepperDone = () => [Boolean(S.labelOk), Boolean(S.labelOk) && nameOk(), Boolean(S.labelOk) && amount > 0, false];
  stepperRef = owner || !wantAlbum ? null : stepper(stepperDone());
  parts.push(stepperRef, ...cards);
  setTimeout(refreshOrderBtn, 0);
  return h('section', { class: 'sect narrow' }, parts);
}
// 로그인 전 신청 화면(2026-11-23 — 모두에게 보임): 위 띠 · 이용권과 가격(서버 prices 그대로) · 신청·결제는 로그인한 뒤
function applyGuest() {
  ensurePub();
  const p = S.pub;
  const login = () => { S.next = 'apply'; openSheet('login'); };
  const join = () => { S.next = 'apply'; openSheet('signup'); };
  const ctas = () => h('div', { class: 'row-btns' },
    h('button', { class: 'btn line', type: 'button', text: '회원가입', onclick: join }),
    h('button', { class: 'btn main', type: 'button', text: '로그인하고 신청하기', onclick: login }));
  const per = (m) => (m === 12 ? '1년' : m + '개월');
  let body;
  if (!p) body = h('article', { class: 'card' }, h('p', { class: 'muted', text: '불러오는 중이에요…' }));
  else if (!p.prices) body = h('article', { class: 'card' }, h('p', { class: 'lead-s', text: '로그인하면 이용권과 가격을 보고 바로 신청할 수 있어요.' }), ctas());
  else {
    const rows = [['bundle', PLAN_NAME.bundle], ['munchkin', PLAN_NAME.munchkin]].filter(([k]) => p.prices[k] > 0)
      .map(([k, name]) => h('li', null, h('b', { text: name }), h('span', null, `한 달 ${won(p.prices[k])}`, p.year?.[k] > 0 ? h('small', { text: ` · 1년 ${won(p.year[k])}` }) : null)));
    const months = Array.isArray(p.months) && p.months.length ? p.months.filter(n => [1,12].includes(Number(n))) : null;
    body = [
      h('article', { class: 'card' }, h('h3', { text: '이용권' }),
        rows.length ? h('ul', { class: 'orders' }, rows) : h('p', { class: 'muted', text: '이용권을 준비하고 있어요.' }),
        months ? h('p', { class: 'hint', text: `기간은 ${months.map(per).join('·')} 중에서 골라요. 한 달은 달력대로 세요. 1월 10일부터면 2월 9일까지예요.` }) : null,
        p.albumOpen === false ? h('p', { class: 'hint', text: BETA_TEXT }) : null),
      h('article', { class: 'card' }, h('h3', { text: '신청하기' }),
        h('p', { class: 'lead-s', text: p.open === false ? '신청을 준비하고 있어요. 조금 뒤에 다시 와 주세요.' : '로그인한 뒤 이용권과 결제 방법을 고르세요. 지금은 1회 결제만 계좌이체로 신청할 수 있어요.' }),
        p.card?.show ? h('p', { class: 'hint', text: p.card.mode === 'live' ? '결제는 카드나 계좌이체로 해요.' : CARD_CLOSED }) : null,
        ctas())
    ];
  }
  return h('section', { class: 'sect narrow' }, paidBanner(), sectionHead('이용권 신청', '이용권과 가격', '먼치킨 계정 하나로 먼치킨 프로그램과 추억앨범을 써요.'), body, saleGuide());
}

// 내 정보
function meView() {
  const m = S.me || {};
  const info = S.info;
  if (!info) ensureInfo();
  const ents = info?.ents || {};
  const until = (k) => (ents[k] > Date.now() ? h('b', { text: `${endDay(ents[k])}까지` }) : h('span', { class: 'muted', text: '없음' }));
  const temp = tempOf(info);   // 입금 확인 전 임시 이용권(고침 라운드 1 D) — 먼치킨 줄이 "입금 확인 중 · …까지 먼저 써요"(라운드 2)
  const albums = info?.albums || [];
  const orders = info?.orders || [];
  // 새 앨범 신청이 기다리는 중(자동 갱신 회차 신청은 서버만 다뤄 뺌)
  const waitNew = orders.find((o) => o.state === 'pending' && o.newAlbum && !o.sub);
  return h('section', { class: 'sect narrow' },
    renewSoonBand(info),
    sectionHead('내 정보', `${m.nickname || '먼치킨'}님`, '먼치킨 계정 하나로 먼치킨 프로그램과 모든 추억앨범을 써요.'),
    S.banned ? h('p', { class: 'notice bad', text: '이용이 막힌 계정이에요.' }) : null,
    h('article', { class: 'card' }, h('h3', { text: '계정' }),
      h('dl', { class: 'kv' },
        kvRow('닉네임', m.nickname ? h('b', { text: m.nickname }) : h('span', { class: 'muted', text: '아직 안 정했어요' })),
        kvRow('로그인', m.loginId ? `아이디 ${m.loginId}` : m.kakao ? '카카오' : '—'),
        kvRow('본인인증', m.verified ? h('span', { class: 'good' }, icon('check'), '했어요') : h('span', { class: 'muted', text: '아직 안 했어요' }))),
      h('div', { class: 'row-btns wrap-btns' },
        m.verified ? null : h('button', { class: 'btn main small', type: 'button', text: '본인인증하기', onclick: () => openSheet('verify', { from: 'me' }) }),
        h('button', { class: 'btn line small', type: 'button', text: m.nickname ? '닉네임 바꾸기' : '닉네임 정하기', onclick: () => openSheet('nickname', {}) }),
        m.loginId ? h('button', { class: 'btn line small', type: 'button', text: '비밀번호 바꾸기', onclick: () => openSheet('password') }) : null,
        h('button', { class: 'btn line small', type: 'button', onclick: async () => {
          if (!confirm('로그아웃할까요?\n이 계정으로 로그인한 모든 곳(다른 추억앨범·먼치킨 프로그램)에서 함께 로그아웃돼요.')) return;
          await logoutAll(); S.view = 'home'; paint(); toast('로그아웃했어요');
        } }, icon('out'), '로그아웃'))),
    h('article', { class: 'card' }, h('h3', { text: '내 추억앨범' }),
      !info ? h('p', { class: 'muted', text: S.infoError || '불러오는 중이에요…' })
        : albums.length ? albums.map((a) => {
          const left = albumLeft(a);
          return h('div', { class: 'my-album' },
            h('div', { class: 'my-album-top' }, h('b', { text: a.name || '내 추억앨범' }), h('span', { class: 'chip' + (left.bad ? ' bad' : ''), text: left.text })),
            h('p', { class: 'mono addr-line', text: hostText(a.host) }),
            h('div', { class: 'row-btns' },
              a.site ? h('a', { class: 'btn line small', href: a.site, target: '_blank', rel: 'noopener' }, icon('link'), '앨범 열기') : null,
              isAmb() ? null : h('button', { class: 'btn main small', type: 'button', text: 'PRO 신청하기', onclick: () => { S.draft.album = a.id; S.draft.plan = 'bundle'; S.draft.sub = false; saveDraft(); go('apply'); } })));
        })
        : waitNew
          ? (waitNew.pay === 'card'
            ? [h('p', { class: 'muted', text: `${waitNew.newAlbum.label}.${SUFFIX} 신청의 ${CARD_WAIT}` }), h('button', { class: 'btn line block', type: 'button', text: '카드 결제 마치기', onclick: () => go('apply') })]
            : [h('p', { class: 'muted', text: `${waitNew.newAlbum.label}.${SUFFIX} 신청이 확인을 기다리고 있어요. ${WAIT_ALBUM}` }), h('button', { class: 'btn line block', type: 'button', text: '입금 안내 보기', onclick: () => go('apply') })])
          : isAmb() || freeAlbumNow() ? ambAlbumForm()
          : albumBeta()
            ? [h('p', { class: 'muted', text: '아직 추억앨범이 없어요. ' + BETA_TEXT }), previewBtn('btn main block')]
            : [h('p', { class: 'muted', text: '아직 추억앨범이 없어요.' }), h('button', { class: 'btn main block', type: 'button', text: '추억앨범 신청하기', onclick: () => go('apply') })]),
    h('article', { class: 'card' }, h('h3', { text: '이용권' }),
      isAmb() ? [h('dl', { class: 'kv' }, kvRow('이용권', h('b', { text: AMB_LINE }))), h('p', { class: 'hint', text: AMB_NOTE })]
        : isAdmin() ? h('dl', { class: 'kv' }, kvRow('이용권', h('b', { text: ADMIN_LINE })))
        : h('dl', { class: 'kv' }, kvRow('먼치킨', temp ? h('b', { text: tempRow(temp) }) : until('munchkin')), kvRow('추억앨범', until('album')))),
    // 이용권 바로 아래 자동 갱신 칸(켜는 곳·끄는 곳이 같은 화면·같은 깊이)
    subBox(info),
    h('article', { class: 'card' }, h('h3', { text: '내 신청' }),
      !info ? h('p', { class: 'muted', text: '불러오는 중이에요…' })
        : orders.length ? h('ul', { class: 'orders' }, orders.slice(0, 10).map((o) => h('li', null,
          // 운영자 이용권 선물(pay gift — 고침 라운드 1): 금액 대신 "🎁 선물" · 상태 "받았어요"
          h('span', null, `${PLAN_NAME[o.plan] || o.plan} ${planPeriod(o)} · ${o.pay === 'gift' ? '🎁 선물' : won(o.amount)}${o.pay === 'card' ? ' · 카드' : ''}`, o.sub ? [' · ', h('span', { 'aria-hidden': 'true', text: '🔁' }), ' 정기결제'] : null, o.newAlbum ? h('small', { text: ` · ${o.newAlbum.label}.${SUFFIX}` }) : null),
          // 자동 갱신 회차 신청은 할 일이 없어(서버가 마침) 상태 글만
          o.state === 'pending' && !o.sub ? h('button', { class: 'link-btn', type: 'button', text: o.pay === 'card' ? '카드 결제 마치기' : o.sent ? '확인 기다리는 중' : '입금 안내 보기', onclick: () => go('apply') })
            : h('span', { class: o.state === 'paid' ? 'good' : 'muted', text: (o.pay === 'gift' ? (o.state === 'canceled' ? '선물이 취소됐어요' : '받았어요') : PLAN_STATE[o.state] || o.state) + (o.note ? ` (${o.note})` : '') }))))
          : h('p', { class: 'muted', text: '아직 신청한 것이 없어요.' })),
    h('p', { class: 'muted small center' }, '탈퇴는 추억앨범 사이트의 내 정보에서 할 수 있어요.'));
}

// 먼치킨 안의 카카오 로그인 창(2026-11-06): 묻지 않는다 — 기다림·로그인했어요·안 됐어요·(로그인 전) 카카오로 로그인
function inAppView() {
  const card = (...kids) => h('section', { class: 'sect narrow' }, h('article', { class: 'card app-card' }, ...kids));
  if (S.appDone === 'ok') return card(
    h('div', { class: 'app-ico ok' }, icon('check')),
    h('h2', { text: '로그인했어요!' }),
    h('p', { class: 'lead-s', text: '먼치킨으로 돌아가요. 이 창은 저절로 닫혀요.' }));
  if (S.appDone === 'wait') return card(
    h('div', { class: 'app-ico wait' }, icon('spin')),
    h('h2', { text: '먼치킨에 로그인하는 중이에요' }),
    h('p', { class: 'lead-s', text: S.me?.nickname ? `${S.me.nickname}님 계정으로 로그인하고 있어요.` : '잠시만 기다려 주세요.' }));
  if (S.appDone && S.session) {
    const again = h('button', { class: 'btn main block', type: 'button', text: '다시 해 보기', onclick: () => autoApprove() });
    return card(
      h('div', { class: 'app-ico bad' }, icon('close')),
      h('h2', { text: '로그인하지 못했어요' }),
      h('p', { class: 'status bad', text: S.appDone }),
      again,
      h('p', { class: 'lead-s small', text: '계속 안 되면 이 창을 닫고 먼치킨에서 [카카오로 로그인]을 다시 눌러 주세요.' }));
  }
  // 로그인 전(카카오에서 그만뒀거나 실패함): 카카오가 먼저, 아이디는 작게.
  //  처음 가입하는 카카오 계정이면(appAge) "만 14세 이상이에요" 체크 칸을 보이고, 체크해야 카카오로 다시 간다(a=1)
  const age = S.appAge ? ageBox('app-age14') : null;
  const ast = statusEl();
  if (age) age.box.addEventListener('change', () => { if (age.box.checked) say(ast, ''); });
  const kakaoGo = () => {
    if (age && !age.box.checked) { say(ast, AGE14_NEED, true); age.box.focus(); return; }
    inAppKakao(Boolean(age));
  };
  return card(
    h('div', { class: 'app-ico kakao' }, kakaoSymbol()),
    h('h2', { text: '카카오로 로그인해 주세요' }),
    S.appNote ? h('p', { class: 'status bad', text: S.appNote }) : h('p', { class: 'lead-s', text: '카카오 계정으로 로그인하면 먼치킨이 저절로 로그인돼요. 처음이면 카카오로 바로 가입돼요.' }),
    age ? [age.wrap, ast] : null,
    h('button', { class: 'kakao-btn big', type: 'button', onclick: kakaoGo }, kakaoSymbol(), h('span', { text: '카카오로 로그인' })),
    h('div', { class: 'links' }, linkBtn('아이디로 로그인', () => openSheet('login'))));
}

// 먼치킨 프로그램 카카오 로그인 승인(?app=)
function appView() {
  if (inApp()) return inAppView();
  if (S.appDone === 'ok') return h('section', { class: 'sect narrow' }, h('article', { class: 'card app-card' },
    h('div', { class: 'app-ico ok' }, icon('check')),
    h('h2', { text: '로그인했어요!' }),
    h('p', { class: 'lead-s', text: '먼치킨 프로그램으로 돌아가세요. 몇 초 안에 저절로 로그인돼요. 이 창은 닫아도 돼요.' }),
    h('button', { class: 'btn line block', type: 'button', text: '추억앨범 둘러보기', onclick: () => { S.appDone = ''; go('home'); } })));
  if (S.appDone) return h('section', { class: 'sect narrow' }, h('article', { class: 'card app-card' },
    h('div', { class: 'app-ico bad' }, icon('close')),
    h('h2', { text: '로그인하지 못했어요' }),
    h('p', { class: 'status bad', text: S.appDone }),
    h('p', { class: 'lead-s', text: '먼치킨 프로그램에서 [카카오로 로그인]을 다시 눌러 주세요.' }),
    h('button', { class: 'btn line block', type: 'button', text: '첫 화면으로', onclick: () => { S.appDone = ''; S.app = ''; go('home'); } })));
  if (!S.session) return h('section', { class: 'sect narrow' }, h('article', { class: 'card app-card' },
    h('div', { class: 'app-ico' }, icon('monitor')),
    h('h2', { text: '먼치킨 프로그램 로그인' }),
    h('p', { class: 'lead-s', text: '먼저 여기서 먼치킨 계정으로 로그인해 주세요.' }),
    h('button', { class: 'btn main block', type: 'button', text: '로그인하기', onclick: () => openSheet('login') })));
  const m = S.me || {};
  const st = statusEl();
  const yes = h('button', { class: 'btn main block big', type: 'button', text: '로그인', onclick: () => busy(yes, st, async () => {
    const who = m.id, id = S.app, approve = () => memberCall('app-approve', { id });
    // 다른 탭에서 같은 계정으로 새로 로그인해 둔 것을 이어받았으면(expireSession) 그 로그인으로 한 번 더(누를 때 보인 계정일 때만)
    try { await approve().catch((e) => { if (e.status === 401 && S.session && who && S.me?.id === who && S.app === id) return approve(); throw e; }); S.appDone = 'ok'; }
    catch (e) { if (e.status === 401) { openSheet('login'); return; } S.appDone = e.message; }
    S.app = '';
    try { history.replaceState(null, '', location.pathname); } catch { /* 그대로 */ }
    paint();
  }) });
  return h('section', { class: 'sect narrow' }, h('article', { class: 'card app-card' },
    h('div', { class: 'app-ico' }, icon('monitor')),
    h('h2', { text: '먼치킨 프로그램에서 로그인할까요?' }),
    h('p', { class: 'who' }, icon('user'), h('b', { text: m.nickname || '닉네임 없음' }), h('span', { class: 'muted', text: m.loginId ? ` · 아이디 ${m.loginId}` : m.kakao ? ' · 카카오' : '' })),
    h('p', { class: 'lead-s', text: '지금 이 PC에서 먼치킨을 켜고 [카카오로 로그인]을 눌렀다면 아래 [로그인]을 눌러 주세요.' }),
    h('p', { class: 'notice warn', text: '내가 시작한 로그인이 아니면 누르지 마세요. 누르면 그 프로그램이 내 계정으로 로그인돼요.' }),
    st, yes,
    h('div', { class: 'links' },
      linkBtn('다른 계정으로 로그인', () => { dropSession(); paint(); openSheet('login'); }),
      h('span', { class: 'sep', 'aria-hidden': 'true' }),
      linkBtn('그만두기', () => { S.app = ''; try { history.replaceState(null, '', location.pathname); } catch { /* 그대로 */ } go('home'); }))));
}

// ---------- 시작 ----------
async function start() {
  if (S.app) S.view = 'app';
  paint();
  const cfg = loadMembersConfig();
  // 카카오·먼치킨 프로그램이 넘겨 준 로그인 표
  if (RETURN.ticket) {
    try {
      const r = await memberCall('ticket', { ticket: RETURN.ticket });
      setSession(r.session, r.member);
      ls.set('mk_sso_at', String(Date.now()));   // 카카오 로그인은 서버 쿠키를 이미 심었다
    } catch (e) { toast(e.message, true); }
  } else if (S.session) await loadMe();
  await cfg;
  if (RETURN.sso === 'ok') ls.set('mk_sso_at', String(Date.now()));
  const back = ss.get('mk_after_sso'); ss.del('mk_after_sso');
  if (!S.session && !RETURN.ticket && !RETURN.loginError) await trySso();
  paint();

  // 먼치킨 안의 카카오 로그인 창: 로그인돼 있으면 바로 승인, 아니면 처음 한 번은 바로 카카오로(그 뒤엔 [카카오로 로그인] 단추)
  if (inApp()) {
    if (RETURN.loginError) { S.appNote = KAKAO_ERRORS[RETURN.loginError] || KAKAO_ERRORS.fail; S.appAge = RETURN.loginError === 'age14'; S.appDone = ''; paint(); return; }
    if (S.session) { await autoApprove(); return; }
    if (RETURN.kakao && !ss.get('mk_app_kakao:' + S.app)) { inAppKakao(); return; }
    S.appDone = ''; paint();
    return;
  }

  // 휴대폰 카드 결제에서 돌아옴(?pay=…) — 주소는 맨 처음에 이미 지웠다(RETURN.pay 에 떼어 둠)
  if (RETURN.pay) { await payReturn(RETURN.pay); return; }
  // 휴대폰 카드 등록(자동 갱신)에서 돌아옴(?sub=…) — 주소는 맨 처음에 이미 지웠다(RETURN.sub 에 떼어 둠)
  if (RETURN.sub) { await subReturn(RETURN.sub); return; }

  if (RETURN.loginError) {
    // 인생게임 연결 번호에서 [카카오로 시작하기]를 눌렀다가 돌아옴(그만둠·처음 가입 만 14세 체크 등) → 뒤 화면은 그 화면 그대로
    const backTo = ['life'].find((v) => RETURN.go === v || ss.get('mk_next') === v);
    if (backTo && !S.session) { ss.del('mk_next'); S.next = backTo; S.view = backTo; paint(); }
    // 처음 카카오로 가입하는데 만 14세 체크가 없었다 → 가입 화면(맨 위 체크 칸)에서 다시
    if (RETURN.loginError === 'age14') { if (!S.session) openSheet('signup', { kakaoAge: true }); return; }
    toast(KAKAO_ERRORS[RETURN.loginError] || KAKAO_ERRORS.fail, RETURN.loginError !== 'cancel');
    if (RETURN.loginError === 'sso-none') openSheet('login');
    return;
  }
  // 휴대폰 본인인증에서 돌아옴(?bjverify=1)
  const v = RETURN.verify;
  if (v) {
    if (v.savedId && v.id && v.savedId !== v.id) { toast('본인인증을 처음부터 다시 해 주세요.', true); return; }
    if (v.mode === 'find') { openSheet('find', v.code ? { error: v.message || '본인인증을 마치지 못했어요. 다시 해 주세요.' } : { pendingId: v.id }); return; }
    if (!S.session) { toast('로그인이 풀렸어요. 다시 로그인한 뒤 본인인증을 해 주세요.', true); openSheet('login'); return; }
    if (v.code) { openSheet('verify', { error: v.message || '본인인증을 마치지 못했어요. 다시 해 주세요.' }); return; }
    if (!v.id) { toast('본인인증 결과를 받지 못했어요. 다시 해 주세요.', true); return; }
    openSheet('verify', { pendingId: v.id });
    return;
  }
  if (S.app) {
    if (!S.session) { openSheet('login'); return; }
    if (RETURN.ticket && S.me && !S.me.nickname) { /* 프로그램 로그인 중에는 닉네임을 묻지 않는다 */ }
    go('app');
    return;
  }
  const want = RETURN.go || ss.get('mk_next') || back || '';
  if (want === 'find') { openSheet('find'); return; }
  if (want === 'beta') ss.del('mk_next');   // 옛 베타 신청 기억(2026-12-09 없앰)
  if (want === 'apply' || want === 'me' || want === 'life') {
    ss.del('mk_next');
    // 인생게임 연결 번호는 로그인 창을 먼저 띄우지 않는다(설명·3단계부터, 2026-11-28)
    if (!S.session && want === 'life') { go(want); return; }
    if (!S.session) { S.next = want; openSheet('login'); return; }
    if (RETURN.ticket && S.me && !S.me.nickname && want !== 'life') { S.next = want; openSheet('nickname', { join: true }); return; }
    go(want);
    if (want !== 'life') askVerifyOnce();   // 본인인증 전이면 가려던 화면 위에 한 번(2026-12-18)
  } else if (RETURN.ticket && S.session) {
    // 카카오로 막 로그인함 — 본인인증·닉네임이 없으면 먼저
    afterLogin('로그인했어요');
    return;
  } else askVerifyOnce();
  ssoRemember();
}
// ---------- 먼치킨.com 첫 페이지 ----------
// 첫 페이지의 설명과 단추 이름은 초기 HTML을 그대로 쓰고 가격·신청 가능 여부만 서버 답으로 갱신해요.
const PT_CARDS = [...document.querySelectorAll('#mk-pay .pt-card')].map((card) => card.cloneNode(true));
const PT_DIFFERENCE = $('#mk-pay .pt-difference');
function ptApply(k) {
  if (!SUB_PLANS.includes(k)) return;
  S.subAgree = false;
  S.draft.plan = k; saveDraft();
  // 로그인 전이면 고른 것을 기억해 두고 로그인 뒤 continueNext 가 여기로 다시 부른다(2026-11-28 흐름 점검)
  if (!S.session) { S.next = 'pt:' + k; openSheet('login'); return; }
  if (k !== 'munchkin') { go('apply'); return; }
  if (!S.me?.nickname) { openSheet('nickname', {}); return; }
  // 결제 칸으로 내려가기는 칸이 그려진 뒤에(paintHome) — 카카오에서 막 돌아와 가격을 아직 못 받았을 때도 받은 뒤 내려가요
  S.ptPick = 'munchkin'; S.ptScroll = true; paint();
}
function priceTable(src) {
  const d = S.draft;
  if (![1, 12].includes(d.months)) d.months = 1;
  const albumOk = src.albumOpen !== false;
  const year = d.months === 12, way = wayOf(d);
  const at = (k, months) => planModel(src, { plan: k, months }, { albumOk });
  const okOf = (m, k) => Boolean(m.plans.find(([kk]) => kk === k)?.[2]);
  const toggle = waySeg(d, '#mk-pay');
  const cardOf = (template) => {
    const card = template.cloneNode(true), k = card.dataset.plan;
    if (!k) return card; // 무료 칸은 기간을 바꿔도 받기 링크를 그대로 둬요.
    const m = at(k, d.months), y = at(k, 12), ok = okOf(m, k);
    card.classList.toggle('on', S.ptPick === k);
    $('.pt-price b', card).textContent = ok ? won(m.amount) : '—';
    $('.pt-price span', card).textContent = year ? ' / 1년' : ' / 월';
    const sub = $('.pt-sub', card);
    sub.textContent = !ok ? '준비 중이에요' : year ? `한 달 ${won(Math.round(m.amount / 12))}꼴` : way === 'sub' ? (subCanPay() ? '매월 자동결제' : '매월 자동결제 · 준비 중') : `1년 결제 시 ${won(y.amount)}`;
    const link = $('a.btn', card);
    const label = ok ? (way === 'sub' && !subCanPay() ? '정기결제 안내' : link.textContent) : '준비 중';
    link.replaceWith(h('button', { class: link.className, type: 'button', text: label, disabled: !ok,
      'aria-label': `${$('.plan-name', card).textContent} ${WAY_NAME[way]} ${ok && label !== '정기결제 안내' ? '신청' : label}`, onclick: () => ptApply(k) }));
    return card;
  };
  const out = [];
  if (S.payDone) out.push(payResult());
  if (S.session) {
    // 확인을 기다리는 계좌이체 신청은 이 자리에서 계좌·입금자명·[입금했어요]까지(2026-11-28 — 예전엔 "신청 화면에서 보기"로 album/ 에 넘김)
    //  카드 결제를 기다리는 신청은 결제창을 다시 여는 길이 신청 화면에 있어 예전처럼 넘긴다
    // 자동 갱신 회차 신청(o.sub)은 서버만 다뤄 뺌
    const wait = (S.info?.orders || []).filter((o) => o.state === 'pending' && !o.sub);
    const bankWait = wait.filter((o) => o.pay !== 'card'), cardWait = wait.length - bankWait.length;
    if (bankWait.length) out.push(h('div', { class: 'stack pt-wait' }, h('h3', { text: '확인을 기다리는 신청' }), bankWait.map((o) => orderCard(o, S.info))));
    if (cardWait) out.push(h('p', { class: 'notice' }, h('span', { text: `카드 결제를 기다리는 신청이 ${cardWait}개 있어요.` }), linkBtn('신청 화면에서 보기', () => go('apply'))));
  }
  const prices = src.prices || {};
  if (PT_DIFFERENCE && prices.munchkin > 0 && prices.bundle > prices.munchkin) {
    $('strong', PT_DIFFERENCE).textContent = '월 ' + won(prices.bundle - prices.munchkin);
    out.push(PT_DIFFERENCE);
  }
  out.push(h('div', { class: 'pt-top' }, h('span', { text: '이용 기간과 결제 방법' }), toggle));

  const cardOpen = src.card?.show && src.card.mode === 'live';
  const login = S.session ? '' : '로그인 후 ';
  const how = cardOpen ? '카드나 계좌이체' : '계좌이체';
  if (way === 'once') {
    out.push(h('p', { class: 'once-note' }, brLines(`한 번 결제하면 한 달 동안 쓰고 자동결제되지 않아요. 1월 10일에 결제하면 2월 9일까지예요. 지금은 ${login}${how}로 신청할 수 있어요.`)));
  } else {
    out.push(wayNote(way));
  }
  out.push(h('div', {class:'pt-grid'}, PT_CARDS.map(cardOf)));
  if (S.session && S.ptPick === 'munchkin' && S.draft.plan === 'munchkin') {
    const m = at('munchkin', d.months);
    const sub = subPicked(d, m);
    const args = { amount: m.amount, body: () => ({ plan: 'munchkin', months: d.months }), ready: () => m.amount > 0, notReady: () => Error('신청 내용을 다시 봐 주세요.'), wantAlbum: false, key: 'h' };
    out.push(h('article', { class: 'card pt-pay', id: 'pt-pay' },
      h('h3', { tabindex: '-1', text: `${PLAN_NAME.munchkin} · ${WAY_NAME[way]}${sub ? '' : ' ' + won(m.amount)}` }),   // 정기결제면 금액은 아래 한 줄(subActions)에만
      S.payNote ? h('p', { class: 'status' + (S.payNote.bad ? ' bad' : ''), role: 'status', text: S.payNote.text }) : null,
      sub ? subActions(args) : payActions(args)));
    setTimeout(refreshOrderBtn, 0);
  }
  if (S.session) out.push(renewSoonBand(S.info));
  if (way !== 'once' && !S.session) {
    out.push(h('p', { class: 'hint', text: '신청과 결제(카드·계좌이체)는 먼치킨 계정으로 로그인한 뒤에 해요.' }));
    if (src.card?.show && !cardOpen) out.push(h('p', { class: 'hint' }, brLines(CARD_CLOSED)));
  }
  return out;
}
// 머리줄: 로그인 전 [로그인] [회원가입] · 로그인하면 [내 정보](album/ 내 정보)
function homeAuth() {
  if (S.session && S.me) return h('a', { class: 'btn line sm', href: ALBUM_URL + '#go=me' }, '내 정보');
  //  머리줄에서 열면 앞서 이용권 [신청하기]로 열었다 닫은 기억(S.next)은 지워요 — 로그인만 하려던 분이 결제 칸으로 끌려가지 않게
  return [h('button', { class: 'btn line sm', type: 'button', text: '로그인', onclick: () => { S.next = null; ss.del('mk_next'); openSheet('login'); } }),
    h('button', { class: 'btn line sm join', type: 'button', text: '회원가입', onclick: () => { S.next = null; ss.del('mk_next'); openSheet('signup'); } })];
}
function paintHome() {
  $('#mk-auth')?.replaceChildren(...[homeAuth()].flat());
  // #pay로 들어왔을 때 뒤늦게 생긴 무료 앨범 띠만큼 이용권이 밀리지 않게 해요.
  const strip = $('#mk-free'), free = freeStrip();
  const keepPay = free && !strip.firstElementChild && location.hash === '#pay' && $('#pay').getBoundingClientRect().top >= 0;
  strip.replaceChildren(...(free ? [free] : []));
  if (keepPay) $('#pay').scrollIntoView({ block: 'start' });
  // 첫 화면 추억앨범 칸: 설명 글 아래(미리 보기 단추 위)에 12월 무료 단추(옛 베타 단추 자리)
  const albumCopy = $('#album .album-copy');
  if (albumCopy) {
    let slot = $('#mk-free-album');
    if (!slot) { slot = h('div', { id: 'mk-free-album' }); (albumCopy.querySelector('.album-note') || albumCopy.lastElementChild)?.after(slot); }
    slot.replaceChildren(...[freeCta()].filter(Boolean));
  }
  const box = $('#mk-pay');
  if (!box) return;
  // 서버 가격을 아직 못 받았거나 못 받았으면: 처음 HTML(위 띠·가격 글)을 그대로 두고, 로그인 전이면 album/ 로 가던 링크만
  //  이 페이지에서 여는 [회원가입] [로그인하고 신청하기] 줄로 바꾼다(깜빡임 없게 — 2026-11-23 검토)
  const src = S.session ? S.info : S.pub;
  if (!src?.prices && !S.payDone) {
    if (S.session) ensureInfo(); else ensurePub();
    // 가격표의 [신청하기](album/ 로 가는 처음 링크)를 이 페이지에서 로그인 창을 여는 단추로
    if (!S.session) box.querySelectorAll('.pt-card[data-plan] a.btn').forEach((a) => {
      const plan = a.closest('.pt-card').dataset.plan;
      a.replaceWith(h('button', { class: a.className, type: 'button', text: a.textContent, 'aria-label': a.getAttribute('aria-label'), onclick: () => ptApply(plan) }));
    });
    return;
  }
  box.replaceChildren(...priceTable(src).flat(Infinity).filter((x) => x != null && x !== false));
  breakSentences(box);
  if (S.ptScroll && $('#pt-pay')) {
    S.ptScroll = false;
    setTimeout(() => { const p = $('#pt-pay'); p?.scrollIntoView({ behavior: 'smooth', block: 'start' }); p?.querySelector('h3')?.focus({ preventScroll: true }); }, 50);
  }
}
async function startHome() {
  paint();
  const cfg = loadMembersConfig();
  // 카카오·다른 앨범에서 로그인하고 돌아옴(#bjlogin)
  if (RETURN.ticket) {
    try { const r = await memberCall('ticket', { ticket: RETURN.ticket }); setSession(r.session, r.member); ls.set('mk_sso_at', String(Date.now())); }
    catch (e) { toast(e.message, true); }
  } else if (S.session) await loadMe();
  await cfg;
  if (RETURN.sso === 'ok') ls.set('mk_sso_at', String(Date.now()));
  paint();
  // 로그인한 뒤 서버 쿠키를 맡기고 돌아왔으면 이용권 칸으로
  if (ss.get('mk_after_sso') === 'pay') { ss.del('mk_after_sso'); setTimeout(() => $('#pay')?.scrollIntoView({ block: 'start' }), 300); }
  if (RETURN.loginError) {
    if (RETURN.loginError === 'age14') { if (!S.session) openSheet('signup', { kakaoAge: true }); return; }
    toast(KAKAO_ERRORS[RETURN.loginError] || KAKAO_ERRORS.fail, RETURN.loginError !== 'cancel');
    return;
  }
  if (RETURN.ticket && S.session) afterLogin('로그인했어요');
  else askVerifyOnce();   // 이미 로그인해 있는데 본인인증 전이면 이 브라우저에서 한 번(2026-12-18)
}
if (HOME) startHome(); else start();
