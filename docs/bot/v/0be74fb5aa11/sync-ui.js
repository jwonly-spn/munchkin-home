// PC 먼치킨 ↔ 휴대폰 먼치킨(웹 봇) 기록 자동 잇기 화면(웹 봇 계획 2 과제 8 — 2026-12-09).
//  띠(#bot-notices 한 줄 자리 — bot-shell.js noticeBands) · 처음 고르기 창 · 상태 한 줄(봇 연결 창·스푼 연결 화면) · 알림(백업 보기·닫기).
//  엔진의 동기 손님(app/src/sync/pc-sync.mjs createPcSync)이 정한 상태를 GET /api/bot/sync 로 받아 그린다.
//  누르는 일은 POST /api/bot/sync/choose {pick} · /trust · /dismiss. 엔진 글(status.text)은 그대로 보이고,
//  화면이 따로 쓰는 글은 사용자가 "공개해" 한 초안 사진(기획\웹봇-20261207\자동잇기\사진\후-1~후-4)과 요구서에 있는 것뿐이다.
//  엔진(Node)이 bot-shell.js 를 불러 송출 띠를 만들므로 이 파일도 Node 에서 불러도 아무 일도 하지 않는다(맨 아래 설치는 진짜 창에서만).
import {pageHidden} from './board-kit.js';

export const SYNC_URL = '/api/bot/sync';
export const SYNC_EVENT = 'jun-sync';
export const SYNC_EVERY_MS = 5000, SYNC_SLOW_MS = 30000;

