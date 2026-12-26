// 상태 답이 늦거나 한 번 끊겨도 화면이 그대로 있게(2026-12-23).
//  봇 화면 틀(bbang/shell.js)은 방송 중에 상태를 한 번이라도 못 받으면 ‘방송’ 화면으로 돌아가며 열린 창을 모두 닫아요. PC에서는 드물지만 휴대폰은 인터넷이 자주 흔들려요.
//  그래서 상태 두 길(GET /api/status · /api/live-bot)만, 못 받거나 늦으면 마지막으로 받은 답을 잠깐(2분) 대신 줘요.
//  화면이 안 보일 때(다른 앱 · 꺼진 화면)는 1초마다 묻지 않고 15초에 한 번만 물어요(배터리 · 데이터). 그 사이에는 마지막 답을 주고, 다시 보이면 바로 새로 물어요.
//  다른 앱 위에 작은 창(float.js)이 떠 있으면 DJ가 보고 있는 것이라 보일 때와 똑같이 물어요.
//  끊겼다는 것은 우리 띠(frame.js lost)가 따로 알려요. 로그인 풀림(401) 같은 4xx 와 다른 길, 쓰기(POST)는 그대로 지나가요.
export const STEADY_PATHS = new Set(['/api/status', '/api/live-bot']);
export const HOLD_MS = 120000, LATE_MS = 7000, GIVE_UP_MS = 30000, HIDDEN_MS = 15000, NEAR_MS = 1200;   // 봇 틀은 10초까지만 기다려서 그 전에 답해요

export const away = (doc = globalThis.document) => Boolean(doc?.hidden && !doc.pictureInPictureElement);

export function steady(real, {base = 'http://local/', hold = HOLD_MS, late = LATE_MS, now = Date.now, hidden = away} = {}) {
  const last = new Map(), going = new Map();
  const make = (a) => new Response(a.status === 304 ? null : a.text, {status: a.status, headers: a.headers});
  let wrote = -1;   // 마지막으로 무엇을 저장한 때. 그 앞에 물은 답은 방금 받았어도 같이 쓰지 않아요
  const saving = (p) => { wrote = now(); const end = () => { wrote = now(); }; p.then(end, end); return p; };
  function ask(path, src, init) {
    const began = now();
    const job = (async () => {
      const res = await real(src, {...init, signal: AbortSignal.timeout(GIVE_UP_MS)});   // 늦게 온 답도 마지막 답으로 남겨요
      const a = {status: res.status, headers: res.headers, text: res.status === 304 ? '' : await res.text()};
      if (res.ok) last.set(path, {text: a.text, at: now(), began});
      else if (res.status === 304 && last.has(path)) Object.assign(last.get(path), {at: now(), began});
      return a;
    })();
    job.catch(() => {}).finally(() => going.delete(path));
    going.set(path, job);
    return job;
  }
  return async function (src, init) {
    let path = '';
    try { path = new URL(typeof src === 'string' ? src : src?.url || String(src), base).pathname; } catch { /* 그대로 */ }
    if (String(init?.method || src?.method || 'GET').toUpperCase() !== 'GET') return saving(real(src, init));
    if (!STEADY_PATHS.has(path) || String(init?.method || src?.method || 'GET').toUpperCase() !== 'GET') return real(src, init);
    const old = () => { const x = last.get(path); return x && now() - x.at < hold ? new Response(x.text, {status: 200, headers: {'content-type': 'application/json; charset=utf-8'}}) : null; };
    if (init?.near && last.has(path) && last.get(path).began > wrote && now() - last.get(path).at < NEAR_MS) return old();   // 화면 틀이 막 받은 답을 같이 써요(12/24 — 1초에 한 번 더 묻던 것)
    if (hidden() && last.has(path) && now() - last.get(path).at < HIDDEN_MS) return old();
    const shared = going.get(path), job = shared || ask(path, src, init);
    let timer;
    const slow = new Promise((resolve, reject) => {
      timer = setTimeout(() => { if (old()) resolve(null); }, late);
      init?.signal?.addEventListener('abort', () => (old() ? resolve(null) : reject(init.signal.reason)), {once: true});
    });
    try {
      const a = await Promise.race([job, slow]);
      if (a && a.status < 500 && !(shared && a.status === 304)) return make(a);
      return old() || (a ? make(a) : make(await job));
    } catch (e) {
      const x = old();
      if (x) return x;
      throw e;
    } finally { clearTimeout(timer); }
  };
}

if (globalThis.window?.MUNCHKIN_WEB && globalThis.document?.head) window.fetch = steady(window.fetch.bind(window), {base: window.location.href});
