// 먼치킨 챗봇(app/public/bbang/ui/usage-panel.js)의 도움말을 휴대폰에 맞춰요(2026-12-23).
//  ① 휴대폰에 없는 기능(소리 · 마이크 · 방송 시작과 종료)의 도움말 단추를 감춰요. 봇 표(look-parts.js offered)와 같은 판단이에요.
//  ② ‘왼쪽 메뉴’처럼 PC 자리를 가리키는 말을 휴대폰 자리로 바꿔요. 아래 줄에 있는 것은 ‘아래’, 나머지는 [전체] 안이에요.

// 봇 표에는 있지만 휴대폰에는 자리가 없는 도움말
const GONE = new Set(['스튜디오', '채팅창 청취자 메뉴', '방송 중 튕겼어요', '업데이트 실패', '방송 종료', '방송 시작', '소리', '채팅']);
/** offered = 봇 표의 판단(frame.js 가 넘겨요) */
export const helpTopic = (name, offered = () => true) => offered(name) && !GONE.has(name);

const TABS = '통장|봇|놀이|청취자';
const ASK = [/오른쪽 아래 ‘먼치킨 챗봇’에 사용법을 물어보세요\./g, '사용법은 오른쪽 위 ‘도움’을 눌러 물어보세요.'];
const WORDS = [
  ASK,
  [/상단 ‘문제가 있나요\?’를/g, '오른쪽 위 ‘도움’을'],
  [/상단 ‘문제가 있나요\?’/g, '오른쪽 위 ‘도움’'],
  [/왼쪽 메뉴의 톱니바퀴로 설정을 열어요/g, '[전체]에서 ‘설정’을 눌러요'],
  [/계정, 소리, 단축키 등/g, '계정, 알림 등'],
  [/왼쪽 아래 ‘/g, '[전체]에서 ‘'],
  [/왼쪽 메뉴의 /g, '[전체]의 '],
  [new RegExp(`왼쪽 ‘(${TABS})’`, 'g'), '아래 ‘$1’'],
  [/왼쪽 ‘/g, '[전체]에서 ‘'],
  [/이 PC의 채팅 연결만/g, '먼치킨의 채팅 연결만'],
  [/방송 화면의 바로 하기 위에서 ‘/g, '놀이에서 ‘'],
  [/방송 중에는 방송 화면 위쪽 ‘/g, '방송 중에는 홈의 ‘'],
  [/마이크가 안 들려요, 소리가 끊겨요처럼/g, '인사를 바꾸고 싶어요, 봇이 답하지 않아요처럼'],
  [/송출 문제와 지급 실패/g, '연결 문제와 지급 실패'],
  [/카드에서 ‘방송 시작 때/g, '놀이 설정에서 ‘방송 시작 때'],
  [/후원 카드 차례와 카드로 띄울/g, '후원 감사 차례와 크게 띄울'],
  [/후원은 카드 없이 감사 목록에만/g, '후원은 감사 목록에만'],
  [/“음악만 안 들려요”처럼/g, '“입장 인사가 안 나와요”처럼'],
  [/Ctrl\+C로 복사해 주세요/g, '길게 눌러 복사해 주세요']
];
export const helpWord = (text) => WORDS.reduce((s, [a, b]) => s.replace(a, b), String(text));

// 후원이 몰릴 때 · 놀이 설정에 남은 ‘카드’라는 말(지원 님: 카드라는 말은 쓰지 않아요)
const PLAIN = [
  ASK,
  [/상황판 카드 차례/g, '상황판에 띄우는 차례'], [/카드로 띄울 최소 스푼/g, '크게 띄울 최소 스푼'], [/모두 카드로 띄워요/g, '모두 크게 띄워요'],
  [/후원은 카드 없이 감사 목록에만/g, '후원은 감사 목록에만'], [/^시간과 효과음$/, '보내는 시간'], [/청취자 카드/g, '청취자 정보'],
  // 작성 중 복구 · 미리보기는 방송 제목 · 공지 · 송출 프리셋에만 듣는 스위치라 휴대폰에는 없어요(설정-31)
  [/^집중 모드 · 작성 중 복구 · 미리보기 · 챗봇$/, '집중 모드 · 최근 사용 · 챗봇']
];
const HAS = /오른쪽 아래|카드|시간과 효과음|작성 중 복구/;
export const plainWord = (text) => PLAIN.reduce((s, [a, b]) => s.replace(a, b), String(text));
export function plainWords(scope) {
  const doc = scope.ownerDocument || scope;
  if (!HAS.test(scope.textContent || '')) return;
  for (let walk = doc.createTreeWalker(scope, 4), n = walk.nextNode(); n; n = walk.nextNode()) { const t = HAS.test(n.data) ? plainWord(n.data) : n.data; if (t !== n.data) n.data = t; }
}

export function phoneHelp(scope, offered) {
  const box = scope.closest?.('#helper') || (scope.id === 'helper' ? scope : scope.querySelector?.('#helper'));
  if (!box) return;
  box.querySelectorAll('[data-topic]').forEach((b) => { if (!helpTopic(b.dataset.topic, offered)) b.hidden = true; });
  // ‘첫 방송 순서 보기’는 PC 송출 순서예요. 휴대폰은 도움의 [처음 안내 다시 보기]가 그 일을 해요.
  box.querySelectorAll('.ugAction').forEach((b) => { if (b.textContent.trim() === '첫 방송 순서 보기') b.hidden = true; });
  box.querySelectorAll('li, p').forEach((e) => { if (e.childElementCount) return; const t = helpWord(e.textContent); if (t !== e.textContent) e.textContent = t; });
}
