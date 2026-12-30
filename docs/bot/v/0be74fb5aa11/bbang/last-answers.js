// 지난 답(2026-12-24): 메뉴를 다시 열 때 마지막에 받은 답을 먼저 보여 주고, 뒤에서 새로 받아 바뀐 것만 고친다.
//  이 파일은 다른 화면 코드를 불러오지 않는다(봇 · 무무 · 모바일이 그대로 같이 쓴다). 창 메모리에만 두고 어디에도 저장하지 않는다.
//
//  const last = lastAnswers({who: () => [회원, 스푼 계정, 기록 세대, 방송 번호]});
//  const {dropped} = await last.open(주소, () => request(주소), (답, {old, same}) => 그리기);
//   · who 가 null 을 주면(로그인 전 등) 담지도 보여 주지도 않는다. 값이 하나라도 달라지면 담은 것을 모두 버린다.
//   · old: 지난 답이다 → 돈을 바꾸는 단추는 잠가 둔다. same: 새 답이 지난 답과 똑같다 → 다시 그리지 않고 단추만 푼다.
//   · dropped: 기다리는 사이 사람이나 기록이 바뀌어 이 답을 버렸다(그리지 않았다). 화면이 아직 열려 있으면 다시 부른다.
//  last.forget()  모두 버린다: 로그아웃 · 401 · 다른 회원 · 되돌리기. 이미 보낸 부탁의 답은 늦게 와도 보이지 않고 담기지 않는다.
//  last.changed() 무엇을 저장했다: 담은 것은 버리지만, 기다리던 답은 그 화면에 그대로 보인다(저장 전 값일 수 있어 담지는 않는다).
//  last.check()   who 가 바뀌었는지 지금 본다. 상태를 새로 받을 때마다 부르면 바뀐 바로 그때 버린다.
export function lastAnswers({who, max = 24, bytes = 3_000_000} = {}) {
  if (typeof who !== 'function') throw Error('누구의 기록인지 알려 주는 who 가 필요해요.');
  const kept = new Map();                    // 주소 → 답 글자. 글자로 두면 화면이 받은 값을 고쳐도 담은 것은 그대로다
  let era = 0, writes = 0, size = 0, seen = null;
  const empty = () => { kept.clear(); size = 0; };
  const forget = () => { era++; empty(); };
  const changed = () => { writes++; empty(); };
  // 하나라도 비어 있으면(undefined) 누구 것인지 모르는 것으로 본다
  const check = () => {
    const now = who(), id = Array.isArray(now) && now.length && !now.includes(undefined) ? JSON.stringify(now) : null;
    if (id !== seen) { seen = id; forget(); }
    return id;
  };
  const remove = path => { const text = kept.get(path); if (text !== undefined) { size -= text.length; kept.delete(path); } };
  const keep = (path, text) => {
    remove(path);
    if (text === undefined || text.length > bytes) return;
    kept.set(path, text); size += text.length;
    while (kept.size > max || size > bytes) remove(kept.keys().next().value);
  };
  async function open(path, load, show) {
    const id = check(), startedEra = era, startedWrites = writes, before = id === null ? undefined : kept.get(path);
    if (before !== undefined) { kept.delete(path); kept.set(path, before); show(JSON.parse(before), {old: true, same: false}); }
    const value = await load();
    check();
    if (era !== startedEra) return {dropped: true};
    const text = id === null ? undefined : JSON.stringify(value);
    if (id !== null && writes === startedWrites) keep(path, text);
    show(value, {old: false, same: before !== undefined && text === before});
    return {dropped: false};
  }
  return {open, forget, changed, check, has: path => check() !== null && kept.has(path), get size() { return size; }, get count() { return kept.size; }};
}
