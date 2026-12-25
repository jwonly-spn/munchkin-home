// 위에 뜨는 끊김 띠의 글(12/25): 먼치킨 모바일을 업데이트하느라 봇이 잠깐 나갔으면 끊김이 아니라 업데이트라고 알려요.
//  서버가 꺼지고 켜지는 동안 하는 짧은 답에 updating 표시가 있어요(server/webbot/api.mjs). web-shim 이 받으면 'mk-updating' 으로 알려 줘요.
//  1분이 지나도 안 돌아오면 끊김 글로 바꿔요. 표시를 못 받은 진짜 끊김은 두 번 놓친 뒤에 끊김 글이에요.
export const UPDATE_LINE = '업데이트하고 있어요. 1분 안에 돌아와요.', LOST_LINE = '인터넷이 끊겼어요. 다시 이어지면 저절로 새로 보여요.';
export const UPDATE_MS = 60000;
export function makeAwayLine({show, now = Date.now, setT = setTimeout, clearT = clearTimeout}) {
  let misses = 0, since = null, timer = null;
  const draw = () => show(since != null && now() - since < UPDATE_MS ? UPDATE_LINE : since != null || misses >= 2 ? LOST_LINE : '');
  return {
    lost(yes) {
      misses = yes ? misses + 1 : 0;
      if (!yes) { since = null; clearT(timer); }
      draw();
    },
    updating() {
      if (since == null) { since = now(); timer = setT(draw, UPDATE_MS); }
      draw();
    }
  };
}
