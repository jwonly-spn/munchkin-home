// 먼치킨.com 첫 페이지 새 단장(2026-12-11): ① 첫 화면 ON AIR 채팅(한 줄씩 올라옴 · 멈춤 단추) ② 핵심 기능 10가지 탭 ③ 라이브콜 영상(보일 때만 재생 · 멈춤 단추).
// 움직임 줄이기면 채팅은 멈춘 모습 그대로, 영상은 저절로 틀지 않아요. 스크립트가 꺼져 있으면 채팅은 처음 글만, 기능 10가지는 모두 펼쳐져 보여요.
// 봇 글은 봇 프로그램이 실제로 보내는 기본 글 그대로예요(근거: 기획\사이트개편-20261127\봇-채팅-문구.md). 이름·노래 제목은 모두 지어낸 예시예요.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  // ── ① 첫 화면 채팅 ──
  // who: bot = 먼치킨(매니저) · dj = DJ · 그 밖 = 청취자A~E · st = 상황 설명(채팅이 아님)
  const P = { dj: ['DJ', 'rn-c0', 'DJ'], a1: ['청취자A', 'rn-c1', 'A'], a2: ['청취자B', 'rn-c2', 'B'], a3: ['청취자C', 'rn-c3', 'C'], a4: ['청취자D', 'rn-c6', 'D'], a5: ['청취자E', 'rn-c5', 'E'] };
  // 통장 한 바퀴(실드 · 룰렛 · 뽑기판 · 펀딩 · 메뉴판) → 게임 → 신청곡. 룰렛·뽑기·펀딩·메뉴 내용은 DJ가 미리 정해 둔 것(예시).
  const SCRIPT = [
    ['st', '청취자A가 100스푼을 후원해요'],
    ['bot', '🏦 청취자A님 100스푼 자동 입금!\n💰 잔액 100스푼\n⏰ 이번 방송 안에 안 쓰면 삭제돼요!\n👉 !실드 명령어로 바로 사용하실 수 있어요.'],
    ['a1', '!실드 +100'],
    ['bot', '✅ 실드 +100 적용\n💸 통장 100스푼 차감\n🛡 현재 실드: 100\n🏦 보유 잔액: 0스푼'],
    ['a2', '!룰렛 3'],
    ['bot', '🎯 청취자B님의 기본 룰렛 결과\n1. 노래 한 곡\n2. 꽝\n3. 애교 한 번\n🎟 잔여 기본 룰렛권 0장\n🏦 통장 90스푼 사용 (3회 × 30)\n💰 남은 통장 10스푼'],
    ['a3', '!뽑기 13'],
    ['bot', '🎁 13번 칸 · 청취자C님\n🎉 2등 당첨!\n🎁 복권 2장\n🏦 통장 −30스푼 (남은 510스푼)\n📋 남은 칸 22\n🏆 남은 당첨 5'],
    ['a4', '!펀딩 +100'],
    ['bot', '✅ 새 마이크 +100 적용\n💸 통장 100스푼 차감\n🎯 현재 새 마이크: 3,100\n🏦 보유 잔액: 0스푼'],
    ['a5', '!메뉴 1'],
    ['bot', '🍽 노래 한 곡 사용 완료\n💸 100스푼 차감\n🏦 현재 통장 0스푼'],
    ['dj', '!초성퀴즈'],
    ['bot', '🔤 초성퀴즈 시작!\n1/5 [동물] ㄱㅇㅇ\n👉 정답을 채팅으로 적어 주세요\n🎁 복권 1장'],
    ['a1', '고양이'],
    ['bot', '🎉 정답! 청취자A님이 맞혔어요\n✅ 고양이\n🎟 청취자A님 복권 1장 지급! (보유 1장)'],
    ['a3', '!신청곡 별빛밴드 - 밤하늘 산책'],
    ['bot', '🎵 1번째로 받았어요\n별빛밴드 - 밤하늘 산책'],
  ];
  const row = ([who, text]) => {
    if (who === 'st') return el('p', 'rn-st', text);
    const m = el('div', 'rn-msg' + (who === 'bot' ? ' rn-bot' : '')), body = el('div');
    if (who === 'bot') {
      const i = el('img'); i.src = 'munchkin-64.png'; i.alt = ''; i.width = 28; i.height = 28;
      const w = el('p', 'rn-who', '먼치킨'); w.append(el('span', '', '매니저'));
      body.append(w, el('p', 'rn-bub', text)); m.append(i, body); return m;
    }
    const [name, color, mark] = P[who];
    const av = el('span', 'rn-av ' + color, mark); av.setAttribute('aria-hidden', 'true');
    const w = el('p', 'rn-who', name);
    body.append(w, el('p', 'rn-bub', text)); m.append(av, body); return m;
  };
  const feed = document.getElementById('feed'), pauseBtn = document.getElementById('feed-pause');
  if (feed) {
    let i = 6, timer = null, paused = false, seen = true; // 처음 HTML 에 SCRIPT 앞 6줄이 이미 있어요
    const push = () => {
      const n = row(SCRIPT[i % SCRIPT.length]); i++;
      n.classList.add('rn-in'); feed.append(n);
      while (feed.children.length > 8) feed.firstElementChild.remove();
    };
    const run = () => { if (!timer && !still && !paused && seen && !document.hidden) timer = setInterval(push, 2300); };
    const halt = () => { clearInterval(timer); timer = null; };
    document.addEventListener('visibilitychange', () => (document.hidden ? halt() : run()));
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) run(); else halt(); }).observe(feed);
    if (pauseBtn && !still) {
      pauseBtn.hidden = false;
      pauseBtn.setAttribute('aria-label', '예시 채팅 멈춤');
      pauseBtn.addEventListener('click', () => {
        paused = !paused;
        pauseBtn.setAttribute('aria-pressed', String(paused));
        pauseBtn.textContent = paused ? '재생' : '멈춤';
        pauseBtn.setAttribute('aria-label', paused ? '예시 채팅 재생' : '예시 채팅 멈춤');
        if (paused) halt(); else run();
      });
    }
    run();
  }

  // ── ② 핵심 기능 10가지 탭 ──
  const tablist = document.getElementById('feat-tabs');
  if (tablist) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    let timers = [];
    const replay = (panel) => {
      timers.forEach(clearTimeout); timers = [];
      const chat = panel.querySelector('[data-chat]'); if (!chat || still) return;
      const rows = [...chat.children];
      rows.forEach((r) => { r.style.visibility = 'hidden'; r.classList.remove('rn-in'); });
      rows.forEach((r, k) => timers.push(setTimeout(() => { r.style.visibility = ''; r.classList.add('rn-in'); }, 120 + k * 480)));
    };
    const show = (idx, play) => {
      tabs.forEach((t, k) => { const on = k === idx; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; panels[k].hidden = !on; });
      if (play) replay(panels[idx]);
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => show(k, true)));
    tablist.addEventListener('keydown', (e) => {
      const cur = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const next = { ArrowRight: cur + 1, ArrowDown: cur + 1, ArrowLeft: cur - 1, ArrowUp: cur - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next == null) return;
      e.preventDefault();
      const n = (next + tabs.length) % tabs.length;
      show(n, true); tabs[n].focus();
    });
    // 주소 끝에 #탭 이름(…#p-bank)이 있으면 그 탭부터
    const from = panels.findIndex((p) => p && '#' + p.id === location.hash);
    show(from >= 0 ? from : 0, false);
  }

  // ── ③ 라이브콜 영상 ──
  const video = document.getElementById('live-video'), vBtn = document.getElementById('live-pause');
  if (video) {
    video.muted = true;
    let user = '';
    if (still) video.pause();
    if (vBtn) {
      vBtn.hidden = false;
      const paint = () => { vBtn.textContent = video.paused ? '재생' : '멈춤'; vBtn.setAttribute('aria-pressed', String(video.paused)); vBtn.setAttribute('aria-label', '라이브콜 영상 ' + (video.paused ? '재생' : '멈춤')); };
      vBtn.addEventListener('click', () => { if (video.paused) { user = 'play'; video.play().catch(() => {}); } else { user = 'pause'; video.pause(); } });
      video.addEventListener('play', paint); video.addEventListener('pause', paint); paint();
    }
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { if ((!still || user === 'play') && user !== 'pause') video.play().catch(() => {}); }
      else if (!video.paused) video.pause();
    }, { threshold: 0.3 }).observe(video);
  }
})();

