// 스푼 동의 화면에서 돌아오는 주소(로그인 리디렉션 URL).
// 주소에 실려 온 1회용 code 를 곧바로 주소창에서 지우고, 우리 서버(비밀 키를 가진 쪽)에 넘겨요.
const LINK_API = 'https://aksegkhhugqvvaidgvro.supabase.co/functions/v1/spoon-link/callback';
const $ = (id) => document.getElementById(id);
// 휴대폰 먼치킨(먼치킨.com/bot)의 [스푼 연결하기]로 왔으면 돌아가는 단추를 보인다(표시는 한 번 쓰고 지움)
const PHONE = (() => { try { const v = localStorage.getItem('mk_bot_return'); localStorage.removeItem('mk_bot_return'); return v === '/bot/'; } catch { return false; } })();
// 연결 없이 끝났으면 휴대폰 먼치킨이 기다리지 않고 바로 알리게 까닭만 적어 둔다(denied·failed — 읽는 쪽이 지움)
const tell = (end) => { if (PHONE) try { localStorage.setItem('mk_bot_spoon_end', end); } catch { /* 못 적으면 예전처럼 기다리며 확인 */ } };
const AGAIN = PHONE ? '먼치킨 모바일에서 "스푼 연결하기"를 다시 눌러 주세요.' : '먼치킨에서 "스푼 연결"을 다시 눌러 주세요.';
const show = (state, title, message) => {
  document.body.dataset.state = state;
  $('title').textContent = title;
  // 문장마다 줄(먼치킨.com 글 규칙)
  const box = $('message');
  box.replaceChildren();
  //  (뒤돌아보기 정규식은 iOS 16.4 전 사파리에서 문법 오류 — 이 페이지 전체가 멈추니 표시를 넣고 나눈다)
  String(message).replace(/([.?!])\s+/g, '$1\u0000').split('\u0000').filter(Boolean).forEach((line, i) => { if (i) box.append(document.createElement('br')); box.append(line); });
  if (PHONE && state !== 'busy') $('back-wrap').hidden = false;
};

const params = new URLSearchParams(location.search);
const code = params.get('code') || '', state = params.get('state') || '', error = params.get('error') || '';
if (location.search) history.replaceState(null, '', location.pathname);

async function finish() {
  try { localStorage.removeItem('mk_bot_spoon_end'); } catch { /* 없으면 그만 */ }   // 거절했다가 뒤로 가서 허용한 경우: 앞의 까닭을 지운다
  show('busy', '연결하는 중…', '잠시만 기다려 주세요.');
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const res = await fetch(LINK_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, state }), signal: ctl.signal, cache: 'no-store' });
    if (res.status === 404) return show('wait', '아직 준비 중이에요', '스푼 연결 기능을 준비하고 있어요. 먼치킨 업데이트 소식을 기다려 주세요.');
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      show('ok', '연결됐어요', PHONE ? '먼치킨 모바일로 돌아가요.' : '먼치킨 프로그램으로 돌아가세요. 이 창은 닫아도 돼요.');
      if (PHONE) setTimeout(() => location.replace('/bot/'), 1500);   // 못 넘어가면 아래 단추로
      return;
    }
    if (res.status >= 400 && res.status < 500) tell('failed');
    show('fail', '연결하지 못했어요', typeof data.message === 'string' && data.message.length < 200 ? data.message : AGAIN);
  } catch {
    show('fail', '연결하지 못했어요', '인터넷 연결을 확인해 주세요. ' + AGAIN);
  } finally { clearTimeout(timer); }
}

if (error) tell(error === 'access_denied' ? 'denied' : 'failed');
if (error === 'access_denied') show('fail', '허용하지 않았어요', '연결하려면 스푼 화면에서 허용해 주세요. ' + AGAIN);
else if (error) show('fail', '연결하지 못했어요', AGAIN);
else if (code && state && code.length <= 512 && state.length <= 512) finish();
else if (PHONE) show('wait', '스푼 연결', '아래 단추로 먼치킨 모바일로 돌아가세요.');
