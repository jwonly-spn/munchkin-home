// 매니저 함께 보기(대격변 묶음 6 · 12/12 지원 님 결정) — 매니저 휴대폰 화면(together.html).
//  1) 초대 링크의 # 뒤 비밀 글(i=…)을 읽어 이 탭(sessionStorage)에만 두고 주소에서 바로 지운다(# 뒤는 서버로 가지 않는다).
//  2) POST /web/manager/enter(머리말 x-mk-invite) → 매니저 세션. 그 뒤는 머리말 x-mk-manager 로만 부른다(주소에 비밀을 넣지 않는다).
//  3) 미니게임 3초 · /me 20초마다 읽는다(화면이 안 보이면 쉼). 세션이 끝나면 같은 초대로 한 번 다시 들어오고, 안 되면 "링크가 끝났어요"
//     (그 방송이 끝나면 서버가 초대를 지운다 — 401 ended).
//  할 수 있는 것: 봇 채팅 쓰기(채팅 읽기는 없음 — 내가 보낸 글만 이 화면 안에 남기고 서버에 묻지 않는다) · 미니게임 [시작](두 번 눌러) [힌트] [넘기기] [끝내기](두 번 눌러).
//  그 밖은 서버가 403 으로 막는다. 지급 단추는 없다(스푼 채팅 명령 그대로).
// 서버 길은 '/' + 'web/…' 처럼 나눠 적는다(만들기 도구가 /bot/ 아래로 바꾸지 않게 — web-shim.js 와 같은 까닭).
const API = 'https://api.xn--s22bu18a0ub.com';
const P = '/' + 'web/manager';
const INVITE_KEY = 'mk_mgr_invite', SESSION_KEY = 'mk_mgr_session';
const TOKEN_RE = /^[-_A-Za-z0-9]{43}$/;
const ARM_MS = 4000;
const TEXT = {
  net: '서버에 잠깐 닿지 않아요. 잠시 뒤 다시 볼게요.',
  pc: '먼치킨 모바일에서만 돼요. DJ 가 먼치킨 BOT으로 방송하고 있어요.',
  startAsk: '한 번 더 누르면 시작해요',
  stopAsk: '한 번 더 누르면 끝나요'
};
const $ = (id) => document.getElementById(id);
const store = (() => { try { return window.sessionStorage; } catch { return null; } })();
const get = (k) => { try { return store?.getItem(k) || ''; } catch { return ''; } };
const put = (k, v) => { try { if (v) store?.setItem(k, v); else store?.removeItem(k); } catch { /* 저장 못 함 — 이 화면 동안만 */ } };

