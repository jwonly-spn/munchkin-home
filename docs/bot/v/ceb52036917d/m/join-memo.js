// 메모해 둔 분이 들어오면 홈의 ‘방금 한 일’에 그 메모를 같이 보여요(2026-12-23, 채팅-20 무무 ‘입장 메모’).
//  메모는 이 화면에만 보이고 채팅으로 보내지 않아요. 입장 줄에는 스푼 번호가 없어서 청취자 목록(directory)의 고유닉 · 봇 번호로 찾아요.
//  목록이 길 수 있어 새로 온 분이 있을 때만, 3분에 한 번까지만 읽어요.
const GAP_MS = 180000;

/** 청취자 목록에서 메모가 있는 분만: 고유닉(또는 jl-번호) → 메모 */
export function memoMap(rows) {
  const map = new Map();
  for (const r of rows || []) {
    const memo = typeof r?.note === 'string' ? r.note.trim() : '';
    if (!memo) continue;
    for (const n of r.numbers || []) map.set('jl-' + n, memo);
    for (const tag of [r.tag, ...(r.accounts || []).map((a) => a?.tag)]) if (tag) map.set(String(tag), memo);
  }
  return map;
}

export function joinMemos({post, now = Date.now}) {
  let notes = new Map(), known = new Set(), room = null, busy = false, last = -Infinity;
  return {
    async sync(accountId, liveId, joins) {
      if (liveId !== room) { room = liveId; notes = new Map(); known = new Set(); last = -Infinity; }
      if (busy || !accountId || !liveId || now() - last < GAP_MS) return;
      const fresh = (joins || []).map((j) => j?.tag).filter((t) => t && !known.has(t));
      if (!fresh.length) return;
      busy = true;
      try {
        const r = await post('/api/live-records?action=directory&account=' + accountId, {});
        if (liveId !== room) return;
        notes = memoMap(r?.rows); fresh.forEach((t) => known.add(t)); last = now();
      } catch { /* 다음 번에 다시 읽어요 */ } finally { busy = false; }
    },
    /** 들어온 분 가운데 메모가 있는 분: 새로 온 차례로 [{name, memo, at}] */
    rows: (joins, max = 3) => (joins || []).filter((j) => notes.has(j?.tag)).slice(0, max).map((j) => ({name: j.nickname, memo: notes.get(j.tag), at: j.at}))
  };
}
