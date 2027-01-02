// 먼치킨 모바일 틀 — 새 화면(bbang) 위에 시안(기획\봇모바일-20261223\시안-모바일)의 머리·아래 메뉴·방송 중·상황판·명령어 찾기·[먼치킨 모바일 넣기]를 얹어요.
// 봇·놀이·통장·청취자·전체 메뉴는 bbang 화면을 그대로 쓰고, 놀이 작은 창도 bbang 것(무무 play-scenes 그림)을 아래 메뉴 위로 붙여요.
// 값은 모두 엔진의 진짜 답이에요. 지어낸 값은 없고, 못 받은 칸은 비워요.
import './news.js';
import './guide.js';
import {away} from './steady.js';
import './come-back.js';
import {openImportDialog} from '../web/web-import.js';
import {ico} from '../bbang/icons.js';
import {gamePic} from '../bbang/ui/game-pics.js';
import {GAMES} from '../bbang/ui/game-pip-view.js';
import * as C from './commands.js';
import {canFloat, startFloat} from './float.js';
import * as PB from './playbank.js';
import {makeLeaver, footHtml, ASK, leaveTarget, sameLeave} from './leave.js';
import * as RD from './ready.js';
import {holdsHome, pcWorks} from './state-line.js';
import {relinkOf, sentences} from '../web/gate-flow.js';
import {MANAGER_WHY} from '../manager-note.js';
import {JOBS, isOn} from '../munchkin/home/switches.js'; // 봇 홈 스위치 그대로(같은 값 · 같은 엔진 길)
import {makeScene, hasArt} from './scene.js';
import * as RC from './records.js';
import {games as CATALOG} from '../bbang/screens/play-catalog.js';
import {api} from '../bbang/api.js';
import {lastAnswers} from '../bbang/last-answers.js';
import {makeOwner, savesOf} from './owner.js';
import {mountLetterTell} from './letter-tell.js';
import {keepRows, keepHtml, openKeep, openMemo, roomFetch} from './keep-rows.js';
import {addNoticeRow, noticeWatch} from './notice-row.js';
import {tellAlbum} from './album-link.js';
import {OTHER_NAME, OTHER_WORDS, openOtherBot} from './other-bot.js';
import {reviewHotkeys} from '../hotkey-preview.js';
import {nameFetch} from './spoon-name.js';
import {joinMemos} from './join-memo.js';
import {hideSounds, hush} from './no-sound.js';
import {KEEP_NAME, takeBackup, saveFile} from './keep-file.js';
import {phoneHelp, plainWords} from './help-words.js';
import {restButton} from './rest-button.js';
import {makeAwayLine} from './away-line.js';
import './record-ask.js';
import {startShortWay} from './short-way.js';
import {mountFindMore} from './find-more.js';
import {addedScope} from './added.js';
import {offered} from '../bbang/look-parts.js';
import {makePulse} from './pulse.js';
import './album-board.js';
import {mountKeep} from '../munchkin/home/keep.js';
import {dialog, notify} from '../bbang/ui/common.js';
import {openWipe, WIPE_NAME} from '../bbang/ui/record-wipe.js';
import {botActions, botAct, botLead} from '../bbang/ui/game-pip-bot.js';

const doc = document, root = doc.documentElement, web = window.MUNCHKIN_WEB || null;
const svg = (b) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const OWN = {Sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>'), Menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>')};
const I = new Proxy({}, {get: (_, n) => OWN[n] || (() => { try { return ico(n) || ''; } catch { return ''; } })()});
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const $ = (s, el = doc) => el.querySelector(s);
const fmt = (n) => Number(n || 0).toLocaleString('ko-KR');
const face = (c = '') => `<svg class="face ${c}" viewBox="0 8 64 50" aria-hidden="true"><path d="M12 29 L14 14 L26 22Z M52 29 L50 14 L38 22Z M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z"/><ellipse cx="23" cy="39" rx="2.9" ry="2.9"/><ellipse cx="41" cy="39" rx="2.9" ry="2.9"/></svg>`;
const COPY = '복사했어요. 스푼 채팅에 붙여 넣으세요.';
const TABS = [['home', 'House', '홈'], ['bot', 'Bot', '봇'], ['play', 'Trophy', '놀이'], ['bank', 'Wallet', '통장'], ['people', 'Users', '청취자'], ['find', 'Search', '명령어'], ['all', 'Menu', '전체']];
const RAIL = {studio: 'home', bot: 'bot', play: 'play', bank: 'bank', people: 'people'};
const TAKEOVER = '/web/takeover';
const RETRY = '/web/retry';

// ── 상태 ──
const S = {view: null, board: false, q: '', ask: null, wake: null, float: null, max: {}, bankQ: '', bankMore: false, person: null, kind: 1, qty: 10, giving: false, giveErr: '', miniOpen: false, jobsBusy: new Set(),
  rec: {page: 'list', rooms: null, err: '', q: '', id: null, data: null, dErr: '', tab: 0, giftQ: '', cmp: null, sets: null, sErr: '', busy: false, pend: null}};
const D = {board: null, more: null, bot: null, songs: null, reactions: null, rows: null, list: [], me: null, skew: 0, book: null, bookErr: ''};
// 누구의 값인가(owner.js): 회원 · 스푼 계정 · 기록 세대가 바뀌면 그 자리에서 모두 버려요. 늦게 온 앞 사람의 답도 안 받아요
const last = lastAnswers({who: () => [web ? web.token() : '', D.bot?.accountId, web ? (D.me ? D.me.records?.importedAt ?? 0 : undefined) : 0, D.bot ? D.bot.liveId ?? 0 : undefined]});
const owner = makeOwner({last, D, wipe});
function wipe() {
  Object.assign(D, {board: null, more: null, songs: null, reactions: null, rows: null, list: [], jobs: null, book: null, bookErr: ''});
  S.rec = {page: 'list', rooms: null, err: '', q: '', id: null, data: null, dErr: '', tab: 0, giftQ: '', cmp: null, sets: null, sErr: '', busy: false, pend: null};
  Object.assign(S, {person: null, giveErr: '', setOp: null, max: {}, bankQ: '', bookOld: true, say: null});
  if (['give', 'setAsk', 'say', 'leave', 'stop'].includes(S.ask)) sheet(null);
  if (view) { view.innerHTML = ''; view.mLast = ''; drawView(true); }
  if (boardEl) drawBoard();
  if (S.view === 'bank') void loadBook(); else if (S.view === 'records') void loadRooms(); else if (S.view === 'ready') void loadJobs();
}
const NAMES = Object.fromEntries(CATALOG.map((g) => [g.id, g.name]));

// ── 엔진 부르기(web-shim 이 서버로 보내요) ──
const get = (p, how) => fetch(p, how).then((r) => (r.ok ? r.json() : Promise.reject(Object.assign(Error('불러오지 못했어요. 잠시 후 다시 불러와 주세요.'), {status: r.status}))));
const room = () => `dj=${encodeURIComponent(D.bot?.accountId ?? '')}&room=${encodeURIComponent(D.bot?.liveId ?? 0)}`;
const post = (p, body) => fetch('/api/bot/' + p + (p.includes('?') ? '&' : '?') + room(), {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body || {})})
  .then((r) => r.json().catch(() => ({})).then((j) => (r.ok ? j : Promise.reject(Error(j.error || '잠깐 뒤 다시 눌러 주세요.')))));
const now = () => Date.now() + D.skew;
let SC = null; // 놀이 그림(scene.js)
const live = () => !!(D.board?.liveNow || D.board?.onAir);
const airHome = () => live() && !holdsHome(D.me); // 멈춤 · 내보냄 · 이어받기는 방송 중이어도 준비 홈에서 까닭과 단추를 보여요(state-line.js)
const leftOf = (until) => (Number.isFinite(until) && until > 0 ? Math.max(0, Math.ceil((until - now()) / 1000)) : null);
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':'); };
const ago = (at) => { const s = Math.max(0, Math.round((now() - at) / 1000)); return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : Math.floor(s / 3600) + '시간 전'; };

// 지금 도는 놀이(작은 창 줄 중 끝나지 않은 것)
function game() {
  const rows = D.bot?.pip?.games;
  if (!Array.isArray(rows)) { S.max = {}; return null; }
  // 줄의 id 가 놀이 종류(chosung…)이고 key 는 판마다 바뀌는 표예요.
  // 엔진은 그림 놀이(OX · 타자 · 러시안 룰렛 · 추첨 · 방 대항전 · 리액션)의 글(v)을 이 줄에 안 넣어요. 도는 중이면 따로 받은 값(scene.js)으로 보여요.
  const going = rows.filter((r) => r && GAMES[r.id] && (r.v ? !r.v.done : r.on && GAMES[r.id].path));
  // 뽑기판은 방송 내내 열려 있을 수 있어요. 다른 놀이가 돌면 그 놀이가 먼저예요.
  const g = going.find((r) => r.id !== 'pick') || going[0];
  if (!g) {
    S.max = {};
    // 룰렛은 도는 판이 없어요. 청취자가 돌린 순간과 결과를 잠깐 보여 줘요(scene.js).
    const r = SC?.roulette();
    return r ? {id: 'roulette', key: 'roulette', round: 'r', name: GAMES.roulette?.name || '룰렛', main: '', sub: r.text, phase: '', left: null, max: null} : null;
  }
  const v = g.v || SC?.view(g.id, g.key) || {};
  const left = leftOf(v.until);
  const k = g.key + ':' + (g.step ?? '');
  if (!Object.hasOwn(S.max, k)) S.max = {};
  if (left != null && (S.max[k] == null || left > S.max[k])) S.max[k] = left;
  // 러시안 룰렛이 도는 중이면 시안 05처럼 ‘누구님 차례예요 · 몇 명 남음’을 말해요(엔진 값 그대로).
  const turn = g.id === 'russian' && v.main && /명 남음$/.test(String(v.phase || '')) ? `${v.main}님 차례예요 · ${v.phase}` : '';
  return {id: g.id, key: g.id, round: g.key, name: GAMES[g.id].name, main: String(v.main ?? ''), sub: turn || String(v.sub ?? ''), v, lead: botLead(g.id, v, true), phase: String(v.phase ?? ''), left, max: S.max[k] || left,
    whole: going.length > 1 || g.id === 'pick' || !!GAMES[g.id].path};   // whole: 무무 작은 창이 다 보여 주는 판(그림 · 순위 · 단추 · 여러 놀이 사이 옮기기)
}

// ── 작은 조각 ──
const cp = (c) => `<button class="cp" data-copy="${esc(c)}" aria-label="${esc(c)} 명령어 복사"><span>${esc(c)}</span>${I.Copy}</button>`;
const cmdRow = ([c, what]) => `<li><button class="cmd" data-copy="${esc(c)}" aria-label="${esc(what)}, ${esc(c)} 명령어 복사"><span><b>${esc(c)}</b><small>${esc(what)}</small></span>${I.Copy}</button></li>`;
const cmds = (list) => `<ul class="cmds">${list.map(cmdRow).join('')}</ul>`;
const nm = (s) => `<b class="${[...String(s)].length > 9 ? 'long' : ''}">${esc(s)}</b>`;
// 놀이 단추가 보내는 요청: 새 화면 방송 판(screens/live.js · play-progress.js)·작은 창(game-pip-view.js)과 같은 길이에요.
// [요청 길, 끝내기처럼 한 번 묻는지]. 여기 없는 단추는 글만 보여요(명령어는 그대로 복사돼요).
const ACTS = {
  chosung: {'힌트 주기': ['f/games/hint'], '다음 문제': ['f/games/skip'], '끝내기': ['f/games/stop', true]},
  ox: {'다음 문제': ['f/ox/next'], '끝내기': ['f/ox/stop', true]},
  // 무무 작은 창의 [그만]과 같은 요청(game-pip-view.js act) — !러시안 취소 · !타자 종료와 같은 일이에요.
  russian: {'판 접기': ['f/playroom/run', true, {name: 'cancel-russian'}], '끝내기': ['f/playroom/run', true, {name: 'cancel-russian'}]},
  typing: {'끝내기': ['f/playroom/run', true, {name: '!타자', args: ['종료']}]}
};
// 봇 작은 창에만 있는 끝내기(업다운 · 밸런스 게임 · 팀 대항전 · 경매 · 후원 경매)도 봇과 같은 글 · 같은 길로 눌러요(ui/game-pip-bot.js).
for (const id of ['updown', 'balance', 'teams', 'auction', 'bid']) {
  const end = botActions(id, {}, true).find((a) => a.op === 'stop');
  if (end) ACTS[id] = {[end.label]: [botAct(id, 'stop')[0], true, botAct(id, 'stop')[1]]};
}
const endOf = (key) => Object.keys(ACTS[key] || {}).find((l) => ['끝내기', '지금 마감', '여기서 낙찰'].includes(l));
// 단추와 그 일을 하는 명령어 한 줄. 같은 일을 하는 단추가 없으면 글만 보여요.
const doRow = ([c, label, how]) => `<li>${how && how.startsWith('game:') && ACTS[how.slice(5)]?.[label] ? `<button class="do" data-game="${esc(how.slice(5))}" data-arg="${esc(label)}">${esc(label)}</button>` : how && !how.startsWith('game:') ? `<button class="do" data-tab="${how}">${esc(label)}</button>` : `<span class="who">${esc(label)}</span>`}${cp(c)}</li>`;
const dos = (list) => `<ul class="dos">${list.map(doRow).join('')}</ul>`;
// 시안의 짧은 단추 글과 그 일을 하는 메뉴
const OFTEN_TAB = {'!초성퀴즈': ['퀴즈 시작', 'play'], '!포인트지급': ['포인트 주기', 'bank'], '!다음곡': ['다음 곡', 'play']};
const often = () => C.often(D.list).map((r) => [r[0], OFTEN_TAB[r[4]][0], OFTEN_TAB[r[4]][1]]);
const nowCmds = (g) => (g ? C.gameCmds(D.list, g.key).map(([c, l]) => [c, l, 'game:' + g.key]) : often());
const gHead = (g) => `<div class="gHead"><span class="gThumb">${gamePic(g.key)}</span><h2>${esc(g.name)}</h2>${g.left != null ? `<span class="left num" data-left="${esc(g.id)}">${g.left}초</span>` : ''}</div>`;
const inside = (g) => {
  if (g.id === 'roulette' || hasArt(g.id)) return `<div class="mSceneSlot" data-scene="${esc(g.id)}"></div>`;
  const initials = /^[ㄱ-ㅎ\s]{2,12}$/.test(g.main.trim());
  const bar = g.left != null && g.max ? `<div class="mBar"><i style="transform:scaleX(${Math.min(1, g.left / g.max)})"></i></div>` : '';
  if (initials) return `<div class="cho" role="img" aria-label="초성 ${esc(g.main)}">${[...g.main.replace(/\s/g, '')].map((c) => `<b>${esc(c)}</b>`).join('')}</div>${bar}`;
  return (g.main ? `<p class="big1">${esc(g.main)}</p>` : '') + bar;
};
const songTitle = (s) => [s.artist, s.title].filter(Boolean).join(' - ') || s.title || '';

