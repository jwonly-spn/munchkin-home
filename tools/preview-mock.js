// 가짜 서버(미리 보기만): supabase 함수 부르기를 가로채 지어낸 답을 준다. ?mock=new(앨범 없음) · owner(앨범 있음) · pending(신청 기다림 — 입금 화면·현금영수증 칸) · open(new 와 같음 — 예전 이름)
//  2026-11-23 모두에게 결제창: 서버 기본이 열림(albumOpen true · 먼치킨 신청 지금부터) · 카드 단추는 모두(show) · 결제창은 canPay 인 심사 계정·운영자만(테스트 채널)
//  tester(심사 계정 — canPay·테스트 모드) · tester-wait(심사 계정 + 결제 안 끝난 카드 신청 하나) · beta(운영자가 albumOpen:false 로 끔) · cardoff(card.on off)
//  legacy(바뀌기 전 서버 답 — card 없음·albumOpen 없음·먼치킨 12/1) · 로그인 전 prices 는 sessionStorage mock_pub=0 이면 예전 서버처럼 401
//  가짜 결제창(window.__mkMockPortOne): sessionStorage mock_pay 가 ok·late(반영 늦음)·cancel·fail·mobile-ok·mobile-cancel 이면 그대로 하고, 없으면 화면에 가짜 창을 띄워 고르게 한다.
//  실제 포트원·KG 에는 아무것도 보내지 않는다(이 파일은 올리는 파일이 아님 — tools/preview.mjs 가 /album/mock.js 로만 준다).
//  인생게임 연결 번호(2026-11-28, album/#go=life): life-none(캐릭터 없음 — 동의 뒤 번호) · life-char(캐릭터 있음 — 지어낸 "먼치")
//   · life-used(life-char 와 같은데 [번호 지우기]를 누르면 지울 번호가 없었다고 답함 — 남이 먼저 썼거나 시간이 지남, cancel removed:false)
//   서버 life 웹 길(/functions/v1/life/me)과 같은 모양으로 답한다: me → {char} · code {agree?} → {code, until} · erase · cancel · rekey · 세션이 없으면 401.
//   로그인된 모습을 보려면 페이지보다 먼저 localStorage mk_session 에 가짜 표('T' 43자)를 넣는다(사진 도구 preload).
//  합침 고침 라운드 1(2026-12-07): jan30(1/1 전 산 1개월 = 1/31 0시 끝 → "2027. 1. 30.까지" + 운영자 선물 한 줄) · temp("입금했어요" 한 먼치킨 신청 + info.tempUntil 40시간 뒤)
//   · admin(운영자 계정 info.admin — 내 정보 "운영자 · 무료")
//  2026-11-24 자동 갱신(정기결제 Task 9 — 서버 bakje-billing v7 답 모양 그대로): info.card.sub {show, canPay, channelKey, agreeVer} · info.subs(subOut)
//   · 동작 sub-quote · sub-start · sub-key · sub-card · sub-cancel
//   · 종류 sub(심사 계정 · 자동 갱신 꺼짐 · 먼치킨 기간 있음) · sub-on(켜짐) · sub-soon(7일 안에 결제) · sub-failing(실패 중 · 남은 2번)
//     · sub-stopped(멈춤 — &why=card|customer|price|album|key|account, 없으면 card) · sub-off(subOn off — 보통 계정, 단추 없음)
//   · 가짜 카드 등록 창(__mkMockPortOne.requestIssueBillingKey): sessionStorage mock_sub 가 ok·fail·cancel·mobile-ok·mobile-cancel 이면 그대로, 없으면 화면에 가짜 창
//     (휴대폰은 redirectUrl 에 billingKey 또는 code·message 를 붙여 넘어감) · mock_charge=fail 이면 sub-key 의 첫 결제가 안 됨 · mock_busy=1 이면 sub-cancel 이 409(결제 중)
//   · 시험용: 이 페이지가 부른 bakje-billing 동작 이름은 window.__mkCalls 에(메모리에만)
//  2026-12-11 결제 방법 세 갈래(KG 카드 심사 — [1개월 이용권 · 1회 결제] [1개월 정기결제 · 매월 자동결제] [1년 이용권 · 1회 결제]):
//   &login=1 = 로그인된 채로 시작(가짜 표 'T' 43자를 localStorage mk_session 에 — album.js 가 이 파일을 먼저 불러서 바로 씀)
//   · &way=once|sub|year = 고른 결제 방법(sessionStorage mk_draft 에 — 첫 페이지 가격표도 그대로. 추억앨범 신청 화면은 주소 #go=apply&plan=…&months=1&way=sub 로도)
//   정기결제 칸 보기: sub(심사 계정 — 열림 · 동의 체크 전엔 단추 꺼짐, 체크하면 켜짐) · new·owner(보통 계정 — "정기결제는 KG이니시스 카드 심사가 끝나면 열려요.")
//   · amb(엠베서더 — 첫 페이지 가격표 [먼치킨 PLUS 먼치킨 봇 신청하기]) · sub-on(이미 정기결제 중 — "내 정보에서 끌 수 있어요")
const SB = 'https://aksegkhhugqvvaidgvro.supabase.co';
const q = new URLSearchParams(location.search);
if (q.get('login')) localStorage.setItem('mk_session', 'T'.repeat(43));
if (['once', 'sub', 'year'].includes(q.get('way'))) {
  let d = {};
  try { d = JSON.parse(sessionStorage.getItem('mk_draft') || '{}') || {}; } catch { /* 새로 */ }
  sessionStorage.setItem('mk_draft', JSON.stringify({ ...d, months: q.get('way') === 'year' ? 12 : 1, sub: q.get('way') === 'sub' }));
}
if (q.get('mock') && q.get('mock') !== '1') sessionStorage.setItem('mock_kind', q.get('mock'));
if (q.get('why')) sessionStorage.setItem('mock_why', q.get('why'));
const kind = sessionStorage.getItem('mock_kind') || 'new';
const subKind = kind.startsWith('sub') && kind !== 'sub-off';
const tester = kind === 'tester' || kind === 'tester-wait' || subKind;
// 먼치킨 엠베서더(2026-11-28): ?mock=amb(앨범 없음 — 내 정보에서 만들기) · amb-owner(앨범 있음)
const amb = kind === 'amb' || kind === 'amb-owner';
const FAR = Date.parse('2100-12-31T23:59:59+09:00');
const now = Date.now(), DAY = 86400000;
// 서버와 같은 날짜 셈(한국 시각): 다음 결제 = 끝나기 3일 전 그날 오전 10시 · 실패 뒤 = 다음 날 오전 10시
const KST = 9 * 3600000;
const kstDay = (ms) => Math.floor((ms + KST) / DAY) * DAY - KST;
const nextAtOf = (end) => kstDay(end - 3 * DAY) + 10 * 3600000;
const retryAtOf = (t) => kstDay(t) + DAY + 10 * 3600000;
const rid = () => Math.random().toString(36).slice(2, 13).padEnd(11, 'z');
const SUB_ENTS = { 'sub-soon': now + 6 * DAY, 'sub-failing': now + 2 * DAY, 'sub-stopped': now + DAY };
const firstSub = () => {
  if (!subKind || kind === 'sub') return [];
  const base = { id: 'sabcdefghijk', plan: 'munchkin', months: 1, amount: 3000, album: null, testOnly: true, created: now - 10 * DAY, canceled: null, noticeAt: null, cardLabel: '달빛카드 ****5678', issueId: 'mk-iaaaaaaaaaaa', cycle: 1 };
  const end = SUB_ENTS[kind] || now + 12 * DAY;
  if (kind === 'sub-failing') return [{ ...base, state: 'failing', nextAt: retryAtOf(now), tries: 1, lastError: 'card' }];
  if (kind === 'sub-stopped') return [{ ...base, state: 'stopped', nextAt: null, tries: 3, lastError: sessionStorage.getItem('mock_why') || 'card' }];
  return [{ ...base, state: 'active', nextAt: nextAtOf(end), tries: 0, lastError: '' }];
};
const TOKEN = 'T'.repeat(43);
const PLAN = { munchkin: '먼치킨', album: '추억앨범', bundle: '먼치킨 + 추억앨범' };
// 본인인증(2026-12-18): 밤톨은 본인인증한 회원. &verify=need = 인증 없이 가입했던 회원(다음 로그인 때 한 번 — 사진용)
if (new URLSearchParams(location.search).get('verify')) sessionStorage.setItem('mock_verify', new URLSearchParams(location.search).get('verify'));
const needVerify = sessionStorage.getItem('mock_verify') === 'need';
const st = JSON.parse(sessionStorage.getItem('mock_st') || 'null') || {
  me: { id: 'mabcdefghijk', nickname: '밤톨', verified: needVerify ? null : now, loginId: 'bamtol_dj', kakao: false, role: 'dj' },
  orders: kind === 'jan30' ? [{ id: 'ogiftaaaaaaa', plan: 'munchkin', months: 1, amount: 0, payer: '', album: null, state: 'paid', created: now - 2 * DAY, sent: null, done: now - 2 * DAY, nick: '밤톨', until_to: null, newAlbum: null, pay: 'gift', payAt: null }]
    : kind === 'temp' ? [{ id: 'otempaaaaaaa', plan: 'munchkin', months: 1, amount: 3000, payer: '밤톨4821', album: null, state: 'pending', created: now - 10 * 3600000, sent: now - 8 * 3600000, done: null, nick: '밤톨', until_to: null, newAlbum: null, pay: 'bank', payAt: null }]
    : kind === 'pending' ? [{ id: 'oaaaaaaaaaaa', plan: 'album', months: 3, amount: 9000, payer: '밤톨4821', album: null, state: 'pending', created: now - 3600000, sent: null, done: null, nick: '밤톨', until_to: null, newAlbum: { label: '밤톨', name: '밤톨 추억앨범', host: 'xn--qh3bm70b.xn--s22bu18a0ub.com' }, pay: 'bank', payAt: null },
    { id: 'obbbbbbbbbbb', plan: 'munchkin', months: 1, amount: 3000, payer: '밤톨1111', album: null, state: 'paid', created: now - 40 * DAY, sent: now - 40 * DAY, done: now - 40 * DAY, nick: '밤톨', until_to: null, newAlbum: null, pay: 'bank', payAt: null }]
    : kind === 'tester-wait' ? [{ id: 'occccccccccc', plan: 'bundle', months: 1, amount: 5000, payer: '밤톨2468', album: null, state: 'pending', created: now - 600000, sent: null, done: null, nick: '밤톨', until_to: null, newAlbum: null, pay: 'card', payAt: null },
      { id: 'oddddddddddd', plan: 'munchkin', months: 1, amount: 3000, payer: '밤톨1357', album: null, state: 'test', created: now - 2 * DAY, sent: null, done: now - 2 * DAY, nick: '밤톨', until_to: null, newAlbum: null, pay: 'card', payAt: now - 2 * DAY }]
      : [],
  albums: kind === 'owner' || kind === 'amb-owner' ? [{ id: 'aqwertyuio', name: '밤톨 추억앨범', host: 'xn--qh3bm70b.xn--s22bu18a0ub.com', site: 'https://xn--qh3bm70b.xn--s22bu18a0ub.com/', paidUntil: now + 23 * DAY, state: 'active' }] : [],
  paid: {}   // 가짜 결제창에서 결제한 paymentId → 'ok' | 'fail'
};
// 인생게임 캐릭터(View 모양 — 지어낸 이름·숫자). life-char 만 처음부터 있다.
const LIFE_CHAR = { name: '먼치', rank: 5, rankName: '대리', money: 1284500, works: 412, rankWorks: 37, titles: ['🚲 자전거 출근러', '🍀 대박 인생'], top: false, promo: null };
if (!('life' in st)) st.life = kind === 'life-char' || kind === 'life-used' ? LIFE_CHAR : null;
st.ents ||= kind === 'jan30' ? { munchkin: Date.parse('2027-01-31T00:00:00+09:00') } : kind === 'temp' || kind === 'admin' ? {} : { munchkin: SUB_ENTS[kind] || now + 12 * DAY };   // 이용 기간(제품마다 끝나는 때)
st.subs ||= firstSub();   // 자동 갱신(서버 bj_subs — 화면에 주는 칸만)
st.keys ||= {};           // 가짜 등록 창이 준 빌링키 → {issueId, label}(이 미리 보기 sessionStorage 에만 — 가짜 값)
window.__mkCalls = [];
const save = () => sessionStorage.setItem('mock_st', JSON.stringify(st));
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
// 서버 info.card(변경-1123 Ruling 4): {show, canPay, mode, storeId, channelKey} — show 가 거짓이면 키는 빈 글
const legacy = kind === 'legacy';
const card = legacy ? undefined : kind === 'cardoff' ? { show: false, canPay: false, mode: 'test', storeId: '', channelKey: '' }
  : { show: true, canPay: tester, mode: 'test', storeId: 'store-mock', channelKey: 'channel-key-mock' };
