// 놀이 고양이의 숨쉬기 · 눈 깜빡임을 가볍게(휴대폰만). tools/build-web-screen.mjs 가 ui/play-scenes/player.js 끝에 붙여요.
//  원래(player.css ps-breathe · ps-blink)는 가만히 있는 동안에도 끝없이 돌아서, 브라우저가 1초에 60번 화면을 다시 셈해요.
//  숨은 4.6초 가운데 뒤 45%, 눈은 5.1초 가운데 0.2초만 움직여요. 그래서 움직이는 그 순간에만 움직임을 걸고 나머지는 타이머로 기다려요.
//  모양 · 빠르기 · 쉬는 모습의 네 번은 player.css 와 같아요. 안 보이면(data-paused) 멈춰요.
(() => {
  const BREATH = {every: 4600, from: 2530, frames: [{transform: 'translateY(0)', easing: 'ease-in-out'}, {transform: 'translateY(-4%)', offset: 21 / 45, easing: 'ease-in-out'}, {transform: 'translateY(0)'}]};
  const BLINK = {every: 5100, from: 4590, to: 4794, frames: [{opacity: 1}, {opacity: 0, offset: .25}, {opacity: 0, offset: .75}, {opacity: 1}]};
  function calm(frame, win = window) {
    let stops = [];
    const quiet = () => { stops.forEach((f) => f()); stops = []; };
    const loop = (el, m, skip) => {
      if (!el?.animate) return;
      const times = frame.hasAttribute('data-rest') ? 4 : Infinity;
      let n = 0, timer = 0, now = null;
      const wait = (ms) => { timer = win.setTimeout(move, ms); };
      const move = () => {
        if (!frame.isConnected) return;
        if (!skip()) now = el.animate(m.frames, {duration: (m.to ?? m.every) - m.from});
        if (++n < times) wait(m.every);
      };
      wait(m.from);
      stops.push(() => { win.clearTimeout(timer); now?.cancel(); });
    };
    const start = () => {
      quiet();
      if (frame.hasAttribute('data-paused') || frame.hasAttribute('data-calm')) return;
      loop(frame.querySelector('.mumu-scene'), BREATH, () => false);
      loop(frame.querySelector('.mu-eyes'), BLINK, () => /^(win|safe)$/.test(frame.dataset.mood || ''));
    };
    new win.MutationObserver((list) => {
      // 같은 값을 다시 적은 것(toggleAttribute)은 바뀐 것이 아니에요
      if (list.some((r) => (r.oldValue === null) !== !frame.hasAttribute(r.attributeName))) start();
    }).observe(frame, {attributes: true, attributeOldValue: true, attributeFilter: ['data-paused', 'data-calm', 'data-rest']});
    start();
    return quiet;
  }
  const P = globalThis.PlayScenes;
  if (!P) { globalThis.__catCalm = calm; return; }   // 시험
  const mount = P.mount;
  globalThis.PlayScenes = Object.freeze({...P, mount(el, options) {
    const api = mount(el, options), frame = el.lastElementChild?.shadowRoot?.querySelector('.stage'), quiet = frame && calm(frame);
    return quiet ? {...api, dispose() { quiet(); api.dispose(); }} : api;
  }});
})();
