// 서버는 이름만 고른다. 긴 글과 사진 주소는 이 판에 들어 있는 것만 쓴다.
export const LETTERS = Object.freeze({
  bbangtteok: {
    title: "먼치킨 LIVE가 'MUMU Studio'로 새롭게 출발합니다",
    blocks: [
      "안녕하세요. 먼치킨을 개발하고 있는 DJ 한이준입니다.",
      "먼치킨은 제가 직접 방송하며 느낀 불편함에서 시작되었습니다.\n방송 중 꼭 있었으면 했던 기능, 아쉬웠던 부분을 하나씩 만들어 왔고, DJ분들이 조금 더 편하고 즐겁게 방송하시길 바라는 마음은 지금도 변함이 없습니다.",
      "먼치킨 봇은 스푼의 이용약관에 따라 공식 API 승인을 받아, 허용된 범위 안에서 개발해 왔습니다.\n다만 그 범위 안에서는 DJ분들께 꼭 필요하다고 생각한 기능을 모두 담기 어려웠습니다.",
      "그래서 먼치킨 봇은 지금처럼 유지하고, 별도의 프로그램인 'MUMU Studio'를 새로 선보이기로 했습니다.",
      {heading: "MUMU Studio"},
      {src: '/bot/notice/bbangtteok.webp', alt: '개발 중인 MUMU Studio 화면'},
      "먼치킨 봇의 기능에 방송 송출 기능을 더한 프로그램입니다.\n스푼의 공식 API나 승인 없이 독자적으로 개발하였으며, 먼치킨 봇과는 완전히 독립적으로 운영됩니다.",
      {heading: "먼치킨 봇도 새로워집니다"},
      {src: '/bot/notice/bot.webp', alt: '개발 중인 먼치킨 봇 화면'},
      "먼치킨 봇도 이에 맞춰 편의성을 극대화하는 방향으로 업데이트를 준비하고 있습니다.\n필요한 기능을 더 쉽게 찾고, 더 간편하게 설정하실 수 있도록 화면 전체를 새로 다듬고 있습니다.",
      {heading: "이렇게 바뀝니다"},
      {changes: [
        ["먼치킨 LIVE를 사용하시던 분", "MUMU Studio로 자동 업데이트됩니다."],
        ["먼치킨 봇만 사용하시던 분", "기존과 동일하게 이용하실 수 있습니다. MUMU Studio는 출시 후 먼치킨.com에서 내려받으실 수 있습니다."],
        ["먼치킨 봇의 '유용한 도구'에 있던 먼치킨 LIVE", "MUMU Studio 출시와 함께 제공이 종료됩니다."]
      ]},
      {heading: "1월 1일 정식 출시"},
      "정식 출시와 함께 무료 기능과 유료 기능이 구분됩니다.\n유료로 준비했던 기능 중 일부는 무료로 제공해 드릴 예정입니다.\n자세한 내용은 먼치킨.com에서 확인하실 수 있습니다.",
      "MUMU Studio는 곧 업데이트를 통해 찾아뵙겠습니다.\n그동안 먼치킨을 믿고 사용해 주신 모든 분께 진심으로 감사드립니다.",
      "한이준 드림"
    ]
  }
});

