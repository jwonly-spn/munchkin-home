// 먼치킨 웹(휴대폰) 얇은 층(2026-12-07, 웹 봇 계획 5 Task 2 · 서버 약속 = 기획\웹봇-20261207\웹먼저\API.md v0.4) — 화면에서 다른 스크립트보다 먼저 도는 보통 스크립트.
//  PC 관리 화면은 엔진에 fetch('/api/<길>') 로 묻는다. 휴대폰 웹에서는 화면이 먼치킨.com/bot/ 에 있고 봇은 VM 에 있어서,
//  "/api/<길>" 을 VM 의 같은 길(<VM>/api/<길>)로 보내고 먼치킨.com 로그인 표(localStorage mk_session — 추억앨범과 같은 표)를 x-bj-session 머리말로 붙인다.
//  - 한 회원 = 휴대폰 봇 하나라 주소에 DJ 번호가 없다. 회원·봇 상태는 GET /web/me(10초 기억 — API.md 4절).
//  - 로그인 표가 없거나 VM 이 401 이면 처음 흐름(/bot/#login)으로. 표를 지우는 것은 처음 흐름이 bakje 에 물어본 뒤에만(여기서는 안 지운다).
//    휴대폰 봇이 아직 없으면(404 no-bot) /bot/#spoon.
//  - VM 에 보내는 부름은 1초에 8번까지(넘으면 줄 세움 — 세션마다 1초 10번) · 같은 때 같은 GET 은 한 번만 보내고 답을 나눠 준다.
//  - 봇을 띄우는 중(503 starting)이면 retryMs(최대 5초) 뒤 다시(2분 반까지) · 너무 자주(429 — 로그인 직후 한꺼번에 부를 때)면 retryMs(없으면 1초) 뒤 다시(3번까지).
//  - 오류 답은 VM 이 이미 화면이 읽는 모양({ok:false, error:<한국어>, code})으로 준다 — 그대로 넘긴다.
//  - 휴대폰은 PC "본 창"이 아니다: 큰 창 차례(startup-owner)·박제판 일꾼(firstboard/job)·소리 창(effect-monitor)은 VM 에 묻지 않고 여기서 답한다.
//    VM 이 막는 길(API.md v0.5a 3절 23개 — 봇 켜기·끄기·방 다시 연결·송출 길 등)도 묻지 않고 같은 404 pc-only 답을 만든다.
//  - PC 먼치킨이 기록을 맡아 읽기 전용일 때(/web/me readOnly — API.md v0.9 PC 먼치킨과 기록 잇기)는 저장(POST /api/bot/…)을 보내지 않고 409 답을 만든다.
//    그 밖 /api/… POST 는 서버가 가린다(스푼 연결 spoon-link · account pass 는 되고 나머지는 409 pc-owner — 같은 글).
//  - 방송이 끝난 뒤 30분(/web/me 의 after)은 홈·감사 목록·방송 요약을 GET /web/after 의 parts 답으로(API.md v0.4e — 봇이 멈춘 뒤 "설정만 하는 봇"은 마지막 방송을 모른다).
//  - 네트워크 오류는 그대로 던진다(화면의 "잠깐 응답하지 않아요" 갈래 — 처음 흐름으로 보내지 않는다). 나머지 주소(화면 파일 등)는 그대로.
// 옛 휴대폰(iOS 16 · 크롬 103보다 앞)에 없는 것만 채워요(2026-12-23). 이 파일이 모든 화면에서 맨 먼저 돌아서 여기 한 곳이에요. 있으면 아무것도 안 해요.
(function (root) {
  'use strict';
  var Signal = root.AbortSignal;
  if (Signal && root.AbortController && typeof Signal.timeout !== 'function') Signal.timeout = function (ms) {
    var c = new root.AbortController(), e;
    try { e = new root.DOMException('The operation timed out.', 'TimeoutError'); } catch (x) { e = Error('The operation timed out.'); e.name = 'TimeoutError'; }
    root.setTimeout(function () { c.abort(e); }, ms);
    return c.signal;
  };
  // 우리 화면은 설정 값(글 · 숫자 · 목록)만 복사해요
  if (typeof root.structuredClone !== 'function') root.structuredClone = function copy(v) {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(copy);
    if (v instanceof Date) return new Date(v.getTime());
    var o = {}; Object.keys(v).forEach(function (k) { o[k] = copy(v[k]); }); return o;
  };
  function add(on, name, fn) { if (on && typeof on[name] !== 'function') Object.defineProperty(on, name, {value: fn, writable: true, configurable: true}); }
  add(root.Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  add(root.Array && root.Array.prototype, 'findLast', function (fn, self) { for (var i = this.length - 1; i >= 0; i--) if (fn.call(self, this[i], i, this)) return this[i]; });
  add(root.Array && root.Array.prototype, 'findLastIndex', function (fn, self) { for (var i = this.length - 1; i >= 0; i--) if (fn.call(self, this[i], i, this)) return i; return -1; });
})(typeof window !== 'undefined' ? window : globalThis);
(function (root) {
  'use strict';
  var API = 'https://api.xn--s22bu18a0ub.com';
  var BASE = '/bot/';
  // 처음 흐름 뒤에 여는 관리 화면(만들기 도구 --screen — 처음 값 manager.html · 새 화면 bbang/index.html). 자리표가 안 바뀐 채면 옛 화면.
  var SCREEN_RAW = 'bbang/index.html';
  var SCREEN = /^(manager\.html|bbang\/index\.html)$/.test(SCREEN_RAW) ? SCREEN_RAW : 'manager.html';
  // 새 화면(bbang)이 1초마다 묻는 길(poll-json.js — X-Mumu-Poll · If-None-Match). 같은 길을 POLL_REUSE_MS 안에 또 물으면 방금 받은 답을 다시 쓴다
  //  (VM 은 세션마다 1초 10번 — 새 화면은 여러 칸이 저마다 1초마다 물어 그대로 보내면 줄이 끝없이 길어진다).
  var POLL_REUSE_MS = 900;
  // VM 의 회원 길 — 만들기 도구가 /bot/ 아래로 바꾸지 않게 '/' 와 따로 적는다(이 묶음에도 web/ 폴더가 있다)
  var ME_PATH = '/' + 'web/me';
  // 방송 끝 30분 묶음(API.md v0.4e 1절 GET /web/after) — 봇이 멈춘 바로 뒤 VM 이 물어 둔 답. 그 동안 이 세 길은 그 답으로(못 물은 길 null 이면 VM 으로).
  var AFTER_PATH = '/' + 'web/after';
  var AFTER_KEYS = ['/api/bot/dashboard', '/api/bot/f/thanks/list', '/api/bot/reports'];
  var AFTER_RETRY_MS = 10000;
  var TOKEN_RE = /^[-_A-Za-z0-9]{43}$/;
  var ME_MS = 10000, ME_FORCE_MS = 3000;
  // 띄우는 중(503 starting)은 2분 반까지 기다린다(12/11 아이폰 "휴대폰 봇을 띄우는 중이에요"에서 멈춤 — 4번은 20초 남짓이라 짧았다 · 서버가 한 번에 8초까지 붙잡기도 해 횟수 대신 시간으로)
  var START_BUDGET_MS = 150000, START_TRIES = 60, START_WAIT_MAX = 5000, SLOW_WAIT = 1000, SLOW_TRIES = 3;
  // 세션마다 1초 10번(API.md 0절 429) — PC 관리 화면은 처음 열 때 한꺼번에 17번쯤 부른다 → 이 탭은 1초에 8번까지만 보내고 나머지는 다음 1초로 줄 세운다
  var PACE_LIMIT = 8, PACE_MS = 1000, PACE_KEY = 'mk_bot_pace', AGED_MS = 2000, HELD_MAX = 8, HELD_BYTES = 1000000;
  // 처음 켤 때 첫 화면에 안 쓰이는 두 가지: 첫 화면이 그려진 뒤에 보낸다(1초 8번 가운데 두 자리를 먼저 차지해 첫 화면이 1초 넘게 밀렸다, 12/24). 화면이 안 알려도 3초 뒤에는 보낸다
  var AFTER_OPEN = ['/api/bot/sync', '/api/bot/open-links/tags'], OPEN_MS = 3000;
  // 한 부름이 기다리는 끝(읽기 20초 · 저장·올리기 60초). 넘으면 끊고 "서버가 잠깐 쉬는 중" 글로(12/11 아이폰 "연결 확인 중"에서 멈춤)
  var REQ_MS = 20000, REQ_SLOW_MS = 60000;
  var READ_ONLY_TEXT = 'PC의 MUMU Studio나 먼치킨 BOT이 켜져 있어서 휴대폰에서는 볼 수만 있어요. 설정은 PC 에서 바꿔 주세요.';   // 서버 409 pc-owner · /web/me stateText 와 같은 뜻(API.md v0.9). 무무만 쓰는 DJ 도 보므로 두 이름을 적는다(2027-01-02)
  var LOGIN_TEXT = '먼치킨 로그인이 끝났어요. 다시 로그인해 주세요.';
  var NET_TEXT = '먼치킨 서버가 잠깐 쉬는 중이거나 인터넷이 끊겼어요. 잠시 뒤 다시 해 주세요.';
  // 화면 안에서 답하는 길(방법 + 물음표 앞 경로)
  var LOCAL = {
    'GET /api/live-sounds': {generation: null, events: []},   // 휴대폰 봇 엔진은 늘 이 답이에요(bot-face.mjs). 화면은 방송 중 0.22초마다 물어서 여기서 답해요(12/23)
    'GET /api/startup-owner': {owner: 'studio', ran: true},
    'POST /api/startup-owner': {ok: true},
    'GET /api/bot/f/firstboard/job': {ok: true, job: null},
    'GET /api/effect-monitor': {connected: true, active: 0, queued: 0, recent: [], web: true}
  };
  // VM 이 막는 길(404 pc-only) — API.md v0.5a 3절 목록 그대로(서버 server/webbot/api.mjs PC_ONLY). 알고 있으니 묻지 않고 같은 답을 만든다
  //  (휴대폰 첫 화면이 한꺼번에 부르는 수를 줄이고 · 브라우저 콘솔의 404 를 없앤다). 'P/*' = P 와 그 아래 · 'P*' = P 로 시작 · 그 밖 = 그 길 하나.
  var PC_ONLY = ['/api/bot/studio/*', '/api/bot/studio-together', '/api/bot/link', '/api/link/*', '/api/bot/import*', '/api/bot/migrate*',
    '/api/bot/backups/*', '/api/bot/diagnostics', '/api/bot/modules/sync', '/api/bot/access-admin*', '/api/bot/tts/*', '/api/bot/f/songs/player',
    '/api/bot/f/firstboard/job', '/api/effect-monitor/*', '/api/open-room/take-over', '/api/open-room/reconnect', '/api/bot/start', '/api/bot/stop',
    '/api/start', '/api/independent/*', '/api/studio-connector/*', '/api/stop', '/api/startup-owner'];
  var PC_ONLY_TEXT = 'PC의 MUMU Studio나 먼치킨 BOT에서 할 수 있어요.';
  // 매니저 함께 보기: 새 봇 화면의 매니저 창(munchkin/invite.js)은 PC 길을 불러요. 휴대폰에서는 같은 답을 주는 서버 길(web/managers — manager-invite.js 와 같은 곳)로 보내요.
  //  서버 스위치가 꺼져 있으면(길 없음 404) 오류 대신 '준비 중' 한 줄이 나오게 soon 으로 답해요.
  var INVITE_PATH = '/api/bot/manager-together', MANAGERS_PATH = '/' + 'web/managers';
  function pcOnly(p) {
    for (var i = 0; i < PC_ONLY.length; i++) {
      var r = PC_ONLY[i];
      if (r.slice(-2) === '/*') { var b = r.slice(0, -2); if (p === b || p.indexOf(b + '/') === 0) return true; }
      else if (r.slice(-1) === '*') { if (p.indexOf(r.slice(0, -1)) === 0) return true; }
      else if (p === r) return true;
    }
    return false;
  }

  // "/api/…" (같은 출처의 루트 경로)면 그 경로(물음 포함), 아니면 null.
  function apiPath(url, origin) {
    var s = String(url == null ? '' : url);
    if (origin && s.indexOf(origin + '/api/') === 0) s = s.slice(origin.length);
    return s.indexOf('/api/') === 0 ? s : null;
  }
  function session(store) {
    try { var t = store && store.getItem('mk_session'); return TOKEN_RE.test(t || '') ? t : ''; } catch (e) { return ''; }
  }
  function methodOf(input, init) {
    return String((init && init.method) || (input && typeof input === 'object' && input.method) || 'GET').toUpperCase();
  }
  function jsonResponse(status, body) {
    return new Response(JSON.stringify(body), {status: status, headers: {'Content-Type': 'application/json'}});
  }
  // 머리말을 합친다(원래 머리말 + x-bj-session). 쿠키는 보내지 않는다.
  //  face = 새 화면(bbang)에서 부른 것 — 엔진은 무무 화면이 부른 것을 Referer 의 /bbang/ 로 알아보는데(bot-face.mjs fromFace) 다른 출처로는 경로가 안 간다.
  //  그래서 x-mk-screen: bbang 을 붙이고 VM(api.mjs)이 엔진에 Referer 로 옮긴다.
  function decorate(init, token, face) {
    var next = {};
    for (var k in (init || {})) next[k] = init[k];
    var h = new Headers((init && init.headers) || {});
    if (token) h.set('x-bj-session', token);
    if (face) h.set('x-mk-screen', 'bbang');
    next.headers = h; next.mode = 'cors'; next.credentials = 'omit'; next.cache = 'no-store';
    return next;
  }
  // 답의 JSON(오류 갈래에서만 읽는다 — 원래 답은 그대로 둔다). 못 읽으면 null.
  function peek(res) {
    try { return res.clone().json().catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
  }
  function codeOf(body) { return body && typeof body.code === 'string' ? body.code : ''; }
  function isObj(v) { return Boolean(v) && typeof v === 'object' && !Array.isArray(v); }
  function copy(v) { var o = {}; for (var k in v) o[k] = v[k]; return o; }

  // 방송 끝 30분 묶음 기억. me() → Promise<회원 상태|null>(/web/me — 10초 기억) · get() → Promise<Response>(GET /web/after) · now() → ms
  //  /web/me 의 after 가 있고, 그 끝(until)이 아직이고, 새 방송 중이 아닐 때만. 같은 방송 끝은 한 번만 묻는다(404 gone 이면 다시 안 물음 · 네트워크 오류는 10초 뒤).
  function makeAfter(me, get, now) {
    var key = '', parts = null, gone = false, failAt = -Infinity, inflight = null;
    return function after() {
      return Promise.resolve().then(me).then(function (m) {
        var a = isObj(m) && isObj(m.after) ? m.after : null;
        if (!a || (isObj(m.live) && m.live.on === true)) return null;
        var until = Date.parse(String(a.until || ''));
        if (!(until > now())) return null;
        var k = String(a.endedAt || '') + '|' + String(a.until || '');
        if (k !== key) { key = k; parts = null; gone = false; failAt = -Infinity; }
        if (parts) return parts;
        if (gone || now() - failAt < AFTER_RETRY_MS) return null;
        if (inflight) return inflight;
        inflight = Promise.resolve().then(get).then(function (res) {
          if (!res.ok) { if (res.status === 404) gone = true; else failAt = now(); return null; }
          return res.json().then(function (v) {
            if (k !== key) return null;
            parts = isObj(v) && isObj(v.parts) ? v.parts : {};
            return parts;
          });
        }).catch(function () { failAt = now(); return null; }).finally(function () { inflight = null; });
        return inflight;
      }).catch(function () { return null; });
    };
  }
  // 방송 끝 묶음의 홈 답을 이 물음에 맞춘다. 묶음은 이번 달·찾기 없음으로 물어 둔 것 → 다른 달·찾기면 방송 기록(history)만 VM 에 물어 바꾼다.
  //  query = 물음표 뒤 글 · ask() → Promise<Response>(VM)
  function dashboardFrom(part, query, ask) {
    var q = new URLSearchParams(query || ''), month = q.get('month'), find = q.get('q');
    var h = isObj(part.history) ? part.history : null;
    if (!find && (!month || !h || h.month === month)) return Promise.resolve(jsonResponse(200, part));
    return ask().then(function (res) {
      if (!res.ok) return res;
      return res.clone().json().then(function (v) {
        var out = copy(part);
        out.history = isObj(v) ? v.history : null;
        return jsonResponse(200, out);
      }, function () { return res; });
    });
  }

  // VM 에 보내는 차례. slot() → Promise<끝()>(답이 오면 끝()을 부른다).
  //  VM 은 세션마다 "도착한 때"로 1초 10번을 센다 — 브라우저 연결 줄에 밀려 늦게 도착한 것과 새로 보낸 것이 한 창에 몰리지 않게,
  //  보내는 중인 것 + 1초 안에 답이 온 것이 8개보다 적을 때만 보낸다(답이 온 때는 도착한 때보다 늦으니 VM 창에는 늘 8개 이하).
  //  memo(load·save): 처음 흐름 → 관리 화면처럼 페이지를 넘겨도 이어 센다 — 보내는 중이던 것(0)은 새 페이지를 연 때 끝난 것으로 본다.
  function makePacer(now, wait, memo) {
    var busy = 0, done = [], queue = [], timer = false;
    var seed = null; try { seed = memo ? memo.load() : null; } catch (e) { seed = null; }
    if (Array.isArray(seed)) {
      var t0 = now();
      for (var i = 0; i < seed.length; i++) { var v = seed[i] === 0 ? t0 : Number(seed[i]); if (isFinite(v) && v <= t0 && t0 - v < PACE_MS) done.push(v); }
      done.sort(function (x, y) { return x - y; });
    }
    function fresh(t) { while (done.length && t - done[0] >= PACE_MS) done.shift(); return done.length; }
    function keep() {
      if (!memo) return;
      var list = done.slice(); for (var j = 0; j < busy; j++) list.push(0);
      try { memo.save(list); } catch (e) { /* 그대로 */ }
    }
    function finish() { var over = false; return function () { if (over) return; over = true; busy--; done.push(now()); pump(); }; }
    function pump() {
      var t = now();
      while (queue.length && busy + fresh(t) < PACE_LIMIT) { busy++; take(t).go(finish()); }
      keep();
      if (queue.length && !timer && done.length) {
        timer = true;
        wait(Math.max(done[0] + PACE_MS - t, 1)).then(function () { timer = false; pump(); });
      }
    }
    // 2초 넘게 기다린 것이 있으면 그것부터(뒤 차례가 영영 밀리지 않게). 저장·실행은 늘 맨 앞이다
    function take(t) {
      if (queue[0].rank >= 0) for (var i = 0; i < queue.length; i++) if (t - queue[i].at >= AGED_MS) return queue.splice(i, 1)[0];
      return queue.shift();
    }
    // first = true: 사람이 누른 저장·실행(GET 이 아닌 부름) — 1초마다 묻는 줄보다 앞에 선다(누른 단추가 줄 뒤에서 기다리지 않게)
    //  'front': 지금 보이는 휴대폰 화면이 부른 읽기 · 없음: 보통 읽기 · 'late': 되풀이해서 묻는 것과 나중에 와도 되는 것(12/24 — 메뉴를 누르면 되풀이보다 먼저 나간다)
    return function slot(first) {
      return new Promise(function (resolve) {
        var row = {go: resolve, at: now(), rank: first === true ? -1 : first === 'front' ? 0 : first === 'late' ? 2 : 1}, i = 0;
        if (row.rank >= 0) { i = queue.length; while (i && queue[i - 1].rank > row.rank) i--; }
        queue.splice(i, 0, row); pump();
      });
    };
  }
  // 차례를 받아 보내고, 답이 오거나 실패하면 차례를 돌려준다
  // 답이 오지도 끊기지도 않는 부름(휴대폰 망이 바뀜·서버를 다시 켜는 순간)은 시간 안에 끊는다.
  //  끊지 않으면 줄(PACE_LIMIT 칸)이 매달린 부름으로 꽉 차 다음 부름이 영영 못 나가 화면이 뼈대에서 멈췄다(2026-12-11 사용자 "웹봇 화면 왜 이러냐").
  //  부른 곳이 스스로 끊은 것(signal)은 그대로 AbortError — 시간 넘김만 TypeError(NET_TEXT) · code 'timeout'.
  function timed(fetchFn, target, init, setT, clearT) {
    var method = String((init && init.method) || 'GET').toUpperCase();
    var ms = method === 'GET' || method === 'HEAD' ? REQ_MS : REQ_SLOW_MS;
    if (typeof AbortController !== 'function' || !setT) return fetchFn(target, init);
    var ctl = new AbortController(), outer = init && init.signal, late = false;
    if (outer) { if (outer.aborted) ctl.abort(); else outer.addEventListener('abort', function () { ctl.abort(); }, {once: true}); }
    var next = {}; for (var k in (init || {})) next[k] = init[k];
    next.signal = ctl.signal;
    var timer = setT(function () { late = true; ctl.abort(); }, ms);
    return Promise.resolve().then(function () { return fetchFn(target, next); }).then(function (res) { clearT(timer); return res; }, function (e) {
      clearT(timer);
      if (late) { var n = new TypeError(NET_TEXT); n.status = 0; n.code = 'timeout'; throw n; }
      throw e;
    });
  }
  function paced(slot, go, first) {
    return Promise.resolve(slot ? slot(first) : null).then(function (end) {
      return Promise.resolve().then(go).then(function (res) { if (end) end(); return res; }, function (e) { if (end) end(); throw e; });
    });
  }

  // ── 답을 잃은 저장·실행(2026-12-24) ──
  // 503 starting 에는 두 가지가 섞여 있어요: 아직 안 받은 것, 일꾼이 하고 나서 답하기 전에 끝난 것(api.mjs engineFail).
  //  서버가 앞의 것에는 sent:false 를 붙여요. 그러면 무엇이든 다시 보내요. 표가 없으면(뒤의 것 · 옛 서버) 화면은 못 가려요.
  //  그래서 두 번 해도 한 번인 것만 저절로 다시 보내요. 나머지는 [다음 곡]이 두 곡을 넘기듯 두 번 돼요.
  var READ_POST = /^(directory|entryNotes|personLogs|status|pending|people|find|preview|forecast|verifyBot|export|backup)$/;
  var SAME_POST = /^\/api\/bot\/(settings|modules\/[a-z]+|probability-preview|greetings\/preview|play-preview)$/;   // 값을 통째로 정하거나 읽기만 해요
  // POST 지만 읽거나 미리 보기만 하는 길(12/24 엔진 코드로 하나씩 확인). 돈·지급·지우기·채팅에 내보내는 길은 넣지 않아요
  var LOOK_POST = /^\/api\/(chat-person|live-bot\/preview|bot\/fortune(\/say)?|bot\/f\/(flows\/try|thanks\/suggest|care\/show|tone\/preview|playroom\/rank|firstboard\/pics|guard\/check|mkshop\/get))$/;
  var BOOTING = '서버를 켜는 중이에요';   // api.mjs TEXT.booting — 아직 아무 일도 안 받은 서버예요
  var UNSURE = '됐는지 확인하지 못했어요. 화면에서 확인한 뒤, 안 됐으면 다시 눌러 주세요.';
  function bodyOf(init) { try { var b = init && typeof init.body === 'string' ? JSON.parse(init.body) : null; return isObj(b) ? b : null; } catch (e) { return null; } }
  function actionOf(target) { return (/[?&]action=([^&]*)/.exec(target) || [])[1] || ''; }
  function pathOf(target) { return target.replace(/^https?:\/\/[^/]+/, '').split('?')[0]; }
  function resendable(method, target, init) {
    if (method === 'GET' || method === 'HEAD') return true;
    var path = pathOf(target), body = bodyOf(init) || {}, act = actionOf(target);
    if (path === '/api/live-records') return READ_POST.test(act) || act === 'editPerson';   // editPerson: 번호표(requestId)와 기록 이름(generation)을 엔진이 봐요
    if (path === '/api/chat/send' || path === '/api/bot/dj-give') return typeof body.clientId === 'string';
    if (path === '/api/bot/f/shield/change') return typeof body.requestId === 'string';
    if (path === '/api/live-history') return body.days == null;          // days 는 보관 기간을 줄여 기록을 지울 수 있어요
    if (path === '/api/live-sets') return body.action === 'list';
    if (path === '/api/live-bot') return body.wake === true && body.recheck !== true && body.reply == null;
    if (path === '/api/chat/connect') return body.force !== true;       // 이어져 있으면 아무 일도 안 해요
    return SAME_POST.test(path) || LOOK_POST.test(path);
  }
  function reply(status, body) { return new Response(JSON.stringify(body), {status: status, headers: {'Content-Type': 'application/json'}}); }
  // 답을 잃은 지급을 다시 보냈는데 거절됐을 때(일꾼이 새로 떠서 기록 이름이 바뀜): 이미 들어갔는지 새 목록에서 봐요.
  //  스푼: 목록의 영수증(요청 번호). 들어갔으면 엔진이 성공 때 주는 것과 같은 답(새 목록) + already. 안 들어갔으면 거절 그대로. 목록을 못 읽으면 모른다고 해요.
  //  룰렛권: 목록에 영수증이 없어요. 수로 짐작하면 다른 지급과 섞여서, 새 기록 이름과 줄 번호로 같은 요청 번호를 한 번 더 보내요.
  //   엔진이 요청 번호를 보고 이미 했으면 그대로 성공, 안 했고 수가 그대로면 지금 한 번, 수가 달라졌으면 TICKETS_CHANGED 로 거절해요(bot-face-people.mjs roulette).
  function applied(dir, b) {
    if (!isObj(dir) || !Array.isArray(dir.rows)) return null;
    return (dir.logs || []).some(function (r) { return r && r.receipt === 'studio:' + b.requestId; });
  }
  function givenBody(target, init) {
    var b = pathOf(target) === '/api/live-records' && actionOf(target) === 'editPerson' ? bodyOf(init) : null;
    return b && (b.kind === 'grant' || b.kind === 'roulette') && typeof b.requestId === 'string' ? b : null;
  }
  // 같은 출처 fetch 를 VM 으로. env: api() · origin() · token() · readOnly() · toGate(reason) · wait(ms) → Promise · slot()(없으면 바로)
  function makeFetch(nativeFetch, env) {
    function send(target, init, token, last) {   // last: 확인하려고 한 번 더 보내는 것(여기서 또 확인하지 않아요)
      var tries = 0, slowed = 0, began = Date.now();
      var method = String((init && init.method) || 'GET').toUpperCase(), first = method !== 'GET' || (init && init.rank) || false, again = resendable(method, target, init), lost = false;
      // 거절된 지급이 사실은 들어갔는지. 새 목록을 한 번 물어요
      function settle(res, code) {
        var b = !last && lost && res.status === 409 ? givenBody(target, init) : null;
        if (!b || (b.kind === 'roulette' && (code === 'TICKETS_CHANGED' || code === 'SAVE_UNKNOWN'))) return Promise.resolve(res);
        function withBody(o) { var next = {}; for (var k in init) next[k] = init[k]; next.body = JSON.stringify(o); return next; }
        var ask = withBody(b.recent ? {recent: b.recent} : {});   // 주기를 보낸 화면이 받던 만큼만 물어요
        function unsure() { return reply(409, {ok: false, code: 'SAVE_UNKNOWN', error: UNSURE}); }
        return send(target.replace('action=editPerson', 'action=directory'), ask, token).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (dir) {
          if (b.kind === 'roulette') {
            var p = isObj(dir) && Array.isArray(dir.rows) ? dir.rows.filter(function (r) { return r && r.id === b.id; })[0] : null;
            if (!p) return unsure();
            var now = {}; for (var k in b) now[k] = b[k];
            now.generation = dir.generation; now.liveId = dir.liveId; now.number = p.number;
            return send(target, withBody(now), token, true).then(function (r) { return r.ok ? r : peek(r).then(function (e) { return r.status === 409 && codeOf(e) === 'TICKETS_CHANGED' ? r : unsure(); }); }).catch(unsure);
          }
          var yes = applied(dir, b);
          if (yes) { dir.already = true; return reply(200, dir); }
          return yes === null ? unsure() : res;
        });
      }
      function attempt() {
        // 동기로 던지는 fetch(이상한 주소 등)도 거부된 약속으로 — 화면 쪽 .catch 갈래로 가게
        return paced(env.slot, function () { return timed(nativeFetch, target, decorate(init, token, env.face && env.face()), env.setT, env.clearT); }, first).then(function (res) {
          if (res.ok) { if (env.step) env.step('screen'); return res; }
          if (res.status === 401) { env.toGate('login'); return res; }
          return peek(res).then(function (body) {
            var code = codeOf(body);
            if (body && body.updating === true && env.updating) env.updating();   // 서버를 업데이트하는 중이에요(m/away-line.js 가 띠로 알려요)
            var never = code === 'starting' && (body.sent === false || String(body.error || '').indexOf(BOOTING) === 0);   // 일꾼에 안 넘어갔어요
            if (res.status === 503 && code === 'starting' && !(again || never)) return reply(503, {ok: false, code: 'unsure', error: UNSURE});
            if (res.status === 503 && code === 'starting' && tries < START_TRIES && Date.now() - began < START_BUDGET_MS) {
              tries++; if (!never) lost = true;
              if (env.step) env.step('bot');
              var ms = Math.min(Math.max(Number(body.retryMs) || 1500, 0), START_WAIT_MAX);
              return env.wait(ms).then(attempt);
            }
            if (res.status === 429 && slowed < SLOW_TRIES) {
              slowed++;
              return env.wait(Math.min(Math.max(Number(body.retryMs) || SLOW_WAIT, 0), START_WAIT_MAX)).then(attempt);
            }
            if (res.status === 404 && code === 'no-bot') env.toGate('spoon');
            // 판 정보(build-info)가 오류 답이면 그 몸통을 판 정보로 읽어 PC 통합판으로 그렸다(12/11 아이폰) → 못 받은 것으로(manager.js 는 기억한 봇 판 그대로)
            if (target.split('?')[0].slice(-15) === '/api/build-info') { var bad = new TypeError(NET_TEXT); bad.status = res.status; bad.code = code || 'build-info'; throw bad; }
            return settle(res, code);
          });
        });
      }
      return attempt();
    }
    // 큰 답(봇 설정 117KB …)은 메모리에만 들고 있다가, 서버가 '바뀐 것 없음(304)'이라고 하면 다시 받지 않고 그것을 쓴다(12/24).
    //  늘 서버에 물어본 뒤에만 쓰므로 옛 값이 보이지 않는다. 로그인 표가 바뀌면 버린다. 옛 서버는 꼬리표를 안 줘서 전과 같다.
    var held = {}, heldBy = '';
    function light(target, base, token) {
      if (heldBy !== token) { held = {}; heldBy = token; }
      var h = held[target], next = base;
      if (h) { next = {}; for (var k in base) next[k] = base[k]; next.headers = new Headers(base.headers || {}); next.headers.set('if-none-match', h.tag); }
      return send(target, next, token).then(function (res) {
        var mine = env.token() === token && heldBy === token;
        if (res.status === 304 && h) return new Response(h.text, {status: 200, headers: {'content-type': h.type}});
        var tag = res.ok && mine && /json/.test(res.headers.get('content-type') || '') ? res.headers.get('etag') : null;
        if (!tag) { if (mine && res.ok) delete held[target]; return res; }
        return res.clone().text().then(function (text) {
          var all = Object.keys(held); if (all.length >= HELD_MAX && !held[target]) delete held[all[0]];
          if (text.length < HELD_BYTES && heldBy === token) held[target] = {tag: tag, text: text, type: res.headers.get('content-type')};
          return res;
        }, function () { return res; });
      });
    }
    // 같은 때 같은 GET(같은 주소·같은 표)은 VM 에 한 번만 — 답은 부른 곳마다 복사본(저마다 읽을 수 있게). 끝나면 지운다.
    var inflight = {};
    function ranked(base, rank) { var next = {}; for (var k in base) next[k] = base[k]; next.rank = rank; return next; }
    var writes = 0;   // 저장·실행을 보낸 수. 저장 앞에 물은 되풀이 답은 저장 뒤의 읽기에 같이 쓰지 않는다
    function shared(key, run) {
      var p = inflight[key];
      if (!p) {
        p = inflight[key] = run(); p.writes = writes;
        var done = function () { if (inflight[key] === p) delete inflight[key]; };
        p.then(done, done);
      }
      return p.then(function (res) { return res.clone(); });
    }
    // 1초마다 묻는 길(X-Mumu-Poll): 같은 때 같은 길은 한 번만 · 방금(POLL_REUSE_MS) 받은 답은 다시 쓴다.
    //  부른 곳의 끊기(signal — 새 화면은 10초 넘으면 끊는다)는 그 부른 곳만 끊고, 나가는 부름은 다른 곳과 같이 쓴다.
    var recent = {}, polledOnce = {};
    function polled(target, base, token) {
      // 304(바뀐 것 없음)는 같은 꼬리표를 가진 부름에만 다시 준다 — 기억이 없는 부름에 304 를 주면 몸통이 없어 읽지 못한다
      var tag = new Headers(base.headers || {}).get('if-none-match') || '';
      var key = token + ' ' + target + ' ' + tag, hit = recent[key];
      if (hit && Date.now() - hit.at < POLL_REUSE_MS) return Promise.resolve(hit.res.clone());
      var outer = base.signal, next = {};
      for (var k in base) if (k !== 'signal') next[k] = base[k];
      var bare = target.split('?')[0]; if (polledOnce[bare]) next.rank = 'late'; polledOnce[bare] = true;   // 처음 묻는 것은 화면이 기다린다
      var p = shared('poll ' + key, function () {
        return send(target, next, token).then(function (res) {
          // 꼬리표는 상태가 바뀔 때마다 새것이라 열쇠도 매번 새로 생긴다 → 다시 쓰지 않을 지난 답은 버린다(안 버리면 방송 내내 쌓여 휴대폰 메모리가 는다, 12/23)
          for (var old in recent) if (Date.now() - recent[old].at >= POLL_REUSE_MS) delete recent[old];
          if (res.ok || res.status === 304) recent[key] = {at: Date.now(), res: res.clone()}; else delete recent[key];
          return res;
        });
      });
      return until(p, outer);
    }
    // 같이 쓰는 답을 기다리되, 부른 곳이 끊으면(signal) 그 부른 곳만 끊는다
    function until(p, outer) {
      if (!outer) return p;
      var stop = function () { return outer.reason || new DOMException('끊었어요', 'AbortError'); };
      return new Promise(function (resolve, reject) {
        if (outer.aborted) { reject(stop()); return; }
        outer.addEventListener('abort', function () { reject(stop()); }, {once: true});
        p.then(resolve, reject);
      });
    }
    return function webFetch(input, init) {
      var raw = typeof input === 'string' || input instanceof URL ? String(input) : (input && input.url) || '';
      var path = apiPath(raw, env.origin());
      if (!path) return nativeFetch(input, init);
      var method = methodOf(input, init);
      var local = LOCAL[method + ' ' + path.split('?')[0]];
      if (local) return Promise.resolve(jsonResponse(200, local));
      if (pcOnly(path.split('?')[0])) return Promise.resolve(jsonResponse(404, {ok: false, error: PC_ONLY_TEXT, code: 'pc-only'}));
      var token = env.token();
      if (!token) { env.toGate('login'); return Promise.resolve(jsonResponse(401, {ok: false, error: LOGIN_TEXT, code: 'login'})); }
      if (method !== 'GET' && method !== 'HEAD' && env.readOnly() && path.indexOf('/api/bot/') === 0) {
        return Promise.resolve(jsonResponse(409, {ok: false, error: READ_ONLY_TEXT, code: 'pc-owner'}));
      }
      var base = init || {};
      if (input && typeof input === 'object' && !(input instanceof URL)) {
        base = {method: input.method, headers: input.headers, body: input.body};
        for (var k in (init || {})) base[k] = init[k];
      }
      var target = String(env.api()).replace(/\/+$/, '') + path;
      var bare = path.split('?')[0];
      if (bare === INVITE_PATH) {
        return send(String(env.api()).replace(/\/+$/, '') + MANAGERS_PATH, base, token).then(function (res) {
          if (res.status !== 404) return res;
          return peek(res).then(function (b) { var c = codeOf(b); return !c || c === 'not-found' ? jsonResponse(200, {ok: true, state: 'soon', invites: [], max: 0}) : res; });
        });
      }
      if (method === 'GET' && new Headers(base.headers || {}).get('x-mumu-poll') === '1') return polled(target, base, token);
      // 화면 틀이 같은 길을 막 묻는 중이면 그 답을 같이 쓴다(처음 켤 때 봇 상태를 두 번 묻던 것)
      var going = method === 'GET' && !new Headers(base.headers || {}).has('if-none-match') && inflight['poll ' + token + ' ' + target + ' '];
      if (method !== 'GET' && method !== 'HEAD') writes++;
      if (going && going.writes === writes) return until(going.then(function (res) { return res.clone(); }), base.signal);
      // 휴대폰 화면에 가려 안 보이는 봇 화면이 부른 읽기는 보이는 화면 뒤에 선다
      if (method === 'GET' && !base.front && env.covered && env.covered()) base = ranked(base, 'late');
      else if (base.front) base = ranked(base, 'front');
      if (method !== 'GET' || AFTER_KEYS.indexOf(bare) < 0 || !env.after) {
        // 끊을 수 있는 부름(signal)은 묶지 않는다(한 곳이 끊으면 다른 곳 답까지 끊기지 않게)
        if (method !== 'GET' || base.signal || base.body != null) return send(target, base, token);
        if (env.opened && AFTER_OPEN.indexOf(bare) >= 0) return env.opened().then(function () { return shared(token + ' ' + target, function () { return send(target, ranked(base, 'late'), token); }); });
        return shared(token + ' ' + target, function () { return new Headers(base.headers || {}).has('if-none-match') ? send(target, base, token) : light(target, base, token); });
      }
      // 방송 끝 30분: 봇이 멈춘 뒤 물어 둔 답 · 없으면 그대로 VM 으로
      return env.after().then(function (parts) {
        var part = isObj(parts) ? parts[bare] : null;
        if (!isObj(part)) return send(target, base, token);
        if (bare === '/api/bot/dashboard') return dashboardFrom(part, path.slice(bare.length + 1), function () { return send(target, base, token); });
        return jsonResponse(200, part);
      });
    };
  }

  // GET /web/me 기억(같은 때 한 번만). get() → Promise<Response> · now() → ms
  //  opts.force = 사람이 [다시 확인]을 눌렀을 때(3초 안엔 기억) · opts.fresh = 켜기·끄기처럼 상태를 바꾼 바로 뒤(기억을 건너뜀)
  function makeMe(get, now) {
    var value = null, at = -Infinity, inflight = null;
    function me(opts) {
      var force = Boolean(opts && opts.force), fresh = Boolean(opts && opts.fresh), t = now();
      // 지금 묻는 중이면(켜기 뒤 새로 묻기 등) 그 답을 기다린다 — 기억해 둔 옛 답보다 먼저
      if (inflight) return inflight;
      if (value && !fresh && t - at < (force ? ME_FORCE_MS : ME_MS)) return Promise.resolve(value);
      inflight = Promise.resolve().then(get).then(function (res) {
        if (!res.ok) { var e = Error('ME ' + res.status); e.status = res.status; throw e; }
        return res.json();
      }).then(function (v) { value = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; at = now(); return value; })
        .finally(function () { inflight = null; });
      return inflight;
    }
    me.cached = function () { return value; };
    return me;
  }

  var exportsForTest = {apiPath: apiPath, session: session, decorate: decorate, makeFetch: makeFetch, makePacer: makePacer, timed: timed, REQ_MS: REQ_MS, REQ_SLOW_MS: REQ_SLOW_MS, PACE_LIMIT: PACE_LIMIT, makeMe: makeMe, makeAfter: makeAfter, dashboardFrom: dashboardFrom, LOCAL: LOCAL, PC_ONLY: PC_ONLY, PC_ONLY_TEXT: PC_ONLY_TEXT, pcOnly: pcOnly, READ_ONLY_TEXT: READ_ONLY_TEXT, LOGIN_TEXT: LOGIN_TEXT, ME_PATH: ME_PATH, AFTER_PATH: AFTER_PATH, AFTER_KEYS: AFTER_KEYS};
  if (root.__WEB_SHIM_TEST__) { root.__WEB_SHIM_TEST__.exports = exportsForTest; return; }

  var store = null;
  try { store = root.localStorage; } catch (e) { store = null; }
  var leaving = false;
  // 처음 흐름 페이지(/bot/ — index.html) 자신: 거기서 다시 처음 흐름으로 보내면 끝없이 새로 열린다 → 알림(mk-gate 사건)만 보낸다
  var onGate = (function () { try { var p = root.location.pathname; return p === BASE || p === BASE + 'index.html'; } catch (e) { return false; } })();
  var onFace = (function () { try { return root.location.pathname.indexOf(BASE + 'bbang/') === 0; } catch (e) { return false; } })();
  var nativeFetch = root.fetch.bind(root);
  var now = function () { return root.Date.now(); };
  var wait = function (ms) { return new Promise(function (r) { root.setTimeout(r, ms); }); };
  var setT = function (f, ms) { return root.setTimeout(f, ms); }, clearT = function (id) { root.clearTimeout(id); };
  // 이 탭이 VM 에 보내는 모든 부름(/api/… · /web/… · /api/bridge/…)이 같은 줄을 선다
  var pace = makePacer(now, wait, {
    load: function () { return JSON.parse(root.sessionStorage.getItem(PACE_KEY) || 'null'); },
    save: function (list) { root.sessionStorage.setItem(PACE_KEY, JSON.stringify(list)); }
  });
  function apiBase() { return String(web.api).replace(/\/+$/, ''); }
  // VM 의 길(/web/… · /api/bridge/…)을 표와 함께 부른다(몸통이 있으면 JSON). 401 이면 처음 흐름으로.
  function call(path, init) {
    var next = {}; for (var k in (init || {})) next[k] = init[k];
    if (next.body != null && !(next.headers && new Headers(next.headers).has('content-type'))) {
      var h = new Headers(next.headers || {}); h.set('content-type', 'application/json'); next.headers = h;
    }
    return paced(pace, function () { return timed(nativeFetch, apiBase() + path, decorate(next, web.token()), setT, clearT); }, path === ME_PATH ? 'front' : false).then(function (res) {
      if (res.status === 401) web.gate('login');
      return res;
    }, function (e) {
      // VM 에 못 닿음(인터넷 끊김·서버 다시 켜는 중) — 브라우저 글(사파리 "Load failed" · 크롬 "Failed to fetch") 대신 쉬운 글 · 상태 0. 일부러 끊은 것은 그대로
      if (e && e.name === 'AbortError') throw e;
      var n = Error(NET_TEXT); n.status = 0; n.code = 'network'; throw n;
    });
  }
  var openNow, opened = new Promise(function (r) { openNow = r; }), openTimer = 0;
  var getMe = makeMe(function () { return call(ME_PATH); }, now);
  // 방송 끝 30분 묶음 — 화면이 안 보이면 /web/me 를 새로 묻지 않고 기억한 것만(API.md 4절)
  var getAfter = makeAfter(function () {
    var hidden = false; try { hidden = Boolean(root.document && root.document.hidden); } catch (e) { hidden = false; }
    return hidden ? getMe.cached() : web.me();
  }, function () { return call(AFTER_PATH); }, now);
  var web = root.MUNCHKIN_WEB = {
    api: API, base: BASE, screen: SCREEN, readOnly: false, nativeFetch: nativeFetch, onGate: onGate,
    token: function () { return session(store); },
    call: call,
    // 회원·휴대폰 봇 상태(API.md 1절 /web/me). 읽기 전용 표시도 여기서 따라간다.
    me: function (opts) { return getMe(opts).then(function (v) { web.readOnly = v.readOnly === true; return v; }); },
    // 마지막으로 받은 /web/me(아직 안 물었으면 null)
    cached: function () { return getMe.cached(); },
    // 첫 화면이 그려졌다(m/frame.js 가 알림) → 미뤄 둔 부름을 보낸다
    opened: function () { openNow(); },
    // 봇 화면이 휴대폰 화면에 가려 있나(m/frame.js 가 바꿔 끼운다)
    covered: function () { return false; },
    // 처음 흐름으로(로그인·스푼 연결 등). 같은 탭에서 잇달아 되돌아오지 않게 한 번만.
    gate: function (reason) {
      if (onGate) { try { root.dispatchEvent(new CustomEvent('mk-gate', {detail: String(reason || '')})); } catch (e) { /* 그대로 */ } return; }
      if (leaving) return; leaving = true;
      try { root.sessionStorage.setItem('mk_bot_gate', String(reason || '') + ':' + now()); } catch (e) { /* 그대로 */ }
      root.location.replace(BASE + (reason ? '#' + encodeURIComponent(reason) : ''));
    }
  };
  root.fetch = makeFetch(nativeFetch, {
    api: function () { return web.api; },
    origin: function () { try { return root.location.origin; } catch (e) { return ''; } },
    token: function () { return web.token(); },
    readOnly: function () { return web.readOnly === true; },
    after: function () { return getAfter(); },
    toGate: function (reason) { web.gate(reason); },
    wait: wait,
    setT: setT, clearT: clearT,
    // 불러오는 화면의 단계(아래 — 띄우는 중이면 'bot', 답을 받으면 'screen')
    step: function (k) { if (web.step) web.step(k); },
    updating: function () { try { root.dispatchEvent(new CustomEvent('mk-updating')); } catch (e) { /* 그대로 */ } },
    slot: pace,
    covered: function () { return web.covered(); },
    opened: function () { if (!onFace) return Promise.resolve(); openTimer = openTimer || root.setTimeout(openNow, OPEN_MS); return opened; },
    face: function () { return onFace; }
  });
  // <img src="/api/…">(새 화면의 배경·스티커 그림 등): 그림 태그는 로그인 표 머리말을 못 붙여 먼치킨.com 으로 가서 깨진다.
  //  표를 주소에 넣지 않고(주소는 기록에 남는다) 위 fetch 로 받아 그 자리에 blob 주소를 넣는다. 같은 주소는 한 번만 받는다(최근 60개).
  var imgs = {}, imgOrder = [];
  function fixImg(el) {
    var src = el.getAttribute('src') || '';
    var p = apiPath(src, root.location && root.location.origin);
    if (!p || el.getAttribute('data-web-src') === p) return;
    el.setAttribute('data-web-src', p);
    var have = imgs[p];
    if (!have) {
      have = imgs[p] = root.fetch(p).then(function (res) { return res.ok ? res.blob() : null; })
        .then(function (b) { return b ? URL.createObjectURL(b) : ''; }, function () { delete imgs[p]; return ''; });
      imgOrder.push(p);
      if (imgOrder.length > 60) { var old = imgOrder.shift(); var gone = imgs[old]; delete imgs[old]; if (gone) gone.then(function (u) { if (u) URL.revokeObjectURL(u); }); }
    }
    have.then(function (u) { if (u && el.getAttribute('data-web-src') === p) el.setAttribute('src', u); });
  }
  function scanImgs(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'IMG') fixImg(node);
    var list = node.querySelectorAll ? node.querySelectorAll('img[src^="/api/"]') : [];
    for (var i = 0; i < list.length; i++) fixImg(list[i]);
  }
  try {
    new MutationObserver(function (rows) {
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r.type === 'attributes') scanImgs(r.target);
        else for (var j = 0; j < r.addedNodes.length; j++) scanImgs(r.addedNodes[j]);
      }
    }).observe(root.document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ['src']});
  } catch (e) { /* 그대로 */ }
  try { root.document.documentElement.setAttribute('data-web', '1'); } catch (e) { /* 그대로 */ }
  if (!web.token() && !onGate) web.gate('login');
  // 다른 탭(추억앨범 포함)에서 로그아웃하거나 다른 회원으로 로그인하면 앞 사람의 화면을 그 자리에서 가리고 다시 열어요(12/25).
  //  같은 회원이 다시 로그인한 것이면 아무것도 안 해요(방송 중인 화면은 그대로예요). 로그인 표(mk_session)와 회원(mk_me)은 잇달아 적혀서 둘 다 들어요.
  if (!onGate && root.addEventListener) {
    var memberNow = function () { try { return String(JSON.parse(store.getItem('mk_me') || 'null').id || ''); } catch (e) { return ''; } };
    var myToken = web.token(), myId = memberNow(), covered = false, asking = 0;
    var checkLogin = function (late) {
      if (covered || !myToken) return;
      var t = web.token(), id = memberNow();
      if (t && (t === myToken ? !id || !myId || id === myId : myId && id === myId)) { myId = myId || id; myToken = t; return; }
      // 표만 바뀌고 회원이 아직 안 적혔으면 잠깐 기다려요. 그래도 모르면 다른 회원으로 봐요(남의 것을 보이는 쪽보다 나아요)
      if (t && !id && late !== true) { asking = asking || root.setTimeout(function () { asking = 0; checkLogin(true); }, 1500); return; }
      covered = true;
      try { root.document.documentElement.style.visibility = 'hidden'; } catch (e) { /* 그대로 */ }
      if (!t) web.gate('login'); else if (!leaving) { leaving = true; root.location.reload(); }
    };
    root.addEventListener('storage', function (e) { if (e.key === 'mk_session' || e.key === 'mk_me' || e.key === null) checkLogin(); });
    // 잠들어 있던 탭은 위 소식을 못 들을 수 있어요. 다시 보일 때 한 번 더 봐요
    root.addEventListener('pageshow', function (e) { if (!e.persisted) return; if (covered) root.location.reload(); else { leaving = false; checkLogin(); } });
    if (root.document && root.document.addEventListener) root.document.addEventListener('visibilitychange', function () { if (!root.document.hidden) checkLogin(); });
  }
  // 휴대폰 먼치킨은 늘 봇 판 — 처음 여는 휴대폰에서 서버 답(build-info)이 늦거나 못 오면 manager.js 가 PC 통합판(아이콘 10칸)으로 그렸다.
  //  manager.js earlyProgram() 이 읽는 'jun-program' 을 미리 'bot' 으로(2026-12-11 아이폰 화면 깨짐)
  try { if (store && !onGate && store.getItem('jun-program') !== 'bot') store.setItem('jun-program', 'bot'); } catch (e) { /* 그대로 */ }
  // 관리 화면이 다 그려지기 전(control-desk.js 가 body.desk-manager 를 붙이기 전)엔 덜 꾸민 뼈대 대신 불러오는 화면(web.css .web-loading):
  //  지금 하는 일(서버 연결 → 휴대폰 봇 켜기 → 화면 준비) · 움직이는 막대 · 지난 시간 · "처음엔 최대 2분" 안내(12/11 사용자 "그냥 멈춘거 처럼 느껴져 … 최대 몇분 걸릴 수 있다는 안내문구").
  //  2분 40초가 지나도 안 그려지면 까닭 한 줄 + [다시 불러오기]. 다 그려지면 치운다.
  if (!onGate && root.document && typeof root.document.readyState === 'string') {
    var STEP_TEXT = {connect: '서버에 연결하는 중이에요', bot: '먼치킨 모바일을 켜는 중이에요', screen: '화면을 준비하는 중이에요'};
    var STEP_FLOOR = {connect: 4, bot: 18, screen: 88};
    var loadStep = 'connect', loadAt = Date.now(), loadBox = null, loadTimer = 0, LOAD_GIVE_UP = 160000;
    var setStep = function (k) { if (STEP_FLOOR[k] > STEP_FLOOR[loadStep]) { loadStep = k; tick(); } };
    web.step = setStep;
    var el = function (tag, cls, text) { var n = root.document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    var tick = function () {
      try {
        var doc = root.document, b = doc.body;
        if (!b) return;
        if (!b.classList.contains('manager-app') || b.classList.contains('desk-manager') || b.classList.contains('chat-only')) {
          if (loadBox && loadBox.parentNode) loadBox.parentNode.removeChild(loadBox);
          b.removeAttribute('data-web-loading'); root.clearInterval(loadTimer); return;
        }
        var sec = Math.floor((Date.now() - loadAt) / 1000);
        if (!loadBox) {
          loadBox = el('div', 'web-loading'); loadBox.setAttribute('role', 'status'); loadBox.setAttribute('aria-live', 'polite');
          var logo = el('img', 'web-loading-logo'); logo.src = BASE + 'logo.png'; logo.alt = ''; logo.width = 64; logo.height = 64;
          loadBox.appendChild(logo);
          loadBox.appendChild(el('strong', 'web-loading-title', '먼치킨을 불러오는 중이에요'));
          loadBox.appendChild(el('span', 'web-loading-step'));
          var bar = el('div', 'web-loading-bar'); bar.appendChild(el('i')); loadBox.appendChild(bar);
          loadBox.appendChild(el('span', 'web-loading-time'));
          var note = el('p', 'web-loading-note');
          note.appendChild(doc.createTextNode('처음 열 때는 봇을 켜느라 최대 2분쯤 걸려요.')); note.appendChild(el('br'));
          note.appendChild(doc.createTextNode('이 화면을 그대로 두고 잠시만 기다려 주세요.'));
          loadBox.appendChild(note);
          b.appendChild(loadBox); b.setAttribute('data-web-loading', '1');
        }
        if (Date.now() - loadAt >= LOAD_GIVE_UP) {
          if (loadBox.getAttribute('data-stuck')) return;
          loadBox.setAttribute('data-stuck', '1'); loadBox.setAttribute('role', 'alert');
          loadBox.querySelector('.web-loading-title').textContent = '먼치킨을 여는 데 오래 걸려요';
          loadBox.querySelector('.web-loading-step').textContent = '';
          var n2 = loadBox.querySelector('.web-loading-note'); n2.textContent = '';
          n2.appendChild(doc.createTextNode('인터넷이 잠깐 끊겼거나 서버가 바쁜 것 같아요.')); n2.appendChild(el('br'));
          n2.appendChild(doc.createTextNode('아래 단추를 눌러 다시 열어 주세요.'));
          var btn = el('button', '', '다시 불러오기'); btn.type = 'button';
          btn.addEventListener('click', function () { root.location.reload(); });
          loadBox.appendChild(btn); root.clearInterval(loadTimer); return;
        }
        // 막대: 지금 단계의 바닥에서 시작해 시간이 갈수록 천천히 95% 쪽으로(끝나기 전엔 다 차지 않게)
        var floor = STEP_FLOOR[loadStep], pct = floor + (95 - floor) * (1 - Math.exp(-sec / 45));
        loadBox.querySelector('.web-loading-bar i').style.width = pct.toFixed(1) + '%';
        loadBox.querySelector('.web-loading-step').textContent = STEP_TEXT[loadStep] + '…';
        loadBox.querySelector('.web-loading-time').textContent = sec < 3 ? '' : (sec >= 60 ? Math.floor(sec / 60) + '분 ' + (sec % 60) + '초' : sec + '초') + ' 지났어요';
      } catch (e) { /* 그대로 */ }
    };
    loadTimer = root.setInterval(tick, 1000);
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', tick); else tick();
  }
})(typeof window !== 'undefined' ? window : globalThis);
