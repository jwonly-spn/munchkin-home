// 튜토리얼(2026-10-25 사용자 "모든 탭에 해당 기능의 튜토리얼 보기 — 버튼을 누르면 게임 튜토리얼 보듯이 '이 버튼은 어떤 거, 이 버튼은 어떤 거,
//  이런 식으로 사용해 보세요' — 다음 버튼 누르면서").
//  - 화면 전체를 어둡게 하고 단추·칸 하나를 밝게 비춘 뒤 옆에 설명 카드([이전]·[다음]/[끝]·[건너뛰기], 3 / 8). ←·→·Enter·Esc 로도.
//  - <dialog>(showModal)로 띄운다: 아래 화면은 눌리지 않고, 송출 창은 대화 상자가 열리면 시청 화면(진짜 스푼 화면)을 저절로 내린다.
//  - 단계: 봇 = 화면마다 직접 쓴 설명(홈·상황판) + 그 밖의 화면은 칸 제목·안내 글로 저절로 만든다(모든 화면). 송출 = 창 전체 + 지금 연 설정 탭.
//  - 비출 것이 화면에 없으면 그 단계는 건너뛴다(기능이 꺼져 있거나 판이 달라도 깨지지 않게). 엔진에 묻는 것은 없다.
const clean = (t, max = 150) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
const visible = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
// 단계의 대상 찾기: sel(CSS) · text(그 글자가 든 것만) · el(이미 찾은 요소)
function target(step, root = document) {
  if (step.el) return visible(step.el) ? step.el : null;
  if (!step.sel) return null;
  for (const el of root.querySelectorAll(step.sel)) if ((!step.text || clean(el.textContent, 400).includes(step.text)) && visible(el)) return el;
  return null;
}