// 자동 갱신 단추(서버 subFor): sub-off·그 밖의 종류는 subOn off 처럼 show 거짓
const subCard = subKind ? { show: true, canPay: true, channelKey: 'channel-key-bill-mock', agreeVer: 'sub-3', months: [1] } : { show: false, canPay: false, channelKey: '', agreeVer: 'sub-3', months: [1] };
const PRICE = { munchkin: 3000, album: 3000, bundle: 5000 }, YEAR = { munchkin: 30000, album: 30000, bundle: 50000 };
const PRODUCTS = { munchkin: ['munchkin'], album: ['album'], bundle: ['munchkin', 'album'] };
const SUB_ON = '정기결제가 이미 켜져 있어요. 내 정보 › 이용권에서 바꿀 수 있어요.';
const SUB_CHECKING = '앞에서 시작한 정기결제의 결제를 확인하고 있어요. 잠시 뒤 다시 해 주세요.';
const SUB_NO_PERIOD = '지금 쓰는 이용권이 없어요. 결제하면서 켜 주세요.';
const SUB_KEY_BAD = '카드 등록을 확인하지 못했어요. 다시 등록해 주세요.';
const SUB_ENDED = '이미 끝난 정기결제예요. 새로 켜 주세요.';
const SUB_FIRST_FAIL = '카드 결제가 되지 않았어요. 다른 카드로 다시 켜 주세요.';
const SUB_NOT_FOUND = '정기결제를 찾을 수 없어요.';
const SUB_BUSY = '지금 자동 결제 중이에요. 1분 뒤 다시 해 주세요.';
// 서버 subOut 과 같은 칸(비밀 칸 없음)
const subOut = (s) => ({ id: s.id, plan: s.plan, months: s.months, amount: s.amount, charge: Math.min(s.amount, s.months === 12 ? YEAR[s.plan] : PRICE[s.plan] * s.months), state: s.state,
  nextAt: s.nextAt ?? null, noticeAt: s.noticeAt ?? null, cardLabel: s.cardLabel || '', tries: s.tries || 0, triesLeft: 3 - (s.tries || 0), cycle: s.cycle || 0, album: s.album ?? null,
  testOnly: s.testOnly === true, created: s.created, canceled: s.canceled ?? null, lastError: s.lastError || '' });
