// 신기능 팝업에 넣는 핀볼 룰렛 장면. 판(pinball.js)은 팝업이 뜰 때에야 받아서 앱을 켤 때는 무거워지지 않아요.
export function pinballFilm(cv, opt) {
  let play = null, off = false;
  import('./pinball-reel.js').then((m) => { if (!off) play = m.reel(cv, opt); }).catch((e) => { console.error(e); cv.remove(); });
  return {stop() { off = true; play?.stop(); }};
}
