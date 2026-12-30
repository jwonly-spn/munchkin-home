// "처음 오셨나요?" 도움말 창(2026-10-20): 방송 관리 화면 ⋯ 메뉴에서 열고, 봇 프로그램을 처음 켠 몇 번은 저절로 한 번씩 연다.
// 글은 모두 이 파일 맨 위 표에 있다(화면 코드와 섞지 않는다 — 글만 고칠 때 한 곳만 보면 된다).
// 저장하는 것은 이 PC 의 localStorage 한 줄(jun-help: 다시 보지 않기·저절로 연 횟수)뿐. 채팅이나 사람 정보는 저장하지 않는다.
// 바깥 주소는 열지 않는다: 디스코드는 본체가 정한 한 주소(window.studioWindow.openDiscord)만, 자주 묻는 질문은 글로만 안내한다.
import {chooseSupport} from './support-choice.js';
import {nyangOpen} from './season-kind.js';
import {onPhone} from './where-saved.js';
export const HELP_KEY = 'jun-help';
// 저절로 여는 횟수(보지 않기를 누르거나 "알겠어요"를 누르면 그 뒤로는 열지 않는다)
export const HELP_AUTO_MAX = 3;

// 방송 전에 해 둘 것(2026-11-07 완전형 2번 — 예전 "처음 해 볼 세 가지"). 대시보드의 같은 이름 칸(bot-shell.js setupSteps)과 같은 차례이고,
//  창을 열 때 그 칸의 판단(progress — {records, link, manager, join})을 받으면 끝낸 단계에 ✓ 를 붙인다. page 가 있으면 "열기" 단추가 그 화면으로 가요.
//  근거: 방송하는 중에 처음 깔고 연결한 DJ 6명은 모두 떠났다(입장 알림을 한 번도 못 받음 = 봇이 매니저가 아님). 방송 전에 미리 연결한 6명은 4명이 남았다.
export const FIRST_STEPS = Object.freeze([
  {key: 'records', title: '기록 시작하기', text: '처음 켜면 먼치킨이 새 기록을 저절로 만들어 둬요(이 PC에 에디봇 통장 기록이 있으면 홈에서 직접 골라요). 에디봇·ZIZI·에디냥이나 다른 PC에서 쓰던 기록은 홈 아래쪽에서 가져올 수 있어요.', page: 'home', go: '홈 열기'},
  {key: 'link', title: '스푼 연결하기(방송하는 계정으로)', text: '‘스푼 연결’ 화면에서 [스푼 연결]을 누르고, 브라우저가 열리면 방송하는 DJ 계정으로 로그인해서 ‘허용’을 눌러요. 다른 계정으로 허용하면 봇이 방송에 들어가지 못해요. 방송을 켜기 전에 미리 해 두세요.', page: 'spoonlink', go: '스푼 연결 열기'},
  {key: 'manager', title: '봇 계정을 고정 매니저로 두기 (꼭 해 주세요)', text: '꼭 해 주세요. 먼치킨이 제대로 일하려면 봇 계정이 매니저여야 해요. 매니저가 아니면 입장 인사가 늦거나 빠지고, 팔로우 감사는 나가지 않아요. 스푼은 DJ를 팔로우한 계정만 고정 매니저로 받아요. 봇은 첫 방송에 들어오면 저절로 DJ님을 팔로우해요. 홈의 ‘첫 방송 준비’에서 [지정 방법 보기]를 누르면 그림으로 볼 수 있어요. 첫 방송에서는 스푼 앱 청취자 목록에서 봇 계정을 이 방송의 매니저로 지정하고(몇 초 안에 반영돼요), 방송이 끝나면 고정 매니저로 두세요. 다음 방송부터는 따로 지정하지 않아도 돼요.', page: '', go: ''},
  {key: 'join', title: '입장 알림 확인하기', text: '첫 방송 준비를 마친 뒤에도 확인할 수 있어요. 방송을 켜고 누가 들어왔을 때 위쪽 줄에 ‘입장 알림 ✓’가 보이면 끝이에요. 입장 알림은 봇 계정이 매니저일 때만 와요.', page: '', go: ''}
]);
export const FIRST_TITLE = '방송 전에 해 둘 것';
// 새 기능 길잡이(2026-12-12 사용성 점검 29번 — 사용 안내에 3분 첫 설정·송출·휴대폰 이어 쓰기 이야기가 없었음)
export const SETUP_LEAD = Object.freeze({go: '3분 첫 설정 하기', text: '선택 사항이에요. 질문 세 개로 방송 화면·후원 통장·입장 인사를 내 방송에 맞춰요.'});
export const MORE_WAYS = Object.freeze([
  {legacy: true, title: 'MUMU Studio로 방송하기', text: '예전 통합판(JUN LIVE)에서는 방송 설정에서 제목과 소리를 확인하고 방송을 시작해요.'},
  {title: '먼치킨 모바일로 이어 쓰기', text: '휴대폰 브라우저에서 먼치킨.com/bot 을 열고 먼치킨 계정으로 로그인해요. PRO 이용권이면 PC의 먼치킨 BOT과 기록이 저절로 하나로 이어져요(같은 스푼 계정으로 연결해 주세요).'}
]);
export const FIX_LEAD = Object.freeze({go: '고장 찾기 열기', text: '안 되는 것을 고르면 먼치킨이 원인을 차례로 살펴봐요. 아무것도 바꾸지 않아요.'});

