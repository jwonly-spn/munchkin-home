// 먼치킨 모바일 — 화면 파일을 못 받았을 때(2026-12-24). 모듈은 하나만 빠져도 통째로 안 돌아서 하얀 화면이 돼요.
// 이 파일만 판 폴더(/bot/v/<판>/) 밖 제자리에 있어요: 오래된 html 이 이미 지워진 판을 가리켜도 이 파일은 와서 새 html 을 받아요. 처음 화면과 매니저 초대 화면에도 있어요.
// 브라우저가 ‘못 받았다 · 짝이 안 맞는다’고 알릴 때만 움직여요. 시간은 재지 않아요 → 느린 휴대폰에서 받는 중에 잘못 뜨지 않아요.
//  처음: 저절로 한 번만 다시 받아요(공개 직후라 옛 파일이 섞였으면 저장된 파일도 새로 받아요). 몇 초가 걸렸든 화면이 다 열리기 전에는 두 번 하지 않아요. 그래도 안 되면 처음 화면(gate.js)과 같은 모양으로 알려요.
(function (win) {
  'use strict';
  var doc = win.document, KEY = 'mk_screen_again', busy = false, opened = false;
  // 크롬 · 파이어폭스 · 사파리가 ‘그 파일에 그 이름이 없다’고 하는 글
  var OLD = /does not provide an export|doesn't provide an export|Importing binding name|import not found|ambiguous indirect export/i;
  function drawn() { var app = doc.getElementById('app'); return Boolean(app && app.childElementCount); }
  function tried() {   // 마지막으로 다 열린 뒤에 이미 다시 받아 봤나. 적어 둘 수 없으면 되풀이하지 않게 해 봤다고 봐요
    try { if (win.sessionStorage.getItem(KEY)) return true; win.sessionStorage.setItem(KEY, '1'); return false; } catch (e) { return true; }
  }
  function files() {
    try { return win.performance.getEntriesByType('resource').map(function (r) { return r.name; }).filter(function (u, i, all) { return u.indexOf(win.location.origin + '/') === 0 && /\.(js|css)$/.test(u.split('?')[0]) && all.indexOf(u) === i; }); } catch (e) { return []; }
  }
  // 이어지지 않은 채 새로 고치면 브라우저의 오류 화면이 돼요 → 화면 글이 받아질 때만 새로 고쳐요
  function reload(old) {
    return win.fetch(win.location.href, {cache: 'reload'}).then(function (r) {
      if (!r.ok) throw Error('화면을 못 받음');
      return old ? Promise.all(files().map(function (u) { return win.fetch(u, {cache: 'reload'}); })) : null;
    }).then(function () { win.location.reload(); });
  }
  win.MUNCHKIN_RENEW = reload;   // 새 판 안내의 [다시 열기]를 눌렀을 때(m/late.js)
  function make(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function show(old) {
    var gate = doc.getElementById('gate'), wait = gate && gate.firstElementChild && gate.firstElementChild.className === 'g-wait';
    if (drawn() || (gate && !wait) || (opened && !doc.getElementById('app'))) return;
    if (wait) gate.parentNode.removeChild(gate);   // 처음 화면이 ‘여는 중’에 멈춰 있던 것
    ['theme', 'gate'].forEach(function (n) { var l = make('link'); l.rel = 'stylesheet'; l.href = n === 'gate' ? '/bot/v/476f00c527e3/web/gate.css' : '/bot/v/476f00c527e3/wg-theme.css'; doc.head.appendChild(l); });
    var box = make('main', 'g-wrap'), card = make('section', 'g-card'), lead = make('p', 'g-lead', '인터넷이 잠깐 끊긴 것 같아요. [다시 불러오기]를 눌러 주세요.'), btn = make('button', 'g-btn', '다시 불러오기');
    box.id = 'gate'; box.setAttribute('role', 'alert'); btn.type = 'button';
    btn.onclick = function () { btn.disabled = true; lead.textContent = '다시 받고 있어요.'; reload(old).catch(function () { btn.disabled = false; lead.textContent = '아직 받지 못했어요. 인터넷을 확인한 뒤 다시 눌러 주세요.'; }); };
    card.appendChild(make('h1', 'g-h1', '화면을 다 받지 못했어요')); card.appendChild(lead); card.appendChild(btn); box.appendChild(card);
    var dock = doc.getElementById('muChatDock'); if (dock) dock.hidden = true;
    doc.body.setAttribute('data-program', 'bot'); doc.body.className = 'web-gate'; doc.body.insertBefore(box, doc.body.firstChild);
    win.addEventListener('online', function () { if (!btn.disabled) btn.onclick(); }, {once: true});
  }
  function failed(old) {
    if (busy) return;
    busy = true;
    if (opened || drawn() || tried()) return show(old);   // 이미 보이는 화면은 저절로 다시 열지 않아요
    reload(old).catch(function () { show(old); });
  }
  win.addEventListener('error', function (e) {
    var t = e && e.target;
    if (t && t.tagName === 'SCRIPT') { if (t.type === 'module') failed(false); return; }
    if (OLD.test((e && e.message) || '')) failed(true);
  }, true);
  // load 는 모듈을 다 받아 돌린(또는 못 받은) 뒤에 와요. 못 받은 것 없이 왔으면 다 열린 것이라 적어 둔 것을 지워요
  win.addEventListener('load', function () { if (busy) return; opened = true; try { win.sessionStorage.removeItem(KEY); } catch (e) { /* 못 지우면 다음에는 안내부터 보여요 */ } });
})(window);
