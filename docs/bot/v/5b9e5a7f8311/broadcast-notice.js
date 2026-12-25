// 방송 알림 캐릭터(2026-12-19): 방송 중 DJ 가 다른 메뉴에 있어도 앱 본 창 오른쪽 아래에 고양이가 5초쯤 나와 말풍선으로 후원을 알린다. 소리는 없다.
//  그리기는 Codex 가 만든 재생기(public/broadcast-motion/player.js — 고치지 않는다, 설명서 기획\방송알림-모션제작-20261218\방송알림-모션\README.md)가 한다.
//  이 파일은 그 재생기를 붙이고(mountBroadcastNotice), 한 번에 하나씩 차례로 보여 주는 대기열(createNoticeQueue)과
//  "새로 온 후원만" 고르는 문(createGiftGate)을 둔다. 위쪽 셋은 문서 없이 돌아 노드 시험에서 바로 불러 쓴다.
//  1.1 새 동작(같은 날): 게이지 달성·경매 낙찰(봇 — 상황판 읽기) · 보상 못 보냄(무무 — /api/link). 바뀜은 createOnceGate 로 한 번만, 차례는 NOTICE_PRIORITY.
//   예약 알림(munchkin/reminder)은 대기열이 받을 수만 있고 아직 잇지 않았다(remind-ui.js 카드의 [확인]·[5분 뒤 다시] 단추를 모션이 대신 못 함).
//  쓰는 곳: 먼치킨 봇 본 창(bot-shell.js installBotShell) · 무무스튜디오 본 창(bbang/shell.js). 송출 화면·투명 팝업 창·자동 박제에는 넣지 않는다.

// 대기열 최대 건수(넘치면 오래된 것부터 버린다) · 이보다 오래된 후원은 띄우지 않는다(켤 때·다시 이을 때 밀려 온 지난 줄)
export const NOTICE_QUEUE_MAX = 5, NOTICE_FRESH_MS = 60000;
export const PLAYER_SRC = '/bot/v/5b9e5a7f8311/broadcast-motion/player.js';
// 화면 칸 위치·크기: 설명서 1번 CSS 그대로(클릭을 막지 않는다)
export const NOTICE_STYLE = Object.freeze({position: 'fixed', right: '28px', bottom: '42px', maxWidth: 'calc(100vw - 56px)', pointerEvents: 'none', overflow: 'visible', zIndex: '9000',
  '--broadcast-font': '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif'});

const goodCount = (n) => Number.isSafeInteger(n) && n >= 1;
const cleanName = (v) => typeof v === 'string' ? v.trim().slice(0, 100) : '';

// 기다리는 줄의 차례(작을수록 먼저, 같으면 온 순서): 후원 > 보상 못 보냄 > 게이지·경매 > 예약 알림 > 편지 (2026-12-19 모션 1.1)
export const NOTICE_PRIORITY = Object.freeze({gift: 0, 'reward-failed': 1, gauge: 2, auction: 2, reminder: 3, letter: 4});
// 새 네 동작: 종류 → 재생기 동작 이름
export const EVENT_MOTION = Object.freeze({'reward-failed': 'mumu/reward-failed', gauge: 'munchkin/gauge-done', auction: 'munchkin/auction-won', reminder: 'munchkin/reminder'});
const rank = (kind) => NOTICE_PRIORITY[kind] ?? 9;