// 방송 중에 이렇게 봐요
export const WATCH_TIPS = Object.freeze([
  '왼쪽 메뉴의 ‘방송’ 묶음에서 상황판을 열면 들어온 사람과 후원을 한눈에 볼 수 있어요.',
  '오른쪽 ‘방송 채팅’ 칸에서 채팅을 읽고, 맨 아래 칸에서 봇 이름으로 글을 보낼 수 있어요. 키보드의 / 키를 누르면 바로 쓸 수 있어요.',
  '위쪽 줄에서 봇 상태(방송 중·방송 대기)와 소리 상태를 볼 수 있어요.',
  '글자가 작으면 [설정] › ‘화면·밝기·움직임’의 ‘화면 크기’나 채팅 칸의 ‘글자’ 단추를 써요.'
]);

// 봇이 방송에 안 들어올 때 차례로 볼 네 가지
export const TROUBLE_CHECKS = Object.freeze([
  {title: '스푼 연결이 되어 있나요?', text: '‘스푼 연결’ 화면에 ‘연결됨’이라고 보여야 해요. 아니면 [스푼 연결]을 다시 눌러요.', page: 'spoonlink', go: '스푼 연결 열기'},
  {title: '봇이 켜져 있나요?', text: '위쪽 줄에 ‘봇 꺼짐’이라고 보이면 ‘스푼 연결’ 화면에서 봇을 켜 주세요.', page: 'spoonlink', go: ''},
  {title: '봇 계정이 매니저로 지정되어 있나요?', text: '먼치킨이 제대로 일하려면 꼭 매니저여야 해요. 매니저면 들어온 사람에게 바로 인사해요. 매니저가 아니면 입장 인사가 늦거나 빠지고, 팔로우 감사는 나가지 않아요. 위쪽 줄의 ‘입장 알림 ✓ · 매니저 ✓’로 볼 수 있어요.', page: '', go: ''},
  {title: '연결한 계정으로 방송하고 있나요?', text: '다른 계정으로 방송하면 봇이 들어오지 않아요. ‘스푼 연결’ 화면에서 연결된 계정을 확인해요.', page: '', go: ''}
]);
export const TROUBLE_LAST = '그래도 안 되면 맨 위 [문의하기]를 눌러 디스코드나 카카오톡으로 먼치킨 상담원에게 물어봐 주세요. ⋯ 메뉴의 ‘봇이 한 일’ 아래쪽 [문제 신고용 파일 저장]으로 만든 파일을 디스코드로 같이 보내면 더 빨리 찾아요.';

