// 청취자 카드 + 기록 지키기 화면. render(ctx) = 방송 관리의 "청취자 카드" 페이지, openListenerCard = 어느 화면에서나 여는 카드 창,
// boardNotice = 방송 상황판의 기다리는 일 알림(청취자가 기록 삭제를 요청했을 때만 한 줄 — 진행 중 줄에는 넣지 않는다).
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
// 방문 기록(온 날짜·온 날 수·연속·처음·오랜만·단골)·지난 방송 목록·머문 시간은 두지 않는다(2026-10-08 스푼 다섯 번째 답변). 메모·생일 칸도 없다. 지우기는 "지우기"를 적어야 된다.
import {savedText} from './where-saved.js';
import {starButton, forgetPerson} from './focused-chat.js';
import {attendOld} from './attend-mode.js';
import {lidHtml, jlOf} from './listener-id.js';
// 차분한 화면(2026-11-07): 긴 안내는 ⓘ, 자주 안 여는 "기록 지키기"는 접는 칸(열고 닫은 것을 기억) — calm-ui.js, 모양은 calm.css + calm-onair.css
import {tipHtml, wireCalm} from './calm-ui.js';
// PC·휴대폰 기록 자동 잇기(2026-12-09 — sync-ui.js): 맞추면서 번호가 바뀌어 다시 지울 목록에서 뺀 청취자(계획 1 — eraseRetry 번호 갈린 줄)
import {retryMovedText} from './sync-ui.js';
const STYLE_ID = 'pp-style';
const CSS = `
.pp-scope{--pp-new:#fff3d6;--pp-new-ink:#7a4b00;--pp-long:#dff5ea;--pp-long-ink:#0f5e3d;--pp-reg:#e6efff;--pp-reg-ink:#1d4ea8;--pp-back:#ffeadf;--pp-back-ink:#93360f;--pp-alert:#ffe4e4;--pp-alert-ink:#a11d1d;--pp-on-alert:#fff;--pp-live:#e3f6ea;--pp-live-ink:#1f6b43;--pp-backdrop:#151c3359}
body[data-theme=on] .pp-scope{--pp-new:#3d3216;--pp-new-ink:#ffd98a;--pp-long:#173a2b;--pp-long-ink:#8fe6bd;--pp-reg:#1d2d4d;--pp-reg-ink:#a9c7ff;--pp-back:#3d2519;--pp-back-ink:#ffbf9e;--pp-alert:#401c1c;--pp-alert-ink:#ffaaaa;--pp-on-alert:#2a1010;--pp-live:#173a2b;--pp-live-ink:#8fe6bd;--pp-backdrop:#000000a6}
.pp-scope{font-size:15px;color:var(--ink)}
.pp-scope .pp-sub{color:var(--muted);font-size:15px;margin:4px 0 0;line-height:1.6}
.pp-scope .pp-hint{color:var(--muted);font-size:15px;margin:8px 0 0;line-height:1.6}
.pp-scope h2{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:18px;margin:0}
.pp-scope h3{font-size:15px;margin:0 0 8px;color:var(--muted);font-weight:700}
.pp-scope button{min-height:var(--control-h,40px);font-size:15px;padding:8px 16px;cursor:pointer}
.pp-scope .pp-count{background:var(--soft);color:var(--muted);border-radius:999px;padding:0 10px;font-size:15px;font-weight:700}
.pp-pill{display:inline-flex;align-items:center;font-size:15px;font-weight:700;border-radius:999px;padding:2px 11px;white-space:nowrap;background:var(--soft);color:var(--muted)}
.pp-pill.new{background:var(--pp-new);color:var(--pp-new-ink)}.pp-pill.long{background:var(--pp-long);color:var(--pp-long-ink)}.pp-pill.reg{background:var(--pp-reg);color:var(--pp-reg-ink)}.pp-pill.back{background:var(--pp-back);color:var(--pp-back-ink)}
.pp-pill.alert{background:var(--pp-alert);color:var(--pp-alert-ink)}.pp-pill.live{background:var(--pp-live);color:var(--pp-live-ink)}.pp-pill.mgr{background:var(--blue-soft);color:var(--accent)}.pp-pill.sub{background:var(--pp-reg);color:var(--pp-reg-ink)}
.pp-search{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}
.pp-search input{flex:1 1 240px;min-height:44px!important;font-size:16px!important}
.pp-rows{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:2px}
.pp-rows li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line)}
.pp-rows li:last-child{border-bottom:0}
.pp-open{display:block;width:100%;text-align:left;border:0!important;background:transparent!important;padding:2px 0!important;min-height:0!important;color:inherit}
.pp-open:hover .pp-n{text-decoration:underline}
.pp-n{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:17px;font-weight:800;min-width:0;overflow-wrap:anywhere}
.pp-c{font-size:15px;color:var(--muted);margin-top:2px;overflow-wrap:anywhere}
.pp-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.pp-empty{color:var(--muted);text-align:center;padding:22px 0}
.pp-ask{border-color:var(--pp-alert-ink)!important}
.pp-notice{background:var(--blue-soft);color:var(--ink);border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:15px}
.pp-more summary{cursor:pointer;font-size:16px;font-weight:700;padding:4px 0}
.pp-more ul{margin:10px 0 0;padding-left:20px;line-height:1.8}
.pp-setting{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}
.pp-setting input{width:110px}
dialog.pp-dialog{width:min(760px,94vw);max-height:92vh;overflow:auto;border:1px solid var(--line);border-radius:16px;padding:22px 24px;background:var(--surface);color:var(--ink)}
dialog.pp-dialog::backdrop{background:var(--pp-backdrop)}
.pp-top{display:flex;align-items:flex-start;gap:12px}
.pp-top .pp-title{flex:1;min-width:0}
.pp-name{font-size:24px;font-weight:800;margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;overflow-wrap:anywhere}
.pp-close{border:0!important;background:var(--soft)!important;border-radius:10px;font-size:20px!important;padding:4px 12px!important}
.pp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}
@media(max-width:640px){.pp-grid{grid-template-columns:minmax(0,1fr)}}
.pp-box{background:var(--soft);border-radius:14px;padding:14px 16px;min-width:0}
.pp-box dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:0;font-size:15px}
.pp-box dt{color:var(--muted)}.pp-box dd{margin:0;font-weight:700;overflow-wrap:anywhere}
.pp-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}
.pp-nums b{display:block;font-size:26px;font-weight:800;line-height:1.15}
.pp-nums b small{margin-left:3px;font-size:15px;font-weight:700;color:var(--muted)}
.pp-nums span{font-size:15px;color:var(--muted)}
.pp-lives{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:15px}
.pp-lives li{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pp-lives li span:last-child{color:var(--muted)}
.pp-banner{margin-top:12px;border-radius:12px;padding:10px 14px;background:var(--pp-alert);color:var(--pp-alert-ink);font-weight:700}
.pp-banner button{margin-left:8px}
[data-pp-notice] .pp-banner{margin:0 0 12px}
.pp-link{margin-top:12px;font-size:15px}
.pp-danger{margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.pp-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.pp-foot-gap{flex:1 1 20px}
.pp-fold{margin:8px 0 0}
.pp-fold summary{cursor:pointer;font-size:15px;font-weight:700;color:var(--muted)}
.pp-pill.pp-link-linked{background:var(--blue-soft);color:var(--accent)}
.pp-link button{margin-left:6px}
.pp-guard{margin:10px 0 0;padding-left:20px;line-height:1.8}
.pp-danger .pp-warn{font-weight:700}
.pp-danger .pp-go{background:var(--pp-alert-ink)!important;color:var(--pp-on-alert)!important;border-color:var(--pp-alert-ink)!important;font-weight:800}
.pp-danger .pp-go:disabled{opacity:.45}
.pp-confirm{margin-top:12px;background:var(--pp-alert);border-radius:12px;padding:14px 16px;color:var(--ink)}
.pp-confirm ul{margin:8px 0;padding-left:20px;line-height:1.75}
.pp-confirm label{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:10px;font-weight:700}
.pp-confirm input{width:140px;min-height:42px!important;font-size:16px!important}
.pp-confirm .pp-acts{justify-content:flex-start;margin-top:12px}
@media(prefers-reduced-motion:no-preference){.pp-rows li.pp-in{animation:pp-in .3s ease-out}@keyframes pp-in{from{opacity:0;transform:translateY(-4px)}}}
`;
function ensureStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style'); el.id = STYLE_ID; el.textContent = CSS; document.head.append(el);
}
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const n = (v) => Number(v || 0).toLocaleString('ko-KR');
const DAY = 86400000;
export function dayText(at) { return at ? new Date(at).toLocaleDateString('ko-KR', {year: 'numeric', month: 'long', day: 'numeric'}) : '—'; }
export function agoText(at, now = Date.now()) {
  if (!at) return '';
  const diff = Math.max(0, now - at);
  if (diff < 60000) return '방금';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / 3600000)}시간 전`;
  if (diff < 30 * DAY) return `${Math.floor(diff / DAY)}일 전`;
  return dayText(at);
}
// 지우지 못한 곳(화면 글). 엔진이 failedLabels 를 주면 그대로 쓴다.
const KIND_TEXT = {dj: '청취자 기록 지움', reapply: '백업 복원 뒤 다시 지움', retry: '남은 기록 다시 지움'};
const PART_TEXT = {core: '봇 기록', features: '봇 기능 기록', bank: '통장', roulette: '룰렛', walk: '산책', sync: '옛 팬페이지 대기열', openPeople: '스푼 API 봇 번호표'};
export function failedText(r) { const list = Array.isArray(r?.failedLabels) && r.failedLabels.length ? r.failedLabels : (r?.failed || []).map((x) => PART_TEXT[x] || '일부 기록'); return list.join(', '); }
export function eraseResultText(r, nickname) {
  return r.ok ? `${nickname}님의 기록을 지웠어요. (${n(r.total)}건)` : `대부분 지웠지만 지우지 못한 곳이 있어요(${failedText(r) || '일부 기록'}). 잠시 뒤에 다시 지워 주세요.`;
}
// 지우고도 남겨 둔 것(엔진의 left): DJ가 설정에 적어 둔 고유닉, 닉네임이 같은 다른 청취자 때문에 남긴 예전 하트 순위 줄
export function eraseLeftText(r) {
  const left = r?.left || {}, out = [];
  if (Number(left.settings) > 0) out.push(`설정 ${n(left.settings)}곳(지정 인사·복권 지급 권한 등)에 이 청취자 번호가 남아 있어요. 필요하면 설정에서 지워 주세요.`);
  if (Number(left.sameName) > 0) out.push(`닉네임이 같은 다른 청취자가 있어 예전 하트 순위 ${n(left.sameName)}줄은 남겼어요.`);
  return out.join(' ');
}
// 지정 채팅에서 뺄 고유닉: 카드의 고유닉들 + 엔진이 넓혀 지운 고유닉(이어진 jl 번호·예전 고유닉)
export function forgetTags(card, r) { return [...new Set([card?.tag, ...(card?.actualTags || []), ...(Array.isArray(r?.tags) ? r.tags : [])].filter((t) => typeof t === 'string' && t))]; }
// 카드의 ☆: 채팅 줄이 싣고 오는 고유닉(가장 최근에 본 지금 고유닉 또는 jl 번호)으로 지정하고, 같은 사람의 다른 고유닉으로 골라 둔 것도 ★로 본다.
export function cardStar(card) { const tags = (card?.actualTags || []).filter(Boolean); return {tag: tags[0] || card?.tag, aka: tags.slice(1), nickname: card?.nickname}; }
const encode = (tag) => encodeURIComponent(String(tag || ''));
// 찾기 목록의 "N분 전": 지금 방에 있는 사람은 붙이지 않는다(조용히 듣는 사람은 마지막으로 본 때가 들어온 때라 "지금 있어요"와 어긋난다).
// 마지막으로 본 때(며칠 전)는 보여 주지 않는다(2026-10-08 — 청취자마다 온 날짜를 알리지 않는다). 예전 화면과 맞추려고 함수는 남긴다.
export function listSeenText() { return ''; }
const isJl = (t) => /^jl-\d+$/.test(String(t || ''));
// 기록 구분(스푼 API 봇은 청취자를 새 번호 jl-n 으로 안다): linked = 새 번호가 예전 기록과 이어짐 · new = 새 번호만 · old = 예전 기록만.
// 엔진이 link 를 주면 그대로, 아니면 고유닉 모양으로 가늠한다.
export function linkKind(r) {
  const given = typeof r?.link === 'string' ? r.link : r?.link?.kind;
  if (['linked', 'new', 'old'].includes(given)) return given;
  if (isJl(r?.tag)) return 'new';
  return isJl(r?.actualTag) || (r?.actualTags || []).some(isJl) ? 'linked' : 'old';
}
const LINK_WORD = {linked: '이어짐', new: '새 기록', old: '예전 기록'};
const LINK_TITLE = {linked: '새 번호가 예전 기록과 이어져 있어요. 통장·킵을 그대로 써요.', new: 'jl 번호로 새로 쌓는 기록이에요. 예전 기록과는 아직 이어지지 않았어요.', old: '예전 고유닉으로 쌓인 기록이에요. 아직 jl 번호와 이어지지 않았어요.'};
export function linkPill(r) { const k = linkKind(r); return `<span class="pp-pill pp-link-${k}" title="${LINK_TITLE[k]}">${LINK_WORD[k]}</span>`; }
// 청취자 번호는 jl 번호 하나로 보인다(2026-10-25 사용자 "어디는 jl 로, 어디는 고유닉으로 나와 보기 힘들어 — 모든 걸 jl 로 통일").
// 이어진 사람은 기록 열쇠(예전 고유닉) 대신 지금 jl 번호, 이어지지 않은 예전 기록은 "예전 기록 @고유닉"(listener-id.js).
const jlHint = (r) => [r?.actualTag, ...(r?.actualTags || [])].find(isJl) || '';
// 찾기 목록의 둘째 줄: "jl-3" 또는 "예전 기록 @고유닉"
export function listTagText(r) {
  const tag = String(r?.tag || ''), jl = jlOf(tag, jlHint(r));
  return jl ? esc(jl) : tag ? '예전 기록 @' + esc(tag) : '';
}
// 카드 이름 아래 한 줄: 맨 앞에 jl 번호 칩(눌러 복사 — idChip), 뒤에 기록 구분 한마디
export function cardSubtitle(c) {
  const kind = linkKind(c);
  if (kind === 'linked') return '예전 기록과 이어져 있어요 · 통장·킵을 그대로 써요';
  if (kind === 'new') return '스푼 API 봇이 붙인 jl 번호예요';
  if (c?.link?.openUsed) return '아직 jl 번호와 이어지지 않은 예전 기록이에요';
  const tag = String(c?.tag || ''), renamed = (c?.actualTags || []).filter((t) => t && t !== tag && !isJl(t));
  return `@${tag}${renamed.length ? ' · 지금 고유닉 @' + renamed.join(', @') : ''}`;
}
export function idChip(c) { return linkKind(c) !== 'old' || c?.link?.openUsed ? lidHtml(c?.tag, {jl: jlHint(c), escape: esc}) + ' ' : ''; }
// 방송 관리 창이 주는 도구(window.junApp): 거래 내역·잔액 수정·화면 옮기기. 없으면(예전 창·시험) null
const app = () => (typeof window !== 'undefined' && window.junApp) || null;
export const cardTools = (a = app()) => ({ledger: typeof a?.tools?.show === 'function', balance: typeof a?.editBalance === 'function'});

// 카드 안의 내용(시험에서도 쓰는 순수 함수). 지우기 단추는 DJ 본인 카드에는 없다.
// note = 기록 지키기 상태(f/guard/status)의 backupNote: 이미 만든 백업이 실제로 얼마나 남는지(복원하면 다시 지운다는 말까지 들어 있다).
// tools = {ledger, balance}: 방송 관리 창이 거래 내역·잔액 수정을 열어 줄 수 있을 때만 그 단추를 둔다(cardTools()).
export function cardHtml(c, {now = Date.now(), backups = null, note = '', tools = null} = {}) {
  const live = c.thisLive, a = c.activity, kind = linkKind(c), openUsed = kind !== 'old' || c.link?.openUsed === true;
  const plan = Number(c.subscriber?.plan), sub = Number.isSafeInteger(plan) && plan > 0 && plan <= 9 ? `<span class="pp-pill sub">구독 ${plan}단계</span>` : '';
  const pills = [live?.manager ? '<span class="pp-pill mgr">매니저</span>' : '', sub, live?.present ? '<span class="pp-pill live">지금 있어요</span>' : '', openUsed && !c.isDj ? linkPill(c) : ''].join(' ');
  const thisLive = live ? `<div class="pp-nums">
      <div><b>${n(live.chat)}</b><span>채팅</span></div><div><b>${n(live.like + live.paidHeart)}</b><span>하트${live.paidHeart ? ` (유료 ${n(live.paidHeart)})` : ''}</span></div>
      <div><b>${n(live.spoon)}</b><span>후원 스푼</span></div></div>`
    : '<p class="pp-c">이번 방송에서는 아직 못 봤어요.</p>';
  const points = `<div class="pp-nums">
      <div><b>${a ? 'Lv.' + n(a.level) : '—'}</b><span>애청지수${a?.nextExp ? ` · 경험치 ${n(a.exp)}/${n(a.nextExp)}` : a ? ` · 경험치 ${n(a.exp)}` : ''}</span></div>
      <div><b>${c.bank ? n(c.bank.points) : '0'}<small>스푼</small></b><span>통장 잔액</span></div>
      <div><b>${c.bank ? n(c.bank.rewardPoints) : '0'}</b><span>포인트</span></div>
      <div><b>${a ? n(a.lotto) : '0'}</b><span>복권</span></div><div><b>${attendOld() ? (a ? n(a.attend) : '0') : a ? (typeof a.attend === 'number' ? n(a.attend) : a.attendedToday ? '오늘 완료' : '오늘 아직') : '—'}</b><span>출석</span></div></div>`;

  // 기록 잇기: 신청이 와 있으면 그 화면으로, 새 번호만 있는 사람이면 빠르게 잇는 도우미로(닉네임으로 찾아 둔다)
  const link = c.link?.request ? `<p class="pp-link">이 청취자가 예전 기록 <b>@${esc(c.link.request.tag)}</b>와 이어 달라고 신청했어요. <button type="button" data-pp-links>기록 잇기에서 보기</button></p>`
    : kind === 'new' && !c.isDj ? `<p class="pp-link">예전 고유닉으로 쌓은 통장·킵이 있다면 이어 줄 수 있어요. <button type="button" data-pp-helper>예전 기록과 잇기</button></p>` : '';
  const policy = backups ? `백업은 ${n(backups.keep)}개 · ${n(backups.days)}일 규칙으로 남아요.` : '백업은 보관 규칙대로 남아요.';
  // 통장 단추: 방송 관리 창이 열어 줄 수 있을 때만
  const foot = `${tools?.ledger ? '<button type="button" data-pp-ledger>거래 내역</button>' : ''}${tools?.balance ? '<button type="button" data-pp-balance>잔액 수정</button>' : ''}`;
  // 카드 맨 아래 한 줄: 통장 단추(왼쪽) · 기록 지우기(오른쪽). 지우기를 누르면 그 아래에 확인 칸이 열린다.
  const danger = c.isDj ? '' : `<section class="pp-danger">
      <div class="pp-foot">${foot}<span class="pp-foot-gap"></span><button type="button" class="pp-warn" data-pp-erase-open>이 청취자 기록 모두 지우기</button></div>
      <div class="pp-confirm" data-pp-confirm hidden>
        <b>지우면 되살릴 수 없어요.</b>
        <p class="pp-hint">방송 기록, 애청지수, 통장·포인트와 거래 내역, 룰렛권·킵, 산책·키우기 등 봇 기능 기록, 기록 잇기를 모두 지워요. 다시 오면 새 청취자로 보여요.</p>
        <details class="pp-fold"><summary>백업에 얼마나 남나요?</summary>
          <p class="pp-hint">${note ? esc(note) : `이미 만든 백업에는 예전 기록이 남아 있다가 사라져요. ${esc(policy)} 그 백업을 복원하면 이 청취자 기록은 다시 지워요. 이 PC 밖 안전 백업은 날마다 만든 것 14개·업데이트 때 만든 것 3개씩만 남아요(직접 만든 것은 그대로).`}</p>
          <p class="pp-hint">지정 인사·복권 지급 권한처럼 설정에 적어 둔 번호는 그대로 두고, 지운 뒤에 알려 드려요.</p></details>
        <label><span>확인하려면 <b>"지우기"</b>를 적어 주세요</span><input data-pp-word autocomplete="off" maxlength="10" aria-label="지우기 확인"></label>
        <div class="pp-acts"><button type="button" class="pp-go" data-pp-erase disabled>지우기</button><button type="button" data-pp-erase-cancel>그만두기</button></div>
        <p class="pp-hint" data-pp-erase-msg role="status"></p>
      </div></section>`;
  return `<div class="pp-top"><div class="pp-title"><h2 class="pp-name">${esc(c.nickname)} ${pills}</h2>
      <p class="pp-c">${idChip(c)}${esc(cardSubtitle(c))}</p></div>
      <button type="button" class="pp-close" data-pp-close aria-label="닫기">×</button></div>
    ${c.eraseRequest ? `<div class="pp-banner">이 청취자가 ${esc(agoText(c.eraseRequest.at, now))} 기록 삭제를 요청했어요. 확인한 뒤 아래에서 지워 주세요.</div>` : ''}
    <div class="pp-grid">
      <section class="pp-box"><h3>이번 방송</h3>${thisLive}</section>
      <section class="pp-box"><h3>애청지수 · 통장</h3>${points}</section>
    </div>${link}${danger}`;
}

// 청취자 카드 창. tag 는 고유닉(jl 번호도 된다). onChange: 지운 뒤에 부른다(목록 새로고침).
export async function openListenerCard({api, toast, tag, navigate, onChange} = {}) {
  if (typeof document === 'undefined' || !api) return null;
  ensureStyle();
  document.querySelectorAll('dialog.pp-dialog').forEach((d) => { try { d.close(); } catch {} d.remove(); });
  const dialog = document.createElement('dialog'); dialog.className = 'pp-dialog pp-scope'; dialog.setAttribute('aria-label', '청취자 카드');
  dialog.innerHTML = '<p class="pp-c">카드를 불러오고 있어요.</p>';
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  // 창 바깥(어두운 바탕)을 눌렀을 때만 닫는다. 창 안 여백을 누르거나 지우기 확인을 적는 중이면 닫지 않는다.
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const box = dialog.querySelector('[data-pp-confirm]'); if (box && !box.hidden) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
  let card, status = null;
  try { [card, status] = await Promise.all([api('f/people/card?tag=' + encode(tag)), api('f/guard/status').catch(() => null)]); }
  catch (e) { dialog.innerHTML = `<div class="pp-top"><div class="pp-title"><p>${esc(e.message)}</p></div><button type="button" class="pp-close" data-pp-close aria-label="닫기">×</button></div>`; dialog.querySelector('[data-pp-close]').onclick = () => dialog.close(); return null; }
  dialog.innerHTML = cardHtml(card, {backups: status?.backups, note: status?.backupNote, tools: cardTools()});
  dialog.querySelector('[data-pp-close]').onclick = () => dialog.close();
  // 통장 단추·기록 잇기: 카드를 닫고 방송 관리 창의 그 화면을 연다(창 위에 창이 겹치지 않게)
  const leave = (run) => () => { dialog.close(); Promise.resolve().then(run).catch((e) => toast?.(e?.message || '열지 못했어요.')); };
  const ledger = dialog.querySelector('[data-pp-ledger]'); if (ledger) ledger.onclick = leave(() => app()?.tools?.show?.('ledger', card.tag));
  const balance = dialog.querySelector('[data-pp-balance]'); if (balance) balance.onclick = leave(() => app()?.editBalance?.([{id: card.tag}]));
  const helper = dialog.querySelector('[data-pp-helper]');
  if (helper) helper.onclick = leave(() => { const a = app(); if (typeof a?.navigate === 'function') return a.navigate('openlinks', {tab: 'helper', filter: card.nickname}); if (navigate) return navigate('openlinks'); toast?.('메뉴의 기록 잇기에서 이을 수 있어요.'); });
  // 지정 채팅 ☆: 누르면 송출 창의 지정 채팅에 넣거나 뺀다(focused-chat.js). 채팅 줄과 같은 고유닉(지금 고유닉·jl 번호)으로.
  try { dialog.querySelector('[data-pp-close]').before(starButton(cardStar(card), {onError: (t) => toast?.(t)})); } catch {}
  const links = dialog.querySelector('[data-pp-links]'); if (links) links.onclick = () => { dialog.close(); if (navigate) navigate('openlinks'); else toast?.('메뉴의 기록 잇기에서 볼 수 있어요.'); };
  wireErase(dialog, {api, toast, card, onChange});
  return dialog;
}

// 본 창과 옆 카드에서 같은 확인 문구, 요청, 실패 처리를 사용한다.
function wireErase(dialog, {api, toast, card, onChange, onCancel}) {
  const open = dialog.querySelector('[data-pp-erase-open]');
  if (open) {
    const box = dialog.querySelector('[data-pp-confirm]'), word = dialog.querySelector('[data-pp-word]'), go = dialog.querySelector('[data-pp-erase]'), msg = dialog.querySelector('[data-pp-erase-msg]');
    open.onclick = () => { box.hidden = false; open.hidden = true; word.focus(); };
    dialog.querySelector('[data-pp-erase-cancel]').onclick = () => { if (onCancel) return onCancel(); box.hidden = true; open.hidden = false; word.value = ''; go.disabled = true; msg.textContent = ''; };
    word.oninput = () => { go.disabled = word.value.trim() !== '지우기'; };
    go.onclick = async () => {
      go.disabled = true; word.disabled = true; msg.textContent = '지우고 있어요.';
      try {
        const r = await api('f/guard/erase', {tag: card.tag, confirm: word.value.trim()});
        // 이 PC의 지정 채팅 목록과 열린 창의 화면 메모리에서도 그 사람을 뺀다(엔진이 넓혀 지운 이어진 jl 번호·예전 고유닉까지).
        for (const t of forgetTags(card, r)) { try { forgetPerson(t); } catch {} }
        const text = eraseResultText(r, card.nickname), left = eraseLeftText(r);
        toast?.(onCancel&&left?[text,left].join(' '):text); onChange?.(r);
        if (onCancel && r.ok) return;
        if (r.ok) { dialog.innerHTML = `<div class="pp-top"><div class="pp-title"><h2 class="pp-name">지웠어요</h2><p class="pp-sub">${esc(text)} 다시 오면 처음 온 사람으로 보여요.</p>${left ? `<p class="pp-hint">${esc(left)}</p>` : ''}</div><button type="button" class="pp-close" data-pp-close aria-label="닫기">×</button></div>`; dialog.querySelector('[data-pp-close]').onclick = () => dialog.close(); }
        else { msg.textContent = [text, left].filter(Boolean).join(' '); word.disabled = false; go.disabled = false; }
      } catch (e) { msg.textContent = e.message; word.disabled = false; go.disabled = word.value.trim() !== '지우기'; }
    };
  }
}

export function inlineErase(root, {api, toast, card, status, onChange, onCancel}) {
  if (card.isDj) return;
  ensureStyle();
  const holder = document.createElement('div');
  holder.innerHTML = cardHtml(card, {backups: status?.backups, note: status?.backupNote});
  root.replaceChildren(holder.querySelector('.pp-danger'));
  wireErase(root, {api, toast, card, onChange, onCancel});
  root.querySelector('[data-pp-erase-open]').click();
}

// 방송 상황판의 기다리는 일 알림(board-ui.js 의 boardNotice 약속): 기록 삭제 요청이 있을 때만. data = 상황판의 features.people
export function boardNotice(data) {
  const count = Number(data?.eraseRequests || 0);
  return count > 0 ? {text: `청취자 ${n(count)}명이 기록 삭제를 요청했어요.`, page: 'people', action: '확인하기'} : null;
}

// 방송 관리 → 청취자 카드 페이지
export async function render({root, api, head, toast, isCurrent, navigate, changed: markChanged, saved: markSaved}) {
  ensureStyle();
  let query = '', list = null, status = null, timer = null, hovering = false, alive = true;
  const current = () => alive && (!isCurrent || isCurrent());
  root.innerHTML = (head ? head('청취자 카드', savedText('청취자 한 명의 기록을 한 장에 모아 봐요.<br>기록은 이 PC에 저장돼요.<br>먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.')) : '<h1>청취자 카드</h1>') + `<div class="pp-scope">
    <div data-pp-notice></div>
    <section class="panel pp-ask" data-pp-asks hidden></section>
    <section class="panel"><h2>청취자 찾기 ${tipHtml('이름을 누르면 카드가 열려요.\n비워 두면 지금 방송에서 본 사람과 최근에 본 사람이 나와요.')}</h2>
      <form class="pp-search" data-pp-form><input data-pp-q type="search" placeholder="닉네임이나 jl 번호" aria-label="닉네임이나 jl 번호" maxlength="100"><button class="primary" type="submit">찾기</button></form>
      <ul class="pp-rows" data-pp-list aria-live="polite"><li class="pp-empty">불러오고 있어요.</li></ul></section>
    <details class="calm-fold pp-more" data-pp-more data-calm-key="people-guard"><summary><span>기록 지키기</span><span class="calm-sub">보관 규칙 · 지운 기록</span></summary><div class="calm-fold-body" data-pp-guard><p class="pp-c">불러오고 있어요.</p></div></details>
  </div>`;
  try { wireCalm(root); } catch {}
  const $ = (s) => root.querySelector(s);
  const listEl = $('[data-pp-list]');
  listEl.addEventListener('mouseenter', () => { hovering = true; });
  listEl.addEventListener('mouseleave', () => { hovering = false; });
  const open = (tag) => openListenerCard({api, toast, tag, navigate, onChange: () => { void refresh(); void loadStatus(); }});
  const paintList = () => {
    if (!list) return;
    if (list.error) { listEl.innerHTML = `<li class="pp-empty">${esc(list.error)}</li>`; return; }
    if (!list.rows.length) { listEl.innerHTML = `<li class="pp-empty">${query ? '찾는 청취자가 없어요.' : '아직 본 청취자가 없어요.'}</li>`; return; }
    // 기록 구분(이어짐·새 번호·예전 기록)은 스푼 API 봇 번호가 섞여 있는 목록에서만 보인다
    const kinds = list.rows.some((r) => linkKind(r) !== 'old');
    listEl.innerHTML = list.rows.map((r) => `<li><button type="button" class="pp-open" data-pp-tag="${esc(r.tag)}"><span class="pp-n">${esc(r.nickname)} ${r.present ? '<span class="pp-pill live">지금 있어요</span>' : ''} ${kinds ? linkPill(r) : ''}</span>
      <span class="pp-c">${listTagText(r)}${listSeenText(r)}</span></button><span></span></li>`).join('')
      + (list.total > list.rows.length ? `<li class="pp-empty">${n(list.total - list.rows.length)}명 더 있어요. 이름을 더 적어 찾아 주세요.</li>` : '');
    listEl.querySelectorAll('[data-pp-tag]').forEach((b) => { b.onclick = () => open(b.dataset.ppTag); });
  };
  const paintAsks = () => {
    const box = $('[data-pp-asks]'), rows = status?.requests || [];
    box.hidden = !rows.length; if (!rows.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<h2>기록 삭제 요청 <span class="pp-count">${n(rows.length)}</span></h2><p class="pp-sub">청취자가 채팅(!기록삭제요청)으로 자기 기록을 지워 달라고 했어요. 카드를 열어 확인하고 지워 주세요.</p>
      <ul class="pp-rows">${rows.map((r) => `<li><div><div class="pp-n">${esc(r.nickname || r.tag)}</div><div class="pp-c">${lidHtml(r.tag, {escape: esc})} · ${esc(agoText(r.at))} 요청</div></div>
        <div class="pp-acts"><button type="button" class="primary" data-pp-card="${esc(r.tag)}">카드 열기</button><button type="button" data-pp-dismiss="${esc(r.tag)}">요청만 지우기</button></div></li>`).join('')}</ul>`;
    box.querySelectorAll('[data-pp-card]').forEach((b) => { b.onclick = () => open(b.dataset.ppCard); });
    box.querySelectorAll('[data-pp-dismiss]').forEach((b) => {
      let sure = 0;
      b.onclick = async () => {
        if (Date.now() - sure > 5000) { sure = Date.now(); b.textContent = '한 번 더 누르면 지워요'; return; }
        try { await api('f/guard/dismiss', {tag: b.dataset.ppDismiss}); toast?.('요청을 지웠어요. 청취자 기록은 그대로예요.'); } catch (e) { toast?.(e.message); }
        await loadStatus();
      };
    });
  };
  const paintGuard = () => {
    const box = $('[data-pp-guard]'), s = status;
    if (!s) { box.innerHTML = '<p class="pp-c">기록 지키기 정보를 불러오지 못했어요.</p>'; return; }
    const log = (s.erasures || []).slice(0, 8);
    box.innerHTML = `<ul>
        <li>청취자마다 온 날짜·머문 시간은 남기지 않아요(스푼 운영 정책). 들어오고 나간 시각은 방송 중에만 세고 저장하지 않아요.</li>
        <li>방송마다 사람별 기록(채팅·하트·후원 수)은 방송이 끝나고 <b>${n(s.retention.livePeopleDays)}일</b> 뒤에 지우고, 후원 한마디는 저장하지 않아요.</li>
        <li>지운 청취자의 기록은 백업을 복원해도 다시 지워요.</li></ul>
      <details class="pp-fold"><summary>백업에 얼마나 남나요?</summary><p class="pp-hint">${s.backupNote ? esc(s.backupNote) : `${s.backups ? `자동 백업은 최근 ${n(s.backups.keep)}개 · ${n(s.backups.days)}일 규칙으로 남아요.` : '자동 백업은 보관 규칙대로 남아요.'} 이 PC 밖 안전 백업은 날마다 만든 것 14개·업데이트 때 만든 것 3개씩만 남아요(직접 만든 것은 그대로).`}</p></details>

      <h3 style="margin-top:16px">최근 지운 기록</h3>
      ${log.length ? `<ul>${log.map((x) => `<li>${esc(dayText(x.at))} · ${KIND_TEXT[x.kind] || '청취자 기록 지움'} · ${n(x.total)}건${x.unfinished ? ' · 일부 못 지움' : ''}</li>`).join('')}</ul>` : '<p class="pp-c">아직 지운 기록이 없어요. 누구를 지웠는지는 남기지 않아요.</p>'}`;

  };
  // 맨 위 알림: 다 지우지 못한 청취자(단추 하나로 마저 지운다), 백업 복원 뒤 다시 지운 일
  const paintNotice = () => {
    const box = $('[data-pp-notice]'), last = (status?.erasures || []).find((x) => x.kind === 'reapply' && Date.now() - x.at < DAY), left = Number(status?.unfinished || 0);
    // 휴대폰 기록으로 맞춘 지 하루 안이면(window.junSync — 자동 잇기 상태) 다시 지울 목록에서 뺀 번호를 한 줄로
    const sync = typeof window === 'undefined' ? null : window.junSync?.status?.() ?? null, moved = sync && Date.now() - Number(sync.adopted?.at) < DAY ? retryMovedText(sync) : '';
    box.innerHTML = (left ? `<div class="pp-banner" role="status">다 지우지 못한 청취자가 ${n(left)}명 있어요. <button type="button" data-pp-retry>남은 기록 다시 지우기</button></div>` : '')
      + (last ? '<p class="pp-notice">백업을 복원해서, 전에 지운 청취자의 기록을 다시 지웠어요.</p>' : '')
      + (moved ? `<p class="pp-notice">${esc(moved)}</p>` : '');
    const retry = box.querySelector('[data-pp-retry]');
    if (retry) retry.onclick = async () => {
      retry.disabled = true; retry.textContent = '지우고 있어요';
      try {
        const r = await api('f/guard/retry', {});
        toast?.(r.ok ? '남은 기록을 모두 지웠어요.' : `아직 ${n(r.left)}명의 기록을 다 지우지 못했어요.${failedText(r) ? ` (${failedText(r)})` : ''} 잠시 뒤에 다시 눌러 주세요.`);
      } catch (e) { toast?.(e.message); }
      await loadStatus(); void refresh();
    };
  };
  async function loadStatus() { try { status = await api('f/guard/status'); } catch (e) { status = null; } if (!current()) return; paintAsks(); paintNotice(); paintGuard(); }
  // 목록은 화면이 보이는 동안에만 3초마다 다시 받는다(숨겨져 있으면 받지 않고 기다린다).
  const schedule = () => { clearTimeout(timer); if (!query && current()) timer = setTimeout(tick, 3000); };
  function tick() { if (!current()) return; if (typeof document !== 'undefined' && document.hidden) { schedule(); return; } void refresh({auto: true}); }
  async function refresh({auto = false} = {}) {
    clearTimeout(timer);
    let next; try { next = await api('f/people/list' + (query ? '?q=' + encodeURIComponent(query) : '')); } catch (e) { next = {error: e.message, rows: []}; }
    if (!current()) return;
    // 자동으로 고칠 때는 마우스가 목록 위에 있거나 내용이 같으면 다시 그리지 않는다(누르려던 줄이 움직이지 않게).
    if (!auto || (!hovering && JSON.stringify(next) !== JSON.stringify(list))) { list = next; paintList(); }
    schedule();
  }
  $('[data-pp-form]').onsubmit = (e) => { e.preventDefault(); query = $('[data-pp-q]').value.trim(); void refresh(); };
  $('[data-pp-q]').oninput = (e) => { if (!e.target.value.trim() && query) { query = ''; void refresh(); } };
  await Promise.all([refresh(), loadStatus()]);
  return () => { alive = false; clearTimeout(timer); };
}
