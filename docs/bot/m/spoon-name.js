// 스푼 계정 이름 채우기(2026-12-23): 휴대폰 봇의 기록은 스푼 번호가 아니라 회원 자리로 열려서 봇이 /api/status 의 계정 이름을 비워 보내요.
// 그러면 설정 › 계정이 연결한 DJ에게도 ‘아직 연결하지 않았어요’라고 해요. 서버(/web/me)가 아는 이름을 그 빈칸에만 넣어요.
export function withSpoonName(state, me) {
  const account = state?.bridge?.account, spoon = me?.spoon;
  if (!account || account.nickname || spoon?.linked !== true || spoon.wrongAccount === true || spoon.relink === true) return state;
  return {...state, bridge: {...state.bridge, account: {...account, nickname: spoon.nickname || '스푼 계정', tag: account.tag ?? spoon.tag ?? null}}};
}

/** /api/status 답에만 이름을 채워요. 다른 물음과 실패한 답은 그대로예요 */
export const nameFetch = (real, me) => async (src, init) => {
  const res = await real(src, init);
  if (typeof src !== 'string' || !/^\/api\/status(?:$|\?)/.test(src) || !res.ok) return res;
  try {
    const state = await res.clone().json(), next = withSpoonName(state, me());
    return next === state ? res : new Response(JSON.stringify(next), {status: res.status, headers: {'content-type': 'application/json'}});
  } catch { return res; }
};
