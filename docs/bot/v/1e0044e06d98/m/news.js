// 먼치킨 모바일 신기능 팝업(2026-12-23). 그리기와 차례, 내용은 봇과 같은 부품(munchkin/news)이고, 언제 띄울지만 모바일 것이에요.
//  frame.js 가 `import './news.js';` 한 줄로 켜요. 봤다는 표시는 이 휴대폰에 남겨요(서버 일꾼의 화면 설정 파일은 다시 켜면 사라져요).
import {newsOnce} from '../munchkin/news/launch.js';
import {prepareNews} from '../munchkin/news/popup.js';
import {SEEN_KEY as BOT_KEY} from '../munchkin/news/bot.js';
import {BOT_NEWS} from '../munchkin/news/list.js';

export const SEEN_KEY = 'mk_bot_news_seen', CALM_MS = 3000;
// 내용은 봇과 같아요. 모바일은 쓰는 것부터 PRO 라서 PLUS 이름표와 PLUS 안내만 빼요
export const MOBILE_NEWS = {...BOT_NEWS, id: 'mobile-20261228', items: BOT_NEWS.items.map(({badge, who, ...x}) => x)};

/** 봇 PC 목록 팝업은 휴대폰에서 이미 본 것으로 답해요(PC 화면 이야기라 휴대폰에는 맞지 않아요). 다른 설정 값은 그대로 둬요 */
export function skipBotNews(win) {
  const real = win.fetch.bind(win);
  win.fetch = async (src, init) => {
    const res = await real(src, init), way = String(init?.method || src?.method || 'GET').toUpperCase();
    let path = ''; try { path = new URL(typeof src === 'string' ? src : src?.url || String(src), win.location.href).pathname; } catch { /* 그대로 */ }
    if (way !== 'GET' || path !== '/api/ui-preferences' || !res.ok) return res;
    const body = await res.clone().json().catch(() => null);
    if (!body || typeof body !== 'object') return res;
    return new Response(JSON.stringify({...body, values: {...body.values, [BOT_KEY]: BOT_NEWS.id}}), {status: res.status, headers: {'content-type': 'application/json'}});
  };
}

export const FIRST_DAY_MS = 24 * 3600000;
/** 처음 온 DJ 가 안내를 마친 지 하루가 안 됐나: 소식과 공지가 저절로 홈을 가리지 않아요. 쓰던 기록을 옮겨 온 DJ는 아니에요 */
export function firstDay(me, now = Date.now()) {
  const g = me?.guide, past = now - Number(g?.at);
  return g?.state === 'done' && !g.from && !me.records?.importedAt && Number(g.at) > 0 && past < FIRST_DAY_MS;
}

/** 지금은 띄우지 않을 때인가: 방송 중 · 안내 중 · 처음 온 날 · 글 쓰는 중이거나 다른 창 */
export function quietView(win, typedAt = 0, now = Date.now()) {
  const doc = win.document, root = doc.documentElement, me = win.MUNCHKIN_WEB?.cached?.();
  const at = doc.activeElement, writing = Boolean(at?.matches?.('input,textarea,select,[contenteditable="true"]'));
  return {
    live: !me || me.live?.on === true || Boolean(doc.querySelector('#mView .live0')),
    guiding: Boolean(doc.querySelector('.mgGuide')),
    busy: firstDay(me, now) || doc.hidden || writing || now - typedAt < CALM_MS || !root.classList.contains('mkM') || root.classList.contains('mSheetOn') || root.classList.contains('mBoardOn') || Boolean(doc.querySelector('dialog[open]'))
  };
}

export function startNews({win = globalThis.window, news = MOBILE_NEWS, ...rest} = {}) {
  const doc = win.document;
  let typed = 0, memory = '';
  doc.addEventListener('input', () => { typed = Date.now(); }, true);
  const look = () => quietView(win, typed);
  const tick = newsOnce({news, prepare: prepareNews, live: () => look().live, guiding: () => look().guiding, busy: () => look().busy,
    seen: (id) => { try { return (win.localStorage.getItem(SEEN_KEY) || memory) === id; } catch { return memory === id; } },
    mark: (id) => { memory = id; win.localStorage.setItem(SEEN_KEY, id); }, ...rest});
  const timer = win.setInterval(() => { if (tick() !== 'wait') win.clearInterval(timer); }, 1000);
  return tick;
}

if (globalThis.window?.MUNCHKIN_WEB?.gate && globalThis.document?.head) {
  // 주요공지를 저절로 여는 쪽(bbang/ui/after-update.js)도 처음 온 날에는 쉬어요
  window.MUNCHKIN_FIRST_DAY = () => firstDay(window.MUNCHKIN_WEB.cached?.());
  skipBotNews(window); startNews();
}