// 봇이 쉬는 중(채팅 !봇 쉬기) 한 줄 — 까닭과 글은 commands.js restText.
const restLine = () => {
  const r = C.restText(D.bot, D.list);
  return r ? `<div class="mRest" role="status"><p>${r.lines.map(esc).join('<br>')}</p>${r.copy ? cp(r.copy) : r.fix === 'link' ? '<button class="btn out" data-act="spoonGo">스푼 다시 연결</button>' : ''}${restButton(D.bot)}</div>` : '';
};
// ── 방송 중(홈) ──
function viewLive() {
  const b = D.board || {}, g = game(), songs = D.songs || {};
  const finder = `<button class="link" data-tab="find">명령어 찾기${I.ChevronRight}</button>`;
  const waiting = Array.isArray(songs.waiting) ? songs.waiting : [];
  const playing = songs.playing, next = waiting[0];
  const did = didRows(), told = memoRows();
  return `<main>
  ${restLine()}
  ${pcWorks(D.me) ? `<section class="sec" style="border:0"><div class="botLine">${I.Monitor}<div><b>PC에서 먼치킨 봇이 일하고 있어요</b><small>휴대폰에서 쓰려면 먼치킨 모바일을 넣어 주세요</small></div></div><button class="btn pri" data-act="ask">먼치킨 모바일 넣기</button></section>` : ''}
  <section class="live0"><h1>${esc(b.live?.title || '방송 중')}</h1><div class="time"><i class="dot"></i>방송 중 <b class="num" data-clock>${b.live?.startedAt ? clock(now() - b.live.startedAt) : ''}</b></div>
  <div class="stats num"><div><small>청취자</small><b>${fmt(b.listeners?.now)}명</b></div><div><small>좋아요</small><b>${fmt(b.totals?.like)}</b></div><div><small>받은 스푼</small><b>${fmt(b.totals?.spoon)}</b></div></div>
  <button class="btn pri" data-act="board">${I.Monitor}상황판 크게 보기</button></section>
  ${g ? `<section class="sec">${gHead(g)}${inside(g)}${g.sub ? `<p class="say">${esc(g.sub)}</p>` : ''}${nowCmds(g).length ? `<div class="nowHead"><h3>지금 쓸 명령어</h3>${finder}</div>${dos(nowCmds(g))}` : ''}</section>`
    : `<section class="sec"><div class="secHead"><h2>놀이</h2></div><p class="rest">지금은 도는 놀이가 없어요.</p><button class="btn out" data-tab="play">${I.Play}놀이 고르기</button></section>
  <section class="sec"><div class="nowHead" style="border:0;padding:0;margin-top:0"><h2>지금 쓸 명령어</h2>${finder}</div>${D.rows ? dos(often()) : `<div aria-hidden="true" style="visibility:hidden">${dos(Object.entries(OFTEN_TAB).map(([c, r]) => [c, ...r]))}</div>`}</section>`}
  <section class="sec"><div class="secHead"><h2>방금 한 일</h2></div>${told}${did.length ? `<ul class="did">${did.join('')}</ul>` : `<p class="rest"${D.reactions ? '' : ' style="visibility:hidden"'}>아직 봇이 한 일이 없어요.</p>`}</section>
  ${songs.enabled === false ? '' : `<section class="sec"><div class="secHead"><h2>신청곡 <span style="color:var(--m-quiet);font-weight:500">${waiting.length}곡</span></h2><button class="sw" role="switch" aria-checked="${songs.open !== false}" data-act="recv"><span>신청 받기</span><i></i></button></div>
  ${playing ? `<div class="song">${I.Music2}<div><b>${esc(songTitle(playing))}</b><small>${esc(playing.nickname || '')}님 신청</small></div></div>` : `<p class="rest">지금 나오는 신청곡이 없어요.</p>`}
  ${next ? `<p class="nextSong">다음 곡 <b>${esc(songTitle(next))}</b>, ${esc(next.nickname || '')}님 신청</p>` : ''}${g ? dos(often().filter((r) => /다음/.test(r[1]))) : ''}</section>`}
  ${footHtml(D.me?.leave, leaver.busy, I)}
  </main>`;
}
// 메모해 둔 분이 들어오면 그 메모를 맨 위에(join-memo.js)
const memos = joinMemos({post: (p, body) => fetch(p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).then((r) => (r.ok ? r.json() : Promise.reject(Error('메모를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'))))});
const memoRows = () => { const rows = memos.rows(D.board?.joins); return rows.length ? `<ul class="did memo">${rows.map((r) => `<li>${I.Users}<div><b>${esc(r.name)}님이 들어왔어요</b><small>메모: ${esc(r.memo)}</small></div>${r.at ? `<time>${ago(r.at)}</time>` : ''}</li>`).join('')}</ul>` : ''; };
function didRows() {
  return C.didList(D.reactions).map((d) => `<li>${I[d.icon] || I.Bot}<div><b>${esc(d.title)}</b>${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</div>${d.at ? `<time>${ago(d.at)}</time>` : ''}</li>`);
}

// ── 명령어 찾기 ──
function viewFind() {
  return `<main><div class="head"><h1>명령어 찾기</h1></div><label class="field">${I.Search}<input data-in="q" value="${esc(S.q)}" placeholder="하고 싶은 일을 써 주세요" aria-label="하고 싶은 일" autocomplete="off" enterkeyhint="search"><button data-act="clear" aria-label="지우기" ${S.q ? '' : 'hidden'}>${I.X}</button></label><div id="mFound">${found()}</div></main>`;
}
const chips = () => `<div class="chips">${C.EXAMPLES.map((t) => `<button data-act="ex" data-arg="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
function found() {
  if (D.rows == null) return `<p class="rest mLate">명령어를 불러오는 중이에요.</p>`;
  const g = game();
  if (!S.q.trim()) {
    const cur = g ? C.gameCmds(D.list, g.key) : often().map(([c, l]) => [c, l]);
    return `${chips()}<p class="lab">${g ? esc(g.name) + '에서 지금 쓰는 것' : '자주 쓰는 것'}</p>${cmds(cur)}${g ? `<p class="lab" style="margin-top:24px">자주 쓰는 것</p>${cmds(often().map(([c, l]) => [c, l]))}` : ''}`;
  }
  const r = C.search(S.q, D.list);
  r.push(...C.searchRows(S.q, D.rows, r.map((x) => x[0]), 8 - r.length));
  if (!r.length) return `<div class="none"><b>맞는 명령어를 못 찾았어요</b><p>‘복권 주기’처럼 짧게 써 보세요.</p></div><p class="lab">이렇게 써 보세요</p>${chips()}`;
  return `<p class="lab">누르면 복사돼요</p>${cmds(r.map((x) => [x[0], x[1]]))}${r.some((x) => C.NEEDS_FILL.test(x[0])) ? '<p class="lab" style="padding-top:14px;font-weight:500">‘닉네임’과 수량은 붙여 넣은 뒤 바꿔 적어요.</p>' : ''}`;
}

// ── 상황판 ──
const size = () => (innerWidth < 700 ? 'phone' : innerWidth > innerHeight ? 'land' : 'port');
const donors = () => (Array.isArray(D.more?.donors) ? D.more.donors : []).filter((d) => d && (d.spoon || 0) > 0);
const greets = () => (Array.isArray(D.board?.joins) ? D.board.joins : []).filter((j) => j && !j.greeted);
const waitingSongs = () => (Array.isArray(D.songs?.waiting) ? D.songs.waiting : []);
function board() {
  const z = size(), g = game(), b = D.board || {};
  const nums = `<div class="bNums num"><div><small>청취자</small><b>${fmt(b.listeners?.now)}</b></div><div><small>좋아요</small><b>${fmt(b.totals?.like)}</b></div><div><small>받은 스푼</small><b>${fmt(b.totals?.spoon)}</b></div></div>`;
  const bCmds = nowCmds(g).length ? `<section class="bBox"><h2>지금 쓸 명령어</h2>${cmds(nowCmds(g).map(([c, l]) => [c, l]))}</section>` : '';
  const rank = (n) => `<section class="bBox"><h2>후원 순위</h2><ul class="bList">${donors().slice(0, n).map((d, i) => `<li><i>${i + 1}</i>${nm(d.nickname || d.tag)}<strong class="num">${fmt(d.spoon)}</strong></li>`).join('') || '<li class="none1">아직 후원이 없어요</li>'}</ul></section>`;
  const greet = (n) => `<section class="bBox"><h2>인사함</h2><ul class="bList">${greets().slice(0, n).map((j) => `<li style="grid-template-columns:minmax(0,1fr) auto"><div>${nm(j.nickname)}<small>${ago(j.at)} 들어왔어요</small></div><button class="okBtn" data-act="greet" data-arg="${esc(j.id)}">했어요</button></li>`).join('') || '<li class="none1">모두 인사했어요</li>'}</ul></section>`;
  const songs = (n) => `<section class="bBox"><h2>신청곡</h2><ul class="bList">${waitingSongs().slice(0, n).map((s, i) => `<li><i>${i + 1}</i><b>${esc(songTitle(s))}</b><small>${esc(s.nickname || '')}님</small></li>`).join('') || '<li class="none1">기다리는 곡이 없어요</li>'}</ul></section>`;
  const bGame = g ? `<section class="bGame">${gHead(g)}${inside(g)}${g.sub ? `<p class="say">${esc(g.sub)}</p>` : ''}</section>` : '';
  const bRest = `<div class="bRest"><button class="btn out" data-tab="play">${I.Play}놀이 시작하기</button></div>`;
  const rows = () => {
    const j = greets()[0], d = donors()[0], s = waitingSongs()[0];
    return `<section class="bBox"><div class="bRow"><small>후원 1위</small>${d ? nm(d.nickname || d.tag) + `<strong class="num">${fmt(d.spoon)}</strong>` : '<b style="font-weight:500">아직 없어요</b><strong></strong>'}</div><div class="bRow"><small>인사함</small>${j ? nm(j.nickname) + `<button class="okBtn" data-act="greet" data-arg="${esc(j.id)}">했어요</button>` : '<b style="font-weight:500">모두 했어요</b><strong></strong>'}</div><div class="bRow"><small>신청곡</small>${s ? `<b>${esc(songTitle(s))}</b>` : '<b style="font-weight:500">없어요</b>'}<strong></strong></div></section>`;
  };
  let body;
  const h = innerHeight;
  if (z === 'phone') body = g ? bGame + nums + rows() + bCmds : nums + rank(h < 760 ? 1 : h < 800 ? 2 : 3) + greet(1) + songs(1) + bCmds + bRest;
  else if (z === 'land') body = g ? `<div class="col">${bGame}${bCmds}</div><div class="col">${nums}${rank(3)}${greet(2)}${songs(2)}</div>` : `<div class="col noGame">${nums}${bCmds}${bRest}</div><div class="col">${rank(4)}${greet(2)}${songs(2)}</div>`;
  else body = g ? bGame + nums + `<div class="col">${bCmds}${songs(2)}</div><div class="col">${rank(3)}${greet(2)}</div>` : nums + `<div class="col">${bCmds}${songs(2)}${bRest}</div><div class="col">${rank(5)}${greet(3)}</div>`;
  const wakeOk = 'wakeLock' in navigator;
  const floatOk = !!g && canFloat();
  const top = `<header class="bTop"><button data-act="back" aria-label="뒤로 가기">${I.ChevronLeft}</button><h1>상황판</h1><div class="time"><i class="dot" title="방송 중"></i><span class="num" data-clock>${b.live?.startedAt ? clock(now() - b.live.startedAt) : ''}</span></div></header>`;
  const foot = wakeOk || floatOk ? `<footer class="bFoot">${wakeOk ? `<button data-act="wake" aria-pressed="${!!S.wake}">${I.Sun}<span>화면 ${S.wake ? '켜 두는 중' : '켜 두기'}</span></button>` : ''}${floatOk ? `<button data-act="float" aria-pressed="${!!S.float}">${I.Pop}<span>${S.float ? '다른 앱 위에 떠 있어요' : '다른 앱 위에 띄우기'}<small>안드로이드에서만 보여요</small></span></button>` : ''}</footer>` : '<footer></footer>';
  return {z, html: top + `<main class="board${g ? '' : ' idle'}">${restLine()}${body}</main>` + foot};
}