// 이용권 상품 안내 접기(12/11 검토 — 휴대폰에서 글이 화면 4장이라 질문·시작 단추가 너무 멀었다): 글은 그대로, 휴대폰만 접어 둔다.
// PC(넓은 화면)는 처음부터 펼침 · 주소가 #goods 나 그 안을 가리키면 펼침.
(() => {
  const fold = document.getElementById('goods-fold');
  if (!fold) return;
  const wide = window.matchMedia('(min-width: 901px)');
  const want = () => { const id = location.hash.slice(1); return id && (id === 'goods' || fold.querySelector('#' + CSS.escape(id))); };
  if (wide.matches || want()) fold.open = true;
  window.addEventListener('hashchange', () => { if (want()) fold.open = true; });
})();

// 머리줄 [PC 먼치킨 받기]: 첫 화면에 같은 큰 단추가 보이는 동안은 테두리, 지나 내리면 빨강(빨간 주 단추는 한 화면에 하나만)
(() => {
  const hero = document.querySelector('.rn-hero');
  if (!hero || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([e]) => document.body.classList.toggle('rn-past-hero', !e.isIntersecting), { rootMargin: '-120px 0px 0px 0px' });
  io.observe(hero);
})();

// 휴대폰 머리줄: 아래로 내리면 숨기고 위로 올리면 다시 보이기(화면을 늘 13% 가리던 것)
(() => {
  const small = window.matchMedia('(max-width: 720px)');
  let last = window.scrollY, ticking = false;
  const run = () => {
    ticking = false;
    const y = window.scrollY, d = y - last;
    if (!small.matches || y < 120) document.body.classList.remove('rn-top-hide');
    else if (d > 6) document.body.classList.add('rn-top-hide');
    else if (d < -6) document.body.classList.remove('rn-top-hide');
    if (Math.abs(d) > 6) last = y;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
  // 메뉴 안으로 초점이 오면 늘 보이게
  document.querySelector('.rn-top')?.addEventListener('focusin', () => document.body.classList.remove('rn-top-hide'));
})();
