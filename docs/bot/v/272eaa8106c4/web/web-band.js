// 먼치킨 웹(휴대폰) 띠(2026-12-07, 웹 봇 계획 5 Task 7) — 관리 화면 머리줄 바로 아래 한 줄. web-mode.js 가 부른다.
//  휴대폰에만 있는 세 가지만 알린다(VM GET /web/me — API.md 1절):
//   · MUMU Studio가 켜져 있음(owner "pc" · pcApp "studio" — 2026-12-19): 무무 글로(그 밖 PC 쪽은 아래 PC 먼치킨 글)
//   · PC 먼치킨이 맡음(owner "pc" — 1/1 전 임시 규칙: PC 봇이 켜진 방송엔 휴대폰 봇이 안 들어감 · readOnly 면 설정도 PC 에서)
//   · 휴대폰 봇 확인(state "error" — 다른 회원이 먼저 연결한 스푼 계정 · 방송에 못 들어가 잠깐 쉬는 중. ready 가 true 여도 — API.md v0.5)
//   · 봇 자리 가득(seat.full — 방송을 켰는데 자리가 없어 못 들어감, 자리가 나면 저절로 들어감)
//   · 방송 중 이어받기(대격변 더하기 5-② — takeover.can): PC 먼치킨이 방송 중에 멈춤 → [먼치킨 모바일이 이어받기] 단추(POST /web/takeover).
//     누르기 전에는 휴대폰 봇이 들어가지 않는다 · 누른 뒤(takeover.going)엔 "이어받는 중" · PC 가 다시 살아나면 서버가 단추를 거둔다.
//  봇 꺼짐·스푼 다시 연결은 PC 관리 화면이 이미 보여 준다(spoon-link-ui.js — 다리 web-bridge.js 가 VM 답을 그대로 줌) → 여기서 또 띄우지 않는다.
//  이용권: 휴대폰 먼치킨은 PRO 만(API.md v0.7 · 12/8) — PRO 가 없거나 아직 준비 중이면 띠 대신 처음 흐름의 이용권 단계로 보낸다
//   (PC 띠 pass-ui.js 의 "이용권이 없어 봇이 방송에 들어가지 않아요"는 PLUS 인 분께 맞지 않고, 처음 흐름도 그 단계에서 막는다).
//  /web/me 는 10초마다, 화면이 보일 때만(API.md 4절 — 10초보다 자주 부르지 않기).
import {ERROR_TITLE, WRONG_ACCOUNT_TEXT, WRONG_ACCOUNT_NEXT, ERROR_FALLBACK_TEXT, endSentence, passBlocked} from './gate-flow.js';

export const BAND_TEXT = Object.freeze({
  pcTitle: '먼치킨 BOT이 이 방송을 맡고 있어요',
  pc: '먼치킨 BOT이 켜져 있는 동안 먼치킨 모바일은 이 방송에 들어가지 않아요.',
  // MUMU Studio가 켜져 있음(2026-12-19 — /web/me pcApp 'studio'): 무무 신호(켜져 있음 — 5분마다)가 살아 있는 동안 먼치킨 모바일이 들어가지 않는다
  //  앱 이름은 봇 화면 규칙대로 MUMU Studio(12/18 지원 님 "MUMU Studio 로 통일해")
  studioTitle: 'MUMU Studio가 켜져 있어요',
  studio: 'MUMU Studio가 켜져 있는 동안 먼치킨 모바일은 이 방송에 들어가지 않아요.',
  // DJ 가 무무 봇을 휴대폰 방송에 직접 연결함(/web/me pcIn). 한 방송에는 봇이 하나만 들어간다
  studioInTitle: 'MUMU Studio 봇이 이 방송에 있어요',
  studioIn: 'MUMU Studio에서 봇 연결을 끊으면 먼치킨 모바일이 다시 들어가요.',
  pcReadOnlyTitle: 'PC의 MUMU Studio나 먼치킨 BOT이 켜져 있어요',
  pcReadOnly: '휴대폰에서는 볼 수만 있어요. 설정은 PC 에서 바꿔 주세요.',
  fullTitle: '봇 자리가 가득해요',
  full: '지금 먼치킨 서버에 방송이 많아 아직 들어가지 못했어요. 자리가 나면 저절로 들어가요. 운영자에게도 알렸어요.',
  // 방송 중 이어받기(대격변 더하기 5-② — /web/me takeover · POST /web/takeover)
  takeoverTitle: '먼치킨 BOT이 방송 중에 멈췄어요',
  takeover: '먼치킨 모바일이 이 방송을 이어받을 수 있어요. 누르기 전에는 들어가지 않아요. 먼치킨 BOT을 다시 켜면 BOT이 맡아요.',
  takeoverButton: '먼치킨 모바일이 이어받기',
  takeoverGoTitle: '먼치킨 모바일이 방송을 이어받는 중이에요',
  takeoverGo: '조금만 기다려 주세요. 서버에 올라간 마지막 기록으로 이어 가요.',
  takeoverFail: '지금은 이어받지 못했어요. 잠시 뒤 다시 해 주세요.'
});
export const BAND_MS = 10000;
export const TAKEOVER_PATH = '/web/takeover';