// ── [먼치킨 모바일 넣기] ──
const step = (t, c) => `<li class="${c}"><i>${I.Check}</i>${t}</li>`;
const SHEETS = {
  ask: () => `<h2>지금 먼치킨 모바일을 넣으면<br>PC에서 일하고 있는 먼치킨 봇이 나가요.<br>괜찮아요?</h2><div class="acts"><button class="btn pri" data-act="swap">넣기</button><button class="btn out" data-act="close">그대로 두기</button></div>`,
  swap1: () => `${face('big')}<h2>먼치킨 모바일로 바꾸고 있어요</h2><p>10~20초쯤 걸려요.</p><ul class="steps">${step('PC 봇이 나가요', 'on')}${step('먼치킨 모바일이 들어가요', '')}</ul>`,
  swap2: () => `${face('big')}<h2>먼치킨 모바일로 바꾸고 있어요</h2><p>10~20초쯤 걸려요.</p><ul class="steps">${step('PC 봇이 나갔어요', 'ok')}${step('먼치킨 모바일이 들어가요', 'on')}</ul>`,
  done: () => `${face('big')}<h2>먼치킨 모바일이 들어왔어요</h2><p>이제 이 휴대폰에서 놀이와 포인트를 다룰 수 있어요.</p><div class="acts"><button class="btn pri" data-act="live">방송 중 화면 보기</button></div>`,
  fail: () => `${face('big')}<h2>먼치킨 모바일이 못 들어갔어요</h2><p>PC 봇이 돌아와서 다시 일하고 있어요.<br>인터넷을 확인하고 다시 넣어 주세요.</p><div class="acts"><button class="btn pri" data-act="swap">다시 넣기</button><button class="btn out" data-act="close">그대로 두기</button></div>`,
  stop: () => `<h2>${['지금 마감', '여기서 낙찰'].includes(S.stopLabel) ? S.stopLabel + '할까요?' : '놀이를 끝낼까요?'}</h2><p>${esc(S.stopName || '')}</p><div class="acts"><button class="btn pri" data-act="stopGo">${['지금 마감', '여기서 낙찰'].includes(S.stopLabel) ? S.stopLabel : '끝내기'}</button><button class="btn out" data-act="close">그대로 두기</button></div>`,
  spoon: () => { const cut = D.bot?.trouble?.fix === 'link'; return RD.spoonSheet({linked: D.me?.spoon?.linked === true && !cut, name: D.me?.spoon?.nickname || '', again: relinkOf(D.me) || cut}, esc); },
  say: () => RD.saySheet(S.say || {}, esc),
  rests: () => RD.restsSheet(D.bot?.rests, esc),
  manager: () => RD.managerSheet(RD.managerNow(D.me, RD.managerSeen(D.bot?.accountId)), MANAGER_WHY, esc),
  leave: () => `<h2>${ASK}</h2><div class="acts"><button class="btn pri" data-act="leaveGo">나가기</button><button class="btn out" data-act="close">취소</button></div>`,
  give: () => { const p = person(); return p ? PB.giveSheet({p, k: S.kind, qty: S.qty, list: D.list, busy: S.giving, old: S.bookOld, error: S.giveErr, I}) : ''; },
  setAsk: () => `<h2>${esc(S.setOp?.target?.name || '')}</h2><p>${esc(S.setOp?.target?.changes?.join(' · ') || S.setOp?.target?.scene?.title || '')}</p><div class="acts"><button class="btn pri" data-act="setGo">${esc(S.setOp?.label || '적용')}</button><button class="btn out" data-act="close">취소</button></div>`,
  why: () => `${face('big')}<h2>먼치킨 모바일이 못 들어갔어요</h2><p>${sentences(S.swapWhy).map(esc).join('<br>')}</p><div class="acts"><button class="btn out" data-act="close">닫기</button></div>`,
  old: () => `${face('big')}<h2>PC에서 먼치킨 봇을 꺼 주세요</h2><p>PC에 있는 봇이 옛 판이라 휴대폰에서 내보낼 수 없어요.<br>PC 봇을 끈 뒤 아래 단추를 눌러 주세요.</p><div class="acts"><button class="btn pri" data-act="swap">껐어요, 넣기</button><button class="btn out" data-act="close">그대로 두기</button></div>`
};
function sheet(name) {
  S.ask = name;
  $('#mSheet')?.remove();
  root.classList.toggle('mSheetOn', !!name);
  if (!name) return;
  const v = doc.createElement('div');
  v.id = 'mSheet'; v.className = 'mk-ui veil';
  v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${SHEETS[name]()}</div>`;
  doc.body.appendChild(v);
  $('.sheet', v).focus();
}
// 나가기 · 다시 들어오기 · 이어받기를 누른 뒤 새 답이 올 때까지 true: 그전에 물어 둔 답(web-shim 이 10초 기억)이 홈을 옛 모습으로 되돌리지 않아요
let settling = false;
// 서버 상태를 새로 묻고(기억 건너뜀) 홈을 다시 그려요
async function freshMe() {
  if (!web) return null;
  try { D.me = await web.me({fresh: true}); } catch { return null; } finally { settling = false; }
  redrawHome();
  return D.me;
}
function redrawHome() {
  if (S.view === 'home' && !airHome()) return show('ready');
  if (S.view === 'home' || S.view === 'ready') drawView();
}
// 들어가는 중을 따라가요: 들어가면 알리고, 다른 상태가 되면 그 상태의 글이 홈에 나와요
let following = 0;
async function follow() {
  const turn = ++following, begin = Date.now();
  while (Date.now() - begin < 120000 && turn === following) {
    await new Promise((r) => setTimeout(r, 3000));
    if (away(doc)) continue;
    const me = await freshMe();
    if (turn !== following) return;
    if (me?.state === 'live') return toast('먼치킨 모바일이 들어왔어요.');
    if (me && me.state !== 'starting') return;
  }
}
// [이어받기]: PC 봇이 방송 중에 멈춘 것을 서버가 확인했을 때만 있는 단추예요. from 없이 보내야 서버가 그 방송에 들어가요
//  (from:'pc' 는 일하는 PC 봇에게 나가 달라고 하는 길). 그 사이 PC 봇이 돌아왔으면 서버가 409 로 막아요.
let taking = false;
async function takeover() {
  if (taking || !web) return;
  taking = settling = true; redrawHome();
  try {
    const res = await web.call(TAKEOVER, {method: 'POST'}), b = await res.json().catch(() => ({}));
    if (!res.ok) throw Error(typeof b.error === 'string' && /[가-힣]/.test(b.error) ? b.error : '이어받지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
    D.me = {...(D.me || {}), state: b.state, stateText: b.stateText, takeover: {can: false, going: true}};
    void follow();
  } catch (e) { toast(e.message); void freshMe(); }
  finally { taking = false; redrawHome(); }
}
// [지금 다시 들어가기]: 방송에 못 들어가 쉬는 동안만 있는 단추예요. 방금 눌렀으면 서버가 몇 분 뒤에 누르라고 해요
let retrying = false;
async function retry() {
  if (retrying || !web) return;
  retrying = settling = true; redrawHome();
  try {
    const res = await web.call(RETRY, {method: 'POST'}), b = await res.json().catch(() => ({}));
    if (!res.ok) throw Error(typeof b.error === 'string' && /[가-힣]/.test(b.error) ? b.error : '다시 들어가지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
    D.me = {...(D.me || {}), state: b.state, stateText: b.stateText, retry: {can: false, going: true}};
    void follow();
  } catch (e) { toast(e.message); void freshMe(); }
  finally { retrying = false; redrawHome(); }
}
let swapTurn = 0;
async function swap() {
  if (!web) return sheet('fail');
  const turn = ++swapTurn;
  sheet('swap1');
  let res;
  try { res = await web.call(TAKEOVER, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({from: 'pc'})}); } catch { res = null; }
  if (turn !== swapTurn) return;
  if (res && !res.ok) {
    const e = await res.json().catch(() => ({}));
    if (turn !== swapTurn) return;
    if (e.code === 'old-pc') return sheet('old');
    // PC 봇은 그대로 있어요(이용권 · 자리 · 이미 끝난 방송). 까닭은 서버 글 그대로
    S.swapWhy = typeof e.error === 'string' && /[가-힣]/.test(e.error) ? e.error : '';
    if (S.swapWhy) { void freshMe(); return sheet('why'); }
  }
  if (!res || !res.ok) return sheet('fail');
  // 서버가 PC 봇이 나간 것(left)을 확인한 뒤에만 모바일을 띄워요. 여기서는 /web/me 로 그 흐름을 따라가요.
  const begin = Date.now();
  let left = false;
  while (Date.now() - begin < 120000 && turn === swapTurn) {
    await new Promise((r) => setTimeout(r, 2000));
    let me = null;
    try { me = await web.me({fresh: true}); } catch { /* 다음에 다시 */ }
    if (turn !== swapTurn) return;
    if (!me) continue;
    D.me = me;
    if (!left && (me.state === 'live' || me.pcBot?.on === false)) { left = true; sheet('swap2'); }
    if (left) { try { D.bot = await get('/api/live-bot'); } catch { /* 다음에 다시 */ } }
    if (left && D.bot?.connected === true) return sheet('done');
    if (!left && Date.now() - begin > 60000) break; // 60초 안에 PC 봇이 안 나가면 그만둬요
  }
  if (turn === swapTurn) sheet('fail');
}

// ── 그리기 ──
let header, tabs, view, boardEl;
function mount() {
  root.classList.add('mkM');
  header = doc.createElement('header');
  header.className = 'mk-ui mTop';
  header.innerHTML = `<div class="mk">${face()}<span class="word"><b>먼치킨</b><small>MOBILE</small></span></div><button class="help" data-act="help">${I.CircleHelp}도움</button>`;
  tabs = doc.createElement('nav');
  tabs.className = 'mk-ui mTabs'; tabs.setAttribute('aria-label', '메뉴');
  tabs.innerHTML = TABS.map(([id, i, t]) => `<button data-tab="${id}">${I[i]}<span>${t}</span></button>`).join('');
  view = doc.createElement('div');
  view.id = 'mView'; view.className = 'mk-ui'; view.hidden = true;
  mini = doc.createElement('div');
  mini.id = 'mMini'; mini.className = 'mk-ui'; mini.hidden = true;
  doc.body.append(header, view, mini, tabs);
  pipSize.observe(mini); // 작은 놀이 창을 펴고 접는 순간 알림 자리도 따라가요
  doc.addEventListener('click', onClick, true);
  doc.addEventListener('input', onInput);
  new MutationObserver(syncTabs).observe($('#app'), {subtree: true, attributes: true, attributeFilter: ['aria-current']});
  new MutationObserver(syncPip).observe(doc.body, {childList: true});
  // 무무 놀이 목록이 바뀌면(켜짐 · 하는 중 · 시작 가능) 시안 목록도 따라 그려요. 한 화면에 한 번만.
  let frame = 0;
  new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; hush($('#app')); watchNotices(); if (S.view === 'play') { if (S.playAll && $('#app .plist')) { S.playAll = false; allPlays(); } own(); drawView(); } else if (!S.view) { cmdChips(); samePip(); } }); })
    .observe($('#app'), {childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked', 'class', 'disabled']});
  addEventListener('resize', () => { if (S.board) drawBoard(); });
  addEventListener('popstate', () => { if (S.board) openBoard(false); });
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden) tick(true); });
  syncTabs(); syncPip();
}
// [전체]를 고르지 않고 닫으면 보던 화면으로 돌아가요
doc.addEventListener('click', (e) => {
  if (S.back && !S.view && e.target.closest?.('dialog[open] button[aria-label="닫기"]')?.closest('dialog').querySelector('.menuGroups')) setTimeout(() => { if (!S.view) show(S.back); });
}, true);
// 주요공지: 봇이 저절로 열었을 때도 보이게 하고, [돌아가기]는 우리 홈으로 와요
const watchNotices = noticeWatch({
  busy: () => Boolean(S.board || $('#mSheet') || $('dialog[open]') || $('.mLine') || doc.activeElement?.matches?.('input,textarea,[contenteditable]')),
  own: () => Boolean(S.view), open: () => show(null), home: () => show(airHome() ? 'home' : 'ready'),
  asked: () => Date.now() - noticeAsked < 3000, leave: () => $('.mk-board-leave')?.click(), again: () => { noticeAsked = Date.now(); $('#majorNotices')?.click(); }
});
let noticeAsked = 0; // DJ가 주요공지를 스스로 누른 때
doc.addEventListener('click', (e) => { if (/주요공지/.test(e.target.closest?.('button')?.textContent || '')) noticeAsked = Date.now(); }, true);
doc.addEventListener('click', (e) => {
  if (!e.target.closest?.('[data-m-notices]')) return;
  e.preventDefault(); e.stopPropagation();
  doc.querySelector('dialog[open]')?.close();
  if (!$('#mumuNotices')) $('#majorNotices')?.click();
  show(null);
}, true);
function show(name) {
  S.view = name; S.wish = null;
  if (name) { view.innerHTML = ''; view.mLast = ''; }
  if (name === 'ready' && !D.jobs) void loadJobs();
  own();
  if (name) drawView(true);
  syncTabs();
}
// 놀이 탭은 무무 놀이 목록이 떠 있을 때만 시안 목록으로 덮어요. 놀이 설정(무무 화면)을 열면 그 화면이 보여요.
// 통장은 [등급과 이자]를 누르면 무무 통장 화면이 보여요.
function own() {
  const on = !!S.view && !(S.view === 'play' && !$('#app .plist')) && !(S.view === 'bank' && S.bankMore);
  root.classList.toggle('mOwn', on);
  view.hidden = !on;
  drawMini();
  return on;
}
// ── 놀이 작은 창(시안 15 접힘 · 16 펼침): 우리 화면(홈 말고)이 떠 있고 놀이가 돌 때만 ──
let mini;
// 홈 놀이 칸에는 없고 무무 작은 창에만 단추가 있는 놀이(도전장 받기 · 손 고르기 · 다 했어요 · 다음 뽑기)
const WITH_BUTTONS = new Set(['battle', 'reaction', 'draw', 'pick', 'pinball']);
function miniHtml(g) {
  const open = S.miniOpen;
  const head = `<button class="mmHead" data-act="mini" aria-expanded="${open}" aria-label="${esc(g.name)} 작은 창 ${open ? '접기' : '펴기'}"><span class="gThumb">${gamePic(g.key)}</span><span class="mmT"><b>${esc([g.name, g.phase].filter(Boolean).join(' · '))}</b>${!open && g.sub ? `<small>${esc(g.sub)}</small>` : ''}</span>${g.left != null ? `<span class="mmS num" data-left="${esc(g.id)}">${g.left}초</span>` : ''}${open ? I.ChevronDown : I.ChevronUp}</button>`;
  if (!open) return head;
  const end = endOf(g.key), stop = end ? `<button class="btn out" data-game="${esc(g.key)}" data-arg="${end}">${end}</button>` : '';
  // 봇 작은 창처럼: 지금 1등 한 줄, 초성 퀴즈는 [힌트 주기](더 줄 힌트가 없으면 흐려요)
  const hint = g.key === 'chosung' ? `<button class="btn out" data-game="chosung" data-arg="힌트 주기"${g.v?.hint === true ? '' : ' disabled'}>힌트 주기</button>` : '';
  const lead = g.lead ? `<p class="mmLead">${g.lead.who ? `<b>${esc(g.lead.who)}</b> ` : ''}<span>${esc(g.lead.what)}</span></p>` : '';
  const go = `<button class="link" data-act="openGame" data-arg="${esc(g.id)}">놀이 화면 열기${I.ChevronRight}</button>`;
  return `${head}<div class="bGame">${inside(g)}</div>${g.sub ? `<p class="say">${esc(g.sub)}</p>` : ''}${lead}<div class="pairs${hint && stop ? ' three' : ''}">${hint}<button class="btn out" data-act="board">${I.Monitor}상황판</button>${stop}</div>${go}`;
}
function drawMini() {
  if (!mini) return;
  // 이번 방송에서 나갔으면 바로 감춰요: 봇이 멎는 동안 남은 놀이 창이 [다시 들어오기]를 가리지 않게
  const on = S.view && !S.board && root.classList.contains('mOwn') && !(S.view === 'ready' && D.me?.leave?.left), any = on ? game() : null;
  const g = any && !any.whole && S.view !== 'home' && any.key !== 'pinball' && PB.pipOn(any.key) ? any : null;
  mini.hidden = !g;
  root.classList.toggle('mMiniOn', !!g);
  // 도는 판이 없어도 방송 내내 떠 있어요: 우리 띠가 없으면 무무 작은 창(방금 나온 결과 · 쉬는 모습)이 그 자리에 떠요.
  // 홈은 놀이 칸이 늘 있어서 방금 나온 결과가 있을 때만 떠요.
  const rest = !!on && !g && (S.view !== 'home' || (!any || WITH_BUTTONS.has(any.id)) && !['', 'idle'].includes($('.gamePip')?.dataset.game || ''));
  if (root.classList.contains('mPipRest') !== rest) { root.classList.toggle('mPipRest', rest); setPip(); }
  if (!g) { mini.mLast = ''; return; }
  const key = g.key + '|' + g.phase + '|' + g.main + '|' + g.sub + '|' + (g.lead?.who || '') + (g.lead?.what || '') + '|' + g.v?.hint + '|' + S.miniOpen;
  if (mini.mLast !== key) { mini.innerHTML = miniHtml(g); mini.mLast = key; }
  SC?.paint();
}
function drawView(top = false) {
  if (!S.view) return;
  if (S.view === 'ready') {
    const html = RD.readyHtml({leaving: leaver.busy, taking, retrying, notice: D.bot?.trouble?.kind === 'off' ? '' : restLine(), bot: D.bot, me: D.me, data: D.jobs, busy: S.jobsBusy, seen: RD.managerSeen(D.bot?.accountId), jobs: JOBS, isOn, pic: (id) => gamePic(id, 'r22'), names: NAMES, I, esc});
    if (html !== view.mLast) { const y = view.scrollTop; view.innerHTML = html; view.mLast = html; view.scrollTop = top ? 0 : y; }
    return;
  }
  if (S.view === 'find') {
    if (!$('#mView input[data-in=q]')) view.innerHTML = viewFind();
    else { const f = $('#mFound'); if (f) f.innerHTML = found(); }
  } else if (S.view === 'play') {
    if (!own()) return;
    const groups = PB.readPlay($('#app .plist'), NAMES);
    const html = PB.playHtml(groups || [], {list: D.list, pic: (id) => gamePic(id, 'm17'), I, onAir: live()});
    PB.paintPlay(view, html, top);
  } else if (S.view === 'records') {
    const R = S.rec;
    const html = R.page === 'sets' ? RC.setsHtml({sets: R.sets, err: R.sErr, live: live(), old: R.setsOld, I})
      : R.page === 'room' ? RC.recDetailHtml({room: (R.rooms || []).find((r) => r.id === R.id), data: R.data, err: R.dErr, tab: R.tab, giftQ: R.giftQ, cmp: R.cmp, rooms: R.rooms, I})
      : RC.recListHtml({rooms: R.rooms, err: R.err, q: R.q, I});
    const typing = doc.activeElement?.closest?.('#mView') && doc.activeElement.matches('input');
    // 비교 막대는 초점과 상관없이 그대로 둬요(아이폰 사파리는 막대를 만져도 초점이 안 잡힐 수 있어요). 끄는 동안 · 답이 늦게 와도 숫자 칸만 바꿔요.
    const slider = R.page === 'room' && R.tab === 2 && R.id === view.mCmpRoom && $('#mView input[data-in=cmp]');
    if (typing || slider) { // 찾는 중에는 칸을 다시 그리지 않고 목록만 바꿔요.
      const tmp = doc.createElement('div'); tmp.innerHTML = html;
      for (const id of ['mRooms', 'mGifts', 'mCmp', 'mCmpAt']) { const a = $('#' + id), b = tmp.querySelector('#' + id); if (a && b && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; }
    } else if (html !== view.mLast) { view.innerHTML = html; view.mLast = html; view.mCmpRoom = R.page === 'room' && R.tab === 2 ? R.id : null; if (top) view.scrollTop = 0; }
  } else if (S.view === 'bank') {
    if (!own()) return;
    if (!$('#mView input[data-in=name]')) view.innerHTML = PB.bankHtml({book: D.book, error: D.bookErr, q: S.bankQ, I});
    else { const box = $('#mPeople'), tmp = doc.createElement('div'); tmp.innerHTML = PB.bankHtml({book: D.book, error: D.bookErr, q: S.bankQ, I}); const nb = tmp.querySelector('#mPeople'); if (box && nb && box.innerHTML !== nb.innerHTML) box.innerHTML = nb.innerHTML; }
  } else {
    const html = viewLive();
    if (html !== view.mLast) { const y = view.scrollTop; view.innerHTML = html; view.mLast = html; view.scrollTop = top ? 0 : y; }
    SC?.paint();
  }
}
function drawBoard() {
  if (!S.board) return;
  if (!boardEl) { boardEl = doc.createElement('div'); boardEl.id = 'mBoard'; boardEl.className = 'mk-ui'; boardEl.setAttribute('role', 'dialog'); boardEl.setAttribute('aria-label', '상황판'); doc.body.appendChild(boardEl); }
  const {z, html} = board();
  boardEl.dataset.size = z;
  if (boardEl.mLast !== html) { boardEl.innerHTML = html; boardEl.mLast = html; }
  SC?.paint();
}
function openBoard(on) {
  if (S.board === on) return;
  S.board = on;
  root.classList.toggle('mBoardOn', on);
  if (on) { S.wakeOff = false; if ('wakeLock' in navigator && !S.wake) void wake(true, true).then(drawBoard); drawBoard(); boardEl.querySelector('button')?.focus({focusVisible: false}); /* 테두리는 글쇠판으로 움직일 때만 */ history.pushState({mBoard: 1}, ''); }
  else { boardEl?.remove(); boardEl = null; wake(false); }
}
function syncTabs() {
  if (!tabs) return;
  let cur = S.wish ? S.wish : ['find', 'home', 'play', 'bank'].includes(S.view) ? S.view : S.view === 'ready' ? 'home' : S.view === 'records' ? 'all' : null;
  if (!cur) { const on = $('#nav14 [aria-current="page"]'); cur = on ? RAIL[on.id] || 'all' : 'all'; }
  tabs.querySelectorAll('button').forEach((b) => { if (b.dataset.tab === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
// 놀이 작은 창이 뜨면 그 높이만큼 내용 자리를 줄여, 작은 창이 내용과 메뉴를 가리지 않아요.
let pipSeen = null;
const pipSize = new ResizeObserver(() => setPip());
function setPip() {
  const p = $('.gamePip');
  root.style.setProperty('--m-pip', p && p.offsetHeight && p.dataset.free !== 'true' ? p.offsetHeight + 16 + 'px' : '0px');
  root.style.setProperty('--m-mini', mini && !mini.hidden ? mini.offsetHeight + 8 + 'px' : '0px'); // 알림과 안내 단추가 작은 놀이 창 위에 떠요
}
// 도는 놀이의 화면을 보고 있으면 아래 작은 띠를 숨겨요(판 단추를 덮어요). 다른 놀이도 돌고 있으면 띠를 그대로 둬요.
function samePip() {
  const on = PB.watching([...($('#app .stg')?.classList || [])], D.bot?.pip?.games);
  if (root.classList.contains('mSamePip') !== on) { root.classList.toggle('mSamePip', on); setPip(); }
}
function syncPip() {
  const p = $('.gamePip');
  if (p === pipSeen) return;
  if (pipSeen) pipSize.unobserve(pipSeen);
  pipSeen = p;
  if (p) pipSize.observe(p);
  // 시안처럼 작은 창은 처음에 접어 둬요. 펴면 그 뒤로는 DJ가 고른 대로예요(한 번만).
  if (p && !S.pipFolded && !sessionStorage.getItem('mk_pip_folded')) {
    S.pipFolded = true; try { sessionStorage.setItem('mk_pip_folded', '1'); } catch { /* 저장 자리가 없으면 이 화면에서만 기억해요 */ }
    p.querySelector('button[aria-expanded="true"][aria-label="접기"]')?.click();
  }
  setPip();
}

// 휴대폰에서 감출 메뉴 줄은 봇 look-parts.js MENUS.mobile · PARTS.mobile 이 맡아요(look.has.mobile=true — build-web-screen.mjs).
// 봇 표는 ‘데이터와 백업’ 칸(PC 파일 이사)을 감춰요. 휴대폰은 그 자리에 우리 줄 ‘다른 기기 기록 가져오기’를 둬요(web-import.js, 12/23 팀장).
export const IMPORT_NAME = '다른 기기 기록 가져오기';
export const FIND_HINT = '하고 싶은 일을 써 주세요';
export const IMPORT_WORDS = /가져|옮기|옮겨|이사|백업|기록|기기|파일/;
const SETTINGS_ROWS = new Set(['계정', '계정과 부계정', '이용권', '알림과 화면', '도움·문의', '프로그램 정보']);
const otherRow = () => `<div class="findRow" data-m-other><button class="plain" data-m-other><span class="grow">${OTHER_NAME} </span>${ico('Enter')}</button></div>`;
const wipeRow = () => `<div class="findRow" data-m-wipe><button class="plain" data-m-wipe><span class="grow">${WIPE_NAME} </span>${ico('Enter')}</button></div>`;
const importRow = () => `<div class="findRow" data-m-import><button class="plain" data-m-import><span class="grow">${IMPORT_NAME} </span>${ico('Enter')}</button></div>`;
function addImport(scope = doc) {
  // 설정 화면 왼쪽 줄: ‘이용권’ 앞(봇의 데이터와 백업 자리)에 둬요.
  const rail = doc.querySelector('#sSettings .sRail');
  if (rail && !rail.querySelector('[data-m-import]') && rail.querySelector('[data-op^="section:"]')) {
    const b = doc.createElement('button'); b.className = 'soft'; b.dataset.mImport = ''; b.textContent = IMPORT_NAME;
    const at = rail.querySelector('[data-op="section:5"]'); at ? at.before(b) : rail.append(b);
    const c = doc.createElement('button'); c.className = 'soft'; c.dataset.mWipe = ''; c.textContent = WIPE_NAME; b.after(c);
  }
  // 전체 메뉴: 설정 묶음을 볼 때와, 찾는 말이 맞을 때 줄 하나를 더해요.
  for (const box of doc.querySelectorAll('dialog[open]:has(.menuGroups)')) {
    // 찾기 칸: 휴대폰에는 소리 · Esc 키가 없어요. 짧은 안내 글과 닫기 단추로 바꿔요(봇 find.js 는 그대로 두고 덮어요).
    const input = box.querySelector('.row input');
    if (input && input.placeholder !== FIND_HINT) input.placeholder = FIND_HINT;
    const esc = [...box.querySelectorAll('.row button.plain[aria-label="닫기"]')].find((b) => b.textContent.trim() === 'Esc');
    if (esc) { esc.innerHTML = ico('X'); esc.classList.add('mFindClose'); }
    const list = box.querySelector('section');
    if (!list) continue;
    addNoticeRow(box, list, ico('Board'));
    addKeep(box, list);
    if (list.querySelector('[data-m-import]')) continue;
    const names = [...list.querySelectorAll('.findRow .grow')].map((g) => g.firstChild?.textContent?.trim());
    const term = (box.querySelector('input')?.value || '').trim();
    const inSettings = !term && names.some((n) => SETTINGS_ROWS.has(n)), tight = term.replace(/\s/g, '');
    const add = (IMPORT_WORDS.test(tight) || inSettings ? importRow() : '') + (OTHER_WORDS.test(tight) || inSettings ? otherRow() : '') + (/초기화|지우|삭제|리셋|기록/.test(tight) || inSettings ? wipeRow() : '');
    if (!add || list.querySelector('[data-m-other],[data-m-wipe]')) continue;
    if (!list.querySelector('.findRow')) list.innerHTML = ''; // 맞는 봇 줄이 없으면 ‘다른 말로 찾아보세요’ 대신 우리 줄만
    list.insertAdjacentHTML('beforeend', add);
  }
}
// [전체] ‘홈’ 묶음: 되돌리기 · 방송 메모 · 저장한 방송 설정(keep-rows.js)
function addKeep(box, list) {
  if (list.querySelector('[data-m-keep]')) return;
  const group = box.querySelector('.menuGroups [aria-pressed="true"]')?.dataset.group || '';
  const rows = keepRows(group, box.querySelector('input')?.value);
  if (!rows.length) return;
  if (!list.querySelector('.findRow')) list.innerHTML = '';
  const first = group === 'studio' && list.querySelector('.findRow'); // ‘홈’ 줄 바로 아래
  if (first) first.insertAdjacentHTML('afterend', keepHtml(rows)); else list.insertAdjacentHTML('beforeend', keepHtml(rows, group === 'studio' ? '' : ico('House')));
}
doc.addEventListener('click', (e) => {
  const row = e.target.closest?.('[data-m-keep]');
  if (!row) return;
  e.preventDefault(); e.stopPropagation();
  const id = row.dataset.mKeep;
  doc.querySelector('dialog[open]')?.close();
  if (S.back) show(S.back); // 창을 닫으면 보던 화면이에요
  keepOpen(id);
}, true);
function keepOpen(id) {
  void account().then((a) => {
    if (a == null) return toast('봇 연결을 확인하고 있어요. 잠깐 뒤 다시 눌러 주세요.');
    if (id === 'memo') return openMemo({account: a, api, dialog, notify});
    openKeep(id, {account: a, mountKeep, changed: () => { void loadJobs(); void tick(true); }});
  });
}
// 청취자 기록 초기화: 확인 창은 봇과 같고, 지우는 일은 서버가 저장까지 확인한 뒤 답해요(POST /web/reset)
async function sendWipe(body) {
  const r = await web.call('/web/reset', {method: 'POST', body: JSON.stringify(body)}), out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(Error(/[가-힣]/.test(out.error) ? out.error : '초기화하지 못했어요. 잠깐 뒤 다시 눌러 주세요.'), {code: out.code || 'fail'});
  return out;
}
doc.addEventListener('click', (e) => {
  const wipe = e.target.closest?.('[data-m-wipe]');
  if (!wipe) return;
  e.preventDefault(); e.stopPropagation();
  doc.querySelectorAll('dialog[open]').forEach((d) => d.close());
  if (!web) return;
  if (web.readOnly) return toast('PC 먼치킨이 켜져 있어요. PC의 설정 → 데이터와 백업에서 초기화해 주세요.');
  void openWipe({load: () => api('/api/bot/records/reset'), send: sendWipe, phone: true, start: wipe.dataset.mWipe || '', after: () => location.reload()});
}, true);
function otherBot() {
  doc.querySelectorAll('dialog[open]').forEach((d) => d.close());
  openOtherBot({api, account, reviewHotkeys, changed: () => { void loadJobs(); void tick(true); }});
}
doc.addEventListener('click', (e) => {
  const other = e.target.closest?.('[data-m-other]');
  if (!other && !e.target.closest?.('[data-m-import]')) return;
  e.preventDefault(); e.stopPropagation();
  if (other) return otherBot();
  doc.querySelector('dialog[open]')?.close();
  const box = openImportDialog();
  if (!box) return;
  // 다른 봇을 쓰던 분은 여기서 찾아요. 이사 파일 창 맨 아래에 한 줄을 둬요.
  const line = doc.createElement('button');
  line.type = 'button'; line.className = 'plain mOtherLink'; line.dataset.mOther = ''; line.textContent = OTHER_NAME;
  // 백업 만들기: 지금 기록을 이 휴대폰에 파일로 받아요. 이 창의 [이사 파일 고르기]로 다시 넣을 수 있어요
  const keep = doc.createElement('button');
  keep.type = 'button'; keep.className = 'plain mOtherLink'; keep.textContent = KEEP_NAME;
  keep.onclick = async () => {
    keep.disabled = true; keep.textContent = '기록을 파일로 만들고 있어요';
    try { const b = await takeBackup(await account()); if (b) saveFile(b); toast(b ? '기록 파일을 받았어요. 휴대폰의 다운로드 폴더에서 볼 수 있어요.' : '아직 받을 기록이 없어요.'); } catch (x) { toast(x.message); }
    keep.disabled = false; keep.textContent = KEEP_NAME;
  };
  box.append(line, keep);
}, true);
// 채팅 보기 위에서만 보이는 세 줄(기능표 채팅-06 · 18 · 20 모바일 ‘뺌’)은 봇 표(f734f0bc)에도 있지만, 옛 봇 묶음에서도 감추게 둬요.
export const HIDE_MENU = ['읽은 위치 표시', '입장할 때 청취자 메모 보기', '후원 리액션 관리'];
const hidden = new Set(HIDE_MENU);
function hideMenus(scope = doc) {
  scope.querySelectorAll?.('.findRow').forEach((row) => {
    const name = row.querySelector('.grow')?.firstChild?.textContent?.trim();
    if (name && hidden.has(name)) row.hidden = true;
  });
  hideSounds(scope); phoneHelp(scope, offered); plainWords(scope); addImport(scope); letterTell?.sync();
}
new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) { const at = addedScope(n); if (at) hideMenus(at); } })
  .observe(doc.body, {childList: true, subtree: true});

// 전체 메뉴 찾기에서 안쪽 칸까지 바로 가기(find-more.js)
function openWay(to) {
  const [kind, id] = to.slice(1).split(':');
  if (kind === 'tab') return tab(id);
  if (S.back) show(S.back); // 창만 여는 길은 보던 화면 위에 열어요
  if (kind === 'keep') return keepOpen(id);
  if (kind === 'other') return otherBot();
  if (kind === 'help') return $('#muHelp')?.click();
  if (kind === 'account') { show(null); return $('#rmProfile')?.click(); }
  if (kind === 'import') { const b = doc.createElement('button'); b.dataset.mImport = ''; doc.body.append(b); b.click(); b.remove(); }
}
mountFindMore({hooks: {
  icon: ico('Enter'), open: openWay, own: () => !view.hidden,
  people: () => PB.peopleOf(D.book).filter((p) => p.nickname).map((p) => [p.id, p.nickname]),
  rowOf: PB.rowOf,
  personNow: async (id) => PB.personOf(await records('directory', RECENT).catch(() => null), id),
  loadPeople: () => { if (!D.book) void loadBook(); },
  plays: () => Object.entries(NAMES),
  command: (q) => (C.search(q, C.resolveList(D.rows))[0] || C.searchRows(q, D.rows)[0])?.[0] || '',
  showCommand: (q) => { S.q = q; show('find'); }
}});
// 앱을 막 열었을 때는 봇 화면이 첫 화면(공지)을 뒤늦게 열어 놀이가 밀려나요. 놀이 쪽이 켜질 때까지 다시 눌러요(놀이 설정 화면은 놀이 쪽이라 건드리지 않아요)
function keepPlay(n = 0) {
  setTimeout(() => {
    if (S.view !== 'play' || n > 11) return;
    const b = $('#nav14 #play');
    if (b?.getAttribute('aria-current') !== 'page') b?.click();
    keepPlay(b?.disabled ? n : n + 1); // 첫 답이 올 때까지는 봇 단추가 잠겨 있어요
  }, 250);
}
// 봇 화면의 첫 답이 오기 전에는 메뉴 단추가 잠겨 있어요(bbang/shell.js). 그때 누른 것은 기억했다가 풀리면 열어요
const railOf = (id) => $(id === 'all' ? '#find' : '#nav14 #' + id);
function waitRail(id) {
  S.wish = id; syncTabs();
  const t = setInterval(() => { if (S.wish !== id) return clearInterval(t); if (railOf(id)?.disabled) return; clearInterval(t); tab(id); }, 50);
}
function tab(id) {
  const back = S.view || (S.wish ? S.waitBack : null); // 기다렸다 여는 [전체]도 닫으면 보던 화면으로
  S.wish = null;
  if (['bot', 'people', 'all'].includes(id) && railOf(id)?.disabled) { if (S.view) show(null); S.waitBack = back; return waitRail(id); }
  if (S.board) history.back();
  if (id === 'find') return show('find');
  if (id === 'home') {
    return show(airHome() ? 'home' : 'ready');
  }
  if (id === 'all') S.back = back;
  show(null);
  if (id === 'all') return $('#find')?.click();
  // 통장은 우리 화면이라 가려진 봇 통장을 같이 열지 않아요(안 보이는 화면이 부탁 5번 · 150KB 를 더 했어요). [등급과 이자]를 누를 때 열어요
  if (id !== 'bank') $('#nav14 #' + id)?.click();
  if (id === 'play') { // 놀이 설정 화면에 있으면 무무의 [놀이 목록으로]를 눌러 목록으로 돌아가요.
    $('#app [data-act="home"][aria-label="놀이 목록으로"]')?.click();
    S.playAll = !$('#app .plist'); view.mLast = ''; show('play'); allPlays(); keepPlay();
  }
  if (id === 'bank') { S.bankMore = false; S.bankQ = ''; S.bookOld = true; show('bank'); loadBook(); }
  if (id === 'records') openRecords();
}
// ── 기록(지난 방송): 봇 기록 화면과 같은 엔진 길. 봇 PC 는 방송 중에 기록 화면을 막아서 휴대폰은 우리 화면으로 열어요. ──
const pastApi = async (body) => api('/api/live-history', {action: 'records', accountId: await account(), ...body});
const setsApi = async (body) => api('/api/live-sets', {accountId: await account(), liveId: null, ...body});
function openRecords(tabNo = 0) {
  if (S.board) window.history.back();
  doc.querySelector('dialog[open]')?.close?.();
  Object.assign(S.rec, {page: 'list', q: '', tab: tabNo, giftQ: '', pend: tabNo || null});
  show('records'); loadRooms();
}
const RECORD_ROWS = new Set(['기록', '지난 방송', '방송 리포트', '선물 다시보기', '후원 기록', '같은 시간 비교']);
// 전체 메뉴(무무 find.js)의 ‘기록’ 쪽 줄과 왼쪽 줄 [기록]은 우리 기록 화면으로 열어요(후원 기록 · 선물 다시보기 → 후원 찾기).
doc.addEventListener('click', (e) => {
  const row = e.target.closest?.('.findRow button[data-index], #nav14 #records');
  if (!row || !root.classList.contains('mkM')) return;
  const name = row.id === 'records' ? '기록' : row.querySelector('.grow')?.firstChild?.textContent?.trim() || '';
  // 갈래별로 볼 때는 줄에 쪽 이름(small)이 없어서 줄 이름으로 알아봐요. ‘홈’은 봇 방송 화면 대신 모바일 홈으로 가요.
  // 봇 홈에 있는 두 창은 휴대폰 홈에 자리가 없어서 바로 열어요
  const keep = row.id !== 'records' && {'설정 변경 이력': 'easeHistory', '방송 통합 프리셋': 'pack'}[name];
  if (keep) { e.preventDefault(); e.stopImmediatePropagation(); doc.querySelector('dialog[open]')?.close?.(); if (S.back) show(S.back); return keepOpen(keep); }
  const toRec = RECORD_ROWS.has(name) || (row.querySelector('small')?.textContent.trim() === '기록' && name === '');
  if (!toRec && !(name === '홈' && row.closest('.findRow'))) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!toRec) { doc.querySelector('dialog[open]')?.close?.(); return tab('home'); }
  openRecords(/후원|선물/.test(name) ? 1 : /비교/.test(name) ? 2 : 0);
}, true);
async function loadRooms() {
  const R = S.rec;
  try { const d = await pastApi({}); if (R !== S.rec) return; R.rooms = Array.isArray(d?.rooms) ? d.rooms : []; R.err = ''; }
  catch (e) { if (!R.rooms) R.err = offMsg(e, '지난 방송을') || e.message || '기록을 불러오지 못했어요.'; }
  if (R.pend && R.rooms?.length) { const t = R.pend; R.pend = null; return openRoom(R.rooms[0].id, t); }
  R.pend = null;
  if (S.view === 'records') drawView();
}
async function openRoom(id, tabNo = 0) {
  const R = S.rec, n = Number(id), here = () => R === S.rec && R.page === 'room' && R.id === n;
  Object.assign(R, {page: 'room', id: n, data: null, dErr: '', tab: tabNo, giftQ: ''});
  // 전에 본 방송이면 그 답을 먼저 보이고 뒤에서 새로 받아요
  const job = last.open('room:' + n, () => pastApi({id: n}), (d) => { if (here()) R.data = d; });
  drawView(true);
  try { if ((await job).dropped) return here() && S.view === 'records' ? openRoom(id, R.tab) : undefined; }
  catch (e) { if (here() && !R.data) R.dErr = offMsg(e, '이 방송 기록을') || e.message || '이 방송을 불러오지 못했어요.'; }
  if (S.view === 'records' && R.page === 'room') drawView();
  if (R.tab === 2) loadCmp(true);
}
// 같은 시간 비교: 봇 compare 처럼 시점(ms)을 옮기면 100ms 뒤에 다시 물어요({action:'records', ms}).
let cmpTimer = 0, cmpSeq = 0;
async function loadCmp(fresh = false) {
  const R = S.rec, room = (R.rooms || []).find((r) => r.id === R.id);
  if (!room) return;
  if (fresh || !R.cmp) R.cmp = {ms: RC.cmpStart(room), data: null, err: ''};
  const k = ++cmpSeq, ms = R.cmp.ms, draw = () => { if (S.view === 'records' && R.page === 'room' && R.tab === 2) drawView(); };
  try { if ((await last.open('cmp:' + ms, () => pastApi({ms}), (d, {old}) => { if (k === cmpSeq) { R.cmp = {ms, data: d, err: ''}; if (old) draw(); } })).dropped && k === cmpSeq && R === S.rec) return loadCmp(); }
  catch (e) { if (k === cmpSeq) R.cmp = R.cmp?.data ? {...R.cmp, ms} : {ms, data: null, err: offMsg(e, '비교를') || e.message || '비교를 불러오지 못했어요.'}; }
  if (S.view === 'records' && R.page === 'room' && R.tab === 2) drawView();
}
async function loadSets() {
  const R = S.rec;
  Object.assign(R, {page: 'sets', sets: null, setsOld: false, sErr: ''});
  // 지난 묶음 목록이 보이는 동안 저장 · 적용 · 되돌리기는 눌리지 않아요(setsOld)
  const job = last.open('sets', () => setsApi({action: 'list'}), (d, {old}) => { R.sets = d; R.setsOld = old; });
  drawView(true);
  try { if ((await job).dropped) return R === S.rec && S.view === 'records' && R.page === 'sets' ? loadSets() : undefined; }
  catch (e) { R.sErr = offMsg(e, '설정 묶음을') || e.message || '설정 묶음을 불러오지 못했어요.'; }
  if (S.view === 'records' && R.page === 'sets') drawView();
}
async function setGo() {
  const R = S.rec, op = S.setOp; sheet(null);
  if (!op || R.busy) return;
  if (live()) return toast('방송을 마친 뒤 저장하거나 적용해 주세요.');
  if (R.setsOld) return; // 새 목록이 온 뒤에만
  R.busy = true; last.changed();
  try {
    const res = await setsApi({action: op.action, id: op.target?.id, name: op.name, revision: R.sets?.revision, scene: {title: op.target?.scene?.title || '', notice: op.target?.scene?.notice || ''}});
    toast(res?.warnings?.length ? res.warnings.join(' · ') : op.action === 'save' ? '지금 설정을 묶음으로 저장했어요.' : op.action === 'undo' ? '앞 설정으로 되돌렸어요.' : `‘${op.target.name}’ 묶음을 적용했어요.`);
  } catch (e) { toast(e.message || '잠깐 뒤 다시 눌러 주세요.'); }
  finally { R.busy = false; }
  if (S.view === 'records' && R.page === 'sets') loadSets();
}
// 무무 놀이 목록이 ‘내 놀이’나 찾기로 줄어 있으면 ‘모두’로 돌려 빠짐없이 읽어요.
function allPlays() {
  const all = $('#app .plTabs [data-pl="tab:all"]');
  if (all && all.getAttribute('aria-pressed') !== 'true') all.click();
  const q = $('#app .plFind input');
  if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input', {bubbles: true})); }
}
// 청취자 탭(무무 화면): 주기 단추 줄 아래에 같은 일을 하는 명령어를 한 줄 덧붙여요. 무무 단추의 자리와 차례는 그대로예요.
const CHIP = {'pay:0': ['!포인트지급', '닉네임 수량'], 'pay:1': ['!통장관리', '지급 닉네임 스푼'], 'pay:2': ['!복권지급', '닉네임 수량'], roulette: ['!룰렛지급', '닉네임']};
function cmdChips() {
  if (!$('#nav14 #people[aria-current="page"]') || !D.list.length) return;
  doc.querySelectorAll('#app main .row').forEach((row) => {
    const cmds = [...row.querySelectorAll(':scope > [data-do]')].map((b) => CHIP[b.dataset.do]).filter(Boolean)
      .map(([b, t]) => C.pick(D.list, b, t)).filter(Boolean).map((r) => r[0]);
    const next = row.nextElementSibling, html = cmds.map((c) => `<button class="cp" data-copy="${esc(c)}" aria-label="${esc(c)} 명령어 복사"><span>${esc(c)}</span>${I.Copy}</button>`).join('');
    if (next?.classList.contains('mCmds')) { if (!cmds.length) next.remove(); else if (next.mLast !== html) { next.innerHTML = html; next.mLast = html; } return; }
    if (!cmds.length) return;
    const box = doc.createElement('div'); box.className = 'mk-ui mCmds'; box.innerHTML = html; box.mLast = html;
    row.after(box);
  });
}
// ── 방송 준비 홈의 할 일 스위치(ready.js · 봇 홈과 같은 /api/bot/settings) ──
async function loadJobs() {
  const id = D.bot?.accountId;
  if (id == null) return;
  try { const d = await api('/api/bot/settings?dj=' + id); if (d?.settings && D.bot?.accountId === id) { D.jobs = d; if (S.view === 'ready') drawView(); } } catch { /* 다음에 다시 */ }
}
async function flipJob(btn, id) {
  const j = JOBS.find((x) => x.id === id), acc = D.bot?.accountId;
  if (!j || S.jobsBusy.has(id) || acc == null || (id !== 'sound' && !D.jobs)) return;
  const on = btn.getAttribute('aria-checked') !== 'true';
  S.jobsBusy.add(id); drawView();
  try {
    if (id === 'sound') { const r = await api('/api/live-bot/sound', {accountId: acc, on}); D.bot = {...D.bot, soundOn: r.on}; }
    else D.jobs = await j.set(acc, D.jobs, on);
  } catch (e) { toast(e.message || '바꾸지 못했어요.'); void loadJobs(); }
  S.jobsBusy.delete(id); drawView();
}
// 휴대폰 봇이 꺼져 있을 때(서버의 켜기 · 끄기). 아래 wake 는 채팅 !봇 끄기로 쉬는 봇을 깨우는 다른 일이에요
async function webOn() {
  try { await window.studioWindow.spoonLink('on'); await freshMe(); } catch (e) { toast(e.message || '켜지 못했어요.'); }
}
async function botCell() {
  if (D.me?.state === 'off') return webOn();
  if (D.bot?.trouble?.kind !== 'off') return tab('bot');
  try { await api('/api/live-bot', {accountId: D.bot.accountId, wake: true}); toast('봇을 켰어요. 전에 쓰던 인사와 명령어를 그대로 써요.'); D.bot = await get('/api/live-bot'); drawView(); } catch (e) { toast(e.message || '켜지 못했어요.'); }
}
// [스푼 연결] · [스푼 다시 연결]: 이어져 있으면 설정의 [계정 다시 연결]처럼 스푼 동의 화면으로 바로 가요(처음 흐름은 이어진 분을 홈으로 돌려보내요).
//  아직 안 이어졌거나 다른 계정이면 까닭과 안내가 있는 처음 흐름으로 가요.
const spoonGo = RD.makeSpoonGo({web, link: (a) => window.studioWindow.spoonLink(a), toast: (t) => toast(t)});
// ── [방송에서 나가기]: 이번 방송에서만(leave.js) ──
const leaver = makeLeaver((body) => (web ? web.call('/web/leave', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}) : Promise.reject(Error('no web'))));
async function leaveRun(back, target) {
  if (!back && !sameLeave(target, D.me, D.bot)) return freshMe();
  const id = back ? D.me?.leave?.liveId ?? D.bot?.liveId : target.id; // 방송 번호는 서버가 줘요. 나간 뒤에는 봇 답에 번호가 없어요
  if (leaver.busy || id == null) return;
  const p = leaver.run(id, back);
  settling = true;
  redrawHome();
  try {
    D.me = {...(D.me || {}), ...await p};
    toast(back ? '먼치킨이 다시 들어가고 있어요.' : '먼치킨이 이번 방송에서 나갔어요.');
    if (back) void follow(); else { following++; void web.me().catch(() => {}).then(freshMe); } // 누르기 전에 묻던 답이 오는 중이면 그것부터 보내고 새로 물어요
  } catch (e) {
    toast(e.message);
    settling = false;
    if (e.code === 'MOVED' || e.code === 'UNCERTAIN') await freshMe();
  }
  redrawHome();
}
// ── 통장(시안 18): 무무 통장 화면과 같은 엔진 길 ──
const account = async () => { if (D.bot?.accountId == null) { try { D.bot = await get('/api/live-bot'); } catch { /* 아래에서 알려요 */ } } return D.bot?.accountId; };
// 봇 엔진(bot-face-people.mjs)은 POST 에만 답해요 — 봇 청취자 화면(people.js request)처럼 읽기도 빈 몸 {} 로 보내요.
const records = async (action, body = {}) => { const a = await account(); if (a == null) throw Error('봇 연결을 확인하고 있어요. 잠깐 뒤 다시 눌러 주세요.'); return api('/api/live-records?action=' + action + '&account=' + encodeURIComponent(a), body); };
const giver = PB.makeGiver((action, body) => records(action, {...RECENT, ...body}), undefined, () => D.bot?.accountId ?? null);
let loadingBook = false;
const RECENT = {recent: 1000}; // 통장은 사람과 잔액, 방금 준 영수증만 봐요. 옛 거래까지 받지 않아요(옛 서버는 이 칸을 모르고 전처럼 다 줘요)
// 서버 오류와 깨진 답은 다시 불러오기를 안내하고, 인터넷이 끊겼으면 따로 알려요.
export const offMsg = (e, what) => {
  if (e?.status >= 400 || /^HTTP\s+\d{3}\b/i.test(e?.message || '') || e?.cause?.name === 'SyntaxError' || e?.name === 'SyntaxError' || e?.message === '요청을 처리하지 못했어요. 다시 시도해 주세요.')
    return `${what} 불러오지 못했어요.\n잠시 후 다시 불러와 주세요.`;
  return (e?.code === 'NET' || e?.name === 'TypeError' || /연결이 끊겨|Failed to fetch|NetworkError|Load failed/i.test(e?.message || '') || globalThis.navigator?.onLine === false) ? `인터넷이 끊겨 ${what} 불러오지 못했어요.` : '';
};
async function loadBook(quiet = false) {
  if (loadingBook || giver.busy) return;
  loadingBook = true;
  let gone = false;
  try {
    await account();
    const mine = owner.now(), book = await records('directory', RECENT);
    if (owner.now() !== mine) gone = true; else { D.book = book; D.bookErr = ''; S.bookOld = false; }
  } catch (e) { if (S.ask === 'give' && S.bookOld && !S.giveErr) S.giveErr = offMsg(e, '통장을') || e.message || '통장을 불러오지 못했어요.'; if (!D.book) D.bookErr = /찾을 수 없|not found/i.test(e.message || '') ? '통장 기록을 아직 불러올 수 없어요.' : offMsg(e, '통장을') || e.message || '통장을 불러오지 못했어요.'; }
  finally { loadingBook = false; }
  if (gone) return S.view === 'bank' || S.ask === 'give' ? loadBook(quiet) : undefined; // 기다리는 사이 사람이나 방송이 바뀌었어요
  // 못 했다고 알렸던 주기가 새 목록에 들어가 있으면 다시 누르게 두지 않고 끝내요
  const paid = giver.settle(D.book);
  if (S.ask === 'give' && !S.giving && S.giveErr && paid.some((x) => String(x.id) === String(S.person) && x.unit === PB.KINDS[S.kind][2] && x.amount === S.qty)) { S.person = null; S.giveErr = ''; sheet(null); toast('이미 들어갔어요'); }
  if (S.view === 'bank') drawView();
  if (S.ask === 'give' && !S.giving) { if (person()) sheet('give'); else lostPerson(); }
}
const person = () => PB.personOf(D.book, S.person);   // S.person 은 줄 번호가 아니라 id 예요
// 고른 사람이 새 목록에 없으면 다른 사람을 보여 주지 않고 닫아요
function lostPerson() { S.person = null; S.giveErr = ''; sheet(null); toast('목록이 바뀌었어요. 다시 골라 주세요.'); }
async function give() {
  const p = person();
  if (S.giving || S.bookOld) return; // 지난 목록이 보이는 동안에는 주지 않아요. 새 목록이 오면 풀려요
  if (!p) return lostPerson();
  S.giving = true; S.giveErr = ''; sheet('give');
  try {
    const mine = owner.now(), res = await giver.give(D.book, p, S.kind, S.qty);
    if (owner.now() !== mine) void loadBook(true); // 기다리는 사이 스푼 계정이 바뀌었으면 앞 계정의 통장이라 버리고 새로 물어요
    else if (res && Array.isArray(res.rows)) D.book = res; // 엔진이 준 새 잔액으로만 바꿔요
    S.giving = false; S.person = null; sheet(null);
    toast(res?.warning || (res?.already ? '이미 들어갔어요' : '줬어요'));
    if (S.view === 'bank') drawView();
  } catch (e) {
    S.giving = false; S.giveErr = e.message || '주지 못했어요. 다시 눌러 주세요.';
    if (S.ask === 'give') sheet('give');
    void loadBook(true);   // 답만 못 받았을 수 있어요. 새 잔액을 바로 보여요
  }
}

function toast(t) {
  $('.mToast')?.remove();
  const d = doc.createElement('div');
  d.className = 'mk-ui mToast'; d.setAttribute('role', 'status');
  d.innerHTML = `${I.Check}<span>${esc(t)}</span>`;
  doc.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const a = doc.createElement('textarea'); a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0';
    doc.body.appendChild(a); a.select(); try { doc.execCommand('copy'); } catch { /* 그대로 */ } a.remove();
  }
  toast(COPY);
}
// 다른 앱에 다녀오면 기기가 풀어 버려요. 상황판이 열려 있고 DJ가 끄지 않았으면 다시 켜요.
// 봇은 아직 방문을 적지 않아요(bot-face-people: first · last · days 가 null, visits:false). 값이 없을 때 봇 청취자 화면이 쓰는
// ‘방문 기록 없음’ · ‘마지막 방문 —’ 줄은 휴대폰에서 감춰요. 방문 기록이 들어오면 글이 바뀌어 저절로 보여요.
const NO_VISIT = /^(방문 기록 없음|마지막 방문\s*—)$/;
const hideNoVisit = () => { for (const el of document.querySelectorAll('#audience small:not(.mNoVisit)')) if (NO_VISIT.test(el.textContent.trim())) el.classList.add('mNoVisit'); };
new MutationObserver(() => { if (document.getElementById('audience')) hideNoVisit(); }).observe(document.body, {childList: true, subtree: true});
// 봇 청취자 화면은 휴대폰에서 목록 → 자세히가 위아래로 쌓여요. 이름을 누르면 자세히 칸으로 내려가요.
document.addEventListener('click', (e) => {
  if (innerWidth > 700 || !e.target.closest?.('#audience .pRail .pPerson')) return;
  requestAnimationFrame(() => document.querySelector('#audience .pDetail')?.scrollIntoView({block: 'start', behavior: 'smooth'}));
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.board && !S.wake && !S.wakeOff && 'wakeLock' in navigator) void wake(true, true).then(drawBoard); });
// 상황판을 열면 저절로 켜요(quiet — 못 켜면 알림 없이 [화면 켜 두기]로 보여요). 닫으면 풀어요.
async function wake(on, quiet = false) {
  if (!on) { const w = S.wake; S.wake = null; try { await w?.release(); } catch { /* 그대로 */ } return; }
  try {
    const w = await navigator.wakeLock.request('screen');
    if (!S.board) { try { await w.release(); } catch { /* 그대로 */ } return; }
    S.wake = w;
    w.addEventListener('release', () => { if (S.wake === w) { S.wake = null; drawBoard(); } });
  } catch { S.wake = null; if (!quiet) toast('지금은 화면을 켜 둘 수 없어요.'); }
}
const cssColor = (name) => getComputedStyle(root).getPropertyValue(name).trim() || undefined;
function float() {
  if (S.float) { S.float.stop(); return; }
  const f = startFloat({
    read: () => { const g = game(); return g ? {title: g.name, left: g.left, main: g.main, sub: g.sub} : null; },
    colors: () => ({bg: cssColor('--panel'), text: cssColor('--text'), sub: cssColor('--sub')}),
    onEnd: () => { S.float = null; drawBoard(); }
  });
  S.float = f;
  f.ready.then(() => drawBoard(), () => { S.float = null; toast('이 휴대폰에서는 다른 앱 위에 띄울 수 없어요.'); drawBoard(); });
}

async function onClick(e) {
  if (e.target.closest('button,a,input,select,textarea,[role=button]')) S.went = true;
  const t = e.target.closest('[data-tab],[data-act],[data-copy],[data-game],[data-play]');
  if (!t || !t.closest('.mk-ui')) return;
  e.preventDefault(); e.stopPropagation();
  if (S.wish && !t.dataset.tab) { S.wish = null; syncTabs(); } // 메뉴를 기다리는 사이 다른 것을 눌렀으면 그 메뉴는 열지 않아요
  if (t.dataset.copy) return copy(t.dataset.copy);
  if (t.dataset.game) return gameAct(t, t.dataset.game, t.dataset.arg);
  if (t.dataset.tab) return tab(t.dataset.tab);
  if (t.dataset.play) { // 무무 놀이 목록의 같은 단추를 대신 눌러요(quick: · open: · flip:)
    if (t.getAttribute('aria-disabled') === 'true') return toast(t.dataset.why || '지금은 누를 수 없어요.');
    if (t.disabled) return;
    const b = PB.target($('#app .plist'), t.dataset.play);
    if (b && !b.disabled) b.click(); else if (/^quick:/.test(t.dataset.play)) toast('지금은 시작할 수 없어요.');
    return;
  }
  const a = t.dataset.act, arg = t.dataset.arg;
  if (a === 'stopGo' && S.ask === 'stop') {
    const s = S.stopping;
    sheet(null);
    if (!PB.sameGame(s, game(), room())) return tick(true);
    return runGame(s.key, s.path, s.body);
  }
  if (a === 'mini') { S.miniOpen = !S.miniOpen; mini.mLast = ''; return drawMini(); }
  if (a === 'board') return openBoard(true);
  if (a === 'firstboard' || a === 'openGame') { // 무무 놀이 화면의 최초 박제판을 그대로 열어요.
    tab('play');
    for (let i = 0; i < 100 && S.view === 'play'; i++) { const b = $(`#app [data-act="open:${a === 'openGame' ? arg : 'firstboard'}"]`); if (b) return b.click(); await new Promise((r) => setTimeout(r, 150)); }
    return;
  }
  if (a === 'back') return history.back();
  if (a === 'help') return $('#muHelp')?.click();
  if (a === 'ex') { S.q = arg; view.innerHTML = viewFind(); return; }
  if (a === 'clear') { S.q = ''; view.innerHTML = viewFind(); $('#mView input')?.focus(); return; }
  if (a === 'ask') return sheet('ask');
  if (a === 'close') { swapTurn++; if (S.giving) return; S.person = null; S.giveErr = ''; return sheet(null); }
  if (a === 'person') { S.person = arg; S.kind = 1; S.qty = PB.KINDS[1][5]; S.giveErr = ''; return sheet('give'); }
  if (a === 'kind' && !S.giving) { S.kind = +arg; S.qty = PB.KINDS[S.kind][5]; S.giveErr = ''; return sheet('give'); }
  if (a === 'qty' && !S.giving) { const u = PB.KINDS[S.kind][5]; S.qty = Math.max(u, S.qty + Number(arg) * u); return sheet('give'); }
  if (a === 'give') return give();
  if (a === 'leaveAsk') {
    S.leaveTarget = leaveTarget(D.me, D.bot);
    return S.leaveTarget ? sheet('leave') : freshMe();
  }
  if (a === 'job') return flipJob(t, t.dataset.arg);
  if (a === 'botCell') return botCell();
  if (a === 'spoonCell') return sheet('spoon');
  if (a === 'mgrCell') return sheet('manager');
  if (a === 'rests') return sheet('rests');
  if (a === 'sayBot') { sheet(null); return tab('bot'); }
  if (a === 'sayPreview') {
    t.disabled = true;
    try { S.say = await get('/api/live-bot/home'); sheet('say'); } catch (err) { toast(offMsg(err, '인사 미리 보기를') || err.message); }
    t.disabled = false;
    return;
  }
  if (a === 'spoonGo') { sheet(null); return spoonGo(); }
  if (a === 'leaveGo' && S.ask === 'leave') { sheet(null); return leaveRun(false, S.leaveTarget); }
  if (a === 'leaveBack') return leaveRun(true);
  if (a === 'recLoad') { S.rec.err = ''; S.rec.rooms = null; drawView(); return loadRooms(); }
  if (a === 'recRoom') return openRoom(arg);
  if (a === 'recBack') { S.rec.page = 'list'; drawView(true); return S.rec.rooms ? null : loadRooms(); }
  if (a === 'recTab') { S.rec.tab = Number(arg) || 0; drawView(); if (S.rec.tab === 2) loadCmp(true); return; }
  if (a === 'recSets') return loadSets();
  if (a === 'setGo') return setGo();
  if (a === 'setOp') {
    if (live()) return toast('방송을 마친 뒤 저장하거나 적용해 주세요.');
    const R = S.rec, [action, i] = String(arg).split(':'), target = action === 'undo' ? R.sets?.undo : action === 'apply' ? R.sets?.items?.[Number(i)] : null;
    const name = ($('#mView input[data-in=setName]')?.value || '').trim();
    if (action === 'save' && !name) return toast('묶음 이름을 적어 주세요.');
    S.setOp = {action, target, name, label: t.textContent.trim()};
    return target ? sheet('setAsk') : setGo(); // 봇처럼 적용 · 되돌리기만 한 번 물어요.
  }
  if (a === 'bankMore') {
    $('#nav14 #bank')?.click();
    // 적던 글을 지키려고 봇이 옮기기를 미루거나 거절하면 앞 화면이 비치지 않게 그대로 있어요
    for (let i = 0; i < 40 && S.view === 'bank'; i++) { if ($('#nav14 #bank')?.getAttribute('aria-current') === 'page') { S.bankMore = true; own(); return; } await new Promise((r) => setTimeout(r, 50)); }
    return;
  }
  if (a === 'bankLoad') { D.bookErr = ''; drawView(); return loadBook(); }
  if (a === 'swap') return swap();
  if (a === 'takeover') return takeover();
  if (a === 'retry') return retry();
  if (a === 'passGo') return window.MUNCHKIN_WEB?.gate?.('pass');
  if (a === 'webOn') return webOn();
  if (a === 'live') { sheet(null); return tab('home'); }
  if (a === 'wake') { S.wakeOff = !!S.wake; await wake(!S.wake); return drawBoard(); }
  if (a === 'float') return float();
  if (a === 'greet') {
    t.disabled = true;
    try { await post('f/board', {action: 'greeted', id: arg, on: true}); const j = D.board?.joins?.find((x) => x.id === arg); if (j) j.greeted = true; drawBoard(); }
    catch (err) { t.disabled = false; toast(err.message); }
    return;
  }
  if (a === 'recv') {
    const open = D.songs?.open === false;
    t.setAttribute('aria-checked', String(open));
    try { const r = await post('f/songs/open', {open}); if (D.songs) D.songs.open = typeof r?.open === 'boolean' ? r.open : open; }
    catch (err) { t.setAttribute('aria-checked', String(!open)); toast(err.message); }
  }
}
function gameAct(btn, key, label) {
  const hit = ACTS[key]?.[label];
  if (!hit) return;
  const [path, sure, body] = hit;
  if (sure) {
    const g = game();
    if (g?.key !== key || !g.round) return tick(true);
    S.stopping = {key, path, room: room(), round: g.round, body: path === 'f/games/stop' ? {game: key, gameId: g.round} : body};
    S.stopLabel = label; S.stopName = g.name; return sheet('stop');
  }
  btn.disabled = true;
  runGame(key, path, body).finally(() => { btn.disabled = false; });
}
async function runGame(key, path, given) {
  try {
    let body = given ? {...given} : {};
    if (path.startsWith('f/games/')) body.game = key;
    await post(path, body);
    tick(true);
  } catch (err) { toast(err.message || '잠깐 뒤 다시 눌러 주세요.'); }
}
function onInput(e) {
  const i = e.target;
  if (i.dataset?.in === 'name' && i.closest('#mView')) { S.bankQ = i.value; return drawView(); }
  if (i.dataset?.in === 'game' && i.closest('#mView')) return PB.findPlay($('#app .plist'), i.value);
  if (i.dataset?.in === 'rec' && i.closest('#mView')) { S.rec.q = i.value; return drawView(); }
  if (i.dataset?.in === 'gift' && i.closest('#mView')) { S.rec.giftQ = i.value; return drawView(); }
  if (i.dataset?.in === 'cmp' && i.closest('#mView')) { S.rec.cmp = {...(S.rec.cmp || {}), ms: Number(i.value) || 0}; drawView(); clearTimeout(cmpTimer); cmpTimer = setTimeout(() => loadCmp(), 100); return; }
  if (i.dataset?.in !== 'q' || !i.closest('#mView')) return;
  S.q = i.value;
  $('#mView [data-act=clear]')?.toggleAttribute('hidden', !S.q);
  const f = $('#mFound'); if (f) f.innerHTML = found();
}

