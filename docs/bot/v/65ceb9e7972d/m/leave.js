// [방송에서 나가기] — 봇이 이번 방송에서만 나가요. 다음 방송에는 저절로 들어와요(12/23 모바일 팀장).
// 약속: GET /web/me → leave:{can, left, liveId} · POST /web/leave {liveId} 나가기 · {liveId, back:true} 다시 들어오기 · 방송 번호가 다르면 409.
// 끄기(setOn(false))나 /api/stop 은 쓰지 않아요(다음 방송에도 안 들어오게 돼요).

// 처음 나가기를 누른 방송과 계정을 확인 때까지 고정해요. 방송 전환 중 두 답이 다르면 기다려요.
export function leaveTarget(me, bot) {
  const leave = me?.leave, id = leave?.liveId ?? bot?.liveId;
  if (!leave?.can || id == null || bot?.accountId == null || (bot.liveId != null && String(bot.liveId) !== String(id))) return null;
  return {account: String(bot.accountId), id};
}
export function sameLeave(target, me, bot) {
  const cur = leaveTarget(me, bot);
  return !!target && !!cur && target.account === cur.account && String(target.id) === String(cur.id);
}

export const ASK = '먼치킨이 이번 방송에서 나갈까요?<br>다음 방송에는 다시 들어와요.';

/**
 * send(body) → Response 같은 것({ok, status, json()}).
 * - 답이 오기 전 또 누르면 같은 약속을 돌려줘요(한 번만 가요).
 * - 실패하면 던져요. 화면은 서버가 확인한 값으로만 바꿔요(실패한 나가기가 나간 것처럼 보이지 않아요).
 */
export function makeLeaver(send) {
  let running = null;
  return {
    get busy() { return !!running; },
    run(liveId, back = false) {
      if (running) return running;
      running = (async () => {
        let res;
        try { res = await send(back ? {liveId, back: true} : {liveId}); }
        catch { throw Object.assign(Error('연결이 끊겨 하지 못했어요. 잠깐 뒤 다시 눌러 주세요.'), {code: 'NET'}); }
        const body = await Promise.resolve(res.json?.()).catch(() => ({})) || {};
        if (res.status === 409) throw Object.assign(Error('방송이 바뀌었어요. 화면을 새로 볼게요.'), {code: 'MOVED'});
        if (!res.ok) throw Object.assign(Error(typeof body.error === 'string' && /[가-힣]/.test(body.error) ? body.error : '하지 못했어요. 잠깐 뒤 다시 눌러 주세요.'), {code: 'FAIL'});
        const leave = body.leave;
        if (body.ok === false || leave?.left !== !back || (!back || leave.liveId != null) && String(leave.liveId) !== String(liveId)) {
          throw Object.assign(Error('방송 상태를 확인하고 있어요.'), {code: 'UNCERTAIN'});
        }
        return {leave, ...(typeof body.state === 'string' ? {state: body.state, stateText: body.stateText} : {})}; // /web/me 에 그대로 덮어요
      })().finally(() => { running = null; });
      return running;
    }
  };
}

/** 방송 중 화면 맨 아래 단추 줄(시안: [최초 박제판] [방송에서 나가기]). 서버는 들어가 있으면 can, 내보낸 방송이 하는 중이면 left 만 참으로 줘요(둘이 같이 참인 일은 없어요). */
export function footHtml(leave, busy, I) {
  const first = `<button class="btn out" data-act="firstboard">${I.Image}최초 박제판</button>`;
  if (!leave || (leave.can !== true && leave.left !== true)) return `<section class="sec" style="border:0">${first}</section>`;
  const two = leave.left
    ? `<button class="btn out" data-act="leaveBack"${busy ? ' aria-busy="true" disabled' : ''}>${I.Enter}${busy ? '들어가는 중…' : '다시 들어오기'}</button>`
    : `<button class="btn out" data-act="leaveAsk"${busy ? ' aria-busy="true" disabled' : ''}>${I.LogOut}방송에서 나가기</button>`;
  return `<section class="sec" style="border:0"><div class="pairs">${first}${two}</div></section>`;
}