export const SYNC_UI_TEXT = Object.freeze({
  liveNote: '기록은 저절로 하나로 이어져요',
  chooseTitle: '어느 기록으로 할까요?',
  chooseBody: Object.freeze(['PC와 먼치킨 모바일 기록이 달라요.', '한 번만 고르면 그다음부터는 저절로 같아져요.']),
  // 고르는 자리에서 바로 안내한다(2026-12-29 지원 님 “기록잇기 할 때 안내를 해”)
  chooseHow: Object.freeze(['두 기록은 합쳐지지 않고, 고른 쪽 기록으로 PC와 휴대폰이 똑같이 맞춰져요.', 'PC에서 쌓아 왔으면 PC 기록을, 휴대폰에서 쌓아 왔으면 휴대폰 기록을 골라 주세요.']),
  pickPc: 'PC 기록으로', pickPhone: '휴대폰 기록으로',
  // 저절로 넣은 후원은 고르지 않은 쪽 통장과 함께 빠질 수 있다(12/24). 본문이 보관을 이미 말하면 뒤 문장(chooseLost)만
  chooseNote: '고르지 않은 쪽 기록은 따로 보관해 둬요.\n그쪽에서 새로 받은 후원은 통장에서 빠질 수 있어요.',
  chooseLost: '고르지 않은 쪽에서 새로 받은 후원은 통장에서 빠질 수 있어요.',
  choose: '고르기',
  okLead: 'PC·휴대폰 기록 하나로', okTail: '먼치킨 모바일로 방송해도 이어져요', okWhen: '마지막 맞춘 때',
  backup: '백업 보기', close: '닫기',
  retry: '다시 해 보기', pcGo: 'PC 기록으로 계속', pcGoTwice: '휴대폰 기록은 따로 보관해 둬요. 한 번 더 누르면 계속해요',
  trust: '확인하고 그대로 쓰기', trustTwice: '한 번 더 누르면 그대로 써요',
  // 다른 스푼 계정(조정자 판정 2026-12-09): 휴대폰 자리가 없는 회원도 서버가 맡아 둔 조각 때문에 받으므로 "휴대폰에 이은"이라 쓰지 않는다
  wrongAccount: '서버에 있는 기록과 스푼 계정이 달라서 기록을 잇지 않아요.',
  noBackups: '설정 → 백업과 옮기기에서 백업을 볼 수 있어요.',
  // 무슨 일인지 + 이제 뭘 누르면 되는지(12/18 봇 화면 18번) — 고르기 창·띠 단추 어디서 나도 맞게 "한 번 더 눌러 주세요"
  failed: '기록을 맞추지 못했어요. 인터넷 연결을 확인하고 한 번 더 눌러 주세요.',
  // 맞추지 못해 기다리는 띠의 다음 할 일(12/18 봇 화면 18번)
  needAdoptNext: '[다시 해 보기]를 누르거나 문의하기로 알려 주세요.',
  // 휴대폰을 골랐는데 엔진이 "비어 있는 항목" 확인으로 다시 물을 때(12/18 전체 검토 2번) — 한 번 더 눌러야 적용된다는 것을 알린다
  pickAgain: '그래도 휴대폰 기록을 쓰려면 [휴대폰 기록으로]를 한 번 더 눌러 주세요.',
  // 방 상태 'sync' 의 짧은 말(머리줄 첫 칸·스푼 연결 카드 제목·채팅 칸 머리) — 문제가 아니라 "누가 맡음"으로(과제 7 보고)
  roomWeb: '먼치킨 모바일이 맡음', roomOtherPc: '다른 PC가 맡음', roomAdopting: '먼치킨 모바일 기록으로 맞추는 중', roomNeedAdopt: '기록 맞추지 못해 기다림', roomHold: '기록 맞춰 보는 중',
  // 스푼 연결 카드 제목만 "…요" 문장으로(다른 카드 제목과 같은 결 — 검토 5절)
  cardWeb: '먼치킨 모바일이 이 방송을 맡고 있어요', cardOtherPc: '다른 PC가 이 방송을 맡고 있어요', cardAdopting: '먼치킨 모바일 기록으로 맞추는 중이에요',
  cardNeedAdopt: '기록을 맞추지 못해 기다리고 있어요', cardHold: '기록을 맞춰 보는 중이에요',
  // 고르기 창 맨 아래 오른쪽 옅은 단추(Esc 와 같음 — 창만 닫고 띠는 남는다)
  later: '나중에 고르기'
});
// 엔진 글을 옮겨 적은 것(화면 파일은 엔진 파일을 불러오지 못한다 — 시험이 엔진 SYNC_TEXT 와 같은지 본다).
//  otherDj = 받은 조각 주인이 다름(state error 인데 띠로 알린다) · 나머지 = 방송에 들어가지 않고 기다리는 동안 방 상태 error 칸에 들어가는 글(맨 앞)
export const SYNC_ENGINE_TEXT = Object.freeze({
  otherDj: '다른 스푼 계정의 기록이에요. 맞추지 않았어요.',
  holdStarting: '먼치킨 모바일 서버와 기록을 맞춰 보는 중이에요. 잠시만 기다려 주세요.',
  webLive: '먼치킨 모바일이 이 방송을 맡고 있어요. 방송이 끝나면 PC가 이어받아요.',
  otherPc: '다른 PC의 먼치킨이 맡고 있어요. 그 PC를 끄면 3분 뒤 이 PC가 맡아요.',
  adopting: '먼치킨 모바일 기록으로 맞추는 중이에요. 끝나면 방송에 들어가요.',
  needAdopt: '먼치킨 모바일 기록으로 맞추지 못해 봇이 기다리고 있어요.'
});
const T = SYNC_UI_TEXT;
const WRONG_KEY = 'sync-wrong-account';
const HOLD_STATES = new Set(['starting', 'web-live', 'other-pc', 'adopting', 'need-adopt']);
const HOLD_TEXTS = [SYNC_ENGINE_TEXT.holdStarting, SYNC_ENGINE_TEXT.webLive, SYNC_ENGINE_TEXT.otherPc, SYNC_ENGINE_TEXT.adopting, SYNC_ENGINE_TEXT.needAdopt];
const isStatus = (s) => Boolean(s) && typeof s === 'object' && typeof s.state === 'string';
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
const two = (n) => String(n).padStart(2, '0');

// 시각 "22:44"(이 PC 시각) · 날짜 "12월 8일"(withTime 이면 뒤에 시각)
export function syncTime(ms) { const n = num(ms); if (n === null) return ''; const d = new Date(n); return `${two(d.getHours())}:${two(d.getMinutes())}`; }
export function syncDay(ms, {withTime = false} = {}) { const n = num(ms); if (n === null) return ''; const d = new Date(n); return `${d.getMonth() + 1}월 ${d.getDate()}일${withTime ? ' ' + syncTime(n) : ''}`; }
const sameDay = (a, b) => { const x = num(a), y = num(b); if (x === null || y === null) return false; const p = new Date(x), q = new Date(y); return p.getFullYear() === q.getFullYear() && p.getMonth() === q.getMonth() && p.getDate() === q.getDate(); };