// ── 값 받기: 보일 때만, 방송 중일 때만 자주 ──
let ticks = 0, busy = false;
// 인터넷이 끊기면 마지막 값은 그대로 두고 위에 한 줄로 알려요. 다시 이어지면 저절로 지워요.
//  서버를 업데이트하느라 잠깐 나간 것이면 업데이트 글이에요(away-line.js).
const awayLine = makeAwayLine({show: awayBar}), lost = awayLine.lost;
addEventListener('mk-updating', awayLine.updating);
function awayBar(text) {
  let bar = doc.querySelector('.mk-ui.mOff');
  if (text && bar) bar.textContent = text;
  else if (text) {
    bar = doc.createElement('div'); bar.className = 'mk-ui mOff'; bar.setAttribute('role', 'status');
    bar.textContent = text;
    doc.body.appendChild(bar);
    doc.documentElement.classList.add('mOffOn');
  } else if (bar) { bar.remove(); doc.documentElement.classList.remove('mOffOn'); offToast(); toast('다시 이어졌어요.'); }
  // 띠가 제목을 덮지 않게, 띠 높이만큼 내용 칸을 내려요. 글이 바뀌면 줄 수도 바뀌어서 그때마다 재요
  if (text) { doc.documentElement.style.setProperty('--m-off', bar.offsetHeight + 12 + 'px'); offToast(); }
}
// 끊김 띠가 떠 있는 동안 봇의 같은 뜻 알림(‘프로그램과 연결이 잠깐 끊겼어요…’ #toast)은 띠 뒤에 겹쳐 보이니 숨기고, 돌아오면 다시 보여요.
//  ‘하던 안내 이어 하기’ 한 줄도 띠가 있는 동안은 CSS(html.mOffOn .mLine)로 숨겨요 — 320×568에서도 목록이 보이게.
export const OFF_TOAST = /연결이 (?:잠깐 )?끊겼|다시 연결하고 있어요/;
function offToast() {
  const t = doc.getElementById('toast');
  if (t) t.classList.toggle('mOffHide', root.classList.contains('mOffOn') && OFF_TOAST.test(t.textContent || ''));
}
// 편지함 화면 머리줄의 [채팅에 알리기](letter-tell.js) — 방송 중에만 눌려요
const letterTell = mountLetterTell({live: () => live(), toast: (t) => toast(t)});
void tellAlbum();   // 채팅 !편지 가 답할 주소를 봇에게
async function tick(force = false) {
  letterTell.sync();
  if (busy || (away(doc) && !force)) return;
  busy = true;
  try {
    const n = ticks++;
    // jobs = 첫 화면이 기다리는 것, rest = 화면이 보인 뒤에 채우는 것(12/24: 전에는 44KB 명령어 목록까지 다 와야 홈이 보였어요). 앞 사람의 답이면 버려요(owner.keep)
    const front = {front: true}, keep = owner.keep, rest = [];
    const jobs = [get('/api/bot/f/board', front).then(keep((b) => { D.board = b; if (Number.isFinite(b?.at)) D.skew = b.at - Date.now(); lost(false); })).catch(() => lost(true))];
    // 봇 상태는 화면 틀이 1초마다 받아요. 막 받은 답이 있으면 그것을 같이 써요(near — steady.js)
    const bot = () => get('/api/live-bot', {front: true, near: !force}).then((b) => { D.bot = b; }).catch(() => {});
    if (S.view === 'ready' && !live() && n % 4 === 2) jobs.push(bot());
    if (live() || n === 0 || !D.bot) {
      jobs.push(bot());
      jobs.push(get('/api/bot/f/songs/state', front).then(keep((s) => { D.songs = s; })).catch(() => {}));
      if (n % 4 === 0) rest.push(() => get('/api/bot/f/board/more').then(keep((m) => { D.more = m; })).catch(() => {}));
      if (n % 4 === 0) rest.push(() => get('/api/bot/reaction-log', front).then(keep((r) => { D.reactions = r?.rows || []; })).catch(() => {}));
    }
    if (D.rows == null || n % 20 === 0) rest.push(() => get('/api/bot/command-help', front).then(keep((r) => { D.rows = Array.isArray(r?.rows) && r.rows.length ? r.rows : null; D.list = C.resolveList(D.rows || []); })).catch(() => {}));
    if (S.view === 'bank' && n % 4 === 3) rest.push(() => loadBook(true));
    // 준비 홈의 글과 단추는 서버 상태 그대로라 더 자주 물어요(web-shim 이 10초는 기억해요)
    if (web && n % (S.view === 'ready' || (live() && D.me?.state !== 'live') ? 4 : 10) === 0) jobs.push(web.me().then((m) => { if (!settling) D.me = m; }).catch(() => {}));
    await Promise.all(jobs);
    drawAll(n);
    if (S.landed) web?.opened?.();
    if (rest.length) { await Promise.all(rest.map((f) => f())); drawAll(n, true); }
    void memos.sync(D.bot?.accountId, D.bot?.liveId, D.board?.joins);
  } finally { busy = false; }
}
// 받은 값으로 보이는 화면을 고쳐요. more = 같은 차례의 두 번째(뒤에 온 값만 채워요)
function drawAll(n, more = false) {
    if (S.ask === 'leave' && !sameLeave(S.leaveTarget, D.me, D.bot)) sheet(null);
    samePip(); watchNotices();
    drawMini();
    setPip();
    // 처음 열 때 방송 중이면 시안처럼 '방송 중' 화면부터 보여요.
    //  첫 답이 늦게 오는 동안 DJ가 이미 다른 곳을 눌렀으면 데려가지 않아요. 첫 답이 실패했으면 봇 답이 온 때에 보여요.
    //  [전체]를 열기만 하고 아직 다른 화면으로 가지 않았으면 기다렸다가 보여요.
    const menu = Boolean($('dialog[open]')), away = S.went && (S.wish || menu || $('#studio')?.getAttribute('aria-current') !== 'page');
    const land = RD.firstView({...S, went: away}, D.bot, airHome());
    if (D.bot && !menu) S.landed = true;
    if (land) show(land);
    else if (S.view === 'home' && !airHome()) show('ready');
    else if (S.view === 'ready' && airHome()) { show('home'); if (D.me?.state !== 'live') void freshMe(); } // [방송에서 나가기]가 바로 보이게
    else if (S.view === 'ready') { if (n % 20 === 0 && !more) void loadJobs(); drawView(); }
    else if (S.view === 'find') drawView();
    else if (S.view && !view.contains(doc.activeElement)) drawView();
    if (S.board) drawBoard();
}
// 작은 창(앱 안 · 다른 앱 위)이나 그 자리를 대신하는 상황판 · 홈의 놀이 칸이 떠 있는 동안만 놀이 값을 1초마다 받아요. 바뀐 것이 없으면 304라 가벼워요.
const pulse = makePulse({busy: () => busy, hidden: () => away(doc), open: () => !!(mini && !mini.hidden) || !!S.float || ((S.board || S.view === 'home') && !!game()),
  read: () => get('/api/live-bot', {front: true, near: true}), done: (b) => { D.bot = b; drawMini(); if (S.board) drawBoard(); else if (S.view === 'home' && !view.contains(doc.activeElement)) drawView(); }});
