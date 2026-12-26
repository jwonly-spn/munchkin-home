// 이탈 막기 세 가지(2026-11-11 — 첫 방송 뒤 "봇이 일을 안 한다"고 여기거나, 설치하고 "스푼 연결"을 끝내지 않은 채 떠나는 DJ 가 많았다). 봇 프로그램 본 창에만(따로 연 창 ?page=… 은 아님).
//  ① 스푼 연결 다시 권하기: 프로그램을 켤 때마다(본 창을 열 때마다) 스푼이 연결 안 됐으면 큰 창 하나 — "스푼 연결만 하면 끝나요" + [스푼 연결](봇 연결 도움 connect-help.js 의
//     주의·인터넷 창 열기를 그대로 쓴다 — 새 연결 흐름을 만들지 않는다) + [나중에]. 기록이 아직 없으면 먼저 [새 기록으로 시작](대시보드의 확인 창)을 권하고,
//     기록이 생기면 이어서 연결 창을 한 번 더 띄운다. 방송 중이면 창 대신 얇은 띠(머리줄 알림 띠가 같은 일을 알리고 있으면 띠도 띄우지 않는다). 연결돼 있으면 아무것도 없다.
//  ② 오늘 먼치킨이 한 일: 방송이 끝날 때마다 그 방송에서 봇이 한 일을 숫자로(엔진 src/bot/care.mjs · GET /api/bot/f/care). 방송마다 한 번, [확인] · [방송 요약 리포트 보기].
//     프로그램이 꺼져 있을 때 방송이 끝났으면 다음에 창을 열 때 가장 최근 방송 하나만(24시간 안). 채팅으로는 보내지 않는다.
//  ③ 어땠어요?: 봇이 5분 넘게 일한 방송이 처음 끝난 뒤 한 번 — 좋아요 · 안 됐어요 · 어려워요(+ 짧은 글, 안 써도 됨). 답하거나 [닫기]를 두 번 누르면 다시 묻지 않는다(엔진이 기억).
// 창은 한 번에 하나만, 다른 창(업데이트 소식·봇 연결 등)이 떠 있으면 기다린다. 모양은 care.css(색은 control-desk.css 변수 — 밝은·어두운 화면).
// 위쪽(relinkPrompt·runText·cardHtml·feedbackHtml)은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다).
import {spoonStatus, runStep} from './bot-shell.js';
// 송출 한 창(2026-12-05 — 설계 5.13): 송출 화면이 이어져 있는 동안은 송출 안 먼치킨 화면(?embed=1)이 이 창들을 띄운다(띄우기 전에 엔진에 묻는다 — big-window-owner.js)
import {bigWindowHere, embedPage, startupRun} from './big-window-owner.js';
// 오늘 카드 키우기(2026-12-12 대격변 묶음 3 — today-card.js): 큰 숫자 칸(방송 시간·최초 박제·미니게임·받은 스푼) + [사진으로 저장]
import {tilesOf, restLines, seenChips} from './today-card.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = (v) => Number(v || 0).toLocaleString('ko-KR');
export const CARE_POLL_MS = 10000, CARE_FIRST_MS = 2500, FEEDBACK_TEXT_MAX = 200;
export const CARE_TITLE = '오늘 먼치킨이 한 일', LINK_TITLE = '스푼 연결만 하면 끝나요', RECORDS_TITLE = '두 가지만 하면 끝나요', FEEDBACK_TITLE = '먼치킨 어땠어요?';
export const FEEDBACK_NOTE = '보낸 답은 먼치킨을 고치는 데만 써요. 청취자 정보는 보내지 않아요.';
export const FEEDBACK_ASK = '어떤 점이 그랬나요? (안 써도 돼요)';
const FEEDBACK_CHOICES = [['good', '😊', '좋아요'], ['broken', '😥', '안 됐어요'], ['hard', '🤔', '어려워요']];
// 머리줄 알림 띠(bot-shell.js alertFor)가 이미 스푼 연결을 알리는 중이면 얇은 띠를 또 띄우지 않는다
const SHELL_LINK_KEYS = ['unlinked', 'lost', 'relink', 'scope', 'account', 'records'];
// 먼저 떠 있으면 기다릴 창: 모든 dialog · 업데이트 소식 덮개(whats-new.js) · 그 밖의 aria-modal 창
export const OTHER_WINDOWS = 'dialog[open], .wn-back, [role="dialog"][aria-modal="true"]';