const entsNow = () => ({ ...st.ents, ...(st.albums[0] ? { album: st.albums[0].paidUntil } : {}) });
// 서버 subPick 과 같은 셈: pay = 결제 뒤 가장 먼저 끝나는 날의 3일 전 10시 · key = 지금 끝나는 날의 3일 전 10시(지났으면 지금)
function subPick(b) {
  if (!PRODUCTS[b.plan]) return { error: '정기결제할 이용권을 골라 주세요.' };
  if (![1, 12].includes(Number(b.months))) return { error: '기간을 골라 주세요.' };
  if (Number(b.months) !== 1) return { error: '정기결제는 1개월 이용권에서만 할 수 있어요. 1년 이용권은 한 번만 결제해요.' };   // 2026-12-09 KG 검수 — 서버 SUB_MONTHS [1]
  if (b.start !== 'pay' && b.start !== 'key') return { error: '요청 모양이 올바르지 않아요.' };
  const months = Number(b.months), ents = entsNow(), products = PRODUCTS[b.plan];
  const amount = months === 12 ? YEAR[b.plan] : PRICE[b.plan] * months, t = Date.now();
  const withAlbum = products.includes('album');
  if (b.start === 'pay') {
    const from = Math.min(...products.map((p) => Math.max(t, ents[p] || 0, PAID_FROM))), end = calMonth(from, months), nextAt = nextAtOf(end);
    return { plan: b.plan, months, amount, start: 'pay', from, end, nextAt, soon: nextAt <= t, none: false, album: withAlbum ? st.albums[0]?.id || null : null };
  }
  const end = Math.min(...products.map((p) => ents[p] || 0)), nextAt = Math.max(t, nextAtOf(end));
  return { plan: b.plan, months, amount, start: 'key', end, nextAt, soon: nextAt <= t, none: end <= t || (withAlbum && !st.albums.length), album: withAlbum ? st.albums[0]?.id || null : null };
}
// 카드 등록 창 값(서버 subIssue 와 같은 모양 — customerId 는 화면이 customer 안에 넣는다)
const issueOf = (s, amount) => ({ storeId: 'store-mock', channelKey: subCard.channelKey, billingKeyMethod: 'CARD', issueId: s.issueId, issueName: `${PLAN[s.plan]} 이용권 ${s.months === 12 ? '1년' : s.months + '개월'} 정기결제`,
  displayAmount: amount, currency: 'KRW', redirectUrl: location.origin + '/album/?sub=' + s.id, offerPeriod: { interval: s.months === 12 ? '1y' : '1m' }, customerId: st.me.id });