// ── 봇 프로그램(방송 관리 창) ──
// 2026-11-19 화이트 갤러리: 봇 프로그램(body[data-program=bot])은 왼쪽 줄·윗줄이 달라 그 판의 단계를 따로 둔다(화면에 없는 단계는 저절로 건너뛴다). 통합판의 글은 예전 그대로.
const BOT_COMMON = [
  {sel: 'body[data-program=bot] .desk-nav', title: '왼쪽 줄', body: '방송(상황판)·콘텐츠·인사·소리·청취자·설정으로 바로 가요. 맨 위 로고를 누르면 홈이에요. 아이콘에 마우스를 올리면 그 묶음의 화면이 모두 보여요. 키우기·추억앨범·유용한 도구도 한 번에 열려요.'},
  {sel: '.desk-nav-find', title: '찾기', body: '모든 화면을 묶음별로 한눈에 봐요. 맨 위 찾기 칸에 "룰렛"처럼 적어도 돼요. 키보드 Ctrl+K 로도 열려요.'},
  {sel: 'body:not([data-program=bot]) .desk-nav', title: '왼쪽 줄', body: '홈·방송 중(상황판)·콘텐츠·청취자·인사·소리·설정으로 바로 가요. 아이콘에 마우스를 올리면 그 묶음의 화면이 모두 보여요. 아래쪽 키우기·추억앨범도 한 번에 열려요.'},
  {sel: '.desk-nav-item', text: '전체 메뉴', title: '전체 메뉴', body: '모든 화면을 묶음별로 한눈에 봐요. 맨 위 찾기 칸에 "룰렛"처럼 적어도 돼요. 키보드 Ctrl+K 로도 열려요.'},
  {sel: '.desk-nav-item', text: '추억앨범', title: '추억앨범', body: '내 방송의 박제판·추억을 모아 두는 나만의 사이트예요. 여기서 신청하고, 최초 박제판이 저절로 올라가는지 봐요.'},
  // 유용한 도구(2026-11-28, 봇 프로그램만): 추억앨범 바로 아래 칸
  {sel: '.desk-nav-item', text: '유용한 도구', title: '유용한 도구', body: '먼치킨 LIVE와 SoundDeck(효과음판)을 받는 곳이에요. 먼치킨 이용권에 함께 드리는 무료 덤이에요.'},
  {sel: '.ch-rail', title: '봇 연결', body: '봇이 방송에 안 들어오거나 "스푼 다시 연결"이 필요할 때 눌러요. 고칠 일이 있으면 빨간 점이 떠요. 한 번 누르면 하는 방법까지 안내해요.'},
  {sel: '.desk-help-btn', title: '도움', body: '처음 준비 순서를 보는 [사용 안내]와, 기능 쓰는 법을 묻는 [물어보기]가 여기 있어요.'},
  {sel: '#wg-seat', title: '방송 중 표시', body: '방송 중이면 빨간 ON AIR 등과 방송 시간이 보여요. 마우스를 올리면 입장 알림·매니저·봇 채팅 상태가 나와요. 옆의 노란 점은 손볼 일이 있다는 뜻이에요.'},
  {sel: '#bot-studio-open', title: '송출(PC 방송)', body: 'PC로 방송할 때 쓰는 먼치킨 LIVE를 열어요. 켜져 있으면 송출 상태가 여기 보이고, 누르면 송출 창이 앞으로 와요.'},
  {sel: '#bot-state', title: '봇 상태', body: '지금 봇이 어떤지 한마디로 보여 줘요(방송 기다리는 중 · 방송 중 · 연결 안 됨 …). 누르면 스푼 연결 화면으로 가요.'},
  {sel: '#bot-sound', title: '소리 상태', body: '효과음·TTS가 이 PC에서 나오는지 알려 줘요. 빨간색이면 눌러서 확인해요.'},
  {sel: '#bot-sounds', title: '소리 정지', body: '지금 나오는 효과음·TTS를 모두 멈춰요. 키보드 Ctrl+. 도 같아요.'},
  {sel: '#bot-pause', title: '봇 멈추기', body: '봇이 같은 글을 되풀이하거나 이상하게 답하면 여기서 바로 멈춰요. 실수로 멈추지 않게 두 번 눌러요. 멈춘 동안은 [봇 다시 켜기]로 바뀌어요.'},
  {sel: '#bot-chat-toggle', title: '채팅 보기', body: '오른쪽에 방송 채팅 칸을 열어요. 채팅을 보면서 봇 이름으로 글도 보낼 수 있어요.'},
  {sel: 'body[data-program=bot] #pin-page', title: '즐겨찾기', body: '지금 화면을 즐겨찾기에 넣으면 ⋯ 더 보기 안에 모여 있어서 거기서 한 번에 와요.'},
  {sel: 'body:not([data-program=bot]) #pin-page', title: '즐겨찾기', body: '지금 화면을 즐겨찾기에 넣으면 위쪽에 단추로 남아 한 번에 와요. 자리가 모자라면 남는 것은 [+n] 단추 안에 모여요.'},
  // 운영자 메시지(2026-11-28 op-messages-ui.js — 봇 프로그램만): ⋯ 바로 앞 봉투 단추
  {sel: '#opm-open', title: '운영자 메시지', body: '먼치킨 운영자가 보낸 메시지를 최근 7일 것까지 다시 봐요. 안 읽은 메시지가 있으면 파란 숫자가 보여요. 다 읽었으면 [확인했어요]를 눌러요.'},
  {sel: 'body[data-program=bot] #more-toggle', title: '더 보기 ⋯', body: '내 계정 · 간단 모드 · 화면 밝게/어둡게 · 즐겨찾기 · 튜토리얼 · 백업 · 문제 보고 파일 만들기가 여기 있어요.'},
  {sel: 'body:not([data-program=bot]) #more-toggle', title: '더 보기 ⋯', body: '어두운 화면 · 화면 크게 보기 · 백업 · 문제 보고 파일 만들기가 여기 있어요.'},
];
const BOT_PAGES = {
  // 유용한 도구(2026-11-28 — toolbox-ui.js): 카드 두 장 · 무료 덤 줄
  toolbox: [
    {sel: '.tbx-cards', title: '받을 수 있는 도구', body: '먼치킨 LIVE는 PC에서 바로 스푼 방송을 켜요. SoundDeck 은 단축키 한 번으로 효과음과 배경 음악을 틀어요. [받기]를 누르면 브라우저에서 먼치킨.com 이 열려요.'},
    {sel: '.tbx-bonus', title: '무료 덤', body: '유용한 도구는 먼치킨 이용요금과 별개로 드리는 무료 덤(1+1)이에요. [자세히 보기]를 누르면 먼치킨.com/tools 이용 안내가 열려요.'},
    ...BOT_COMMON.slice(0, 5),
  ],
  home: [
    {sel: '.page-head', title: '홈', body: '먼치킨을 켜면 처음 보이는 화면이에요. 지금 방송과 봇이 한 일을 한눈에 봐요.'},
    {sel: '.dash-live, #live-overview', title: '지금 방송', body: '방송 이름 · 지금 청취자 · 이번 방송 후원 · 좋아요예요. [크게 보기]로 방송 상황판을 자세히 봐요.'},
    {sel: '.dash-shortcuts', title: '방송 도구', body: '자주 쓰는 화면(청취자 찾기 · 통장 · 게임 · 효과음)으로 바로 가는 단추예요.'},
    {sel: '#bot-setup, .bot-setup', title: '시작하기', body: '처음 준비할 일(기록 · 스푼 연결 · 봇 켜기 · 매니저 지정)과 다 했는지가 보여요. 아직인 것은 단추를 눌러 바로 해요.'},
    {sel: '#recent-panel', title: '봇이 방금 한 일', body: '봇이 채팅에 한 일(인사 · 감사 · 게임 진행)이 차례로 보여요. 이상하면 여기서 먼저 확인해요.'},
    ...BOT_COMMON,
  ],
  board: [
    {sel: '.jb-tabs', title: '방송 상황판', body: '방송 중에 가장 오래 보는 화면이에요. [방송 중]은 지금 챙길 칸, [더 보기]는 방에 있는 사람 · 순위 · 흐름이에요. 신청곡 · 후원 감사 · 메뉴판 신청도 이 한 줄에서 바로 가요. [설정]에서는 봇 인사 문구와 장면 · 칸 고르기를 해요.'},
    {sel: '.jb-scenebar, .jb-picker', title: '장면과 칸 고르기', body: '[설정] 탭의 화면 배치에서 장면(기본 · 게임 방송 · 플리방 · 토크)을 고르고 [칸 고르기]로 칸을 더하거나 빼요. 고르는 동안 칸마다 [빼기]와 [⋯](크기 · 차례)가 붙어요. 모서리를 끌면 크기, ⠿ 를 끌면 자리가 바뀌어요(모서리를 두 번 누르면 높이를 내용에 맞춰요). ↗ 로는 그 칸만 작은 창으로 띄워요.'},
    {sel: '[data-cell=nums]', title: '숫자', body: '지금 청취자 · 하트 · 후원 숫자예요.'},
    {sel: '[data-cell=miss]', title: '놓친 질문', body: '물음표로 끝난 채팅 가운데 답하지 못한 질문이 여기 모여요. 답한 뒤 표시하면 사라져요.'},
    {sel: '[data-cell=starts]', title: '바로 시작', body: '초성퀴즈 · 업다운 · 하트 게이지 · 팀전을 한 번 눌러 바로 시작해요.'},
    {sel: '[data-cell=joins]', title: '방금 들어온 사람', body: 'jl 번호를 누르면 복사돼요. [봇 인사 보내기]는 봇이 채팅에 인사를 보내고, [인사함]은 내가 직접 인사했다고 회색 체크로 표시해요. ☆ 로 지정 채팅에 넣어요.'},
    {sel: '[data-cell=thanks]', title: '후원 감사', body: '후원한 사람과 금액이에요. 감사 인사를 했으면 체크해 두면 헷갈리지 않아요.'},
    ...BOT_COMMON.slice(0, 5),
  ],
};
// 화면 칸은 저절로 만들고(autoBotSteps) 그 앞에 먼저 보여 줄 안내(대상 없는 카드 — 화면 모양과 상관없이 늘 보인다)
// 인생게임(2026-11-28): 설정 화면(life-ui.js)의 칸은 저절로 비추고, 먼저 무엇인지 · 청취자가 어떻게 노는지 두 걸음
const BOT_LEAD = {
  life: [
    {title: '인생게임', body: '청취자가 채팅으로 일하고 승진하며 인생을 키우는 게임이에요. 처음엔 꺼져 있어요. 이 화면에서 켜면 어떤 방송이든 바로 시작해요.'},
    {title: '청취자는 이렇게 놀아요', body: '!일·!출근·!샤갈 로 돈을 벌고, 모은 돈으로 !승진 심사를 받아요. !플 !뱅 !타이 로 바카라, !쇼핑 으로 물건을 사요. !내인생 으로 내 직급과 돈을 봐요.'},
  ],
};
// 그 밖의 화면: 머리 · 탭 · 설정 찾기 · 칸마다(제목 + 안내 글 + 파란 단추) · 저장 줄
function autoBotSteps(main) {
  const steps = [], head = main.querySelector('.page-head');
  if (head) steps.push({el: head, title: clean(head.querySelector('h1,h2')?.textContent, 40) || '이 화면', body: clean(head.querySelector('p')?.textContent) || '이 화면에서 하는 일을 차례로 보여 드릴게요.'});
  // 탭: 단추가 둘 이상인 탭 줄(가장 먼저 보이는 것)
  const tabs = [...main.querySelectorAll('.family-tabs, [role=tablist], .gm-tabs, .st-tabs, .kg-tabs, nav')].find((t) => visible(t) && t.querySelectorAll('button,a').length >= 2 && !t.closest('.desk-settings-bar'));
  if (tabs) steps.push({el: tabs, title: '탭', body: '같은 기능의 다른 화면을 이 탭으로 오가요: ' + clean([...tabs.querySelectorAll('button,a')].map((b) => clean(b.textContent, 20)).filter(Boolean).join(' · '), 120)});
  // 설정 찾기(2026-11-05): 머리 오른쪽의 작은 돋보기(.desk-find). 칸이 없는 화면은 숨어 있다 → 보일 때만 비춘다
  const finder = main.querySelector('.desk-find');
  if (finder && visible(finder)) steps.push({el: finder, title: '이 화면 설정 찾기', body: '돋보기를 누르고 찾고 싶은 설정 이름을 적으면 그 칸만 보이고, 아래 이름을 누르면 그 설정으로 바로 가요.'});
  // 칸: 제목(h2·h3)이 있는 칸 — 안쪽 칸은 바깥 칸에 넣는다(화면마다 칸 모양이 달라 넓게 찾는다)
  const SEL = 'section.panel, .jb-card, section, .panel, .card, details.panel';
  const panels = [];
  for (const p of main.querySelectorAll(SEL)) {
    if (p === head || p.closest('dialog, .desk-settings-bar') || !visible(p) || p.getBoundingClientRect().height < 48 || !p.querySelector('h2,h3')) continue;
    if (panels.some((q) => q.contains(p))) continue;
    panels.push(p);
  }
  for (const p of panels.slice(0, 8)) {
    const title = clean(p.querySelector('h2,h3,summary,b')?.textContent, 40);
    if (!title) continue;
    const hint = clean([...p.querySelectorAll('p.muted, p.st-hint, p.hint, .panel-head p, .desk-guide p, p')].map((x) => x.textContent).find((t) => clean(t).length > 8) || '', 140);
    const main1 = p.querySelector('button.primary');
    const how = main1 && clean(main1.textContent, 24) ? ` 파란 [${clean(main1.textContent, 24)}] 단추를 눌러 써요.` : '';
    steps.push({el: p, title, body: (hint || `'${title}'을 보고 바꾸는 칸이에요.`) + how});
  }
  const save = main.querySelector('.save-bar, .st-save, #save');
  if (save && visible(save)) steps.push({el: save.closest('.save-bar, .st-save') || save, title: '저장', body: '바꾼 내용은 [저장]을 눌러야 적용돼요. 저장하지 않고 다른 화면으로 가면 물어봐요.'});
  return steps;
}
export function botSteps(page, main = document.getElementById('content')) {
  const custom = BOT_PAGES[page];
  const root = main || (typeof document !== 'undefined' ? document : null);
  const steps = custom ? [...custom] : [...(BOT_LEAD[page] || []), ...(root ? autoBotSteps(root) : []), ...BOT_COMMON.slice(0, 5)];
  const bot = typeof document !== 'undefined' && document.body?.dataset?.program === 'bot';
  steps.push({title: '다 봤어요!', body: bot ? '이 화면은 언제든 왼쪽 아래 [도움] › [이 화면 튜토리얼]로 다시 볼 수 있어요. 더 궁금하면 같은 창의 카카오톡·디스코드 문의로 물어봐요.' : '이 화면은 언제든 위쪽 [튜토리얼]로 다시 볼 수 있어요. 더 궁금하면 왼쪽 아래 [물어보기]나 [사용 안내], 디스코드에 물어봐요.'});
  return steps;
}