// ── 띠 ──
// 띠 하나 = {key, tone:'info'|'warn', text, note, actions:[{label, go, primary?, twice?, gap?}], closable?}
//  twice = 두 번 눌러 확인(5초 안) · gap = 첫 누름 뒤 이 시간(ms) 안의 둘째 누름은 무시(기록을 덮는 단추 — 빠른 더블클릭 한 번이 두 번 누름이 되지 않게)
//  hidden(key): 이번에 켠 동안 닫은 띠(다른 스푼 계정 띠만 화면이 닫는다 — 나머지 알림은 엔진이 dismiss 로 닫는다)
//  띠가 없는 상태(잘 이어짐·시작하는 중·꺼짐·처리 중·일시 오류)는 상태 한 줄에만 보인다.
export const SYNC_TWICE_GAP_MS = 400;
// 상태 띠(지금 자동 잇기가 하는 일 — 휴대폰 봇이 맡음·다른 PC·맞추는 중·맞추지 못함·고르기·다른 스푼 계정)
export function syncStateBand(s, {hidden = null} = {}) {
  if (!isStatus(s)) return null;
  const isHidden = typeof hidden === 'function' ? hidden : () => false;
  const text = str(s.text);
  if ((s.state === 'web-live' || s.state === 'other-pc') && text) return {key: 'sync-' + s.state, tone: 'info', text, note: T.liveNote, actions: []};
  if (s.state === 'adopting' && text) return {key: 'sync-adopting', tone: 'info', text, note: '', actions: []};
  if (s.state === 'need-adopt' && text) {
    return {key: 'sync-need-adopt', tone: 'warn', text, note: str(s.reason) || T.needAdoptNext, actions: [{label: T.retry, go: 'sync-retry', primary: true}, {label: T.pcGo, go: 'sync-pc', twice: T.pcGoTwice, gap: SYNC_TWICE_GAP_MS}]};
  }
  if (s.state === 'choose' && text) return {key: 'sync-choose', tone: 'info', text, note: '', actions: syncChoice(s) ? [{label: T.choose, go: 'sync-choose', primary: true}] : []};
  if (s.state === 'off' && s.why === 'wrong-account') return isHidden(WRONG_KEY) ? null : {key: WRONG_KEY, tone: 'info', text: T.wrongAccount, note: '', actions: [{label: T.close, go: 'sync-dismiss'}], closable: true};
  if (s.state === 'error' && text === SYNC_ENGINE_TEXT.otherDj) return {key: 'sync-other-dj', tone: 'info', text, note: '', actions: []};
  return null;
}
// 알림 띠(엔진이 dismiss·trust 때만 지운다 — 상태가 바뀌어도 남을 수 있어서 상태 띠와 따로 그린다)
export function syncNoticeBand(s) {
  if (!isStatus(s)) return null;
  const n = s.notice && typeof s.notice === 'object' ? s.notice : null, nText = str(n?.text);
  if (!n || !nText) return null;
  const key = 'sync-notice-' + str(n.code), backups = {label: T.backup, go: 'sync-backups'}, close = {label: T.close, go: 'sync-dismiss'};
  // 맞추기 표시가 남음: 글이 "백업으로 되돌린 뒤…·백업 화면에서 확인" 쪽이라 [백업 보기]를 진하게, 덮는 [확인하고 그대로 쓰기]는 옅게(두 번)
  const trust = {label: T.trust, go: 'sync-trust', twice: T.trustTwice, gap: SYNC_TWICE_GAP_MS};
  // 휴대폰 기록으로 맞췄어요(서버가 앞섬 · 휴대폰 기록을 고름): 사진 후-4 — [백업 보기] [닫기]
  // 고른 뒤 물음 한도를 넘어 못 물은 후원이 통장에서 빠졌다 — 닫을 때까지 남는다
  if (n.code === 'gifts-left') return {key, tone: 'warn', text: nText, note: '', actions: [{...backups, primary: true}, close]};
  if (n.code === 'server-won' || n.code === 'phone-picked') return {key, tone: 'info', text: nText, note: '', actions: [{...backups, primary: true}, close]};
  // 맞추기 표시가 남아 기록을 뽑지 못함(busy) — 백업으로 되돌리거나, 확인하고 그대로 쓴다
  if (n.code === 'adopt-pending') return {key, tone: 'warn', text: nText, note: '', actions: [{...backups, primary: true}, trust]};
  // 맞춘 뒤 표시를 지우지 못함 — 같은 길 + 닫기
  if (n.code === 'pending-left') return {key, tone: 'warn', text: nText, note: '', actions: [{...backups, primary: true}, trust, close]};
  return {key, tone: 'info', text: nText, note: '', actions: [close]};
}
// 띠 목록: 상태 띠가 위, 알림 띠가 그 아래(남은 알림이 막는 띠를 가리지 않게 — 검토 I1)
export function syncBands(s, opts = {}) { return [syncStateBand(s, opts), syncNoticeBand(s)].filter(Boolean); }
// 맨 위 띠 하나(상태 띠, 없으면 알림 띠)
export function syncBand(s, opts = {}) { return syncBands(s, opts)[0] ?? null; }