// 청취자에게 알려 줄 명령어(자세한 목록은 ⋯ 메뉴의 ‘명령어 찾기’)
export const LISTENER_COMMANDS = Object.freeze([
  ['!아이디 밤톨', '키우기 아이디를 만들어요 (한글 1~6자)'],
  ['!냥', '내가 모은 냥을 봐요'],
  ['!옷장', '키우기 사이트에서 옷 입히는 법을 알려 줘요'],
  ['!내통장', '내 통장 잔액을 봐요'],
  ['!메뉴판', '통장으로 살 수 있는 메뉴를 봐요'],
  ['!방송운', '오늘의 방송 운세를 봐요'],
  ['!편지', '추억앨범 편지함 주소를 알려 줘요 (방송 중에 사진과 사연을 보낼 수 있어요)']
]);
// 먼치킨 모바일(휴대폰 웹봇 — 휴대폰 스푼 앱으로 방송하고 봇만 이 화면으로 쓰는 DJ)에 맞춘 글(2026-12-12 지원 님 "어차피 못쓰는데 왜 있지 싶은건 전부 없애"):
//  PC 폴더 기록 가져오기·송출(먼치킨 LIVE)·이미 쓰는 중인 먼치킨 모바일 안내·왼쪽 메뉴·키보드·소리 상태·문제 신고 파일 이야기는 빼고 휴대폰 화면 말로.
export const PHONE_RECORDS_TEXT = '스푼을 연결하면 먼치킨이 새 기록을 저절로 만들어 둬요. 먼치킨 BOT에서 쓰던 기록은 ⋯ 메뉴의 ‘PC 기록 옮겨 오기’로 가져올 수 있어요.';
export const PHONE_WATCH_TIPS = Object.freeze([
  '아래 [홈]에서 후원 감사·지금 방에 있는 사람·바로 시작을 한눈에 봐요. 다른 화면은 아래 [콘텐츠]·[청취자]·[전체]에서 열어요.',
  '아래 [채팅]으로 방송 채팅을 읽고, 봇 이름으로 글을 보낼 수 있어요.',
  '위쪽 줄의 빨간 점과 시간이 보이면 봇이 방송에 들어가 있는 거예요.',
  '어두운 화면은 위쪽 달 단추로 바꿔요.'
]);
export const PHONE_TROUBLE_LAST = '그래도 안 되면 ⋯ 메뉴의 ‘도움’을 눌러 카카오톡이나 디스코드로 먼치킨 상담원에게 물어봐 주세요.';
export const HELP_AGAIN = Object.freeze({pc: '나중에 왼쪽 아래 [도움] › [사용 안내]에서 다시 볼 수 있어요.', phone: '나중에 ⋯ 메뉴의 [도움] › [사용 안내]에서 다시 볼 수 있어요.'});
export const HELP_FAQ_TEXT = '먼치킨.com 의 ‘자주 묻는 질문’에도 답이 있어요.';

// 저장: {hide: 다시 보지 않기, count: 저절로 연 횟수}
export function normalizeHelp(raw) {
  const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const count = Number.isSafeInteger(v.count) && v.count > 0 ? Math.min(v.count, 99) : 0;
  return {hide: v.hide === true, count};
}
export function readHelp(storage) { try { return normalizeHelp(JSON.parse(storage?.getItem(HELP_KEY) || '{}')); } catch { return normalizeHelp({}); } }
export function writeHelp(storage, state) { const next = normalizeHelp(state); try { storage?.setItem(HELP_KEY, JSON.stringify(next)); } catch {} return next; }
export const shouldAutoOpen = (state) => !state.hide && state.count < HELP_AUTO_MAX;
// 지금 저절로 열어도 되는가(2026-11-14 처음 켜기 쉽게): 스푼 연결을 끝내기 전에는 열지 않는다 — 그동안은 대시보드의 [스푼 연결하기] 하나만 크게 보인다.
//  spoon = 본체 spoonLink('status'). 스푼 연결을 쓸 수 없는 판·모를 때(available 이 true 가 아님)는 예전처럼 연다. 다른 창이 떠 있으면(otherOpen) 열지 않는다.
export function helpAutoReady(spoon, {otherOpen = false} = {}) {
  if (otherOpen) return false;
  if (spoon?.available !== true) return true;
  return spoon.linked === true && spoon.relink !== true && !spoon.connecting;
}

