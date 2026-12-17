// 첫 화면 후원 예시는 처음부터 결과까지 한눈에 보여요.
// 기능 탭의 채팅과 라이브콜 영상은 움직임 줄이기 설정을 따라요.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 연말 무료 체험은 한국 시각으로 1월 1일 전까지만 안내해요.
  if (Date.now() < Date.parse('2027-01-01T00:00:00+09:00')) {
    for (const line of document.querySelectorAll('[data-trial]')) line.hidden = false;
  }

  // 핵심 기능 10가지 탭
  // 제품별 미리보기는 dj.js에서 처리해요.
  // 라이브콜 영상
  const video = document.getElementById('live-video'), vBtn = document.getElementById('live-pause');
  if (video) {
    video.muted = true;
    let user = '';
    if (still) video.pause();
    if (vBtn) {
      vBtn.hidden = false;
      const paint = () => { vBtn.textContent = video.paused ? '재생' : '멈춤'; vBtn.setAttribute('aria-label', '라이브콜 영상 ' + (video.paused ? '재생' : '멈춤')); };
      vBtn.addEventListener('click', () => { if (video.paused) { user = 'play'; video.play().catch(() => {}); } else { user = 'pause'; video.pause(); } });
      video.addEventListener('play', paint); video.addEventListener('pause', paint); paint();
    }
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { if ((!still || user === 'play') && user !== 'pause') video.play().catch(() => {}); }
      else if (!video.paused) video.pause();
    }, { threshold: 0.3 }).observe(video);
  }
})();

// 상품 안내는 접어 두고, 세부 항목으로 바로 가면 펼쳐요.
(() => {
  const fold = document.getElementById('goods-fold');
  if (!fold) return;
  const want = () => { const id = location.hash.slice(1); return id && (id === 'goods' || fold.querySelector('#' + CSS.escape(id))); };
  if (want()) fold.open = true;
  window.addEventListener('hashchange', () => { if (want()) fold.open = true; });
})();

// 첫 화면을 지나면 머리줄에도 모바일과 PC 받기 단추를 보여 줘요.
(() => {
  const hero = document.querySelector('.rn-hero');
  if (!hero || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([e]) => document.body.classList.toggle('rn-past-hero', !e.isIntersecting), { rootMargin: '-120px 0px 0px 0px' });
  io.observe(hero);
})();

// 휴대폰 머리줄: 아래로 내리면 숨기고 위로 올리면 다시 보이기(화면을 늘 13% 가리던 것)
(() => {
  const small = window.matchMedia('(max-width: 720px)');
  const header = document.querySelector('.rn-top'), pay = document.getElementById('pay');
  let last = window.scrollY, ticking = false;
  const run = () => {
    ticking = false;
    const y = window.scrollY, d = y - last;
    // 이용권으로 바로 이동한 뒤에는 메뉴가 보이게 해요.
    const atPay = location.hash === '#pay' && Math.abs(pay.getBoundingClientRect().top - header.offsetHeight) < 2;
    if (!small.matches || y < 120 || atPay) document.body.classList.remove('rn-top-hide');
    else if (d > 6) document.body.classList.add('rn-top-hide');
    else if (d < -6) document.body.classList.remove('rn-top-hide');
    if (Math.abs(d) > 6) last = y;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
  // 메뉴 안으로 초점이 오면 늘 보이게
  header?.addEventListener('focusin', () => document.body.classList.remove('rn-top-hide'));
})();