const PAID_FROM = Date.parse('2027-01-01T00:00:00+09:00');
  const calMonth = (ms, n) => { const d = new Date(ms + 9 * 3600000); d.setUTCMonth(d.getUTCMonth() + n); return d.getTime() - 9 * 3600000; };   // 한 달 = 달력(12/30)
// 12월 무료 추억앨범(2026-12-09 서버 v22 freeAlbum): 1/1 전이면 누구나 amb-album 으로 돈 없이 하나 · ?mock=nofree 는 1/1 뒤처럼(무료 칸 없음)
// ?mock=gift 는 1/1 뒤 + PRO 를 선물받고 앨범이 없는 분(2026-12-29 서버 giftAlbum)
const gifted = kind === 'gift';
const freeAlbum = !legacy && !gifted && kind !== 'nofree' && kind !== 'beta' && Date.now() < PAID_FROM;
const pub = () => ({ ok: true, open: true, prices: { munchkin: 3000, album: 3000, bundle: 5000 }, year: { munchkin: 30000, album: 30000, bundle: 50000 }, months: [1, 3, 6, 12], albumOpen: kind !== 'beta', freeAlbum, munchkinPaidFrom: PAID_FROM, now: Date.now(),
  card: { show: kind !== 'cardoff', canPay: false, mode: 'test', storeId: '', channelKey: '' } });
const amountOf = (b) => (b.months === 12 ? (b.plan === 'bundle' ? 50000 : 30000) : b.plan === 'bundle' ? 5000 * (b.months || 1) : 3000 * (b.months || 1));
const periodOf = (o) => (o.months === 12 ? '1년' : o.months + '개월');
const newOrder = (b, pay) => ({ id: 'o' + Math.random().toString(36).slice(2, 13).padEnd(11, 'z'), plan: b.plan, months: b.months || 0, amount: amountOf(b), payer: '밤톨' + (1000 + Math.floor(Math.random() * 9000)), album: b.album || null, state: 'pending', created: Date.now(), sent: null, done: null, nick: st.me.nickname, until_to: null,
  // 심사 보기 신청은 새 앨범 주소를 잡아 두지 않는다(설계안 3장 — want_host 비움 → newAlbum 없음)
  newAlbum: b.newAlbum && !(pay === 'card' && tester) ? { label: b.newAlbum.label, name: b.newAlbum.name || st.me.nickname + ' 추억앨범', host: new URL('https://' + b.newAlbum.label + '.먼치킨.com').hostname } : null,
  pay, payAt: null });