// 지금 방송 중인가(스푼 API 봇 방 · 송출 프로그램 PC 방송)
export function liveNow(room, link) { return ['live', 'reconnecting'].includes(room?.state) || Boolean(room?.lostLive) || Boolean(link?.live?.liveId); }
// 스푼 연결을 다시 권할까. spoon = 본체 spoonLink('status'), room = /api/open-room, status = /api/bot/status(imported: 기록이 있는가), link = /api/bot/link(송출 방송)
//  → null(연결됨·모름·허용 기다리는 중) 또는 {mode:'modal'|'banner', step:'link'|'records', title, text, action:{label, go}, more?}
export function relinkPrompt({spoon = null, room = null, status = null, link = null} = {}) {
  const s = spoon || {};
  if (s.available !== true || s.connecting || !status || typeof status.imported !== 'boolean') return null;
  if (s.linked && s.relink !== true) return null;
  const mode = liveNow(room, link) ? 'banner' : 'modal';
  if (!status.imported) return {mode, step: 'records', title: RECORDS_TITLE,
    text: mode === 'banner' ? '기록을 시작하고 스푼을 연결하면 봇이 방송에 들어가요.' : '① 새 기록으로 시작 → ② 스푼 연결. 이 두 가지면 방송을 켤 때 먼치킨이 들어와 인사·감사·명령어를 맡아요.',
    action: {label: '새 기록으로 시작', go: 'fresh'}, more: {label: '다른 봇 기록 가져오기', go: 'import'}};
  const again = s.relink === true;
  return {mode, step: 'link', title: again ? '스푼 연결이 끊겼어요' : LINK_TITLE,
    text: mode === 'banner'
      ? (again ? '스푼 연결이 끊겨 봇이 방송에 들어가지 못해요.' : '스푼에 연결하지 않아 봇이 방송에 들어가지 못해요.')
      : (again ? '스푼 다시 연결만 하면 끝나요. 방송을 켜면 먼치킨이 들어와 인사·감사·명령어를 맡아요.' : '연결하면 방송을 켤 때 먼치킨이 들어와 인사·감사·명령어를 맡아요. 한 번만 하면 돼요.'),
    action: {label: again ? '스푼 다시 연결' : '스푼 연결', go: 'connect'}};
}
// "기록 시작" 권하기는 대시보드가 새 기록을 저절로 만들지 정한 뒤에만(junApp.firstRun === 'done' — manager.js autoFresh, 2026-11-14). 다른 권하기(스푼 연결)는 그대로.
export function firstRunSettled(p, app) { return p?.step !== 'records' || app?.firstRun === 'done'; }
// 대시보드에 [스푼 연결하기] 큰 칸이 보이는가(bot-shell.js setupHtml 의 bot-hero)
export function heroShown(doc) { const el = doc?.querySelector?.('#bot-setup .bot-hero'); return Boolean(el && el.isConnected !== false && !el.closest?.('[hidden]')); }
// 먼치킨이 함께한 시간(분) → "2시간 10분"·"45분"
export function runText(min) { const m = Math.max(1, Math.round(Number(min) || 0)), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; }
const dayText = (at) => { const d = new Date(at); return Number.isFinite(d.getTime()) ? `${d.getMonth() + 1}월 ${d.getDate()}일` : ''; };
// 카드(숫자만 — 이름은 없다). view = GET /api/bot/f/care
//  위: 날짜·함께한 시간 · 큰 숫자 칸(tilesOf) · 그 밖의 한 일 줄 · 함께 본 것(합계) · [확인] [사진으로 저장]([사진 복사] — 송출 안 화면) [방송 요약 리포트 보기]
export function cardHtml(view, {escape = esc, copy = false} = {}) {
  const c = view?.card; if (!c) return '';
  const tiles = tilesOf(view), lines = restLines(view);
  const tileHtml = `<div class="care-tiles" role="list">${tiles.map((t) => `<div class="care-tile" role="listitem" data-tile="${escape(t.key)}"><span>${escape(t.label)}</span><b>${escape(t.value)}${t.unit ? `<small>${escape(t.unit)}</small>` : ''}</b></div>`).join('')}</div>`;
  const list = lines.length
    ? `<ul class="care-lines">${lines.map((l) => `<li><span class="care-ico" aria-hidden="true">${escape(l.icon)}</span><span class="care-label">${escape(l.label)}</span><b>${num(l.value)}${escape(l.unit)}</b></li>`).join('')}</ul>`
    : (tiles.length > 1 ? '' : '<ul class="care-lines"><li class="care-empty">이번 방송에는 인사·감사할 일이 없었어요.</li></ul>');
  const seen = seenChips(view);
  const day = dayText(c.endedAt);
  return `<div class="care-head"><h2 id="care-title">${escape(CARE_TITLE)}</h2><p class="care-when">${escape(day ? day + ' 방송' : '지난 방송')}<br>먼치킨이 ${escape(runText(c.runMin))} 동안 함께했어요</p></div>`
    + tileHtml + list
    + (seen.length ? `<p class="care-watch"><span>함께 본 것</span>${seen.map((t) => `<span class="care-chip">${escape(t)}</span>`).join('')}</p>` : '')
    + `<div class="care-actions"><button type="button" class="primary care-big" data-care="ok">확인</button><button type="button" data-care="save">${copy ? '사진 복사' : '사진으로 저장'}</button><span class="care-spacer"></span><button type="button" data-care="report">방송 요약 리포트 보기</button></div>`;
}
export function feedbackHtml({escape = esc} = {}) {
  return `<div class="care-head"><h2 id="care-title">${escape(FEEDBACK_TITLE)}</h2><p class="care-when">방송을 함께했어요. 한 번만 물어볼게요.</p></div>`
    + `<div class="care-choices" role="group" aria-label="먼치킨 어땠어요">${FEEDBACK_CHOICES.map(([k, icon, label]) => `<button type="button" data-fb="${k}"><span class="care-face" aria-hidden="true">${icon}</span><span>${escape(label)}</span></button>`).join('')}</div>`
    + `<div class="care-more" hidden><label for="care-text">${escape(FEEDBACK_ASK)}</label><textarea id="care-text" maxlength="${FEEDBACK_TEXT_MAX}" rows="3"></textarea><div class="care-more-row"><span class="care-count" aria-live="polite">0/${FEEDBACK_TEXT_MAX}</span><button type="button" class="primary" data-fb-send>보내기</button></div></div>`
    + `<p class="care-done" hidden>고마워요! 먼치킨을 고치는 데 쓸게요.</p>`
    + `<p class="care-small">${escape(FEEDBACK_NOTE)}</p>`
    + '<div class="care-actions care-end"><button type="button" data-care="close">닫기</button></div>';
}
export function relinkHtml(p, {escape = esc} = {}) {
  if (!p) return '';
  const steps = p.step === 'records'
    ? '<ol class="care-steps"><li class="on"><b>새 기록으로 시작</b><span>빈 통장과 기본 설정으로 시작해요</span></li><li><b>스푼 연결</b><span>방송하는 스푼 계정으로 "허용"</span></li></ol>'
    : '';
  return `<div class="care-head"><span class="care-badge">먼치킨</span><h2 id="care-title">${escape(p.title)}</h2></div><p class="care-lead">${escape(p.text)}</p>${steps}`
    + `<div class="care-actions"><button type="button" class="primary care-big" data-relink="go">${escape(p.action.label)}</button>${p.more ? `<button type="button" data-relink="more">${escape(p.more.label)}</button>` : ''}<span class="care-spacer"></span><button type="button" data-relink="later">나중에</button></div>`
    + (p.step === 'link' ? '<p class="care-small">꼭 <b>방송하는 스푼 계정</b>으로 "허용"을 눌러 주세요.</p>' : '');
}