const BASIC = (v) => String(v ?? '');
// 창 안쪽 HTML(escape 는 화면 글을 안전하게 바꾸는 함수)
// progress: 대시보드 "방송 전에 해 둘 것"의 판단({records, link, manager, join} — 없으면 표시 없이). 끝낸 단계는 번호 대신 ✓ 와 "끝냈어요".
export function helpHtml(escape = BASIC, {discord = false, support = false, progress = null, phone = onPhone(), bot = globalThis.document?.body?.dataset?.program === 'bot'} = {}) {
  const list = (items) => `<ul>${items.map((t) => `<li>${escape(t)}</li>`).join('')}</ul>`;
  const goButton = (r) => (r.page && r.go ? `<button type="button" data-help-page="${escape(r.page)}">${escape(r.go)}</button>` : '');
  const done = (s) => Boolean(progress && typeof progress === 'object' && progress[s.key] === true);
  const stepText = (s) => (phone && s.key === 'records' ? PHONE_RECORDS_TEXT : s.text);
  const steps = FIRST_STEPS.map((s, i) => `<li class="help-step"${done(s) ? ' data-done="true"' : ''}><span class="help-n" aria-hidden="true">${done(s) ? '✓' : i + 1}</span><div><b>${escape(s.title)}</b>${done(s) ? ' <span class="help-done">끝냈어요</span>' : ''}<p>${escape(stepText(s))}</p>${done(s) ? '' : goButton(s)}</div></li>`).join('');
  const checks = TROUBLE_CHECKS.map((s) => `<li><b>${escape(s.title)}</b> ${escape(s.text)} ${goButton(s)}</li>`).join('');
  const commands = LISTENER_COMMANDS.filter(([c]) => c !== '!냥' || nyangOpen()).map(([c, d]) => `<li><code>${escape(c)}</code> ${escape(d)}</li>`).join('');
  const ways = phone ? '' : MORE_WAYS.filter(w => !bot || !w.legacy).map((w) => `<h4>${escape(w.title)}</h4><p>${escape(w.text)}</p>`).join('');
  const guide = typeof window !== 'undefined' && window.junGuide;
  return `<h3>${FIRST_TITLE}</h3><p class="help-lead"><button type="button" class="primary" data-help-tool="setup">${escape(guide ? '처음 안내 다시 보기' : SETUP_LEAD.go)}</button> ${escape(guide ? '스푼 연결과 인사·감사 말을 하나씩 다시 골라요.' : SETUP_LEAD.text)}</p><ol class="help-steps">${steps}</ol>${ways}
<h3>방송 중에는 이렇게 봐요</h3>${list(phone ? PHONE_WATCH_TIPS : WATCH_TIPS)}
<h3>봇이 방송에 안 들어와요</h3><p class="help-lead"><button type="button" class="primary" data-help-tool="fix">${escape(FIX_LEAD.go)}</button> ${escape(FIX_LEAD.text)}</p><ol class="help-checks">${checks}</ol><p>${escape(phone ? PHONE_TROUBLE_LAST : TROUBLE_LAST)}</p><p><button type="button" data-help-tool="health">봇이 한 일 열기</button></p>
<h3>청취자에게 알려 주면 좋은 명령어</h3><ul class="help-commands">${commands}</ul><p><button type="button" data-help-tool="commands">명령어 찾기 열기</button></p>
<h3>도움이 필요하면</h3><p>${escape(HELP_FAQ_TEXT)}</p>${support ? '<p><button type="button" class="primary" data-help-support>상담원에게 문의</button> 오류든 궁금한 것이든 디스코드나 카카오톡으로 먼치킨 상담원에게 물어봐요.</p>' : ''}${discord ? '<p><button type="button" data-help-discord>먼치킨 디스코드 열기</button></p>' : ''}`;
}

// 창 안 다섯 묶음을 작은 탭으로(2026-11-07 calm — 한 창에 다 펼치면 길어서 스크롤만 했다). 글(helpHtml)은 그대로, 그린 뒤 <h3> 마다 탭 하나.
const TAB_NAMES = Object.freeze({'방송 전에 해 둘 것': '방송 전에', '방송 중에는 이렇게 봐요': '방송 중', '봇이 방송에 안 들어와요': '봇이 안 들어와요', '청취자에게 알려 주면 좋은 명령어': '명령어', '도움이 필요하면': '도움 요청'});
export function tabifyHelp(body, doc = typeof document !== 'undefined' ? document : null) {
  if (!body || !doc?.createElement || body.querySelector?.('.help-tabs')) return null;
  const parts = [];
  for (const node of [...body.children]) {
    if (node.tagName === 'H3') parts.push({title: node.textContent.trim(), nodes: [node]});
    else if (parts.length) parts.at(-1).nodes.push(node);
  }
  if (parts.length < 2) return null;
  const bar = doc.createElement('div'); bar.className = 'calm-tabs help-tabs'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '도움말 묶음');
  const panes = parts.map((p, i) => {
    const pane = doc.createElement('section'); pane.className = 'calm-pane help-pane'; pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-label', p.title); pane.append(...p.nodes);
    const b = doc.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = TAB_NAMES[p.title] || p.title; b.title = p.title;
    b.addEventListener('click', () => show(i)); bar.append(b);
    return pane;
  });
  function show(at) { panes.forEach((pane, i) => { pane.hidden = i !== at; bar.children[i].setAttribute('aria-selected', String(i === at)); }); body.scrollTop = 0; }
  body.replaceChildren(bar, ...panes); body.classList.add('help-tabbed'); show(0);
  return {bar, panes, show};
}