const real = window.fetch.bind(window);
window.fetch = async (url, init = {}) => {
  const u = String(url);
  if (!u.startsWith(SB)) return real(url, init);
  await new Promise((r) => setTimeout(r, 250));
  const path = new URL(u).pathname;
  const b = init.body ? JSON.parse(init.body) : {};
  const sess = Boolean(init.headers?.['x-bj-session']);
  if (path.endsWith('/members-config')) return reply({ ok: true, members: { password: true, kakao: true, verify: { storeId: 'store-test', channelKey: 'channel-test' } } });
  if (path.endsWith('/sso-check')) return reply({ ok: true, none: true });
  if (path.endsWith('/bakje/member')) {
    switch (b.action) {
      case 'login': case 'ticket': return reply({ ok: true, session: TOKEN, member: st.me });
      // 새로 가입 = 본인인증 전(가입 바로 뒤 본인인증 창 사진용)
      case 'signup': st.me = { ...st.me, loginId: b.loginId || st.me.loginId, nickname: '', verified: null }; save(); return reply({ ok: true, session: TOKEN, member: st.me });
      case 'me': return reply({ ok: true, member: st.me, banned: false, owns: st.albums.map((a) => a.id) });
      case 'nickname': st.me.nickname = b.nickname; save(); return reply({ ok: true, member: st.me });
      case 'logout': return reply({ ok: true });
      case 'app-approve': return b.id === 'app-' + 'x'.repeat(20) ? reply({ ok: false, error: '로그인 시간이 지났어요. 먼치킨 프로그램에서 다시 해 주세요.' }, 410) : reply({ ok: true });
      case 'verify-start': case 'find-start': return reply({ ok: true, id: 'bjv-' + 'a'.repeat(20) });
      // 본인인증 마무리: 가짜 창에서 "인증하기"를 골랐으면 인증한 회원으로
      case 'verify-done': st.me.verified = Date.now(); save(); return reply({ ok: true, member: st.me });
      case 'find-done': return reply({ ok: true, account: { loginId: st.me.loginId, kakao: false }, reset: 'R'.repeat(43) });
      case 'sso-ticket': return reply({ ok: false, error: '미리 보기' }, 400);
      case 'password': return reply({ ok: true });
    }
    return reply({ ok: false, error: '미리 보기에서 안 되는 요청' }, 400);
  }
  if (path.endsWith('/bakje-billing')) {
    window.__mkCalls.push(b.action);
    if (amb && sess && b.action === 'info') return reply({ ok: true, open: true, albumOpen: true, freeAlbum, munchkinFrom: Date.parse('2026-11-23T00:00:00+09:00'), munchkinPaidFrom: PAID_FROM, now: Date.now(),
      bank: { bank: '토스뱅크', number: '1000-0000-0000', holder: '뉴비랩' }, prices: { munchkin: 3000, album: 3000, bundle: 5000 }, year: { munchkin: 30000, album: 30000, bundle: 50000 }, months: [1, 12],
      addons: {}, ents: { munchkin: FAR, album: FAR }, owns: st.albums.map((a) => a.id), albums: st.albums, orders: st.orders, admin: false, ambassador: true,
      // 엠베서더는 자동 갱신을 켜는 단추가 없다(서버 info 와 같은 모양 — 2026-12-07 main 합침)
      card: card && { ...card, sub: { show: false, canPay: false, channelKey: '', agreeVer: 'sub-3', months: [1] } }, subs: st.subs.map(subOut) });
    if (b.action === 'amb-album') {
      if (!amb && !freeAlbum && !gifted) return reply({ ok: false, error: '추억앨범 무료 만들기는 12월 31일까지였어요. 이용권을 신청하면 앨범을 만들 수 있어요.' }, 403);
      if (st.albums.length) return reply({ ok: false, error: '이미 추억앨범이 있어요. 내 정보에서 볼 수 있어요.' }, 400);
      const label = String(b.label || '').normalize('NFC').trim().toLowerCase();
      if (label === '하늘') return reply({ ok: false, error: '이미 쓰이고 있는 주소예요. 다른 이름을 골라 주세요.' }, 409);
      const host = new URL('https://' + label + '.먼치킨.com').hostname;
      const a = { id: 'a' + Math.random().toString(36).slice(2, 11).padEnd(9, 'z'), name: b.name || st.me.nickname + ' 추억앨범', host, site: 'https://' + host + '/', paidUntil: gifted ? PAID_FROM + 30 * DAY : PAID_FROM - 1, state: 'active' };
      st.albums.push(a); save();
      return reply({ ok: true, album: a });
    }
    switch (b.action) {
      case 'info': return !sess ? reply({ ok: false, error: '다시 로그인해 주세요.' }, 401) : legacy ? reply({ ok: true, open: true, albumOpen: false, munchkinFrom: Date.parse('2026-12-01T00:00:00+09:00'), munchkinPaidFrom: PAID_FROM, bank: { bank: '토스뱅크', number: '1000-0000-0000', holder: '뉴비랩' }, prices: { munchkin: 3000, album: 3000, bundle: 5000 }, year: { munchkin: 30000, album: 30000, bundle: 50000 }, months: [1, 3, 6, 12], addons: {}, ents: { munchkin: now + 12 * DAY }, owns: [], albums: st.albums, orders: st.orders, admin: false })
        : reply({ ok: true, open: true, giftAlbum: gifted && !st.albums.length, albumOpen: kind !== 'beta', freeAlbum, munchkinFrom: Date.parse('2026-11-23T00:00:00+09:00'), munchkinPaidFrom: PAID_FROM, now: Date.now(), bank: { bank: '토스뱅크', number: '1000-0000-0000', holder: '뉴비랩' }, prices: { munchkin: 3000, album: 3000, bundle: 5000 }, year: { munchkin: 30000, album: 30000, bundle: 50000 }, months: [1, 3, 6, 12], addons: {}, ents: entsNow(), owns: st.albums.map((a) => a.id), albums: st.albums, orders: st.orders, admin: kind === 'admin', ...(kind === 'temp' ? { tempUntil: now + 40 * 3600000 } : {}), card: card && { ...card, sub: subCard }, subs: st.subs.map(subOut) });
      // 로그인 전 방문자(머리말 x-bj-session 없음): 이용권·가격·위 띠 시각만
      case 'prices': return sessionStorage.getItem('mock_pub') === '0' ? reply({ ok: false, error: '다시 로그인해 주세요.' }, 401) : reply(pub());
      case 'album-name': {
        const label = String(b.label || '').normalize('NFC').trim().toLowerCase();
        if (label === 'test') return reply({ ok: true, label, host: '', free: false, reason: '쓸 수 없는 주소 이름이에요. 다른 이름을 골라 주세요.' });
        if (label === '하늘') return reply({ ok: true, label, host: 'xn--x', free: false, reason: '이미 쓰이고 있는 주소예요. 다른 이름을 골라 주세요.' });
        return reply({ ok: true, label, host: new URL('https://' + label + '.먼치킨.com').hostname, free: true });
      }
      case 'order': {
        const o = newOrder(b, 'bank');
        st.orders.unshift(o); save();
        return reply({ ok: true, order: o, bank: {} });
      }
      // 약속 2: order 와 같은 칸 → 같은 내용의 결제 안 끝난 카드 신청이 있으면 그것을 다시
      case 'card-start': {
        if (!card?.canPay) return reply({ ok: false, error: '카드 결제는 아직 준비하고 있어요.' }, 403);
        let o = st.orders.find((x) => x.pay === 'card' && x.state === 'pending' && !x.sub && x.plan === b.plan && x.months === (b.months || 0) && (x.album || null) === (b.album || null));
        if (!o) { o = newOrder(b, 'card'); st.orders.unshift(o); save(); }
        return reply({ ok: true, order: o, pay: { storeId: card.storeId, channelKey: card.channelKey, paymentId: 'mk-' + o.id, orderName: `${PLAN[o.plan] || o.plan} 이용권 ${periodOf(o)}`, totalAmount: o.amount, currency: 'KRW', payMethod: 'CARD', redirectUrl: location.origin + '/album/?pay=' + o.id } });
      }
      // 약속 3: 테스트 채널이라 결제했으면 state test(이용권 없음)
      case 'card-done': {
        const o = st.orders.find((x) => x.id === b.id);
        if (!o) return reply({ ok: false, error: '신청을 찾을 수 없어요.' }, 404);
        const p = st.paid['mk-' + o.id];
        // late: 결제는 했는데 포트원 반영이 늦음 — 처음 물으면 pending, 다시 물으면 끝남
        if (p === 'late') { st.paid['mk-' + o.id] = 'ok'; save(); return reply({ ok: true, state: 'pending', order: o }); }
        if (p === 'ok' && o.state === 'pending') { o.state = 'test'; o.payAt = Date.now(); o.done = Date.now(); save(); }
        if (o.state === 'test') return reply({ ok: true, state: 'test', order: o });
        if (p === 'fail') return reply({ ok: true, state: 'failed', order: o, message: '카드사에서 결제를 거절했어요. 다른 카드로 다시 해 주세요.' });
        return reply({ ok: true, state: 'pending', order: o });
      }
      // 현금영수증(선택, 2026-11-25): 서버 bakje-billing v7 과 같은 검사 — 틀리면 400 · 번호는 회원 답에 넣지 않는다
      case 'sent': {
        const r = b.receipt, number = r && typeof r.number === 'string' ? r.number.replace(/[\s-]+/g, '') : '';
        if (r != null && (typeof r !== 'object' || Array.isArray(r))) return reply({ ok: false, error: '현금영수증 번호를 다시 확인해 주세요.' }, 400);
        if (number) {
          if (r.kind !== 'personal' && r.kind !== 'business') return reply({ ok: false, error: '현금영수증 종류를 골라 주세요.' }, 400);
          const good = r.kind === 'personal' ? /^01[0-9]{8,9}$/.test(number) || /^[0-9]{13,19}$/.test(number) : /^[0-9]{10}$/.test(number);
          if (!good) return reply({ ok: false, error: '현금영수증 번호를 다시 확인해 주세요.' }, 400);
        }
        const o = st.orders.find((x) => x.id === b.id); if (o) o.sent = Date.now(); save(); return reply({ ok: true, order: o });
      }
      case 'cancel': { const o = st.orders.find((x) => x.id === b.id && !x.sub); if (o) { o.state = 'canceled'; o.done = Date.now(); } save(); return reply({ ok: true, order: o }); }
      // ── 자동 갱신(서버 v7 과제 3·5 의 답 모양) ──
      case 'sub-quote': {
        const r = subPick(b);
        if (r.error) return reply({ ok: false, error: r.error }, 400);
        if (r.none) return reply({ ok: false, error: SUB_NO_PERIOD }, 400);
        return reply({ ok: true, amount: r.amount, nextAt: r.nextAt, end: r.end, soon: r.soon });
      }
      case 'sub-start': {
        if (amb) return reply({ ok: false, error: '엠베서더는 이용권이 무료라 정기결제가 필요 없어요.' }, 400);   // 서버와 같음(2026-12-07 main 합침)
        if (!subCard.canPay) return reply({ ok: false, error: '카드 결제는 KG이니시스 심사가 끝나면 열려요. 지금은 계좌이체로 결제할 수 있어요.' }, 403);
        if (b.agree !== true) return reply({ ok: false, error: '정기결제 안내를 읽고 동의해 주세요.' }, 400);
        if (typeof b.agreeVer !== 'string' || !b.agreeVer) return reply({ ok: false, error: '화면을 새로 고친 뒤 다시 해 주세요.' }, 409);
        if (b.agreeVer !== 'sub-3') return reply({ ok: false, error: '안내 글이 바뀌었어요. 다시 읽고 켜 주세요.' }, 409);
        const r = subPick(b);
        if (r.error) return reply({ ok: false, error: r.error }, 400);
        if (st.subs.some((x) => x.state === 'active' || x.state === 'failing')) return reply({ ok: false, error: SUB_ON }, 409);
        if (r.none) return reply({ ok: false, error: SUB_NO_PERIOD }, 400);
        // 앞서 켜다 만 ready: 카드 등록 전이면 정리(첫 신청도) · 카드를 받았으면 409
        for (const old of st.subs.filter((x) => x.state === 'ready')) {
          if (old.cardLabel) return reply({ ok: false, error: SUB_CHECKING }, 409);
          old.state = 'canceled'; old.canceled = Date.now(); old.nextAt = null;
          for (const o of st.orders) if (o.sub === old.id && o.state === 'pending') { o.state = 'canceled'; o.done = Date.now(); }
        }
        const s = { id: 's' + rid(), plan: r.plan, months: r.months, amount: r.amount, album: r.album, state: 'ready', nextAt: null, noticeAt: null, cardLabel: '', tries: 0, cycle: 0, testOnly: true,
          created: Date.now(), canceled: null, lastError: '', issueId: 'mk-i' + rid(), payNext: r.start === 'pay' ? r.nextAt : null };
        st.subs.unshift(s);
        let order = null;
        if (r.start === 'pay') { order = { ...newOrder(b, 'card'), sub: s.id, subCycle: 1 }; st.orders.unshift(order); }
        save();
        return reply({ ok: true, sub: subOut(s), order, issue: issueOf(s, r.amount) });
      }
      case 'sub-key': {
        const s = st.subs.find((x) => x.id === b.id);
        if (!s) return reply({ ok: false, error: SUB_NOT_FOUND }, 404);
        const k = st.keys[String(b.billingKey || '')];
        if (!k || k.issueId !== s.issueId) return reply({ ok: false, error: SUB_KEY_BAD }, 400);
        if (s.state === 'canceled' || s.state === 'stopped') return reply({ ok: false, error: SUB_ENDED }, 409);
        const t = Date.now();
        st.lastSubKey = Object.keys(b).sort();   // 시험용: 화면이 보낸 칸 이름만(값은 남기지 않음)
        s.cardLabel = k.label;
        if (s.state === 'active' || s.state === 'failing') {   // 카드 바꾸기 — 실패 중이었으면 그 자리에서 한 번(테스트 결제)
          if (s.state === 'active') { save(); return reply({ ok: true, state: 'active', sub: subOut(s) }); }
          const o = { ...newOrder({ plan: s.plan, months: s.months }, 'card'), sub: s.id, subCycle: s.cycle + 1, state: 'test', payAt: t, done: t, amount: subOut(s).charge };
          st.orders.unshift(o);
          Object.assign(s, { state: 'active', tries: 0, lastError: '', cycle: s.cycle + 1, nextAt: nextAtOf(Math.max(t, st.ents.munchkin || 0) + s.months * 30 * DAY) });
          save(); return reply({ ok: true, state: 'test', sub: subOut(s), order: o });
        }
        const first = st.orders.find((o) => o.sub === s.id && o.subCycle === 1);
        if (!first) {   // 자동 갱신만 켜기(결제 없음)
          const end = Math.min(...PRODUCTS[s.plan].map((p) => entsNow()[p] || 0));
          Object.assign(s, { state: 'active', nextAt: Math.max(t, nextAtOf(end)) });
          save(); return reply({ ok: true, state: 'active', sub: subOut(s) });
        }
        if (sessionStorage.getItem('mock_charge') === 'fail') {
          Object.assign(s, { state: 'canceled', canceled: t, nextAt: null, lastError: 'card' });
          Object.assign(first, { state: 'canceled', done: t });
          save(); return reply({ ok: true, state: 'failed', sub: subOut(s), order: first, message: SUB_FIRST_FAIL });
        }
        // 테스트 모드(심사 계정)라 첫 회차는 테스트 결제(이용권 없음 — 서버 test_only)
        Object.assign(first, { state: 'test', payAt: t, done: t });
        Object.assign(s, { state: 'active', cycle: 1, nextAt: s.payNext });
        save(); return reply({ ok: true, state: 'test', sub: subOut(s), order: first });
      }
      case 'sub-card': {
        const s = st.subs.find((x) => x.id === b.id);
        if (!s) return reply({ ok: false, error: SUB_NOT_FOUND }, 404);
        if (amb) return reply({ ok: false, error: '엠베서더는 이용권이 무료라 정기결제가 필요 없어요.' }, 400);   // 서버와 같음(2026-12-07 main 합침)
        if (s.state === 'ready') return reply({ ok: false, error: SUB_CHECKING }, 409);
        if (s.state !== 'active' && s.state !== 'failing') return reply({ ok: false, error: SUB_ENDED }, 409);
        s.issueId = 'mk-i' + rid(); save();
        return reply({ ok: true, sub: subOut(s), issue: issueOf(s, subOut(s).charge) });
      }
      case 'sub-cancel': {
        const s = st.subs.find((x) => x.id === b.id);
        if (!s) return reply({ ok: false, error: SUB_NOT_FOUND }, 404);
        if (sessionStorage.getItem('mock_busy') === '1') return reply({ ok: false, error: SUB_BUSY }, 409);
        // 카드 등록 전(카드 이름 없음) ready 는 그 구독의 기다리는 첫 신청도 정리(서버 전체 검토 고침 7)
        if (s.state === 'ready' && !s.cardLabel) for (const o of st.orders) if (o.sub === s.id && o.state === 'pending') { o.state = 'canceled'; o.done = Date.now(); }
        if (['ready', 'active', 'failing'].includes(s.state)) Object.assign(s, { state: 'canceled', canceled: Date.now(), nextAt: null });
        save(); return reply({ ok: true, sub: subOut(s) });
      }
    }
  }
  // 인생게임 연결 번호(서버 life 웹 길 — 2-7 약속과 같은 답)
  if (path.endsWith('/life/me')) {
    if (!sess) return reply({ ok: false, error: '다시 로그인해 주세요.' }, 401);
    switch (b.action) {
      case 'me': return reply({ ok: true, char: st.life });
      case 'code':
        if (!st.life && b.agree !== true) return reply({ ok: false, error: '동의가 필요해요.' }, 400);
        return reply({ ok: true, code: '274815', until: Date.now() + 180000 });
      case 'erase': st.life = null; save(); return reply({ ok: true });
      // 보안 검토(2026-11-28): 살아 있는 번호 지우기 · 캐릭터 번호 새로(모든 방 연결 풀림 — 캐릭터·돈은 그대로)
      case 'cancel': return reply({ ok: true, removed: kind !== 'life-used' });
      case 'rekey': return reply({ ok: true });
    }
    return reply({ ok: false, error: '모르는 요청이에요.' }, 400);
  }
  return reply({ ok: false, error: '미리 보기' }, 404);
};