// state error 글: 서버 글(stateText) · 다른 회원이 먼저 연결한 스푼 계정이면 "내 계정으로 다시 연결" 한 문장 더(처음 흐름 스푼 단계와 같은 말)
export function errorText(me) {
  const said = typeof me.stateText === 'string' ? endSentence(me.stateText) : '';
  if (me.spoon && me.spoon.wrongAccount === true) return `${said || WRONG_ACCOUNT_TEXT} ${WRONG_ACCOUNT_NEXT}`;
  return said || ERROR_FALLBACK_TEXT;
}

// /web/me → 띠 하나(없으면 null). PC 가 맡으면 다른 것은 상관없어서 PC 가 먼저 · 확인 띠는 자리 가득보다 먼저.
export function bandFor(me) {
  if (!me || typeof me !== 'object') return null;
  if (me.pcIn === true) return {kind: 'pc', title: BAND_TEXT.studioInTitle, text: BAND_TEXT.studioIn};
  // PC 먼치킨이 기록을 맡는 동안(readOnly — API.md v0.9)은 방송과 상관없이 볼 수만(서버 글과 같은 말을 제목 + 두 문장으로)
  if (me.readOnly === true) return {kind: 'pc', title: BAND_TEXT.pcReadOnlyTitle, text: BAND_TEXT.pcReadOnly};
  // PC 가 방송 중에 멈춤 → 이어받기 단추(DJ 가 눌러야만 들어감) · 누른 뒤엔 들어가는 중
  const tk = me.takeover && typeof me.takeover === 'object' ? me.takeover : null;
  if (tk && tk.going === true) return {kind: 'takeover', title: BAND_TEXT.takeoverGoTitle, text: BAND_TEXT.takeoverGo};
  if (tk && tk.can === true) return {kind: 'takeover', title: BAND_TEXT.takeoverTitle, text: BAND_TEXT.takeover, action: 'takeover', button: BAND_TEXT.takeoverButton};
  if ((me.owner === 'pc' || me.state === 'pc') && me.pcApp === 'studio') return {kind: 'pc', title: BAND_TEXT.studioTitle, text: BAND_TEXT.studio};
  if (me.owner === 'pc' || me.state === 'pc') return {kind: 'pc', title: BAND_TEXT.pcTitle, text: BAND_TEXT.pc};
  if (me.state === 'error') return {kind: 'error', title: ERROR_TITLE, text: errorText(me)};
  if ((me.seat && me.seat.full === true) || me.state === 'full') return {kind: 'full', title: BAND_TEXT.fullTitle, text: BAND_TEXT.full};
  return null;
}