// 한 번에 하나: play(item) → run({finished, updateTotal}). 차례는 NOTICE_PRIORITY. 같은 사람 후원이 지금 재생 중이면 숫자만 올린다.
export function createNoticeQueue({play, max = NOTICE_QUEUE_MAX} = {}) {
  let queue = [], current = null, live = true;
  // 자기보다 늦은 차례의 첫 건 앞에 넣는다(같은 차례끼리는 온 순서)
  function insert(item) {
    const at = queue.findIndex((q) => rank(q.kind) > rank(item.kind));
    if (at < 0) queue.push(item); else queue.splice(at, 0, item);
  }
  function pump() {
    if (current || !live) return;
    while (queue.length) {
      const item = queue.shift();
      let run;
      // 후원·편지는 예전처럼 {motion, name, count}, 새 동작은 있는 값(item·text)만 더한다
      const input = {motion: item.motion, name: item.name, count: item.count};
      if (item.item !== undefined) input.item = item.item;
      if (item.text !== undefined) input.text = item.text;
      try { run = play(input); } catch { continue; }
      if (!run) continue;
      const mine = {item, run, total: item.count};
      current = mine;
      Promise.resolve(run.finished).catch(() => {}).then(() => { if (current === mine) { current = null; pump(); } });
      return;
    }
  }
  function trim() {
    // 넘치면 오래된 것부터 버린다(편지는 뒤에 서 있으므로 후원 중 가장 오래된 것부터)
    while (queue.length > max) queue.shift();
  }
  return {
    // {kind:'gift', motion, who, name, count} → 'played' | 'updated' | 'queued' | 'merged' | 'skipped'
    gift(input) {
      const count = Number(input?.count), who = input?.who == null ? '' : String(input.who);
      if (!goodCount(count) || !input?.motion) return 'skipped';
      const name = cleanName(input.name);
      if (current && current.item.kind === 'gift' && who && current.item.who === who) {
        const total = current.total + count;
        let ok = false;
        try { ok = current.run.updateTotal(total) === true; } catch {}
        if (ok) { current.total = total; return 'updated'; }
      }
      const waiting = who ? queue.find((q) => q.kind === 'gift' && q.who === who) : null;
      if (waiting && Number.isSafeInteger(waiting.count + count)) { waiting.count += count; return 'merged'; }
      const item = {kind: 'gift', motion: input.motion, who, name, count};
      insert(item);
      trim();
      const was = current;
      pump();
      return !was && current?.item === item ? 'played' : 'queued';
    },
    // 새 편지 수(모르면 생략)
    letter({motion = 'mumu/letter', count} = {}) {
      const item = {kind: 'letter', motion, name: '', count: goodCount(count) ? count : undefined};
      queue.push(item); trim();
      const was = current;
      pump();
      return !was && current?.item === item ? 'played' : 'queued';
    },
    // 새 네 동작 {kind:'reward-failed'|'gauge'|'auction'|'reminder', count?, name?, item?, text?} → 'played' | 'queued' | 'skipped'
    //  재생기가 받지 않는 값(사람 수가 음수·빈 예약 글 등)은 pump 에서 건너뛴다. 숫자 올리기(updateTotal)는 없다.
    event(input) {
      const kind = input?.kind, motion = EVENT_MOTION[kind];
      if (!motion) return 'skipped';
      const item = {kind, motion, name: cleanName(input.name), count: input.count, item: typeof input.item === 'string' ? input.item : undefined,
        text: typeof input.text === 'string' ? input.text : undefined};
      insert(item); trim();
      const was = current;
      pump();
      return !was && current?.item === item ? 'played' : 'queued';
    },
    // 방송이 끝나면 대기열을 비우고 멈춘다(stop 은 재생기의 stop). 다시 방송하면 받는다.
    setLive(on, stop = () => {}) {
      const next = Boolean(on);
      if (next === live) return;
      live = next;
      if (!live) { queue = []; const was = current; current = null; if (was) { try { stop(); } catch {} } }
      else pump();
    },
    clear(stop = () => {}) { queue = []; const was = current; current = null; if (was) { try { stop(); } catch {} } },
    get size() { return queue.length; },
    get playing() { return current ? {...current.item, total: current.total} : null; },
    get live() { return live; }
  };
}