function ensureStyle() {
  if (typeof document === 'undefined' || !document.head || typeof document.getElementById !== 'function' || document.getElementById('tools-css')) return;
  const link = document.createElement('link'); link.id = 'tools-css'; link.rel = 'stylesheet'; link.href = '/bot/v/0be74fb5aa11/tools.css'; document.head.append(link);
}

// navigate(page): 화면으로 가기, openTool(kind): 봇이 한 일·명령어 찾기 창, storage: localStorage,
// progress(): 방송 전에 해 둘 것의 단계 판단(bot-shell.js setupProgress — 열 때마다 묻는다, 모르면 null)
export function helpUI({escape = BASIC, navigate = null, openTool = null, progress = null, storage = typeof localStorage !== 'undefined' ? localStorage : null, doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null} = {}) {
  let dialog = null;
  function close() { try { dialog?.close(); } catch {} dialog?.remove(); dialog = null; }
  // 열기. auto: 저절로 열린 것(열린 횟수를 센다)
  function show({auto = false} = {}) {
    if (!doc?.body || typeof doc.createElement !== 'function') return null;
    ensureStyle(); close();
    if (auto) writeHelp(storage, {...readHelp(storage), count: readHelp(storage).count + 1});
    const hasDiscord = typeof win?.studioWindow?.openDiscord === 'function';
    const hasSupport = typeof win?.studioWindow?.openSupport === 'function';
    const current = doc.createElement('dialog'); dialog = current;
    current.className = 'operations-dialog ops-narrow ops-help';
    let steps = null; try { steps = typeof progress === 'function' ? progress() : null; } catch { steps = null; }
    current.innerHTML = `<div class="panel-head ops-head"><h2>사용 안내 · 처음 오셨나요?</h2><button type="button" data-close aria-label="닫기">닫기 ×</button></div><div class="operations-body">${helpHtml(escape, {discord: hasDiscord, support: hasSupport, progress: steps})}</div><div class="help-foot"><label><input type="checkbox" data-help-hide${readHelp(storage).hide ? ' checked' : ''}> 다시 보지 않기</label><button type="button" class="primary" data-help-ok>알겠어요</button><span class="muted">${escape(HELP_AGAIN[onPhone(doc) ? 'phone' : 'pc'])}</span></div>`;
    doc.body.append(current);
    tabifyHelp(current.querySelector('.operations-body'), doc);
    const hide = current.querySelector('[data-help-hide]');
    const setHide = (on) => writeHelp(storage, {...readHelp(storage), hide: on});
    hide.addEventListener('change', () => { setHide(hide.checked); });
    current.querySelector('[data-close]').addEventListener('click', () => close());
    current.querySelector('[data-help-ok]').addEventListener('click', () => { setHide(true); close(); });
    current.addEventListener('close', () => { if (dialog === current) dialog = null; current.remove(); });
    current.addEventListener('click', (event) => {
      const t = event.target?.closest?.('[data-help-page],[data-help-tool],[data-help-discord],[data-help-support]');
      if (!t) return;
      if (t.dataset.helpPage) { close(); void navigate?.(t.dataset.helpPage); }
      else if (t.dataset.helpTool) { close(); void openTool?.(t.dataset.helpTool); }
      else if (t.hasAttribute('data-help-discord')) { void Promise.resolve(win?.studioWindow?.openDiscord?.()).catch(() => {}); }
      // 2026-12-12: 문의 고르기 창(디스코드 / 카카오톡 — support-choice.js)
      else if (t.hasAttribute('data-help-support')) { void chooseSupport({win, doc}).catch(() => {}); }
    });
    if (typeof current.showModal === 'function') current.showModal();
    return current;
  }
  // 처음 켠 몇 번만 저절로 연다. 열었으면 true.
  function autoOpen() { if (!shouldAutoOpen(readHelp(storage))) return false; return Boolean(show({auto: true})); }
  return {show, close, autoOpen, get open() { return Boolean(dialog); }};
}