// ── 화면 ──
const flag = (k) => { try { return sessionStorage.getItem('jun-care-' + k) === '1'; } catch { return false; } };
const setFlag = (k) => { try { sessionStorage.setItem('jun-care-' + k, '1'); } catch {} };
function ensureCss() { if (document.querySelector('link[href="/bot/v/e31317783c19/care.css"]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/bot/v/e31317783c19/care.css'; document.head.append(l); }
async function getJson(url) { try { const r = await fetch(url, {cache: 'no-store'}); return r.ok ? await r.json() : null; } catch { return null; } }
// 창 하나를 띄우고 닫힐 때까지 기다린다. fill(dialog, close) 가 안을 채우고 단추를 잇는다. onCancel: Esc 로 닫았을 때
function showDialog(cls, html, fill, {onCancel = null} = {}) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog'); d.className = 'care-dialog ' + cls; d.setAttribute('aria-labelledby', 'care-title'); d.innerHTML = html;
    document.body.append(d);
    let done = false; const close = (v) => { if (done) return; done = true; d.close(); d.remove(); resolve(v); };
    d.addEventListener('cancel', (e) => { e.preventDefault(); onCancel?.(); close('cancel'); });
    fill(d, close);
    d.showModal(); (d.querySelector('.primary') || d.querySelector('button'))?.focus?.();
  });
}
// here(): 지금 이 화면이 띄울 곳인가(기본은 엔진에 묻는다). 아니면 이번 차례는 띄우지 않고 "띄웠음" 표시도 적지 않는다(다음 차례에 다시 본다).
// startup: 이 화면의 켤 때 표시(송출 한 창 9 고치기 2 — 2026-12-06 조정자 판정 R29 · 기본은 big-window-owner.js startupRun). 켤 때 연결 권하기 = 이 화면이 처음 본 권하기.
//  같은 실행에 다른 화면이 켤 때 차례를 이미 돌렸으면(송출 안 화면만 — skip) 그 권하기는 이번에 띄운 것으로 센다. 연결 권하기를 띄우면 돌렸다고 적는다(mark).
//  그 뒤 새로 생긴 권하기(연결이 끊김 등)와 방송 끝 "오늘 먼치킨이 한 일"·첫 방송 뒤 "어땠어요?"는 표시와 상관없이 주인대로.
export function installCare({api, toast = () => {}, navigate = () => {}, here = () => bigWindowHere(), startup = startupRun} = {}) {
  if (typeof document === 'undefined' || (/[?&]page=/.test(globalThis.location?.search || '') && !embedPage())) return null;
  ensureCss();
  let busy = false, band = null, stopped = false, startSeen = false;
  const call = (route, body) => api(route, body);
  // 얇은 띠(방송 중): 머리줄 알림 띠 아래. 머리줄 띠가 같은 일을 알리면 숨긴다.
  function paintBand(p) {
    const shellKey = document.querySelector('#bot-alerts .bot-alert-strip')?.dataset?.key;
    const want = p && p.mode === 'banner' && !SHELL_LINK_KEYS.includes(shellKey) ? p : null;
    if (!want) { band?.remove(); band = null; return; }
    const key = want.step + '|' + want.text;
    if (band?.dataset.key === key && band.isConnected) return;
    band?.remove();
    band = document.createElement('div'); band.className = 'care-band'; band.setAttribute('role', 'status'); band.dataset.key = key;
    band.innerHTML = `<span>${esc(want.text)}</span><button type="button" class="primary">${esc(want.action.label)}</button>`;
    band.querySelector('button').onclick = () => void act(want.action.go);
    const host = document.getElementById('bot-alerts');
    if (host?.parentElement) host.after(band); else document.querySelector('.workspace')?.prepend(band);
  }
  // 띄울 곳인가(먼치킨 창은 송출이 이어지는 중이면 최대 60초 기다린다) · 그사이 다른 창이 떴으면 다음 차례에
  const mine = async () => { let ok = false; try { ok = (await here()) === true; } catch {} return ok && !document.querySelector(OTHER_WINDOWS); };
  async function act(go) {
    if (go === 'connect') { if (window.junConnectHelp?.connect) await window.junConnectHelp.connect(); else await import('./connect-help.js').then((m) => m.connect()).catch(() => toast('봇 연결 창을 열지 못했어요. 왼쪽 아래 [봇 연결]을 눌러 주세요.')); return; }
    await runStep(go, {toast, navigate});
  }
  async function showRelink(p) {
    await showDialog('care-relink', relinkHtml(p), (d, close) => {
      d.querySelector('[data-relink=go]').onclick = () => { close('go'); void act(p.action.go); };
      d.querySelector('[data-relink=more]')?.addEventListener('click', () => { close('more'); void act(p.more.go); });
      d.querySelector('[data-relink=later]').onclick = () => close('later');
    });
  }
  async function showCard(view) {
    const lk = view.card.lk;
    const seen = () => call('f/care/seen', {live: lk}).catch(() => null);
    const copy = Boolean(embedPage());
    await showDialog('care-card', cardHtml(view, {copy}), (d, close) => {
      d.querySelector('[data-care=ok]').onclick = () => { void seen(); close('ok'); };
      // [사진으로 저장]: 화면 안 캔버스로 그린 PNG(합계만) — 송출 안 먼치킨 화면은 내려받기가 막혀 클립보드로 복사
      const save = d.querySelector('[data-care=save]');
      save.onclick = async () => {
        save.disabled = true;
        try { const m = await import('./today-card.js'); toast(await m.saveCard(view, {copy})); }
        catch (e) { toast(e?.message || '사진을 만들지 못했어요.'); }
        finally { save.disabled = false; }
      };
      d.querySelector('[data-care=report]').onclick = () => { void seen(); close('report');
        if(document.body?.classList?.contains('bot-new')&&lk)void navigate('report',{kind:'summary:'+lk});
        else void navigate('report'); };
    }, {onCancel: () => void seen()});
  }
  async function showFeedback() {
    let answered = false;
    const send = async (d, answer, text = '') => {
      answered = true;
      d.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try { await call('f/care/feedback', {answer, text}); d.querySelector('.care-choices').hidden = true; d.querySelector('.care-more').hidden = true; d.querySelector('.care-done').hidden = false; }
      catch (e) { answered = false; d.querySelectorAll('button').forEach((b) => { b.disabled = false; }); toast(e.message); return false; }
      const end = d.querySelector('[data-care=close]'); end.disabled = false; end.textContent = '확인';
      return true;
    };
    await showDialog('care-feedback', feedbackHtml(), (d, close) => {
      const more = d.querySelector('.care-more'), area = d.querySelector('#care-text'), count = d.querySelector('.care-count');
      let picked = null;
      d.querySelectorAll('[data-fb]').forEach((b) => b.onclick = () => {
        picked = b.dataset.fb;
        d.querySelectorAll('[data-fb]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        if (picked === 'good') { void send(d, 'good'); return; }
        more.hidden = false; area.focus();
      });
      area.oninput = () => { count.textContent = `${area.value.length}/${FEEDBACK_TEXT_MAX}`; };
      d.querySelector('[data-fb-send]').onclick = () => { if (picked) void send(d, picked, area.value.slice(0, FEEDBACK_TEXT_MAX)); };
      d.querySelector('[data-care=close]').onclick = () => { if (!answered) void call('f/care/feedback', {close: true}).catch(() => null); close('close'); };
    }, {onCancel: () => { if (!answered) void call('f/care/feedback', {close: true}).catch(() => null); }});
  }
  // 송출 한 창 9 고치기 1(2026-12-06 — 조정자 판정 R27-나): 송출 안 먼치킨 화면은 숨은 채(자리가 닫힘) 기다리지 않는다 — 띄우면 송출이 자리를 열어 주고(attention),
  //  방송 중이면 송출 쪽이 방송이 끝날 때까지 미룬다(held). 먼치킨 창은 예전처럼 가려져 있으면 기다린다.
  const embed = embedPage();
  async function step() {
    if (stopped || busy || (document.hidden && !embed)) return;
    busy = true;
    try {
      const status = window.junApp?.status?.() || null;
      const [spoon, room, link] = await Promise.all([spoonStatus(), getJson('/api/open-room'), call('link').catch(() => null)]);
      const p = relinkPrompt({spoon, room, status, link});
      // 처음 켠 새 PC 는 대시보드가 새 기록을 저절로 만드는 중일 수 있다(2026-11-14 manager.js autoFresh) → 그 판단이 끝날 때까지 "기록 시작" 창·띠를 띄우지 않는다
      if (!firstRunSettled(p, window.junApp)) return;
      paintBand(p);
      // 켤 때 권하기(이 화면이 처음 본 것)는 같은 실행에 이미 돌렸으면 띄운 것으로 센다(송출 한 창 9 고치기 2 — 2026-12-06 조정자 판정 R29)
      const atStart = !startSeen; startSeen = true;
      if (atStart && p?.mode === 'modal' && !flag('relink-' + p.step)) { let skip = false; try { skip = (await startup?.skip?.()) === true; } catch {} if (skip) setFlag('relink-' + p.step); }
      // 다른 창이 떠 있으면 다음 차례에(업데이트 소식(.wn-back — dialog 가 아닌 덮개)·봇 연결 창 위에 겹치지 않게)
      if (document.querySelector(OTHER_WINDOWS)) return;
      // 대시보드에 [스푼 연결하기]가 이미 크게 보이면(bot-shell.js setupHtml 의 bot-hero) 같은 말의 큰 창을 또 띄우지 않는다(이번에 켠 동안은 다시 묻지 않는다)
      // 처음 안내(munchkin/guide/launch.js)를 띄울지 정하는 중이면 다음 차례에, 이번 실행에 이미 물었으면 다시 묻지 않는다
      if (p?.mode === 'modal' && window.junApp?.guide === 'wait') return;
      if (p?.mode === 'modal' && p.step === 'link' && window.junApp?.guide === 'shown') { setFlag('relink-link'); return; }
      if (p?.mode === 'modal' && p.step === 'link' && heroShown(document)) { setFlag('relink-link'); return; }
      if (p?.mode === 'modal' && !flag('relink-' + p.step)) { if (!(await mine())) return; setFlag('relink-' + p.step); try { startup?.mark?.(); } catch {} await showRelink(p); return; }
      if (liveNow(room, link) || status?.imported !== true) return;
      const view = await call('f/care').catch(() => null);
      if (view?.card) { if (await mine()) await showCard(view); return; }
      if (view?.feedback?.ask && !flag('feedback') && await mine()) { setFlag('feedback'); await showFeedback(); }
    } catch {} finally { busy = false; }
  }
  const first = setTimeout(() => void step(), CARE_FIRST_MS), timer = setInterval(() => void step(), CARE_POLL_MS);
  const onVisible = () => { if (!document.hidden) void step(); };
  document.addEventListener('visibilitychange', onVisible);
  return {step, stop() { stopped = true; clearTimeout(first); clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); band?.remove(); }};
}