// 새로 온 후원만 고른다: 같은 줄(key)은 한 번만, 맨 처음 받은 묶음(켤 때 이미 있던 것)과 first 표시 묶음(다른 방송·엔진 다시 켬)은 건너뛰고,
//  켜기 전(since)·오래된 줄(freshMs 넘음)은 뺀다. 나중에 붙은 소스(채팅 칸이 닫혀 따로 받기)의 첫 묶음은 본 줄만 거르고 새 줄은 띄운다.
//  row: {key, who, name, count, at(ms 또는 초)} → take(rows, {first}) 가 새로 띄울 것만 돌려준다.
export function createGiftGate({now = () => Date.now(), freshMs = NOTICE_FRESH_MS, since = now(), keep = 2000} = {}) {
  const seen = new Set();
  let started = false;
  const remember = (key) => { seen.add(key); if (seen.size > keep) seen.delete(seen.values().next().value); };
  return {
    take(rows, {first = false} = {}) {
      const list = Array.isArray(rows) ? rows : [];
      const skip = first || !started;
      started = true;
      const out = [], t = now();
      for (const r of list) {
        const key = r?.key == null ? '' : String(r.key);
        if (!key || seen.has(key)) continue;
        remember(key);
        if (skip) continue;
        const at = Number(r.at), ms = Number.isFinite(at) ? (at < 1e12 ? at * 1000 : at) : NaN;
        if (!Number.isFinite(ms) || t - ms > freshMs || ms < since - 5000) continue;
        if (!goodCount(Number(r.count))) continue;
        out.push(r);
      }
      return out;
    }
  };
}

// 봇 채팅 줄(bot-chat-ui.js chatRow — kind 'gift') → 문에 넣을 모양
export function botGiftRow(r) {
  if (r?.kind !== 'gift') return null;
  return {key: r.key, who: r.tag || r.nickname || '', name: r.nickname || '', count: r.amount, at: r.at};
}
// 무무 채팅 소식(src/chat.mjs activities — kind 'spoon') → 문에 넣을 모양
export function mumuGiftRow(a, epoch = '') {
  if (a?.kind !== 'spoon' || !Number.isSafeInteger(a?.seq)) return null;
  return {key: `${epoch}:${a.seq}`, who: a.userId == null ? (a.nickname || '') : String(a.userId), name: typeof a.nickname === 'string' ? a.nickname : '', count: a.count, at: a.receivedAt};
}

// 바뀜 감지(2026-12-19 모션 1.1 — 게이지 달성·경매 낙찰·보상 못 보냄): 같은 key 는 한 번만, 맨 처음 읽은 것(켤 때 이미 있던 것)은 띄우지 않는다.
//  take(list of {key, …}) → 새로 띄울 것만.
export function createOnceGate({keep = 500} = {}) {
  const seen = new Set();
  let started = false;
  return {
    take(list) {
      const rows = Array.isArray(list) ? list.filter((r) => r && r.key != null && r.key !== '') : [];
      const skip = !started;
      started = true;
      const out = [];
      for (const r of rows) {
        const key = String(r.key);
        if (seen.has(key)) continue;
        seen.add(key); if (seen.size > keep) seen.delete(seen.values().next().value);
        if (!skip) out.push(r);
      }
      return out;
    },
    // 방송이 새로 시작될 때: 방송 밖에서 생긴 일(지난 게이지·낙찰·실패)은 기준으로만 삼고 띄우지 않는다.
    rebase() { started = false; }
  };
}
// 봇 상황판(GET /api/bot/board) → 하트 게이지 달성(features.gauge — gauge.mjs boardSnapshot 의 status 'done', 보상 받을 사람 = contributors 수)
export function gaugeDoneEvents(board) {
  const g = board?.features?.gauge;
  if (g?.active !== true || g.status !== 'done' || g.id == null) return [];
  const count = Number.isSafeInteger(g.contributors) && g.contributors >= 0 ? g.contributors : 0;
  return [{key: `gauge:${g.id}`, kind: 'gauge', count}];
}
// 봇 상황판 → 경매 낙찰(features.auction.won — auction.mjs boardSnapshot. 유찰·취소·직접 전달 목록에 못 넣은 낙찰은 엔진이 won 을 주지 않는다)
export function auctionWonEvents(board) {
  const w = board?.features?.auction?.won;
  if (!w || w.id == null || typeof w.item !== 'string' || !w.item) return [];
  return [{key: `auction:${w.id}`, kind: 'auction', name: typeof w.nickname === 'string' ? w.nickname : '', item: w.item}];
}
// 무무 봇 연결(GET /api/link 의 outbox.failed — 지급 못 한 보상 줄) → 문에 넣을 모양(영수증마다 한 줄)
export function failedRewardRows(link) {
  const list = Array.isArray(link?.outbox?.failed) ? link.outbox.failed : [];
  return list.filter((r) => r && typeof r.receipt === 'string' && r.receipt).map((r) => {
    const b = r.body && typeof r.body === 'object' ? r.body : {};
    return {key: r.receipt, who: String(b.tag || b.nickname || r.receipt)};
  });
}
// 새로 못 보낸 줄 → 사람 수(같은 사람 여러 건은 한 명)
export const peopleOf = (rows) => new Set((Array.isArray(rows) ? rows : []).map((r) => r.who)).size;

