// 작은 창이 떠 있는 동안만 놀이 값을 1초마다 받아요(frame.js second 가 1초마다 불러요). 앞 답을 기다리는 동안과 화면이 안 보일 때는 쉬어요.
export function makePulse({open, busy, hidden, read, done}) {
  let going = false;
  return async function pulse() {
    if (going || busy() || hidden() || !open()) return false;
    going = true;
    try { done(await read()); return true; } catch { return false; /* 끊긴 것은 tick 이 알려요 */ } finally { going = false; }
  };
}
