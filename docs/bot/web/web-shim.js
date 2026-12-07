// 먼치킨 웹(휴대폰) 얇은 층(2026-12-07, 웹 봇 계획 5 Task 2 · 서버 약속 = 기획\웹봇-20261207\웹먼저\API.md v0.4) — 화면에서 다른 스크립트보다 먼저 도는 보통 스크립트.
//  PC 관리 화면은 엔진에 fetch('/api/<길>') 로 묻는다. 휴대폰 웹에서는 화면이 먼치킨.com/bot/ 에 있고 봇은 VM 에 있어서,
//  "/api/<길>" 을 VM 의 같은 길(<VM>/api/<길>)로 보내고 먼치킨.com 로그인 표(localStorage mk_session — 추억앨범과 같은 표)를 x-bj-session 머리말로 붙인다.
//  - 한 회원 = 휴대폰 봇 하나라 주소에 DJ 번호가 없다. 회원·봇 상태는 GET /web/me(10초 기억 — API.md 4절).
//  - 로그인 표가 없거나 VM 이 401 이면 처음 흐름(/bot/#login)으로. 표를 지우는 것은 처음 흐름이 bakje 에 물어본 뒤에만(여기서는 안 지운다).
//    휴대폰 봇이 아직 없으면(404 no-bot) /bot/#spoon.
//  - 봇을 띄우는 중(503 starting)이면 retryMs(최대 5초) 뒤 다시(4번까지) · 너무 자주(429 — 로그인 직후 한꺼번에 부를 때)면 retryMs(없으면 1초) 뒤 다시(3번까지).
//  - 오류 답은 VM 이 이미 화면이 읽는 모양({ok:false, error:<한국어>, code})으로 준다 — 그대로 넘긴다.
//  - 휴대폰은 PC "본 창"이 아니다: 큰 창 차례(startup-owner)·박제판 일꾼(firstboard/job)·소리 창(effect-monitor)은 VM 에 묻지 않고 여기서 답한다.
//    VM 이 막는 길(API.md v0.5a 3절 23개 — 봇 켜기·끄기·방 다시 연결·송출 길 등)도 묻지 않고 같은 404 pc-only 답을 만든다.
//  - PC 먼치킨이 맡아 읽기 전용일 때(/web/me readOnly — 1월 PC 1.1 뒤 기록 잇기 때)는 저장(POST /api/bot/…)을 보내지 않고 409 답을 만든다.
//  - 방송이 끝난 뒤 30분(/web/me 의 after)은 홈·감사 목록·방송 요약을 GET /web/after 의 parts 답으로(API.md v0.4e — 봇이 멈춘 뒤 "설정만 하는 봇"은 마지막 방송을 모른다).
//  - 네트워크 오류는 그대로 던진다(화면의 "잠깐 응답하지 않아요" 갈래 — 처음 흐름으로 보내지 않는다). 나머지 주소(화면 파일 등)는 그대로.
(function (root) {
  'use strict';
  var API = 'https://api.xn--s22bu18a0ub.com';
  var BASE = '/bot/';
  // VM 의 회원 길 — 만들기 도구가 /bot/ 아래로 바꾸지 않게 '/' 와 따로 적는다(이 묶음에도 web/ 폴더가 있다)
  var ME_PATH = '/' + 'web/me';
  // 방송 끝 30분 묶음(API.md v0.4e 1절 GET /web/after) — 봇이 멈춘 바로 뒤 VM 이 물어 둔 답. 그 동안 이 세 길은 그 답으로(못 물은 길 null 이면 VM 으로).
  var AFTER_PATH = '/' + 'web/after';
  var AFTER_KEYS = ['/api/bot/dashboard', '/api/bot/f/thanks/list', '/api/bot/reports'];
  var AFTER_RETRY_MS = 10000;
  var TOKEN_RE = /^[-_A-Za-z0-9]{43}$/;
  var ME_MS = 10000, ME_FORCE_MS = 3000;
  var START_TRIES = 4, START_WAIT_MAX = 5000, SLOW_WAIT = 1000, SLOW_TRIES = 3;
  var READ_ONLY_TEXT = 'PC 먼치킨이 이 방송을 맡고 있어요. 설정은 PC 에서 바꿔 주세요.';
  var LOGIN_TEXT = '먼치킨 로그인이 끝났어요. 다시 로그인해 주세요.';
  // 화면 안에서 답하는 길(방법 + 물음표 앞 경로)
  var LOCAL = {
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
  var PC_ONLY_TEXT = 'PC 먼치킨에서만 할 수 있어요.';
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
  function decorate(init, token) {
    var next = {};
    for (var k in (init || {})) next[k] = init[k];
    var h = new Headers((init && init.headers) || {});
    if (token) h.set('x-bj-session', token);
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

  // 같은 출처 fetch 를 VM 으로. env: api() · origin() · token() · readOnly() · toGate(reason) · wait(ms) → Promise
  function makeFetch(nativeFetch, env) {
    function send(target, init, token) {
      var tries = 0, slowed = 0;
      function attempt() {
        // 동기로 던지는 fetch(이상한 주소 등)도 거부된 약속으로 — 화면 쪽 .catch 갈래로 가게
        return Promise.resolve().then(function () { return nativeFetch(target, decorate(init, token)); }).then(function (res) {
          if (res.ok) return res;
          if (res.status === 401) { env.toGate('login'); return res; }
          return peek(res).then(function (body) {
            var code = codeOf(body);
            if (res.status === 503 && code === 'starting' && tries < START_TRIES) {
              tries++;
              var ms = Math.min(Math.max(Number(body.retryMs) || 1500, 0), START_WAIT_MAX);
              return env.wait(ms).then(attempt);
            }
            if (res.status === 429 && slowed < SLOW_TRIES) {
              slowed++;
              return env.wait(Math.min(Math.max(Number(body.retryMs) || SLOW_WAIT, 0), START_WAIT_MAX)).then(attempt);
            }
            if (res.status === 404 && code === 'no-bot') env.toGate('spoon');
            return res;
          });
        });
      }
      return attempt();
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
      if (method !== 'GET' || AFTER_KEYS.indexOf(bare) < 0 || !env.after) return send(target, base, token);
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

  var exportsForTest = {apiPath: apiPath, session: session, decorate: decorate, makeFetch: makeFetch, makeMe: makeMe, makeAfter: makeAfter, dashboardFrom: dashboardFrom, LOCAL: LOCAL, PC_ONLY: PC_ONLY, PC_ONLY_TEXT: PC_ONLY_TEXT, pcOnly: pcOnly, READ_ONLY_TEXT: READ_ONLY_TEXT, LOGIN_TEXT: LOGIN_TEXT, ME_PATH: ME_PATH, AFTER_PATH: AFTER_PATH, AFTER_KEYS: AFTER_KEYS};
  if (root.__WEB_SHIM_TEST__) { root.__WEB_SHIM_TEST__.exports = exportsForTest; return; }

  var store = null;
  try { store = root.localStorage; } catch (e) { store = null; }
  var leaving = false;
  // 처음 흐름 페이지(/bot/ — index.html) 자신: 거기서 다시 처음 흐름으로 보내면 끝없이 새로 열린다 → 알림(mk-gate 사건)만 보낸다
  var onGate = (function () { try { var p = root.location.pathname; return p === BASE || p === BASE + 'index.html'; } catch (e) { return false; } })();
  var nativeFetch = root.fetch.bind(root);
  var now = function () { return root.Date.now(); };
  function apiBase() { return String(web.api).replace(/\/+$/, ''); }
  // VM 의 길(/web/… · /api/bridge/…)을 표와 함께 부른다(몸통이 있으면 JSON). 401 이면 처음 흐름으로.
  function call(path, init) {
    var next = {}; for (var k in (init || {})) next[k] = init[k];
    if (next.body != null && !(next.headers && new Headers(next.headers).has('content-type'))) {
      var h = new Headers(next.headers || {}); h.set('content-type', 'application/json'); next.headers = h;
    }
    return nativeFetch(apiBase() + path, decorate(next, web.token())).then(function (res) {
      if (res.status === 401) web.gate('login');
      return res;
    });
  }
  var getMe = makeMe(function () { return call(ME_PATH); }, now);
  // 방송 끝 30분 묶음 — 화면이 안 보이면 /web/me 를 새로 묻지 않고 기억한 것만(API.md 4절)
  var getAfter = makeAfter(function () {
    var hidden = false; try { hidden = Boolean(root.document && root.document.hidden); } catch (e) { hidden = false; }
    return hidden ? getMe.cached() : web.me();
  }, function () { return call(AFTER_PATH); }, now);
  var web = root.MUNCHKIN_WEB = {
    api: API, base: BASE, readOnly: false, nativeFetch: nativeFetch, onGate: onGate,
    token: function () { return session(store); },
    call: call,
    // 회원·휴대폰 봇 상태(API.md 1절 /web/me). 읽기 전용 표시도 여기서 따라간다.
    me: function (opts) { return getMe(opts).then(function (v) { web.readOnly = v.readOnly === true; return v; }); },
    // 마지막으로 받은 /web/me(아직 안 물었으면 null)
    cached: function () { return getMe.cached(); },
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
    wait: function (ms) { return new Promise(function (r) { root.setTimeout(r, ms); }); }
  });
  try { root.document.documentElement.setAttribute('data-web', '1'); } catch (e) { /* 그대로 */ }
  if (!web.token() && !onGate) web.gate('login');
})(typeof window !== 'undefined' ? window : globalThis);