// 아래 여백: 기본 42px. 화면 맨 아래에 붙은 footer 가 있으면 그 위 12px 로 올린다.
const HELP_DOCK = '#bot-help-dock > button, #muChatbot';
export function noticeBottom(doc, win, base = 42) {
  const h = Number(win?.innerHeight) || 0;
  let need = base;
  for (const el of doc?.querySelectorAll?.("footer") || []) {
    const r = el.getBoundingClientRect?.();
    if (!r || !r.height || r.bottom < h - 4) continue;
    need = Math.max(need, Math.round(h - r.top + 12));
  }
  // 오른쪽 아래 챗봇 단추(봇 #bot-help-dock · 무무 #muChatbot)를 덮지 않게 그 위에 앉힌다(2026-12-21)
  const dock = doc?.querySelector?.(HELP_DOCK)?.getBoundingClientRect?.();
  if (dock?.height && dock.bottom > h - 160) need = Math.max(need, Math.round(h - dock.top + 2));
  return need;
}
// 재생기를 불러 화면에 붙인다. 실패하면 null(앱은 그대로 돈다).
export async function mountBroadcastNotice({doc = globalThis.document, win = globalThis.window, theme = 'light', src = PLAYER_SRC} = {}) {
  try {
    if (!doc?.body || !win) return null;
    if (!win.BroadcastMotion) {
      await new Promise((ok, fail) => {
        const s = doc.createElement('script');
        s.src = src; s.async = false;
        s.onload = ok; s.onerror = () => fail(Error('player.js'));
        doc.head.append(s);
      });
    }
    if (!win.BroadcastMotion?.mount) return null;
    let host = doc.getElementById('broadcast-notice');
    if (!host) { host = doc.createElement('div'); host.id = 'broadcast-notice'; doc.body.append(host); }
    for (const [k, v] of Object.entries(NOTICE_STYLE)) { if (k.startsWith('--')) host.style.setProperty(k, v); else host.style[k] = v; }
    host.setAttribute('aria-live', 'polite');
    const player = await win.BroadcastMotion.mount(host, {theme, reducedMotion: 'auto'});
    // 재생 직전에 화면 아래 막대(무무 방송 화면의 마이크·방송 종료 줄 등)가 오른쪽 아래를 덮으면 그 위로 올린다.
    const lift = () => { try { host.style.bottom = noticeBottom(doc, win) + "px"; } catch {} };
    const queue = createNoticeQueue({play: (item) => { lift(); return player.play(item); }});
    let shownTheme = theme;
    return {
      queue,
      gift: (g) => queue.gift(g),
      letter: (l) => queue.letter(l),
      event: (e) => queue.event(e),
      setLive: (on) => queue.setLive(on, () => player.stop()),
      setTheme(t) { const next = t === 'dark' ? 'dark' : 'light'; if (next === shownTheme) return; shownTheme = next; try { player.setTheme(next); } catch {} },
      destroy() { queue.clear(); try { player.destroy(); } catch {} host.remove(); }
    };
  } catch { return null; }
}
