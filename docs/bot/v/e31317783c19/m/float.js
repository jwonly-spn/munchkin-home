// 상황판 [다른 앱 위에 띄우기] — 안드로이드 크롬의 영상 작은 창(기획\봇모바일-20261223\작은창-조사.md '만들 때 지킬 것').
//  · 소리 트랙 없음. 영상 파일 없이 작은 캔버스를 1초에 한 번만 그려요.
//  · 남은 초는 서버가 준 끝나는 시각(until)으로 셈해요.
//  · 되는지는 webkitSupportsPresentationMode 와 실제로 띄운 결과로 봐요. pictureInPictureEnabled 만 믿지 않아요.
const W = 480, H = 270;

export function canFloat(win = window) {
  const doc = win.document, nav = win.navigator || {};
  if (!/Android/i.test(nav.userAgent || '')) return false;
  if (!doc.pictureInPictureEnabled) return false;
  const v = doc.createElement('video');
  if (typeof v.requestPictureInPicture !== 'function') return false;
  if (typeof v.webkitSupportsPresentationMode === 'function' && !v.webkitSupportsPresentationMode('picture-in-picture')) return false;
  const c = doc.createElement('canvas');
  return typeof c.captureStream === 'function';
}

// read() → {title, left, main, sub} 또는 null(놀이 끝)
export function startFloat({doc = document, read, colors, onEnd}) {
  const canvas = doc.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const video = doc.createElement('video');
  video.muted = true; video.playsInline = true; video.setAttribute('aria-hidden', 'true');
  video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';
  doc.body.appendChild(video);
  let timer = 0, stopped = false;
  const fit = (text, max, size, weight) => {
    let s = size;
    do { g.font = `${weight} ${s}px Pretendard,"Malgun Gothic",sans-serif`; s -= 2; } while (g.measureText(text).width > max && s > 14);
  };
  const draw = () => {
    const now = read();
    if (!now) { stop(); return; }
    const c = colors();
    g.fillStyle = c.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = c.sub; fit(now.title, W - 140, 30, 650); g.textBaseline = 'top'; g.fillText(now.title, 24, 22);
    if (now.left != null) { g.fillStyle = c.text; g.font = '750 44px Pretendard,sans-serif'; const t = now.left + '초'; g.fillText(t, W - 24 - g.measureText(t).width, 16); }
    g.fillStyle = c.text; fit(now.main || '', W - 48, 64, 750); g.fillText(now.main || '', 24, 96);
    g.fillStyle = c.sub; fit(now.sub || '', W - 48, 32, 600); g.fillText(now.sub || '', 24, 196);
  };
  function stop() {
    if (stopped) return; stopped = true;
    clearInterval(timer);
    if (doc.pictureInPictureElement === video) doc.exitPictureInPicture().catch(() => {});
    try { video.srcObject?.getTracks().forEach((t) => t.stop()); } catch { /* 그대로 */ }
    video.remove();
    onEnd?.();
  }
  draw();
  const stream = canvas.captureStream(1);
  video.srcObject = stream;
  video.addEventListener('leavepictureinpicture', stop);
  const ready = video.play().then(() => video.requestPictureInPicture()).then(() => {
    timer = setInterval(draw, 1000);
    return stop;
  }, (e) => { stopped = true; video.remove(); throw e; });
  return {ready, stop};
}