// ── 초대 글 받기(주소 # 에서 꺼내고 바로 지움) ──
(function takeInvite() {
  const m = /(?:^#|&)i=([-_A-Za-z0-9]{43})(?:&|$)/.exec(location.hash || '');
  if (m) { put(INVITE_KEY, m[1]); put(SESSION_KEY, ''); }
  if (location.hash) history.replaceState(null, '', location.pathname);
})();

let session = get(SESSION_KEY);
let gone = false;
// 세 고리가 한꺼번에 들어오지 않게 들어오기는 한 번에 하나(같은 약속을 나눠 기다림)
let entering = null;
const enterOnce = () => (entering ??= enter().finally(() => { entering = null; }));
async function enter() {
  const invite = get(INVITE_KEY);
  if (!TOKEN_RE.test(invite)) return false;
  const r = await fetch(API + P + '/enter', {method: 'POST', headers: {'x-mk-invite': invite}, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'});
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !TOKEN_RE.test(d.session || '')) { if (r.status === 401) put(INVITE_KEY, ''); return false; }
  session = d.session; put(SESSION_KEY, session);
  if (d.dj) $('mvDj').textContent = d.dj;
  return true;
}
function end() {
  gone = true; session = ''; put(SESSION_KEY, '');
  document.body.classList.add('mv-gone');
  $('mvEnd').hidden = false;
  setChip('off', '끝남');
}
// 서버 부르기 — 401(세션 끝)이면 같은 초대로 한 번 다시 들어와 본다
async function call(path, {method = 'GET', body} = {}, again = true) {
  if (gone) throw Object.assign(new Error('gone'), {code: 'gone'});
  if (!TOKEN_RE.test(session) && !(await enterOnce())) { end(); throw Object.assign(new Error('gone'), {code: 'gone'}); }
  const headers = {'x-mk-manager': session};
  if (body !== undefined) headers['content-type'] = 'application/json';
  const r = await fetch(API + P + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'});
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) {
    session = ''; put(SESSION_KEY, '');
    if (again && await enterOnce()) return call(path, {method, body}, false);
    end(); throw Object.assign(new Error('gone'), {code: 'gone'});
  }
  if (!r.ok) throw Object.assign(new Error(d.error || TEXT.net), {status: r.status, code: d.code});
  return d;
}

// ── 그리기 ──
function setChip(state, text) { const c = $('mvState'); c.dataset.state = state; c.textContent = text; }
function note(text) { const n = $('mvNote'); n.textContent = text || ''; n.hidden = !text; }
const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const clock = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');

let pc = false, live = false;
async function readMe() {
  const d = await call('/me');
  if (d.dj) $('mvDj').textContent = d.dj;
  pc = d.pc === true; live = d.live === true;
  $('mvSend').hidden = pc;
  note(pc ? TEXT.pc : '');
  setChip(live ? 'live' : 'wait', live ? '방송 중' : pc ? 'PC 방송' : '쉬는 중');
}

// 내가 보낸 글: 보내기에 성공한 글만 이 화면 안에 붙인다(서버에 묻지 않음 · 새로 고치면 사라짐 · 50줄까지)
function addSent(text) {
  const list = $('mvChat');
  const li = node('li');
  li.dataset.kind = 'bot';
  li.append(node('span', 'mv-text', text), node('small', 'mv-at', new Date().toLocaleTimeString('ko-KR', {hour: '2-digit', minute: '2-digit'})));
  list.append(li);
  while (list.children.length > 50) list.firstElementChild.remove();
  list.hidden = false;
  list.scrollTop = list.scrollHeight;
}

// 미니게임: 진행 중 한 줄 + 단추. 시작·끝내기는 두 번 눌러야 한다(잘못 누름 막기).
let armed = null, armTimer = 0, busy = false, games = null;
function arm(key) { armed = key; clearTimeout(armTimer); armTimer = setTimeout(() => { armed = null; paintGames(); }, ARM_MS); }
async function act(body, key, ask) {
  if (busy) return;
  if (ask && armed !== key) { arm(key); paintGames(); $('mvReason').textContent = ask; return; }
  armed = null; busy = true; paintGames();
  try { const d = await call('/api/bot/studio/games', {method: 'POST', body}); games = d; $('mvReason').textContent = d.text || ''; }
  catch (e) { if (e.code !== 'gone') $('mvReason').textContent = e.message || TEXT.net; }
  finally { busy = false; paintGames(true); }
}
function paintGames(keepReason) {
  const g = games || {}, a = g.active, box = $('mvActive'), row = $('mvButtons');
  box.hidden = !a;
  if (a) {
    const head = a.kind === 'chosung' ? `초성퀴즈 ${a.round ?? ''}/${a.rounds ?? ''}` : '업다운';
    const big = a.kind === 'chosung' ? (a.phase === 'ask' ? (a.hint || a.question || '') : '다음 문제 준비 중') : (a.lo === a.hi ? `${a.lo}만 남음` : `${a.lo} ~ ${a.hi}`);
    const small = a.kind === 'chosung' ? (a.secondsLeft != null ? clock(a.secondsLeft) + ' 남음' : '') : `추측 ${a.tries || 0}번${a.secondsLeft != null ? ' · ' + clock(a.secondsLeft) + ' 남음' : ''}`;
    box.replaceChildren(node('b', '', head), node('span', 'mv-q', big), node('small', '', small));
  }
  const btn = (label, key, cls, fn, disabled) => {
    const b = node('button', 'ui-btn ' + cls, armed === key ? (key.startsWith('start') ? TEXT.startAsk : TEXT.stopAsk) : label);
    b.type = 'button'; b.disabled = busy || disabled; if (armed === key) b.dataset.armed = '';
    b.addEventListener('click', fn); return b;
  };
  const buttons = [];
  if (a) {
    if (a.kind === 'chosung') buttons.push(btn('힌트', 'hint', '', () => act({action: 'hint'}, 'hint')), btn('넘기기', 'skip', '', () => act({action: 'skip'}, 'skip')));
    buttons.push(btn('끝내기', 'stop', 'ui-btn--danger', () => act({action: 'stop'}, 'stop', TEXT.stopAsk)));
  } else {
    for (const item of (g.games || []).filter((x) => x.start)) {
      buttons.push(btn(`${item.title} 시작`, 'start-' + item.key, 'ui-btn--primary', () => act({action: 'start', game: item.key}, 'start-' + item.key, TEXT.startAsk), !g.ready));
    }
  }
  row.replaceChildren(...buttons);
  if (!keepReason && !armed) $('mvReason').textContent = g.reason || '';
}
async function readGames() { games = await call('/api/bot/studio/games'); if (!busy) paintGames(); }

// 봇 채팅 쓰기(봇 이름으로 1~200자)
$('mvSend').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const input = $('mvText'), text = input.value.trim(), out = $('mvSendNote');
  if (!text) return;
  input.disabled = true;
  try { await call('/api/open-chat/send', {method: 'POST', body: {text}}); input.value = ''; addSent(text); out.textContent = '보냈어요. 스푼 채팅에 곧 보여요.'; }
  catch (e) { if (e.code !== 'gone') out.textContent = e.message || TEXT.net; }
  finally { input.disabled = false; }
});

// ── 고리: 화면이 보일 때만 ──
function every(ms, fn) {
  let t = 0;
  const run = async () => {
    if (!gone && document.visibilityState === 'visible') { try { await fn(); } catch (e) { if (e.code !== 'gone' && e.code !== 'not-live') note(e.message || TEXT.net); } }
    if (!gone) t = setTimeout(run, ms);
  };
  run();
  return () => clearTimeout(t);
}
every(20000, readMe);
every(3000, readGames);
