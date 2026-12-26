// 한가할 때 다른 메뉴의 화면 조각만 미리 받아 둔다(2026-12-24). 처음 여는 메뉴도 바로 뜨게 한다.
//  자료는 미리 받지 않는다. 켠 뒤 1분, 방송을 시작한 뒤 30초, 시작·저장하는 중, 엔진 답이 늦을 때, 창이 안 보일 때는 쉰다.
//  modulepreload 는 파일을 받아 풀어만 둔다(실행은 그 메뉴를 열 때 한다).
const AFTER_OPEN = 60000, AFTER_LIVE = 30000, SLOW = 250;
const STAGES = ['bank', 'menu', 'letters', 'songs', 'roulette', 'draw', 'pick'];
export const warmFiles = [...STAGES.map(id => 'screens/stage/' + id + '.js'), '../kiugi-home/index.js', '../kiugi-home/views.js'];

// step({live, busy, answered}) 를 상태를 받을 때마다(1초) 부른다. 한 번에 파일 하나씩만 받는다.
export function warmer({files = warmFiles, doc = document, now = () => performance.now(), base = import.meta.url} = {}) {
  const left = [...files], opened = now(); let liveAt = null, wait = false;
  return ({live, busy, answered}) => {
    if (live) liveAt ??= now(); else liveAt = null;
    if (!left.length || wait || busy || doc.hidden || answered > SLOW || now() - opened < AFTER_OPEN || liveAt !== null && now() - liveAt < AFTER_LIVE) return false;
    const link = doc.createElement('link'); link.rel = 'modulepreload'; link.href = new URL('../' + left.shift(), base).href;
    wait = true; link.onload = link.onerror = () => { wait = false; link.remove(); };
    doc.head.append(link); return true;
  };
}