// ── 처음 고르기 창 ──
// → {title, body:[두 줄], picks:[{pick, label, sub, primary}], note} | null(고를 자료가 없음)
export function syncChoice(s) {
  if (!isStatus(s) || s.state !== 'choose' || !s.choose || typeof s.choose !== 'object') return null;
  const {pc, phone} = s.choose;
  if (!pc || !phone) return null;
  // 두 쪽이 같은 날 저장이면 날짜만으로는 가를 수 없어 시각까지 적는다
  const withTime = sameDay(pc.savedAt, phone.savedAt);
  const sub = (side) => { const people = Number.isFinite(Number(side.people)) ? Number(side.people) : 0, day = syncDay(side.savedAt, {withTime}); return `청취자 ${people.toLocaleString('ko-KR')}명${day ? ` · ${day} 저장` : ''}`; };
  const body = [...(s.choose.checkRecords ? [s.text] : T.chooseBody), ...T.chooseHow];
  // 본문이 이미 "고르지 않은 쪽은 백업에 남아요"라고 말하면 아래 줄은 후원 이야기만 둬요(같은 말을 두 번 하지 않게 — 12/18 봇 결함 8번)
  return {title: T.chooseTitle, body, picks: [{pick: 'pc', label: T.pickPc, sub: sub(pc), primary: true}, {pick: 'phone', label: T.pickPhone, sub: sub(phone), primary: false}], note: body.some((t) => str(t).includes('백업에 남아요')) ? T.chooseLost : T.chooseNote};
}

// ── 상태 한 줄(봇 연결 창 · 스푼 연결 화면) ──
// → {state, lead(굵게), text(흐리게)} | null(스위치가 꺼져 있으면 숨김 — 사진 후-3)
//  shown = 그 화면에 이미 보이는 글(카드 둘째 줄 — 방 상태 sync 이면 엔진의 기다리는 글). lead 가 그 안에 있으면 lead 를 빼고
//  "마지막 맞춘 때"만 둔다(그것도 없으면 줄을 숨긴다 — 같은 문장을 두 번 적지 않게, 검토 M4).
export function syncLine(s, {shown = ''} = {}) {
  if (!isStatus(s)) return null;
  const when = syncTime(s.lastAt), whenText = when ? `${T.okWhen} ${when}` : '';
  if (s.state === 'ok') return {state: 'ok', lead: T.okLead, text: [whenText, T.okTail].filter(Boolean).join(' · ')};
  if (s.state === 'off') {
    if (s.why === 'wrong-account') return {state: 'off', lead: T.wrongAccount, text: ''};
    const text = str(s.text);
    return text ? {state: 'off', lead: text, text: ''} : null;
  }
  const text = str(s.text);
  if (!text) return null;
  if (str(shown) && str(shown).includes(text)) return whenText ? {state: s.state, lead: '', text: whenText} : null;
  return {state: s.state, lead: text, text: whenText};
}
export function syncLineHtml(line, escape) {
  if (!line) return '';
  const parts = [line.lead ? `<b>${escape(line.lead)}</b>` : '', line.text ? `<span>${escape(line.text)}</span>` : ''].filter(Boolean);
  return `<p class="sync-line" data-state="${escape(line.state)}">${parts.join(' ')}</p>`;
}

// 방 상태 'sync'(엔진 open-room.mjs SYNC_STATE — 과제 7): 자동 잇기 때문에 방송에 들어가지 않고 기다리는 중. error 칸 = 위 기다리는 글.
export const SYNC_ROOM_STATE = 'sync';
// 그 상태의 짧은 말(error 칸의 기다리는 글로 가른다 — 모르는 글이면 "기록 맞춰 보는 중")
//  머리줄 첫 칸·채팅 칸 머리 = 짧은 말 · 스푼 연결 카드 제목(sentence) = "…요" 문장
export function syncRoomTitle(error, {sentence = false} = {}) {
  const e = str(error);
  if (e.startsWith(SYNC_ENGINE_TEXT.webLive)) return sentence ? T.cardWeb : T.roomWeb;
  if (e.startsWith(SYNC_ENGINE_TEXT.otherPc)) return sentence ? T.cardOtherPc : T.roomOtherPc;
  if (e.startsWith(SYNC_ENGINE_TEXT.adopting)) return sentence ? T.cardAdopting : T.roomAdopting;
  if (e.startsWith(SYNC_ENGINE_TEXT.needAdopt)) return sentence ? T.cardNeedAdopt : T.roomNeedAdopt;
  return sentence ? T.cardHold : T.roomHold;
}
// 맞추지 못해 봇이 방송에 들어가지 않고 기다리는 중인가(방 상태 sync + 기다리는 글이 needAdopt) — 이 상태만 알려야 하는 문제다(나머지는 누가 맡는지일 뿐)
export const syncRoomNeedsAdopt = (room) => room?.state === SYNC_ROOM_STATE && str(room?.error).startsWith(SYNC_ENGINE_TEXT.needAdopt);