// ── 송출 프로그램 ──
export function studioSteps(doc = document) {
  // 송출 프로그램(2026-11-20 화이트 갤러리): 맨 위 줄 도구 차례와 ⋯ 메뉴 안이 달라졌다 — 그 판에서는 그 자리 말로(통합판은 예전 글 그대로)
  const wg = doc.body?.dataset?.program === 'studio';
  const steps = [
    // 2026-11-06: 기본 배치(방송 설정 | 시청 화면 | DJ 채팅·봇)와 다른 자리를 말하고 있었다 — 칸 자리는 DJ가 바꿀 수 있어 자리 말 없이
    {title: '먼치킨 LIVE', body: 'PC에서 스푼 방송을 내보내는 창이에요. 방송 설정 · 시청 화면 · DJ 채팅 · 봇 칸으로 나뉘어 있어요(칸 자리는 화면 구성에서 바꿔요). 차례로 볼게요.'},
    {sel: '#nextRequiredButton', title: '다음 할 일', body: '방송 전에 아직 할 준비가 있으면 이 단추가 그 자리로 데려가요.'},
    {sel: '#startButton', title: '방송 시작', body: '준비가 끝나면 여기서 방송을 시작해요. 실수로 누르지 않게 한 번 더 확인해요. 방송 중에는 [방송 종료]가 보이고, 끝낼 때도 한 번 물어요.'},
    {sel: '.dock-quick', title: '방송 도구', body: wg ? 'TTS·효과음 정지 · 박제(후원 이펙트 사진) · 자동 박제 · 캐치마인드예요. [TTS·효과음 정지]는 지금 나오는 봇 소리를 바로 멈춰요. 창이 좁으면 자동 박제 · 캐치마인드는 ⋯ 메뉴 맨 위에 있어요.' : '캐치마인드 · 박제(후원 이펙트 사진) · 자동 박제 · 연결 다시 잇기예요. 채팅·송출 계정 연결이 끊기면 [연결 다시 잇기]를 먼저 눌러요. 봇 상황판은 ⋯ 메뉴 안에 있어요.'},
    {sel: '.dock-more-toggle', title: '⋯ 더 보기', body: wg ? '연결 다시 잇기 · 먼치킨 BOT(연결 상태) · 봇 프로그램 켜기 · 방송 중 메모장 · 팝업 알림 고르기 · 화면 구성 · 움직임·소리 · 단축키 · 튜토리얼이 여기 있어요. 설정은 모두 이 ⋯ 한 곳에서 찾아요. 밝게/어둡게는 맨 위 줄의 달 단추로 바꿔요. 채팅·송출 계정 연결이 끊기면 [연결 다시 잇기]를 먼저 눌러요.' : '튜토리얼 · 어두운 화면 · 화면 구성 · 송출 계정 로그인이 여기 있어요. 화면 구성에서 칸을 숨기거나 다시 보이게 하고, 칸 사이 경계를 끌면 너비를 바꿀 수 있어요.'},
    // (송출 프로그램은 봇 연결 표시가 ⋯ 메뉴 안에 있다 — 위 ⋯ 단계가 말한다)
    ...(wg ? [] : [{sel: '.bot-link-chip', title: '봇 연결', body: '같은 PC의 먼치킨 BOT과 이어졌는지 보여요. 이어지면 봇 칸에서 게임 · 신청곡 · 알림을 바로 진행해요.'}]),
    {sel: '.dock-panel[data-panel=viewer]', title: '시청 화면', body: '청취자가 보는 방송 화면이에요(후원 이펙트도 보여요). 아래 도구 줄의 [따로 띄우기]로 따로 띄우고, [채팅 보임/숨김]으로 채팅을 숨겨 화면만 볼 수 있어요. 오른쪽 막대는 마이크·PC·송출 소리예요.'},
    // 2026-11-28 라콜 방송: 라이브콜 칸은 라콜 방송 중에만 있다(없으면 이 단계는 저절로 빠진다)
    {sel: '.dock-panel[data-panel=call]', title: '라이브콜', body: '라콜 방송의 게스트 칸이에요. 신청한 분 사진을 한 번 누르면 올라와요. "마이크 꺼짐" 칸으로 끌면 음소거, 빨간 칸은 통화 끝내기예요. 안 되면 ⋯ › 스푼 화면 열기로 이어 가요.'},
    // 2026-11-17 A5-3: 탭 줄은 왼쪽 열 맨 위(방송 설정·봇 칸을 탭으로 겹친 열) — 칸을 옮긴 배치에서는 방송 설정 칸 안
    // 2026-12-12 UIUX 고침 1(봇은 오른쪽 칸 하나로): 송출은 봇이 DJ 채팅 칸 [봇] 탭에 — 왼쪽 탭 줄엔 방송 설정 탭만(DJ 채팅 칸을 끈 배치면 예전처럼 봇 탭이 맨 끝에)
    {sel: '.dock-tabs', title: '방송 설정 탭', body: wg ? '꾸미기 · 방제 · 편지함 · 소리 · 콘텐츠 미리설정을 아이콘 탭으로 오가요(방송 전에는 준비·매니저도). 편지함 탭 위 숫자는 새 편지 수예요. 봇은 오른쪽 DJ 채팅 칸의 [봇] 탭에 있어요. [크게 보기]로 넓게 봐요.' : '배경 · 방제 · 편지함 · 소리 · 미리설정 · 봇을 아이콘 탭으로 오가요(방송 전에는 방송 준비·매니저도). 봇 탭을 누르면 봇 칸이 보여요. 편지함·봇 탭 위 숫자는 새 편지·봇 알림 수예요. [크게 보기]로 넓게 봐요.'},
    {sel: '#l3Mode', title: '방송 종류', body: '일반 방송과 라콜 방송(베타) 가운데 골라요. 라콜 방송은 게스트 8명까지 함께 말하는 방송이에요. 녹화는 안 돼요. 일반 방송은 예전 그대로예요.'},
    {sel: '#prepProgress', title: '방송 준비 n/5', body: '방송 전에 할 일 다섯 가지 중 몇 가지를 끝냈는지 보여요. 남은 일을 누르면 그 칸으로 가요.'},
    {sel: '.dock-panel[data-panel=chat]', title: 'DJ 채팅', body: '방송 채팅이 보이고 여기서 바로 글을 보내요. 위 탭에서 지정 채팅 · 청취자 · 순위 · 보관함을 봐요. 럭키박스 · 퀴즈가 오면 맨 위에 큰 알림이 떠요.'},
    {sel: wg ? '.chat-bot-tab-btn:not([hidden]), .dock-panel[data-panel=events]' : '.dock-panel[data-panel=events]', title: '봇 칸', body: wg ? 'DJ 채팅 칸의 [봇] 탭이에요. 후원 감사 · 바로 시작 · 지금 하는 것 · F키 단추를 한 화면에서 봐요. 방송판 · 신청곡 · 알림은 맨 아래 [자세히]를 펼쳐요. 인사 · 청취자 · 설정 같은 먼치킨의 모든 메뉴는 [먼치킨 창에서 전체 열기]로 먼치킨 창에서 크게 써요. 봇 소리를 바로 멈추는 [TTS·효과음 정지]는 아래 줄 오른쪽에 있어요.' : '방송판(칸 단추 · 빠른 단추) · 진행 · 신청곡 · 알림이에요. [TTS·효과음 정지]로 봇 소리를 바로 멈춰요.'},
  ];
  // 지금 연 설정 탭의 칸들(제목 + 안내 한 줄)
  const page = [...doc.querySelectorAll('.dock-page')].find((p) => !p.hidden && visible(p));
  if (page) for (const sec of [...page.querySelectorAll(':scope > section, :scope > .card, section.card')].filter(visible).slice(0, 6)) {
    const title = clean(sec.querySelector('h2,h3')?.textContent, 40); if (!title) continue;
    const hint = clean([...sec.querySelectorAll('p.hint, p.muted, p')].map((x) => x.textContent).find((t) => clean(t).length > 8) || '', 140);
    steps.push({el: sec, title, body: hint || `'${title}' 칸이에요.`});
  }
  steps.push({title: '다 봤어요!', body: `맨 위 ⋯ 메뉴의 [${wg ? '튜토리얼 다시 보기' : '튜토리얼'}]로 언제든 다시 볼 수 있어요. 설정 탭을 바꾼 뒤 누르면 그 탭의 칸도 안내해요.`});
  return steps;
}

