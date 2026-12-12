// 먼치킨 웹(휴대폰) PC 다리 흉내(2026-12-07, 웹 봇 계획 5 Task 2 · 서버 약속 = 기획\웹봇-20261207\웹먼저\API.md v0.4) — web-shim.js 바로 뒤에 도는 보통 스크립트.
//  PC 관리 화면은 스푼 연결·계정·이용권·PC 모드를 엔진이 아니라 PC 본체 다리(window.studioWindow — app/desktop/preload.cjs)로 묻는다.
//  휴대폰에선 그중 몇 개만 VM(POST /api/bridge/spoon-link · /api/bridge/account · GET /web/me)으로 흉내 내고, 나머지(휴대폰 리모컨·송출·오류 보고·백업 등)는 일부러 비워 둔다
//  — 화면은 "다리에 그 함수가 없으면 안 보임" 갈래로 간다(PC 를 브라우저로 열 때와 같은 갈래).
//  답 모양은 PC 와 같게: spoonLink = app/desktop/spoon-open-bot.cjs view() · account('pass') = munchkin-pass.cjs view() · pcMode = pc-mode-side.cjs status.
(function (root) {
  'use strict';
  var web = root.MUNCHKIN_WEB;
  if (!web) return;
  // 유료화 시각(2027-01-01 0시 한국) — 서버·PC(munchkin-pass.cjs PAID_FROM)와 같은 값
  var PAID_FROM = Date.parse('2027-01-01T00:00:00+09:00');
  // PC 모드 표(app/src/pc-modes.cjs MODE_EFFECTS)의 light 줄 그대로 — 휴대폰은 상황판 2초·소리 효과 끔
  var LIGHT = {viewerFps: 5, autoCapture: 'off', captureFps: null, effects: false, supertonic: false, bossAutoplay: false, boardMs: 2000, donationCard: false, suggestSingle: false};
  // 고정 주소(app/desktop/main.cjs FIXED_LINKS 와 같은 3개) — 화면이 다른 주소를 넘기지 못한다
  var LINKS = {'': 'https://discord.gg/XjfyZDfBtW', support: 'https://discord.com/users/1564079916385964082', kiugi: 'https://xn--ok0bp87bn6g.com/'};
  // 카카오톡 채널 채팅(2026-12-12 문의 고르기 창 — app/public/support-choice.js): 만들기 도구가 app/desktop/support-config.json 에서 "https://pf.kakao.com/_xxxx/chat" 으로 바꿔 넣는다.
  //  비어 있거나 자리표 그대로(미리 보기)면 카카오톡 칸은 "준비 중". 휴대폰은 카카오 연결 페이지가 카카오톡 앱 채팅방을 바로 연다.
  var KAKAO = 'https://pf.kakao.com/_hxivxmX/chat';
  var KAKAO_OK = /^https:\/\/pf\.kakao\.com\/_[A-Za-z0-9]{2,20}\/chat$/.test(KAKAO);
  var KAKAO_WAIT_TEXT = '카카오톡 문의는 아직 준비 중이에요.';
  var WEB_GO = ['apply', 'me', 'find', 'beta'];
  // 먼치킨.com 로그인 서버(만들기 도구가 자리표를 바꿈 — 미리 보기는 가짜) · 이용권 서버는 그 옆 bakje-billing · 공개 키(album.js 와 같은 값)
  var BAKJE = 'https://aksegkhhugqvvaidgvro.supabase.co/functions/v1/bakje/';
  var BILL = BAKJE.replace(/bakje\/?$/, 'bakje-billing');
  var BAKJE_KEY = 'sb_publishable_45cIqG4dGLSlev-rmNiVDg_uG8szVzD';
  var SPOON_ACTIONS = ['status', 'check', 'connect', 'on', 'off', 'unlink'];
  var PC_MODE_TEXT = '휴대폰에서는 PC 모드를 바꿀 수 없어요.';
  var BAD_URL_TEXT = '스푼 연결 주소를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.';
  var OPEN_TEXT = '열 수 없는 주소예요.';
  // 스푼 동의 주소: 스푼 공식 동의 화면만(서버 spoon-link AUTHORIZE 와 같은 주인). 이 PC 미리 보기(로그인 서버도 이 PC)에서만 가짜 스푼 http://127.0.0.1·localhost
  var CONSENT_HOST = 'developers.spooncast.net';
  var LOCAL_HOSTS = ['127.0.0.1', 'localhost'];
  var FAIL_TEXT = '먼치킨 서버가 답하지 않았어요. 잠시 뒤 다시 해 주세요.';
  var PASSWORD_TEXT = '비밀번호는 먼치킨.com 내 정보에서 바꿔 주세요.';

  function now() { return root.Date.now(); }
  function time(v) { var n = typeof v === 'number' ? v : Date.parse(String(v || '')); return isFinite(n) && n > 0 ? n : null; }
  function store(key, value) { try { root.localStorage.setItem(key, value); } catch (e) { /* 그대로 */ } }
  function storeTab(key, value) { try { root.sessionStorage.setItem(key, value); } catch (e) { /* 그대로 */ } }
  function parse(url) { try { return new root.URL(String(url || '')); } catch (e) { return null; } }
  function localPreview() { var b = parse(BAKJE); return Boolean(b && b.protocol === 'http:' && LOCAL_HOSTS.indexOf(b.hostname) >= 0); }
  function consentOk(url) {
    if (typeof url !== 'string' || /[\s\\]/.test(url)) return false;
    var u = parse(url);
    if (!u || u.username || u.password) return false;
    if (u.protocol === 'https:' && u.hostname === CONSENT_HOST && !u.port) return true;
    return u.protocol === 'http:' && LOCAL_HOSTS.indexOf(u.hostname) >= 0 && localPreview();
  }

  // /web/me 의 pass → PC munchkin-pass view() 모양(VM 의 /api/bridge/account 가 안 될 때만 — 휴대폰은 늘 로그인된 채로 온다)
  function passView(pass, t) {
    // API.md v0.7(12/8): 휴대폰 먼치킨은 PRO·엠베서더·운영자만 — phase paid · soon false · block = !ok · kind 는 PC 서버 종류(PRO = bundle)
    //  12/8 밤: 12/31 까지 누구나 무료(pass.free · 옛 kind free — PRO·엠베서더·운영자 빼고)면 PC 처럼 알림 단계(막지 않음) · 1/1 0시부터 막힘
    var p = pass && typeof pass === 'object' ? pass : {}, wk = typeof p.kind === 'string' ? p.kind : '';
    var free = p.ok === true && (p.free === true || wk === 'free') && !(p.plan === 'pro' || wk === 'ambassador' || wk === 'operator');
    var soon = free && t < PAID_FROM;
    var ok = p.ok === true && !free, until = ok ? time(p.until) : null;
    var phase = soon ? 'notice' : 'paid', kind = ok ? 'bundle' : null;
    return {applies: true, phase: phase, block: !ok && !soon, reason: ok ? 'ok' : 'none', ok: ok, soon: soon, loggedIn: true,
      until: until, kind: kind, waiting: 0, sent: false, carry: null, ambassador: wk === 'ambassador', temp: wk === 'temp', tempUntil: wk === 'temp' ? until : null,
      carrying: false, paidFrom: PAID_FROM, checkedAt: t, checking: false, fresh: true, member: null};
  }
  // VM 답 → JSON. 안 되면 VM 이 준 쉬운 글({ok:false, error:<한국어>, code})로 던진다(상태 번호·code 도 붙여서).
  function read(res) {
    return res.json().catch(function () { return {}; }).then(function (body) {
      if (res.ok) return body;
      var e = Error((body && typeof body.error === 'string' && body.error) || FAIL_TEXT);
      e.status = res.status; e.code = body && typeof body.code === 'string' ? body.code : '';
      throw e;
    });
  }
  function post(path, body) { return web.call(path, {method: 'POST', body: JSON.stringify(body || {})}).then(read); }
  function noop() { /* 그대로 */ }
  function go(url) { root.location.assign(url); return {ok: true}; }
  // 먼치킨.com 추억앨범 페이지(사이트 맨 위 /album/ — 만들기 도구가 /bot/ 아래로 바꾸지 않게 '/' 와 따로 적는다)
  function album(hash) { return go('/' + 'album/#' + hash); }
  function openTab(url) {
    var s = String(url || '');
    if (!/^https:\/\/[^\s]+$/.test(s)) return Promise.reject(Error(OPEN_TEXT));
    root.open(s, '_blank', 'noopener,noreferrer');
    return Promise.resolve({ok: true});
  }

  // 스푼 연결(PC spoon-open-bot view() 모양 그대로 VM 이 준다). connect 는 받은 동의 주소로 이 창을 옮긴다(돌아오는 곳 먼치킨.com/spoon.html).
  function spoonLink(action) {
    if (SPOON_ACTIONS.indexOf(action) < 0) return Promise.reject(Error('INVALID_SPOON_ACTION'));
    return post('/api/bridge/spoon-link', {action: action}).then(function (v) {
      if (action === 'connect') {
        var url = v && typeof v.url === 'string' ? v.url : '';
        if (!consentOk(url)) throw Error(BAD_URL_TEXT);
        // 돌아오는 곳(먼치킨.com/spoon.html)이 [휴대폰 먼치킨으로 돌아가기]를 보이게 · 처음 흐름이 돌아온 뒤 "연결됨"을 기다리게(gate.js)
        store('mk_bot_return', web.base);
        store('mk_bot_spoon_at', String(now()));
        root.location.assign(url);
      } else if (action !== 'status' && (action !== 'check' || (v && v.linked === true))) {
        // 켜기·끄기·끊기 뒤, 다시 확인해서 연결됐을 때 회원 상태도 새로(처음 흐름·띠가 바로 따라오게).
        //  check 는 돌아온 뒤 3초마다 부르니 아직 연결 전이면 /web/me 를 묻지 않는다(10초보다 자주 부르지 않기)
        web.me({fresh: true}).catch(noop);
      }
      return v;
    });
  }

  function savedMember() {
    try { var m = JSON.parse(root.localStorage.getItem('mk_me') || 'null'); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }
  function billing() {
    return web.nativeFetch(BILL, {method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store',
      headers: {apikey: BAKJE_KEY, 'Content-Type': 'application/json', 'x-bj-session': web.token()}, body: JSON.stringify({action: 'info'})})
      .then(function (res) {
        if (res.status === 401) web.gate('login');
        return res.json().catch(function () { return {}; }).then(function (r) {
          if (!res.ok || !r || r.ok === false) return {ok: false, error: (r && typeof r.error === 'string' && r.error) || FAIL_TEXT};
          return r;
        });
      });
  }

  function account(action, payload) {
    var p = payload && typeof payload === 'object' ? payload : {};
    // 회원 정보: 먼치킨.com 이 적어 둔 것(mk_me — 로그인 방식·본인인증) 위에 VM 이 아는 닉네임
    if (action === 'status') {
      return web.me().then(function (me) {
        var member = savedMember();
        if (me && me.member) for (var k in me.member) member[k] = me.member[k];
        return {loggedIn: true, member: member, grace: null, offline: false};
      });
    }
    if (action === 'pass') {
      return post('/api/bridge/account', {action: 'pass'}).catch(function (e) {
        // VM 이 이 길을 못 주면(옛 서버 등) /web/me 로 만든다 · 로그인이 끝났으면 그대로 던진다
        if (e && e.status === 401) throw e;
        return web.me().then(function (me) { return passView(me && me.pass, now()); });
      });
    }
    // billing = "내 계정" 창의 이용 기간(PC 본체와 같이 bakje-billing info — 먼치킨.com 추억앨범과 같은 서버·같은 표)
    if (action === 'billing') return billing();
    // beta(베타 모집 상태 — 켤 때 큰 창)는 PC 에서 묻기만 하는 것 — 휴대폰엔 그 창이 없다
    if (action === 'beta') return Promise.resolve({ok: false, applies: false});
    if (action === 'web') {
      if (WEB_GO.indexOf(p.go) < 0) return Promise.reject(Error('INVALID_ACCOUNT_WEB'));
      // 관리 화면 [이용권 신청](PC 는 "먼치킨" 이용권)도 휴대폰에선 PRO(먼치킨 + 추억앨범 = bundle) — 휴대폰 먼치킨은 PRO 로만 쓴다(12/8)
      var want = p.plan === 'munchkin' ? 'bundle' : p.plan;
      var plan = typeof want === 'string' && /^[a-z]+$/.test(want) ? '&plan=' + want : '';
      return Promise.resolve(album('go=' + p.go + plan));
    }
    if (action === 'open') return openTab(p.url);
    // 로그아웃은 이 탭에서 [로그아웃]을 눌렀다는 표시와 함께(처음 흐름은 표시 없는 #logout 링크 — 남이 보낸 것 — 를 받지 않는다)
    if (action === 'logout') storeTab('mk_bot_logout', String(now()));
    if (action === 'login' || action === 'logout') return Promise.resolve(go(web.base + '#' + action));
    if (action === 'password') return Promise.resolve({ok: false, error: PASSWORD_TEXT});
    return Promise.resolve({ok: false, unavailable: true});
  }

  function pcMode(action) {
    if (action === 'status') {
      var effects = {}; for (var k in LIGHT) effects[k] = LIGHT[k];
      return Promise.resolve({mode: 'light', effects: effects, web: true});
    }
    return Promise.reject(Error(PC_MODE_TEXT));
  }

  // 서버 안내 창(2026-12-12 대격변 — 지원 님 이벤트 안내 창을 먼치킨 모바일에도): PC 본체 popup-board.cjs 와 같은 서버 함수 notices 를 바로 묻는다.
  //  'list' {key?} → 서버 줄 목록(화면 server-popup.js cleanPopups 가 다듬는다) · 'seen' {key, id} → 본 것을 적기(true/false). 못 닿으면 빈 목록·false(던지지 않는다).
  //  key = 화면이 만든 회원 열쇠(회원 번호 해시 32자) — PC 와 같은 사람에게 같은 안내가 두 번 뜨지 않게. 주소는 받지 않는다(단추 동작은 화면이 정한 것만).
  //  POST 는 글 몸(text/plain)으로 보낸다 — 다른 주소(먼치킨.com → Supabase)에서도 미리 묻기(preflight) 없이 가게.
  var NOTICES = /^https:\/\/[^\s\/]+\/functions\/v1\/bakje\/?$/.test(BAKJE) ? BAKJE.replace(/bakje\/?$/, 'notices/') : '';
  var POPUP_KEY = /^[a-f0-9]{32}$/;
  function popups(action, payload) {
    var p = payload && typeof payload === 'object' ? payload : {};
    var key = typeof p.key === 'string' && POPUP_KEY.test(p.key) ? p.key : null;
    if (action === 'list') {
      if (!NOTICES) return Promise.resolve([]);
      return Promise.resolve().then(function () { return web.nativeFetch(NOTICES + 'popups?program=bot&v=2' + (key ? '&k=' + key : ''), {method: 'GET', mode: 'cors', credentials: 'omit', cache: 'no-store'}); })
        .then(function (res) {
          if (!res.ok) return [];
          return res.text().then(function (t) {
            if (t.length > 65536) return [];
            var d = JSON.parse(t);
            return d && d.ok === true && Array.isArray(d.popups) ? d.popups.slice(0, 20) : [];
          });
        }).catch(function () { return []; });
    }
    if (action === 'seen') {
      if (!NOTICES || !key || typeof p.id !== 'number' || !(p.id > 0) || p.id % 1 !== 0) return Promise.resolve(false);
      return Promise.resolve().then(function () { return web.nativeFetch(NOTICES + 'popups/seen', {method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', body: JSON.stringify({k: key, id: p.id})}); })
        .then(function (res) { return res.ok === true; }).catch(function () { return false; });
    }
    return Promise.reject(Error('INVALID_POPUPS_ACTION'));
  }

  root.studioWindow = {
    spoonLink: spoonLink,
    popups: popups,
    account: account,
    pcMode: pcMode,
    windowHidden: function () { return Promise.resolve(Boolean(root.document && root.document.hidden)); },
    openDiscord: function () { return openTab(LINKS['']); },
    openSupport: function () { return openTab(LINKS.support); },
    openKiugi: function () { return openTab(LINKS.kiugi); },
    openKakao: function () { return KAKAO_OK ? openTab(KAKAO) : Promise.reject(Error(KAKAO_WAIT_TEXT)); },
    kakaoReady: function () { return Promise.resolve(KAKAO_OK); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