// 자동 잇기가 방송에 들어가지 않고 기다리게 하는 중인가(방 상태 'sync' — 과제 7. 예전 모양: error 칸에 기다리는 글이 든 다른 상태).
//  그동안 봇 틀의 "스푼 API 봇: 확인 필요 · …" 띠를 겹쳐 띄우지 않는다(띠는 자동 잇기 띠 하나).
export function syncHoldsRoom(sync, room) {
  if (room?.state === SYNC_ROOM_STATE) return true;
  if (!isStatus(sync) || !HOLD_STATES.has(sync.state)) return false;
  const err = typeof room?.error === 'string' ? room.error : '';
  return Boolean(err) && HOLD_TEXTS.some((t) => err.startsWith(t));
}

// 청취자 화면: 맞추면서 번호가 바뀌어 "다 지우지 못한 청취자"(다시 지울 목록)에서 뺀 번호(계획 1 — eraseRetry 번호 갈린 줄)
export function retryMovedText(s) {
  const list = Array.isArray(s?.adopted?.retryMoved) ? s.adopted.retryMoved.filter((t) => typeof t === 'string' && t) : [];
  if (!list.length) return '';
  // 떠난 번호는 적지 않는다(이미 없는 번호라 누구인지 알 길이 없다 — 검토 M10)
  return `휴대폰 기록으로 맞추면서 번호가 바뀌어, 다 지우지 못한 청취자 ${list.length}명을 다시 지울 목록에서 뺐어요. 지우려던 청취자가 목록에 아직 있으면 청취자 화면에서 한 번 더 지워 주세요.`;
}

// ── 모양(새 색 없음 — 화이트 갤러리 이름만. 안내 띠는 pass-ui.js 의 띠와 같은 모양: 그 띠가 안 그려져도 보이게 같은 줄을 둔다) ──
const STYLE_ID = 'sync-ui-style';
const CSS = `.bot-notices:empty{display:none}
.bot-notices{display:grid;gap:8px;padding:8px 30px 0}
.bot-notice-band.sync-band{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:8px 10px 8px 16px;border-radius:12px;background:var(--blue-soft);color:var(--ink);font-size:13.5px;line-height:1.5}
.bot-notice-band.sync-band>span{flex:1 1 260px;min-width:0;white-space:pre-line;font-weight:650;word-break:keep-all;overflow-wrap:break-word}
.bot-notice-band.sync-band>span small{font-weight:500;color:var(--muted);margin-left:8px}
.bot-notice-band.sync-band button{min-height:32px;padding:0 14px;font-size:13px}
.bot-notices .bot-alert-strip.sync-band{gap:8px 12px;padding:9px 10px 9px 16px;border-radius:12px;font-size:13.5px;font-weight:600;line-height:1.5}
.bot-notices .bot-alert-strip.sync-band>span{flex:1 1 280px;white-space:pre-line;word-break:keep-all;overflow-wrap:break-word}
.bot-notices .bot-alert-strip.sync-band>span small{display:block;font-weight:500}
.bot-notices .bot-alert-strip.sync-band button{min-height:34px;padding:0 14px;font-size:13px}
@media(max-width:1200px){.bot-notices{padding:8px 22px 0}}
dialog.sync-choose{width:min(440px,92vw)}
dialog.sync-choose :is(h2,p,b,span){word-break:keep-all;overflow-wrap:break-word}
.sync-picks{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
dialog.sync-choose .sync-pick{display:grid;gap:4px;align-content:center;width:100%;height:auto;min-height:84px;margin:0;padding:14px 16px;text-align:left;white-space:normal;line-height:1.4}
.sync-pick-name{font-size:var(--text-md);font-weight:700}
.sync-pick-sub{font-size:var(--text-xs);font-weight:500;opacity:.8}
dialog.sync-choose .sync-choose-note{margin-top:12px;white-space:pre-line;font-size:var(--text-xs)}
dialog.sync-choose .sync-choose-error{margin-top:10px;padding:8px 12px;border-radius:var(--radius);background:var(--warn-soft);color:var(--warn-ink);font-size:var(--text-xs)}
dialog.sync-choose [hidden]{display:none!important}
dialog.sync-choose h2:focus{outline:none}
@media(max-width:480px){.sync-picks{grid-template-columns:1fr}}
.sync-line{margin:12px 0 0;padding:10px 16px;border-radius:12px;background:var(--blue-soft);color:var(--ink);font-size:13.5px;line-height:1.5;white-space:pre-line;word-break:keep-all;overflow-wrap:break-word}
.sync-line b{font-weight:700}
.sync-line span{margin-left:4px;color:var(--muted)}`;
export function ensureSyncStyle(doc = typeof document === 'undefined' ? null : document) {
  try { if (!doc?.head || doc.getElementById?.(STYLE_ID) || doc.querySelector?.('#' + STYLE_ID)) return; const s = doc.createElement('style'); s.setAttribute('id', STYLE_ID); s.textContent = CSS; doc.head.append(s); } catch { /* 모양을 못 붙여도 글은 보인다 */ }
}