// LIVE 본 창의 공통 제목·단추 모양도 이 창 안에서만 초기화한다.
const styles = `
#svp-letter {
  position:fixed; inset:0; z-index:2147483000; display:grid; place-items:center;
  grid-template:minmax(0,1fr) / minmax(0,1fr); padding:24px; background:rgba(18,18,24,.6);
  box-sizing:border-box; color-scheme:light; text-align:left; word-break:keep-all; overflow-wrap:anywhere;
  font:400 16px Pretendard,"Malgun Gothic",sans-serif; letter-spacing:-.01em; color:#1d1d1f;
}
#svp-letter :not(style) {all:unset; display:block; box-sizing:border-box; -webkit-text-fill-color:currentColor}
#svp-letter .letter-sheet {
  width:min(720px,100%); max-height:100%; background:#fff; border-radius:18px;
  display:flex; flex-direction:column; overflow:hidden; box-shadow:0 30px 90px rgba(0,0,0,.35);
  container-type:inline-size; --pad:32px;
}
#svp-letter .letter-head {
  display:flex; gap:20px; align-items:flex-start; justify-content:space-between;
  padding:26px var(--pad) 20px; border-bottom:1px solid #e6e6ea;
}
#svp-letter h2 {font-size:23px; line-height:1.4; font-weight:700; text-wrap:balance}
#svp-letter .letter-body {
  overflow:auto; overscroll-behavior:contain; padding:26px 0 34px var(--pad);
  font-size:16.5px; line-height:1.8; color:#333338;
  scrollbar-width:thin; scrollbar-color:#adb6c2 transparent; scroll-padding:16px;
}
/* 스크롤 막대가 자리를 차지하는 PC에서도 양옆 여백과 줄바꿈을 같게 둔다. */
#svp-letter .letter-body > * {width:calc(100cqw - 2 * var(--pad))}
#svp-letter p {white-space:pre-line; margin:0 0 20px}
#svp-letter h3 {margin:38px 0 14px; font-size:19px; font-weight:700; color:#1d1d1f}
#svp-letter figure {margin:0 0 18px}
#svp-letter figcaption {margin-top:8px; font-size:14px; color:#66666e}
#svp-letter dl {border-top:1px solid #e0e0e5}
#svp-letter dl div {padding:16px 0; border-bottom:1px solid #e0e0e5}
#svp-letter dt {font-weight:700; color:#1d1d1f}
#svp-letter dd {margin:4px 0 0}
#svp-letter button {cursor:pointer; text-align:center; letter-spacing:normal; line-height:normal}
#svp-letter .letter-close, #svp-letter .letter-exit {
  flex:none; width:40px; height:40px; border-radius:10px!important; background:#f2f2f5;
  color:#000; font:400 20px Arial,sans-serif;
}
#svp-letter .letter-close {margin:-4px -8px 0 0}
#svp-letter button:hover {filter:brightness(.95)}
#svp-letter :focus-visible {outline:3px solid #3975ce; outline-offset:2px}
#svp-letter .letter-body:focus-visible {outline-offset:-3px}
#svp-letter .letter-photo {
  width:100%; border:1px solid #dcdce2; border-radius:12px!important;
  overflow:hidden; background:none; cursor:zoom-in;
}
#svp-letter .letter-photo img {width:100%; height:auto; aspect-ratio:8/5; object-fit:contain}
#svp-letter .letter-foot {padding:16px var(--pad) 20px; border-top:1px solid #e6e6ea}
#svp-letter .letter-foot.more {box-shadow:0 -12px 20px -8px #18284124; position:relative}
#svp-letter .letter-ok {
  width:100%; height:52px; border-radius:12px!important; background:#1d1d1f; color:#fff;
  font-size:13.3333px; font-weight:400;
}
#svp-letter .letter-rest {margin:0 auto 12px; min-height:42px; font-weight:600}
#svp-letter .letter-view {position:absolute; inset:0; display:flex; flex-direction:column; align-items:center;
  gap:12px; padding:16px; background:rgba(9,13,20,.94)}
#svp-letter .letter-view button {align-self:flex-end}
#svp-letter .letter-view img {max-width:100%; max-height:100%; min-height:0; object-fit:contain; margin:auto; cursor:zoom-out}
@media (max-width:600px) {
  #svp-letter {padding:0}
  #svp-letter .letter-sheet {--pad:20px; border-radius:0; height:100%}
  #svp-letter .letter-head {padding-top:calc(26px + env(safe-area-inset-top))}
  #svp-letter h2 {font-size:21px}
  #svp-letter .letter-foot {padding-bottom:calc(20px + env(safe-area-inset-bottom))}
  #svp-letter .letter-view {padding:calc(12px + env(safe-area-inset-top)) 6px 12px}
}`;