// ── 화면 ──
let dlg = null, steps = [], at = 0, onKey = null, raf = 0;
function ensureCss() {
  if (document.querySelector('link[href="/bot/tour.css"]')) return;
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/tour.css'; document.head.append(link);
}
function build() {
  ensureCss();
  dlg = document.createElement('dialog'); dlg.className = 'tour-dialog'; dlg.setAttribute('aria-label', '튜토리얼');
  dlg.innerHTML = `<div class="tour-spot" aria-hidden="true"></div>
    <div class="tour-card" role="document"><div class="tour-step" id="tour-step"></div><h3 id="tour-title"></h3><p id="tour-body"></p>
      <div class="tour-btns"><button type="button" id="tour-skip" class="tour-skip">건너뛰기</button><span class="tour-gap"></span><button type="button" id="tour-prev" class="secondary">이전</button><button type="button" id="tour-next" class="primary">다음</button></div></div>`;
  document.body.append(dlg);
  dlg.querySelector('#tour-skip').onclick = () => dlg.close();
  dlg.querySelector('#tour-prev').onclick = () => go(at - 1);
  dlg.querySelector('#tour-next').onclick = () => (at >= steps.length - 1 ? dlg.close() : go(at + 1));
  dlg.addEventListener('close', () => { removeEventListener('resize', place); removeEventListener('keydown', onKey, true); cancelAnimationFrame(raf); });
  onKey = (e) => {
    if (!dlg.open) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); dlg.querySelector('#tour-next').click(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
  };
}
function place() {
  if (!dlg?.open) return;
  const step = steps[at], el = step?._el, spot = dlg.querySelector('.tour-spot'), card = dlg.querySelector('.tour-card');
  // 화면 크게 보기(body zoom 115%·130%)면 화면 좌표(getBoundingClientRect·innerWidth)를 배율로 나눠야 비추는 칸·설명 카드가 제자리에 놓인다(2026-11-06).
  const zz = Number(spot.currentCSSZoom), z = Number.isFinite(zz) && zz > 0 ? zz : 1;
  const W = innerWidth / z, H = innerHeight / z, pad = 8, cw = Math.min(380, W - 32);
  card.style.width = cw + 'px';
  if (!el || !visible(el)) {
    spot.classList.add('tour-none'); spot.removeAttribute('style');
    card.style.left = Math.round((W - cw) / 2) + 'px'; card.style.top = Math.round(H / 2 - card.offsetHeight / 2) + 'px'; return;
  }
  spot.classList.remove('tour-none');
  const b = el.getBoundingClientRect(), r = {left: b.left / z, top: b.top / z, width: b.width / z, height: b.height / z}, x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(W - 8, r.width + pad * 2), h = Math.min(H - 8, r.height + pad * 2);
  Object.assign(spot.style, {left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'});
  const ch = card.offsetHeight, gap = 14;
  let top = y + h + gap, left = Math.min(Math.max(16, x), W - cw - 16);
  if (top + ch > H - 12) top = y - ch - gap;                       // 아래 자리가 없으면 위
  if (top < 12) { top = Math.min(Math.max(12, y), H - ch - 12); left = x + w + gap + cw < W - 12 ? x + w + gap : Math.max(16, x - cw - gap); } // 위도 없으면 옆
  card.style.left = Math.round(left) + 'px'; card.style.top = Math.round(Math.max(12, Math.min(top, H - ch - 12))) + 'px';
}
function go(i) {
  if (i < 0 || i >= steps.length) return;
  at = i; const step = steps[at];
  dlg.querySelector('#tour-step').textContent = `${at + 1} / ${steps.length}`;
  dlg.querySelector('#tour-title').textContent = step.title;
  dlg.querySelector('#tour-body').textContent = step.body;
  dlg.querySelector('#tour-prev').disabled = at === 0;
  dlg.querySelector('#tour-next').textContent = at >= steps.length - 1 ? '끝' : '다음';
  step._el?.scrollIntoView?.({block: 'center', inline: 'nearest'});
  cancelAnimationFrame(raf); raf = requestAnimationFrame(() => requestAnimationFrame(place));
  dlg.querySelector('#tour-next').focus({preventScroll: true});
}
// 시작: list = [{sel?, text?, el?, title, body}] — 화면에 없는 대상은 빼고(대상 없는 안내 단계는 남긴다)
export function startTour(list) {
  const ready = (list || []).map((s) => ({...s, _el: s.sel || s.el ? target(s) : null})).filter((s) => !(s.sel || s.el) || s._el);
  if (!ready.length) return false;
  if (!dlg) build();
  steps = ready; if (!dlg.open) dlg.showModal();
  addEventListener('resize', place); addEventListener('keydown', onKey, true);
  go(0); return true;
}
// 단추: 봇 = 지금 화면(body.dataset.workspacePage), 송출 = 창 전체
export function startPageTour() {
  if (document.getElementById('dock')) return startTour(studioSteps());
  return startTour(botSteps(document.body.dataset.workspacePage || 'home'));
}
if (typeof window !== 'undefined') window.junTour = Object.freeze({start: startPageTour, startTour});