// ── 엔진에 묻는 손님 ──
// GET /api/bot/sync 를 5초마다(꺼짐이면 30초) · 바뀌면 알림 · 404(이 길이 없는 엔진 — 통합판·송출·예전 엔진)면 그만 묻고 아무것도 없음.
//  잠깐 답하지 않으면 마지막 상태를 그대로 둔다(띠가 깜빡이지 않게). 창이 숨어 있으면 묻지 않는다.
export function createSyncClient({fetch: fetchFn = typeof fetch === 'function' ? (...a) => fetch(...a) : null, url = SYNC_URL, every = SYNC_EVERY_MS, slow = SYNC_SLOW_MS,
  timers = null, visible = () => !pageHidden()} = {}) {
  const set0 = timers?.setTimeout || ((fn, ms) => { const t = setTimeout(fn, ms); t?.unref?.(); return t; }), clear0 = timers?.clearTimeout || ((id) => clearTimeout(id));
  let last = null, key = '', timer = null, running = false, gone = false;
  const changes = new Set(), polls = new Set(), closed = new Set();
  const call = (set, v) => { for (const fn of [...set]) { try { fn(v); } catch { /* 한 곳이 틀려도 나머지는 그린다 */ } } };
  function set(s) {
    const next = isStatus(s) ? s : null;
    // 다른 스푼 계정이 풀리면 닫은 기억도 지운다(다시 생기면 다시 띄운다)
    if (!(next?.state === 'off' && next?.why === 'wrong-account')) closed.delete(WRONG_KEY);
    const k = next ? JSON.stringify(next) : '';
    if (k === key) return;
    key = k; last = next; call(changes, last);
  }
  async function refresh() {
    if (gone || !fetchFn) return last;
    try {
      const r = await fetchFn(url, {cache: 'no-store'});
      if (r?.status === 404) { gone = true; stopTimer(); set(null); return null; }
      if (r?.ok) set(await r.json());
    } catch { /* 엔진이 잠깐 답하지 않음 — 마지막 상태 그대로 */ }
    call(polls, last);
    return last;
  }
  const stopTimer = () => { if (timer !== null) clear0(timer); timer = null; };
  const plan = () => { stopTimer(); if (running && !gone) timer = set0(() => void tick(), last?.state === 'off' ? slow : every); };
  async function tick() { timer = null; if (!running) return; if (visible()) await refresh(); plan(); }
  async function post(path, body = {}) {
    if (!fetchFn) throw Error(T.failed);
    const r = await fetchFn(url + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(str(d?.error) || T.failed), {code: d?.code, status: r.status});
    if (isStatus(d)) set(d); else await refresh();
    return d;
  }
  return {
    status: () => last,
    refresh,
    start() { if (running) return; running = true; void tick(); },
    stop() { running = false; stopTimer(); },
    choose: (pick) => post('/choose', {pick}),
    trust: () => post('/trust', {}),
    dismiss: () => post('/dismiss', {}),
    hidden: (k) => closed.has(k),
    hide(k) { closed.add(k); call(changes, last); },
    onChange(fn) { changes.add(fn); return () => changes.delete(fn); },
    onPoll(fn) { polls.add(fn); return () => polls.delete(fn); }
  };
}

const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const winOf = () => (typeof window === 'undefined' ? null : window);
const showBackups = (toast) => { const show = winOf()?.junApp?.tools?.show; if (typeof show === 'function') { void show('backups'); return; } toast?.(T.noBackups); };