// 초는 1초마다 서버 끝 시각으로 다시 셈해요(값을 다시 받지 않아요).
function second() {
  void pulse();
  SC?.sync(D.bot?.pip, game());
  SC?.paint();
  const start = D.board?.live?.startedAt;
  doc.querySelectorAll('.mk-ui [data-clock]').forEach((el) => { el.textContent = start ? clock(now() - start) : ''; });
  const rows = D.bot?.pip?.games || [];
  doc.querySelectorAll('.mk-ui [data-left]').forEach((el) => { const r = rows.find((x) => x.id === el.dataset.left); const l = leftOf(r?.v?.until); if (l != null) el.textContent = l + '초'; });
}

function start() {
  if (!$('#app .mumuRail')) return void setTimeout(start, 120);
  mount();
  if (web) web.covered = () => !view.hidden && S.view !== 'play' && !$('dialog[open]');
  startShortWay();
  SC = makeScene({
    read: (path) => get('/api/bot/' + path + (path.includes('?') ? '&' : '?') + 'dj=' + (D.bot?.accountId ?? '') + '&room=' + (D.bot?.liveId || 0)),
    now,
    redraw: () => { drawMini(); if (S.board) drawBoard(); else if (S.view === 'home') drawView(); }
  });
  window.fetch = savesOf(nameFetch(roomFetch(window.fetch.bind(window), () => D.bot?.liveId), () => D.me || window.MUNCHKIN_WEB?.cached?.()), last);
  tick(true);
  setInterval(tick, 3000);
  setInterval(second, 1000);
}
start();
