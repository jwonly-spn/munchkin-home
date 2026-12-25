// 먼치킨 모바일 신기능 팝업(2026-12-23). 그리기와 차례는 봇과 같은 부품(munchkin/news)이고, 목록 · 그림 · 언제 띄울지만 모바일 것이에요.
//  frame.js 가 `import './news.js';` 한 줄로 켜요. 봤다는 표시는 이 휴대폰에 남겨요(서버 일꾼의 화면 설정 파일은 다시 켜면 사라져요).
import {newsOnce} from '../munchkin/news/launch.js';
import {prepareNews} from '../munchkin/news/popup.js';
import {SEEN_KEY as BOT_KEY} from '../munchkin/news/bot.js';
import {BOT_NEWS} from '../munchkin/news/list.js';
import {sync, board, play, find} from './news-art.js';
import {carryOn} from '../web/sync-on.js';

export const SEEN_KEY = 'mk_bot_news_seen', CALM_MS = 3000;
// 문장이 끝나면 줄을 바꿔요(\n). 공용 부품은 한 줄로 그려서 이 모양만 더해요
const LINES = '\n.list p{white-space:pre-line}';
/** ‘[단추]를’의 조사가 혼자 다음 줄로 떨어지지 않게 닫는 괄호와 이어 붙여요(보이지 않는 붙임 글자) */
export const glue = (t) => String(t || '').replace(/([\])’”])(?=[가-힣])/g, '$1\u2060');
export const prepareLines = async (doc) => (await prepareNews(doc)) + LINES;
// on: 휴대폰으로 실제로 되는 것만 true. 기록 잇기는 서버가 켠 DJ에게만(web/sync-on.js carryOn)
export const mobileNews = (me) => ({
  id: 'mobile-20261223',
  items: [
    {on: carryOn(me), art: sync, title: '기록이 저절로 이어져요', text: 'PC에서 쓰던 포인트와 청취자 기록을 휴대폰에서 그대로 이어 써요.'},
    {on: true, art: board, title: '방송 상황판', text: '청취자와 좋아요, 받은 스푼을 큰 글씨로 봐요.\n방송 중 홈에서 [상황판 크게 보기]를 눌러요.'},
    {on: true, art: play, title: '놀이 작은 창', text: '놀이를 시작하면 문제와 남은 시간이 화면 아래에 떠요.\n다른 메뉴로 가도 그대로 보여요.'},
    {on: true, art: find, title: '말로 찾는 명령어', text: '‘포인트 주기’처럼 하고 싶은 일을 쓰면 맞는 명령어가 나와요.\n누르면 복사돼요.'}
  ].map((x) => ({...x, text: glue(x.text)}))
});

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

/** 지금은 띄우지 않을 때인가: 방송 중 · 안내 중 · 글 쓰는 중이거나 다른 창 */
export function quietView(win, typedAt = 0, now = Date.now()) {
  const doc = win.document, root = doc.documentElement, me = win.MUNCHKIN_WEB?.cached?.();
  const at = doc.activeElement, writing = Boolean(at?.matches?.('input,textarea,select,[contenteditable="true"]'));
  return {
    live: !me || me.live?.on === true || Boolean(doc.querySelector('#mView .live0')),
    guiding: Boolean(doc.querySelector('.mgGuide')),
    busy: doc.hidden || writing || now - typedAt < CALM_MS || !root.classList.contains('mkM') || root.classList.contains('mSheetOn') || root.classList.contains('mBoardOn') || Boolean(doc.querySelector('dialog[open]'))
  };
}

export function startNews({win = globalThis.window, news = null, ...rest} = {}) {
  const doc = win.document;
  let typed = 0, memory = '';
  doc.addEventListener('input', () => { typed = Date.now(); }, true);
  const look = () => quietView(win, typed);
  const make = () => newsOnce({news: news || mobileNews(win.MUNCHKIN_WEB?.cached?.()), prepare: prepareLines, live: () => look().live, guiding: () => look().guiding, busy: () => look().busy,
    seen: (id) => { try { return (win.localStorage.getItem(SEEN_KEY) || memory) === id; } catch { return memory === id; } },
    mark: (id) => { memory = id; win.localStorage.setItem(SEEN_KEY, id); }, ...rest});
  // 넣을 목록은 서버 답(기록 잇기를 켰는지)을 받은 뒤에 정해요
  let once = null;
  const tick = () => {
    if (!once && !news && !win.MUNCHKIN_WEB?.cached?.()) return 'wait';
    return (once ??= make())();
  };
  const timer = win.setInterval(() => { if (tick() !== 'wait') win.clearInterval(timer); }, 1000);
  return tick;
}

if (globalThis.window?.MUNCHKIN_WEB?.gate && globalThis.document?.head) { skipBotNews(window); startNews(); }