// 띠 하나 그리기. desc = syncBand(…) · ctx = {client, doc, toast, after(다 한 뒤 — 띠를 다시 그린다), showTool, openChoice, now}
//  info = 회색 안내 띠(.bot-notice-band — 사진 후-1·후-4) · warn = 노란 알림 띠(.bot-alert-strip — 맞추지 못함·맞추기 표시가 남음)
export function syncBandEl(desc, {client = winOf()?.junSync, doc = typeof document === 'undefined' ? null : document, toast = () => {}, after = () => {},
  showTool = null, openChoice = null, now = () => Date.now()} = {}) {
  if (!desc || !doc) return null;
  ensureSyncStyle(doc);
  const warn = desc.tone === 'warn';
  const box = el(doc, 'div', (warn ? 'bot-alert-strip' : 'bot-notice-band') + ' sync-band');
  box.dataset.key = desc.key;
  if (warn) box.dataset.tone = 'warn';
  box.setAttribute('role', warn ? 'alert' : 'status');
  const text = el(doc, 'span', '', desc.text);
  if (desc.note) text.append(el(doc, 'small', '', desc.note));
  box.append(text);
  const run = async (go) => {
    if (go === 'sync-backups') { if (showTool) showTool('backups'); else showBackups(toast); return; }
    if (go === 'sync-choose') { (openChoice || winOf()?.junSync?.openChoice)?.(); return; }
    if (go === 'sync-dismiss' && desc.closable) { client?.hide?.(desc.key); after(); return; }
    const call = {'sync-retry': () => client.choose('phone'), 'sync-pc': () => client.choose('pc'), 'sync-trust': () => client.trust(), 'sync-dismiss': () => client.dismiss()}[go];
    if (!call || !client) return;
    try { await call(); } catch (e) { toast(e?.message || T.failed); }
    after();
  };
  for (const a of desc.actions || []) {
    const b = el(doc, 'button', a.primary ? 'primary' : '', a.label); b.type = 'button';
    let armed = null, revert = null;
    b.onclick = async () => {
      // 두 번 눌러 확인(5초 안에 한 번 더) — 덮거나 표시를 지우는 일
      if (a.twice && (armed === null || now() - armed > 5000)) {
        armed = now(); b.textContent = a.twice; clearTimeout(revert);
        revert = setTimeout(() => { armed = null; if (b.isConnected) b.textContent = a.label; }, 5000); revert?.unref?.();
        return;
      }
      // 기록을 덮는 단추: 첫 누름 바로 뒤(gap 안)의 둘째 누름은 무시 — 빠른 더블클릭 한 번으로 끝나지 않게(검토 M2)
      if (a.twice && a.gap && now() - armed < a.gap) return;
      clearTimeout(revert); armed = null;
      b.disabled = true;
      try { await run(a.go); } finally { b.disabled = false; if (a.twice) b.textContent = a.label; }
    };
    box.append(b);
  }
  return box;
}

// 처음 고르기 창(사진 후-2). 한 번 누르면 고른다(고르지 않은 쪽은 엔진이 따로 보관 — 백업). 오류는 창 안에 한 줄.
//  맨 아래 오른쪽 [나중에 고르기](옅은 단추 — Esc 와 같음): 창만 닫고 띠는 남는다(창을 없애려고 진한 단추를 누르는 일을 막는 길).
//  guardMs: 저절로 뜬 창은 뜬 뒤 이 시간 동안 고르기 단추 누름을 받지 않는다(다른 곳을 누르던 손이 떨어지지 않게 — 띠 [고르기]로 연 창은 0).
export function openSyncChoice(s, {client = winOf()?.junSync, doc = typeof document === 'undefined' ? null : document, guardMs = 0, now = () => Date.now()} = {}) {
  const m = syncChoice(s);
  if (!m || !doc?.body) return null;
  ensureSyncStyle(doc);
  for (const old of doc.querySelectorAll('dialog.sync-choose')) { try { old.close(); } catch { /* 이미 닫힘 */ } old.remove(); }
  const d = el(doc, 'dialog', 'ask-dialog sync-choose');
  d.setAttribute('aria-labelledby', 'sync-choose-title');
  const h = el(doc, 'h2', '', m.title); h.setAttribute('id', 'sync-choose-title'); h.setAttribute('tabindex', '-1');
  d.append(h, ...m.body.map((t) => el(doc, 'p', '', t)));
  const picks = el(doc, 'div', 'sync-picks'), err = el(doc, 'p', 'sync-choose-error', '');
  err.hidden = true; err.setAttribute('role', 'alert');
  const openedAt = now();
  const buttons = m.picks.map((p) => {
    const b = el(doc, 'button', 'sync-pick' + (p.primary ? ' primary' : '')); b.type = 'button';
    b.setAttribute('data-sync-pick', p.pick);
    b.append(el(doc, 'span', 'sync-pick-name', p.label), el(doc, 'span', 'sync-pick-sub', p.sub));
    b.onclick = async () => {
      if (guardMs > 0 && now() - openedAt < guardMs) return;
      for (const x of buttons) x.disabled = true;
      err.hidden = true;
      try {
        const next = await client.choose(p.pick);
        if (next?.state === 'choose' && next.choose?.checkRecords) {
          err.textContent = p.pick === 'phone' ? `${next.text} ${T.pickAgain}` : next.text; err.hidden = false; h.focus?.();
        } else d.close();
      }
      catch (e) { err.textContent = e?.message || T.failed; err.hidden = false; }
      finally { for (const x of buttons) x.disabled = false; }
    };
    return b;
  });
  picks.append(...buttons);
  const foot = el(doc, 'div', 'ask-actions sync-choose-foot'), later = el(doc, 'button', '', T.later);
  later.type = 'button'; later.setAttribute('data-sync-later', ''); later.onclick = () => d.close();
  foot.append(later);
  d.append(picks, ...(m.note ? [el(doc, 'p', 'sync-choose-note', m.note)] : []), err, foot);
  d.addEventListener('close', () => d.remove());
  doc.body.append(d);
  d.showModal();
  // 첫 초점은 제목(누를 것이 아니다): 창이 저절로 뜰 때 채팅 칸에서 치던 Enter 가 바로 한쪽을 고르지 않게. Tab 으로 단추에 간다.
  h.focus?.();
  return d;
}