export function renderLetter(letter, {doc, onClose, labels, snoozeToday}) {
  const previous = doc.activeElement;
  const el = (tag, cls, text) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (cls, text, click) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', click);
    return b;
  };
  const back = el('div', 'svp-mark');
  back.id = 'svp-letter';
  back.setAttribute('role', 'dialog');
  back.setAttribute('aria-modal', 'true');
  back.setAttribute('aria-labelledby', 'svp-title');
  const sheet = el('div', 'letter-sheet');
  const head = el('div', 'letter-head');
  const title = el('h2', null, letter.title);
  title.id = 'svp-title';
  const body = el('div', 'letter-body');
  body.tabIndex = 0;
  const foot = el('div', 'letter-foot');
  let view = null, done = false;

  function close(snoozed = false) {
    if (done) return;
    done = true;
    doc.removeEventListener('keydown', onKey, true);
    back.remove();
    previous?.focus({preventScroll: true});
    onClose?.({acted: false, ...(snoozed ? {snoozed: true} : {})});
  }
  function enlarge(photo, block) {
    const layer = el('div', 'letter-view');
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', block.alt);
    const hide = () => {
      layer.remove();
      sheet.inert = false;
      view = null;
      photo.focus({preventScroll: true});
    };
    const exit = button('letter-exit', '×', hide);
    exit.setAttribute('aria-label', labels.close);
    const img = el('img');
    img.src = block.src;
    img.alt = block.alt;
    layer.addEventListener('click', (e) => { if (e.target !== exit) hide(); });
    layer.append(exit, img);
    back.append(layer);
    view = {exit, hide};
    sheet.inert = true;
    exit.focus();
  }
  const dismiss = button('letter-close', '×', () => close());
  dismiss.setAttribute('aria-label', labels.close);
  head.append(title, dismiss);
  const stops = [dismiss, body];
  for (const block of letter.blocks) {
    if (typeof block === 'string') body.append(el('p', null, block));
    else if (block.heading) body.append(el('h3', null, block.heading));
    else if (block.src) {
      const photo = button('letter-photo', null, () => enlarge(photo, block));
      photo.setAttribute('aria-label', block.alt + ' 크게 보기');
      const img = el('img');
      img.src = block.src;
      img.alt = block.alt;
      photo.append(img);
      const figure = el('figure');
      figure.append(photo, el('figcaption', null, block.alt));
      body.append(figure);
      stops.push(photo);
    } else if (block.changes) {
      const list = el('dl');
      for (const [who, what] of block.changes) {
        const row = el('div');
        row.append(el('dt', null, who), el('dd', null, what));
        list.append(row);
      }
      body.append(list);
    }
  }
  if (snoozeToday) {
    const rest = button('letter-rest', labels.snooze, () => {
      try { snoozeToday(); } catch {}
      close(true);
    });
    foot.append(rest);
    stops.push(rest);
  }
  const go = button('letter-ok', '확인했습니다', () => close());
  stops.push(go);
  foot.append(go);
  function onKey(e) {
    if (e.key !== 'Escape' && e.key !== 'Tab') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      if (view) view.hide();
      else close();
      return;
    }
    if (view) return view.exit.focus();
    const index = stops.indexOf(doc.activeElement);
    stops[(index + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
  }
  sheet.append(head, body, foot);
  back.append(el('style', null, styles), sheet);
  doc.addEventListener('keydown', onKey, true);
  doc.body.append(back);
  const updateEdge = () => {
    const more = body.scrollTop + body.clientHeight < body.scrollHeight - 1;
    foot.className = more ? 'letter-foot more' : 'letter-foot';
  };
  body.addEventListener('scroll', updateEdge);
  updateEdge();
  dismiss.focus();
  return {box: back, close, goButton: go};
}