// 띠를 그린다(글은 textContent — 서버 글을 HTML 로 넣지 않는다). band 가 null 이면 숨긴다. 바뀐 게 없으면 그대로(화면 읽기 프로그램이 다시 읽지 않게).
//  band.action(이어받기)이 있고 onAction 을 주면 단추를 붙인다(누르면 onAction(band, 단추)) · band.note 는 단추 아래 한 줄(실패 글).
export function renderBand(host, band, doc = document, onAction = null) {
  if (!host) return false;
  const withButton = Boolean(band && band.action && typeof onAction === 'function');
  const key = band ? `${band.kind}|${band.title}|${band.text}|${withButton ? band.action : ''}|${band.note || ''}` : '';
  if (host.dataset.band === key) return false;
  host.dataset.band = key;
  host.replaceChildren();
  host.hidden = !band;
  if (!band) { delete host.dataset.kind; return true; }
  host.dataset.kind = band.kind;
  const title = doc.createElement('strong');
  title.textContent = band.title;
  const text = doc.createElement('span');
  // 문장마다 줄(먼치킨.com 글 규칙) — 뒤돌아보기 정규식은 iOS 16.4 전 사파리에서 문법 오류라 표시를 넣고 나눈다
  String(band.text).replace(/([.?!])\s+/g, '$1\u0000').split('\u0000').filter(Boolean).forEach((s, i) => { if (i) text.append(doc.createElement('br')); text.append(s); });
  host.append(title, text);
  if (withButton) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'web-band-btn';
    btn.textContent = band.button || BAND_TEXT.takeoverButton;
    btn.onclick = () => onAction(band, btn);
    host.append(btn);
  }
  if (band.note) {
    const note = doc.createElement('em');
    note.className = 'web-band-note';
    note.textContent = band.note;
    host.append(note);
  }
  return true;
}

// [이어받기] 누름 → POST /web/takeover → 됐으면 /web/me 를 새로 물어 띠를 바꿈 · 안 됐으면 서버 글(없으면 쉬운 글)을 단추 아래에
//  web.call 은 얇은 층(web-shim.js)의 VM 부르기(세션 머리말·줄 서기 · 401 이면 처음 흐름).
export function takeoverAction({web, host, doc = document, render}) {
  let busy = false;
  return (band, btn) => {
    if (busy || !web || typeof web.call !== 'function') return;
    busy = true;
    if (btn) btn.disabled = true;
    const done = (note) => {
      busy = false;
      if (btn) btn.disabled = false;
      if (note) renderBand(host, {...band, note}, doc, render.action);
    };
    Promise.resolve().then(() => web.call(TAKEOVER_PATH, {method: 'POST', body: '{}'})).then((res) => {
      if (res && res.ok) return web.me({fresh: true}).then((me) => { busy = false; render(me); }, () => done(''));
      return Promise.resolve(res && typeof res.json === 'function' ? res.json() : null).catch(() => null).then((j) => {
        const said = j && typeof j.error === 'string' && /[가-힣]/.test(j.error) && j.error.length <= 200 ? j.error : '';
        done(said || BAND_TEXT.takeoverFail);
      });
    }, () => done(BAND_TEXT.takeoverFail));
  };
}

// 관리 화면 머리줄 바로 아래에 띠 자리를 만들고 10초마다(보일 때만) 다시 본다.
// PRO 가 없음(pass.ok false) · 아직 준비 중(pass.closed) — 이용권을 모르면(옛 답·없음) false
//  12/31 까지 누구나 무료(pass.free)면 그대로 · 1/1 0시가 지나면 다음 확인 때 이용권 단계로(새로고침 없이)
export function proBlocked(me, now = Date.now()) {
  const p = me && typeof me === 'object' && me.pass && typeof me.pass === 'object' ? me.pass : null;
  return Boolean(p && (p.closed === true || passBlocked({pass: p}, now)));
}
export function startBand({web = globalThis.MUNCHKIN_WEB, doc = document, win = globalThis} = {}) {
  if (!web || typeof web.me !== 'function') return null;
  const header = doc.querySelector('.workspace > header');
  if (!header) return null;
  const host = doc.createElement('div');
  host.id = 'web-band';
  host.className = 'web-band';
  host.setAttribute('role', 'status');
  host.hidden = true;
  header.after(host);
  const render = (me) => {
    if (proBlocked(me) && typeof web.gate === 'function') { web.gate('pass'); return; }
    renderBand(host, bandFor(me), doc, render.action);
  };
  render.action = typeof web.call === 'function' ? takeoverAction({web, host, doc, render}) : null;
  const look = () => {
    if (doc.visibilityState === 'hidden') return;
    web.me().then(render, () => { /* 인터넷 문제 — 띠는 그대로 두고 다음에 다시 */ });
  };
  look();
  const timer = win.setInterval(look, BAND_MS);
  doc.addEventListener('visibilitychange', look);
  return {host, look, stop() { win.clearInterval(timer); doc.removeEventListener('visibilitychange', look); }};
}