// 설치: 엔진에 묻기 시작 · window.junSync(손님 + openChoice) · 바뀌면 'jun-sync' 사건(봇 틀이 띠를 다시 그린다)
//  고르기 창은 고르기 상태에 들어올 때 한 번만 저절로 띄운다(화면을 처음 열 때 이미 고르기면 그때 한 번). 닫은 뒤에는 띠의 [고르기]로만 연다
//  (PC 기록 저장 시각·청취자 수가 바뀌어도 다시 안 띄움 — 검토 I2). 다른 큰 창이 열려 있으면 그 창이 닫힌 뒤 다음 확인에 띄운다(M5).
//  창 종류(검토 M8·M11): 본 창·송출 한 창 안(embed=1) = 5초마다 묻고 창을 띄움 · 따로 띄운 창(?page=) = 30초마다 묻고 창은 안 띄움(띠만)
//  · 채팅만 띄운 창(?page=chat — 띠가 없다) = 묻지 않음. 다른 곳(휴대폰 등)에서 고르기가 끝나면 창을 닫는다.
export const SYNC_AUTO_GUARD_MS = 600;
export function installSyncUi({doc = typeof document === 'undefined' ? null : document, win = winOf(), fetch: fetchFn, timers, visible, client = null, now = () => Date.now()} = {}) {
  if (win?.junSync) return win.junSync;
  const q = new URLSearchParams(String(win?.location?.search || '')), embed = q.get('embed') === '1', page = q.get('page');
  const popout = Boolean(page) && !embed, chatOnly = page === 'chat' && !embed;
  const c = client || createSyncClient({...(fetchFn ? {fetch: fetchFn} : {}), ...(timers ? {timers} : {}), ...(visible ? {visible} : {}), ...(popout ? {every: SYNC_SLOW_MS} : {})});
  let dialog = null, wasChoose = false, owed = false;
  const show = (opts) => { dialog = openSyncChoice(c.status(), {client: c, doc, now, ...opts}); return dialog; };
  const openChoice = () => { owed = false; return show({}); };   // 띠 [고르기]로 열면 미뤄 둔 저절로 띄우기는 끝(Esc 로 닫은 뒤 다시 안 뜸 — 마지막 고침 2)
  const otherOpen = () => Boolean(doc.querySelector('dialog[open]') || [...doc.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((e) => !e.hidden));   // 숨겨 둔 창(새 화면의 핫픽스 창)은 세지 않는다
  const maybeOpen = (s) => {
    const choose = isStatus(s) && s.state === 'choose' && Boolean(syncChoice(s));
    if (choose && !wasChoose) owed = true;
    if (!choose) owed = false;
    wasChoose = choose;
    if (!owed || popout || !doc || otherOpen()) return;
    if (show({guardMs: SYNC_AUTO_GUARD_MS})) owed = false;
  };
  c.onChange((s) => {
    if (dialog && (!isStatus(s) || s.state !== 'choose')) { try { dialog.close(); } catch { /* 이미 닫힘 */ } dialog = null; }
    try { const E = win?.CustomEvent || globalThis.CustomEvent; if (E && win?.dispatchEvent) win.dispatchEvent(new E(SYNC_EVENT, {detail: s})); } catch { /* 알림을 못 보내도 다음에 그린다 */ }
  });
  c.onPoll(maybeOpen);
  const ui = Object.freeze({...c, openChoice});
  if (win) win.junSync = ui;
  if (doc) ensureSyncStyle(doc);
  if (!chatOnly) c.start();
  return ui;
}

// 진짜 창에서만 저절로 설치(시험·엔진처럼 가짜 window 이거나 없는 곳에서는 하지 않는다)
if (typeof window !== 'undefined' && typeof document !== 'undefined' && /^https?:$/.test(String(window.location?.protocol || ''))) installSyncUi();