// 가짜 포트원 결제창 — 실제 PortOne.requestPayment 와 같은 모양으로 답한다(PC: {paymentId, code?, message?} · 휴대폰: redirectUrl 로 넘어감)
window.__mkMockPortOne = {
  // 가짜 본인인증 창(KG이니시스 통합인증 흉내) — 이름·전화번호는 받지 않고 고르기만(PC 처럼 바로 답)
  async requestIdentityVerification(req) {
    const ok = confirm('가짜 KG이니시스 통합인증 창 (미리 보기)\n[확인] = 인증하기 · [취소] = 닫기');
    return ok ? { identityVerificationId: req.identityVerificationId } : { identityVerificationId: req.identityVerificationId, code: 'IDENTITY_VERIFICATION_CANCELLED', message: '본인인증을 그만뒀어요.' };
  },
  async requestPayment(req) {
    window.__mkLastPay = req;   // 시험용: 결제창에 넘긴 값(이 페이지 메모리에만)
    const preset = sessionStorage.getItem('mock_pay') || '';
    const mobile = preset.startsWith('mobile-');
    const pick = preset ? preset.replace('mobile-', '') : await new Promise((resolve) => {
      const wrap = document.createElement('div');
      Object.assign(wrap.style, { position: 'fixed', inset: '0', zIndex: '99', background: 'rgba(0,0,0,.55)', display: 'grid', placeItems: 'center', padding: '16px' });
      const box = document.createElement('div');
      Object.assign(box.style, { background: '#fff', color: '#222', borderRadius: '12px', padding: '20px', width: 'min(360px,100%)', font: '15px/1.5 system-ui,sans-serif', display: 'grid', gap: '10px' });
      const line = (t, bold) => { const p = document.createElement('p'); p.textContent = t; p.style.margin = '0'; if (bold) p.style.fontWeight = '700'; return p; };
      box.append(line('가짜 KG이니시스 결제창 (미리 보기)', true), line(req.orderName), line(Number(req.totalAmount).toLocaleString('ko-KR') + '원'), line(`${req.customer?.fullName || ''} · ${req.customer?.phoneNumber || ''} · ${req.customer?.email || ''}`));
      for (const [v, t] of [['ok', '결제하기'], ['fail', '카드 거절'], ['cancel', '닫기']]) {
        const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = t; Object.assign(bt.style, { minHeight: '44px', borderRadius: '8px', border: '1px solid #999', background: v === 'ok' ? '#E8374E' : '#fff', color: v === 'ok' ? '#fff' : '#222', fontWeight: '700', cursor: 'pointer' });
        bt.addEventListener('click', () => { wrap.remove(); resolve(v); });
        box.append(bt);
      }
      wrap.append(box); document.body.append(wrap);
      box.querySelector('button').focus();
    });
    await new Promise((r) => setTimeout(r, 200));
    if (pick === 'ok' || pick === 'fail' || pick === 'late') { st.paid[req.paymentId] = pick; save(); }
    const fail = pick === 'cancel' ? { code: 'FAILURE_TYPE_PG', message: '결제를 그만뒀어요.' } : pick === 'fail' ? { code: 'FAILURE_TYPE_PG', message: '카드사에서 결제를 거절했어요. 다른 카드로 다시 해 주세요.' } : null;
    if (mobile) {
      const back = new URL(req.redirectUrl);
      back.searchParams.set('paymentId', req.paymentId);
      back.searchParams.set('transactionType', 'PAYMENT');
      if (fail) { back.searchParams.set('code', fail.code); back.searchParams.set('message', fail.message); }
      location.href = back.href;
      return new Promise(() => {});   // 휴대폰은 페이지가 넘어가 끝나지 않는다
    }
    return fail ? { paymentId: req.paymentId, transactionType: 'PAYMENT', ...fail } : { paymentId: req.paymentId, transactionType: 'PAYMENT', txId: 'tx-mock' };
  },
  // 가짜 카드 등록 창 — 실제 PortOne.requestIssueBillingKey 와 같은 모양(PC: {billingKey, code?, message?} · 휴대폰: redirectUrl 에 billingKey 또는 code·message 를 붙여 넘어감)
  async requestIssueBillingKey(req) {
    window.__mkLastIssue = req;   // 시험용: 등록 창에 넘긴 값(이 페이지 메모리에만)
    const preset = sessionStorage.getItem('mock_sub') || '';
    const mobile = preset.startsWith('mobile-');
    const pick = preset ? preset.replace('mobile-', '') : await new Promise((resolve) => {
      const wrap = document.createElement('div');
      Object.assign(wrap.style, { position: 'fixed', inset: '0', zIndex: '99', background: 'rgba(0,0,0,.55)', display: 'grid', placeItems: 'center', padding: '16px' });
      const box = document.createElement('div');
      Object.assign(box.style, { background: '#fff', color: '#222', borderRadius: '12px', padding: '20px', width: 'min(360px,100%)', font: '15px/1.5 system-ui,sans-serif', display: 'grid', gap: '10px' });
      const line = (t, bold) => { const p = document.createElement('p'); p.textContent = t; p.style.margin = '0'; if (bold) p.style.fontWeight = '700'; return p; };
      box.append(line('가짜 KG이니시스 카드 등록 창 (미리 보기)', true), line(req.issueName), line('표시 금액 ' + Number(req.displayAmount).toLocaleString('ko-KR') + '원'), line(`${req.customer?.fullName || ''} · ${req.customer?.phoneNumber || ''} · ${req.customer?.email || ''}`));
      for (const [v, t] of [['ok', '카드 등록'], ['fail', '카드 거절'], ['cancel', '닫기']]) {
        const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = t; Object.assign(bt.style, { minHeight: '44px', borderRadius: '8px', border: '1px solid #999', background: v === 'ok' ? '#E8374E' : '#fff', color: v === 'ok' ? '#fff' : '#222', fontWeight: '700', cursor: 'pointer' });
        bt.addEventListener('click', () => { wrap.remove(); resolve(v); });
        box.append(bt);
      }
      wrap.append(box); (document.querySelector('dialog[open]') || document.body).append(wrap);
      box.querySelector('button').focus();
    });
    await new Promise((r) => setTimeout(r, 200));
    let billingKey = '';
    if (pick === 'ok') {
      billingKey = 'billing-key-mock-' + rid();
      // 지어낸 카드 이름: 처음 등록은 달빛카드, 카드 바꾸기(이미 달빛카드를 쓰는 중)면 별빛카드
      st.keys[billingKey] = { issueId: req.issueId, label: st.subs.some((x) => x.cardLabel === '달빛카드 ****5678' && x.state !== 'ready') ? '별빛카드 ****4321' : '달빛카드 ****5678' };
      save();
    }
    const fail = pick === 'cancel' ? { code: 'FAILURE_TYPE_PG', message: '카드 등록을 그만뒀어요.' } : pick === 'fail' ? { code: 'FAILURE_TYPE_PG', message: '카드사에서 카드 등록을 거절했어요. 다른 카드로 다시 해 주세요.' } : null;
    if (mobile) {
      const back = new URL(req.redirectUrl);
      back.searchParams.set('transactionType', 'ISSUE_BILLING_KEY');
      if (fail) { back.searchParams.set('code', fail.code); back.searchParams.set('message', fail.message); } else back.searchParams.set('billingKey', billingKey);
      location.href = back.href;
      return new Promise(() => {});
    }
    return fail ? { transactionType: 'ISSUE_BILLING_KEY', ...fail } : { transactionType: 'ISSUE_BILLING_KEY', billingKey };
  }
};
