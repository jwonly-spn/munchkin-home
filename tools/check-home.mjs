// 첫 페이지(docs/index.html) 구조 검사 — 이 PC 에서만 쓰는 도구예요(올리는 사이트가 부르는 파일이 아니에요).
//   node tools/check-home.mjs   →  통과면 "검사 통과 N개"(종료 코드 0), 실패면 빠진 것을 한 줄씩(종료 코드 1).
// 2026-12-11 새 단장(방송 툴 옷 · 핵심 기능 10가지 탭)에 맞춰 고쳤어요 — 장면 id·글·css/js 이름만 새 구조로 바꾸고, 검사 가짓수는 늘렸어요.
// 지키는 것: 공개 도구(release.cjs bumpPage)가 바꾸는 받기 링크·판 글 모양,
//   album.js 가 채우는 자리(#mk-auth · #mk-free · #album .album-copy/.album-note · #pay 안 #mk-pay 가격표),
//   끝 인라인 스크립트(휴대폰이면 "PC에서 받기" · 받기 누르면 설치 그림 펼치기 · 주소 복사·보내기), 장면 id, 글.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DOCS = path.join(HERE, '..', 'docs');
const read = (rel) => { try { return fs.readFileSync(path.join(DOCS, rel), 'utf8'); } catch { return ''; } };
const html = read('index.html');
// 글·태그만(끝 인라인 스크립트 글자는 빼고 셈)
const markup = html.slice(0, Math.max(0, html.lastIndexOf('<script>')) || html.length);
const fails = [];
let passed = 0;
const ok = (cond, msg) => { if (cond) passed++; else fails.push(msg); };
const count = (s, re) => (s.match(re) || []).length;
// class="..." 안에 낱말(토큰)로 들어 있는 횟수
const classCount = (s, name) => [...s.matchAll(/class="([^"]*)"/g)].filter((m) => m[1].split(/\s+/).includes(name)).length;
// id 가 붙은 태그부터 같은 이름 태그가 닫히는 곳까지(안에 같은 태그가 겹쳐 있어도 셈)
const block = (s, id) => {
  const at = s.search(new RegExp(`<([a-z0-9]+)[^>]*\\bid="${id}"`));
  if (at < 0) return '';
  const tag = /^<([a-z0-9]+)/.exec(s.slice(at))[1];
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = at;
  let depth = 0, m;
  while ((m = re.exec(s))) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return s.slice(at, m.index + m[0].length);
  }
  return s.slice(at);
};

ok(html.length > 0, 'docs/index.html 을 읽지 못했어요');

// 1. 받기 링크 · 판 글(공개 도구가 이 모양 그대로 바꿔요)
const links = [...html.matchAll(/releases\/download\/v(\d+\.\d+\.\d+)\/Munchkin-BOT-Setup-(\d+\.\d+\.\d+)\.exe/g)];
ok(links.length >= 2, `받기 링크(releases/download/v<판>/Munchkin-BOT-Setup-<판>.exe)가 2개 이상이어야 해요 — 지금 ${links.length}개`);
const setupVers = new Set([...html.matchAll(/Munchkin-BOT-Setup-(\d+\.\d+\.\d+)\.exe/g)].map((m) => m[1]).concat(links.map((m) => m[1])));
ok(setupVers.size === 1, `받기 링크·설치 파일 이름의 판이 모두 같아야 해요 — 지금 ${[...setupVers].join(', ') || '없음'}`);
const ver = [...setupVers][0];
// 끝의 " · 무료 베타"는 있어도 없어도 돼요(2026-12-06 — 1월 1일 1.0.0 부터 빼요. 공개 도구 release.cjs bumpPage 도 둘 다 바꿔요)
const verTexts = [...html.matchAll(/먼치킨 (\d+\.\d+\.\d+) · Windows 10·11 \(64비트\) · (\d+)MB(?: · 무료 베타)?/g)];
ok(verTexts.length >= 1, '판 글(먼치킨 <판> · Windows 10·11 (64비트) · <N>MB, 끝에 " · 무료 베타"는 있어도 없어도 됨)이 1개 이상 있어야 해요');
ok(verTexts.every((m) => m[1] === ver), `판 글의 판(${[...new Set(verTexts.map((m) => m[1]))].join(', ')})이 받기 링크 판(${ver})과 같아야 해요`);
const downloads = [...markup.matchAll(/<a [^>]*\bdata-dl="(bot|studio)" href="([^"]+)"/g)];
const studio = downloads.filter(m => m[1] === 'studio');
const studioVer = /무무스튜디오 (\d+\.\d+\.\d+) · Windows 10·11 \(64비트\) · \d+MB/.exec(markup)?.[1];
const botUrl = 'https://github.com/jwonly-spn/jun-live/releases/download/v'+ver+'/Munchkin-BOT-Setup-'+ver+'.exe';
const studioBuild = /<span class="rn-mumu-version" data-update-build="(\d+\.\d+\.\d+)">무무스튜디오 /.exec(markup)?.[1] || studioVer;
const studioUrl = 'https://github.com/jwonly-spn/munchkin-studio-updates/releases/download/v'+studioBuild+'/MUMU-Studio-Setup-'+studioVer+'.exe';
ok(downloads.length === links.length + 2 && count(markup, /<a [^>]*\bdata-dl\b/g) === downloads.length, 'BOT과 무무의 모든 받기 단추에 프로그램을 구분해 표시해 주세요.');
ok(downloads.filter(m => m[1] === 'bot').every(m => m[2] === botUrl), 'BOT은 BOT 저장소의 설치 파일로 연결해요.');
ok(studioVer && studio.length === 2 && studio.every(m => m[2] === studioUrl), '무무스튜디오 전용 받기 2개와 판 표시가 일치해야 해요.');
ok(block(html,'mumu').includes(studioUrl) && block(html,'mumu').includes('data-pc-note') && /\/#mumu/.test(html), '무무스튜디오에는 휴대폰에서 보낼 전용 주소와 안내가 있어야 해요.');
ok(count(block(html,'install-help'), /data-setup-name/g) === 4 && html.includes('<b>MUMU-Studio-Setup</b>') && html.includes('a.href.split'), '설치 안내에 받은 프로그램의 파일 이름을 표시해요.');
ok(!/함께 깔려요|같이 깔려요/.test(markup), '무무를 별도로 받는 안내와 맞지 않는 문구가 있어요.');

// 2. 있어야 하는 id
for (const id of ['mk-auth', 'mk-free', 'pay', 'pay-title', 'mk-pay', 'goods', 'album', 'install-help', 'ih-title', 'get', 'features', 'feat-tabs', 'live', 'call-invite', 'pick', 'basic', 'move', 'autopay', 'faq', 'sure', 'programs']) {
  ok(count(html, new RegExp(`\\bid="${id}"`, 'g')) === 1, `id="${id}" 가 한 번 있어야 해요`);
}
// 같은 id 가 두 번 나오면 안 돼요
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const dup = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
ok(dup.length === 0, `같은 id 가 두 번 있어요: ${dup.join(', ')}`);
// 페이지 안 바로 가기(#…)가 가리키는 곳이 있어야 해요
const lost = [...new Set([...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((x) => !ids.includes(x)))];
ok(lost.length === 0, `가리키는 곳이 없는 바로 가기: ${lost.map((x) => '#' + x).join(', ')}`);

// 3. album.js 가 채우는 자리 · 인라인 스크립트가 쓰는 것
const album = block(html, 'album');
ok(classCount(album, 'album-copy') === 1, '#album 안에 class="album-copy" 가 한 개 있어야 해요');
ok(classCount(album, 'album-note') === 1, '#album .album-copy 안에 album-note 가 한 개 있어야 해요');
const albumCopy = album.slice(album.search(/class="[^"]*\balbum-copy\b/));
ok(classCount(albumCopy, 'album-note') === 1, 'album-note 는 .album-copy 안에 있어야 해요');
const pay = block(html, 'pay');
const mkPay = block(html, 'mk-pay');
ok(pay.includes('id="mk-pay"'), '#mk-pay 는 #pay 안에 있어야 해요');
ok(pay.includes('id="pay-title"'), '#pay-title(이용권 제목)은 #pay 안에 있어야 해요');
const cards = mkPay.split(/<article\b/).slice(1);
ok(cards.length === 3 && cards.every((c) => /^[^>]*class="[^"]*\bpt-card\b/.test(c)), `#mk-pay 안에 pt-card 가 3개 있어야 해요 — 지금 ${classCount(mkPay, 'pt-card')}개`);
ok(cards.length === 3 && cards.every((c) => c.includes('<a class="btn')), '#mk-pay 의 pt-card 마다 <a class="btn …> 받기나 신청 단추가 있어야 해요');
ok(count(markup, /<details\b[^>]*\bdata-ih\b/g) === 3, `설치 그림 안내 details[data-ih] 가 3개 있어야 해요 — 지금 ${count(markup, /<details\b[^>]*\bdata-ih\b/g)}개`);
ok(block(html, 'install-help').includes('id="ih-title"'), '#ih-title 은 #install-help 안에 있어야 해요');
ok(count(markup, /\bdata-pc-note\b/g) >= 2, `data-pc-note 가 2개 이상 있어야 해요 — 지금 ${count(markup, /\bdata-pc-note\b/g)}개`);
ok(block(html, 'get').includes('data-pc-note'), '첫 받기 칸 #get 안에 data-pc-note 가 있어야 해요');
ok(classCount(html, 'header-get') === 1, `머리줄 받기 .header-get 이 한 개 있어야 해요 — 지금 ${classCount(html, 'header-get')}개`);
ok(block(html, 'mk-auth').length > 0 && /<header\b[\s\S]*id="mk-auth"[\s\S]*<\/header>/.test(html), '#mk-auth 는 머리줄(header) 안에 있어야 해요');
const tail = html.slice(html.lastIndexOf('<script>'));
for (const bit of ["classList.add('not-pc')", '[data-pc-note]', '.get [data-dl-label]', '.header-get', 'details[data-ih]', '[data-dl]', '[data-copy]', '[data-share]', 'a[href="#install-help"]']) {
  ok(tail.includes(bit), `끝 인라인 스크립트에 ${bit} 가 있어야 해요`);
}
ok(count(markup, /\bdata-dl-label\b/g) === downloads.length - 1, '받기 단추(머리줄 빼고)마다 data-dl-label 이 있어야 해요.');

// 4. css · js 판
const head = html.slice(0, html.indexOf('</head>'));
const siteAt = head.indexOf('<link rel="stylesheet" href="site.css?v=12">');
const payAt = head.indexOf('pay.css?v=');
ok(siteAt >= 0, '<link rel="stylesheet" href="site.css?v=12"> 가 있어야 해요');
const renewCss = /<link rel="stylesheet" href="renew\.css\?v=\d+">/.exec(head);
ok(renewCss && renewCss.index > siteAt && renewCss.index > payAt, 'site.css · pay.css 뒤에 renew.css?v= 가 있어야 해요(새 옷이 공용 모양을 덮어써요)');
ok(/<script src="renew\.js\?v=\d+" defer><\/script>/.test(head), 'renew.js?v= 가 있어야 해요');
ok(!head.includes('home.css') && !head.includes('home.js'), '첫 페이지는 home.css · home.js 를 부르지 않아요(옛 옷)');
ok(!/(?:href|src)="https?:\/\/[^"]+\.(?:css|js|woff2?)\b/.test(head), '바깥 글꼴·스크립트·CSS 를 부르면 안 돼요');
const albumVer = /album\.js\?v=(\d+)/.exec(read('album/index.html'))?.[1];
ok(albumVer && head.includes(`<script type="module" src="album/album.js?v=${albumVer}"></script>`), `album/album.js?v=${albumVer}(추억앨범 화면과 같은 판)가 있어야 해요`);
ok(head.includes('pay.css?v='), 'pay.css 가 있어야 해요(이용권 가격표 모양)');

// 5. 글
for (const t of ['<span>스푼 DJ라면,</span><br><em>먼치킨 <i>&amp;</i> MUMU</em>는<br>기본이죠.', '오늘 방송엔 <span>어떤 게 필요하세요?</span>', '먼치킨 BOT 받기', '무무스튜디오 받기', '먼치킨 받기', '먼치킨 모바일 열기', 'BOT · 스푼 공식 Open API', '정식 사업자', '두 프로그램 모두 기본 기능은 무료예요.', '녹화·재방송은 PLUS와 PRO에서 써요.', '쓰던 명령어와 답장을 옮겨 오세요.','소중한 팬분들이 모은 룰렛권','쓰던 봇과 저장한 파일에 따라 옮길 수 있는 항목이 달라요.','id="first-live"', '카드 한 번만 등록하면,', '스푼(Spoon)이 만든 프로그램이 아니며']) {
  ok(html.includes(t), `글 "${t}" 이 있어야 해요`);
}
for (const [i, [key, label]] of [['munchkin', 'PLUS 신청'], ['bundle', 'PRO 신청']].entries()) {
  ok(cards[i + 1]?.includes(`data-plan="${key}"`) && cards[i + 1].includes(`>${label}</a>`), `이용권과 신청 단추 확인: ${key} · ${label}`);
}
ok(cards[0]?.includes('href="#get">먼치킨 받기</a>') && !cards[0].includes('data-plan=') && cards[0].includes('명령어 10개까지'), '맨 앞 무료 칸에는 명령어 한도와 받기 링크가 있어야 해요');
ok(cards[1]?.includes('녹화·재방송') && cards[1].includes('지난 방송 통계'), 'PLUS 기록 기능');
for (const feature of ['같은 시간 비교', '채팅·선물 다시보기와 캡처', '묶음 저장', '서버 보관']) {
  ok(cards[1]?.includes(feature) && !cards[1]?.includes('곧 나와요'), 'PLUS에서 바로 쓸 수 있는 ' + feature + ' 안내');
}
ok(cards[2]?.includes('추억앨범') && cards[2]?.includes('먼치킨 모바일'), 'PRO에는 앨범과 모바일이 필요해요');
const storageNote = '서버에는 통계·묶음 설정·건수만, 채팅 원문은 PC에만 보관해요.';
ok(cards[1]?.includes(storageNote), 'PLUS 요금표에 서버와 PC 보관 범위를 구분해요');
const priceHeader = block(html, 'pay').split('id="mk-pay"')[0];
ok(priceHeader.includes('기본 기능은 계속 무료') && !priceHeader.replace(/<span data-trial hidden>.*?<\/span>/g, '').includes('12월'), '체험 문구는 기본적으로 숨겨요');
for (const [date, show] of [['2026-12-20', true], ['2026-12-31T23:59:59', true], ['2027-01-01T00:00:00', false], ['2027-01-02', false]]) {
  const now = Date.parse((date.includes('T') ? date : date+'T12:00:00')+'+09:00');
  const line = {hidden:true};
  const document = {querySelectorAll: selector => selector==='[data-trial]' ? [line] : []};
  const intro = read('renew.js').split('// 핵심 기능 10가지 탭')[0];
  vm.runInNewContext(intro+'})();', {document, Date:{now:()=>now,parse:Date.parse}, matchMedia:()=>({matches:true})});
  ok(line.hidden===!show, date+' 한국 시간에 맞춰 체험 안내를 표시해요');
}
const freeFeatures = ["PC 송출·라이브콜","제목·공지·배경 변경","직접 박제","기본 입장 인사·후원 감사 각 1개","명령어 10개까지","명령어 옮기기","초성퀴즈·OX·밸런스·룰렛·주사위","키우기 시즌 2·펀딩·순위 알림","통장 전체(포인트·잔액·이자·실드)","오늘 방송 요약과 반응 진단"];
const plusFeatures = ["캐치마인드·인생게임·러시안 룰렛","추억의 뽑기판 등 나머지 게임","낚시·타자 대결·예약·반복","리액션 뽑기·배경 슬라이드·후원 경매","첫 방문·재방문·단골 인사","후원 감사 세부 조건","자동화(틀·말로 만들기·블록)","명령어 무제한","자동 박제·사운드덱","지난 방송 통계와 진단","같은 시간 비교","채팅·선물 다시보기와 캡처","녹화·재방송","방송 설정 묶음 저장","기록 서버 보관·복원"];
const checkPlans = (name, basic, extra) => {
  for (const [here,other,items] of [[basic,extra,freeFeatures],[extra,basic,plusFeatures]]) {
    for (const t of items) ok(here.includes(t) && !other.includes(t), name+' 등급이 잘못됐어요 · '+t);
  }
};
checkPlans('이용권 표',cards[0],cards[1]);
const lineWith = (s,marker) => s.split('\n').find(t=>t.includes(marker)) || '';
checkPlans('이용권 설명',lineWith(html,'무료 · BOT·무무스튜디오 기본'),lineWith(html,'<b>먼치킨 PLUS</b>'));
checkPlans('자주 묻는 질문',lineWith(html,'이용권 없이도 방송할 수 있나요?'),lineWith(html,'어떤 이용권을 고르면 되나요?'));
for (const file of ['terms.html','live-terms.html']){
  const s=read(file);
  checkPlans(file,lineWith(s,'<b>무료</b>'),lineWith(s,'<b>먼치킨 PLUS</b>'));
  ok(s.includes(file==='terms.html'?'2026년 12월 30일':'2026년 12월 16일'),file+' 수정 날짜');
}
for (const s of [html,read('terms.html'),read('live-terms.html'),read('tools/index.html')])
  ok(!/AI\s*그림|곧 나와요|구니|에디봇|에디냥|ZIZI/i.test(s),'제외한 기능·다른 봇 이름·예고 문구 확인');
for (const [rel, s] of [['index.html', html], ['renew.js', read('renew.js')], ['renew.css', read('renew.css')]]) {
  for (const bad of ['절세', '누구나 절세', '누구나 비용']) ok(!s.includes(bad), `${rel} 에 "${bad}" 가 있으면 안 돼요`);
}

// 5-1. 새 단장(2026-12-11): 핵심 기능 10가지 탭 · 휴대폰 먼치킨 길 · 숨긴 정기결제 칸 · 빼기로 한 칸
{
  const NAMES = ["통장 시스템","자동 신청곡","각종 게임","추억의 뽑기판","방송 준비","라이브콜","자동 신청곡","자체 편지함","사운드덱","추억앨범","먼치킨 모바일"];
  const tabsBox = block(html, 'feat-tabs');
  const tabs = [...tabsBox.matchAll(/<button [^>]*role="tab"[^>]*aria-controls="([^"]+)"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/g)];
  ok(/role="tablist"/.test(tabsBox), '#feat-tabs 는 role="tablist" 여야 해요');
  ok(tabs.length === 11 && tabs.every((m, i) => m[2] === NAMES[i]), `제품별 기능 탭 11개가 이름·순서 그대로 있어야 해요 — 지금 ${tabs.map((m) => m[2]).join(', ')}`);
  ok(tabs.every((m) => new RegExp(`<div [^>]*role="tabpanel"[^>]*id="${m[1]}"`).test(html)), '탭마다 role="tabpanel" 화면이 있어야 해요');
  ok(count(tabsBox, /aria-selected="true"/g) === 1, '처음에 고른 탭은 하나여야 해요');
  ok(count(markup, /href="bot\/"/g) >= 3, `휴대폰 먼치킨(bot/)으로 가는 길이 머리줄·첫 화면·마지막에 있어야 해요 — 지금 ${count(markup, /href="bot\/"/g)}개`);
  ok(/<header\b[\s\S]*href="https:\/\/xn--v52b2zk4w\.xn--s22bu18a0ub\.com\/"[\s\S]*<\/header>/.test(html), '머리줄에 휴대폰 먼치킨(모바일.먼치킨.com) 메뉴가 있어야 해요');
  ok(/<section [^>]*id="autopay"[^>]*\bhidden\b/.test(html), '카드 자동 결제 칸(#autopay)은 정기결제가 열릴 때까지 hidden 이어야 해요');
  ok(['call-invite','call-mic','guest-name'].every(id=>block(html,'p-call').includes(id)),'라이브콜 게스트 초대와 마이크 예시');
  const order = ['id="choose"', 'id="move"', 'id="features"', 'id="live"', 'id="pick"', 'id="basic"', 'id="autopay"', 'id="pay"', 'id="faq"'].map((x) => html.indexOf(x));
  ok(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), '칸 순서: 다운로드 → 다른 봇 이어오기 → 핵심 기능 → 무무스튜디오 → 뽑기판 → 기본 기능 → 카드 자동 결제 → 이용권 → 질문');
  ok(block(html, 'faq').includes('id="install-help"') && block(html, 'faq').includes('id="sure"'), '받을 때 경고(#install-help)와 결제 전 확인(#sure)은 자주 묻는 질문(#faq) 안에 있어야 해요');
  for (const bad of ['세금도 내요', '다른 봇들은']) ok(!html.includes(bad), `빼기로 한 글 "${bad}" 이 있으면 안 돼요`);
  // 2차 고침(12/11): 머리줄 웹봇 단추 · 예시 이름은 청취자A~ · 무무스튜디오 예시 두 장 · 추억앨범 PC+휴대폰 사진 · 통장 예시 명령어 다섯
  ok(/<header[\s\S]*?<a class="rn-webbot" href="https:\/\/xn--v52b2zk4w\.xn--s22bu18a0ub\.com\/">[\s\S]*?<span>먼치킨 <\/span>모바일<\/a>[\s\S]*?<\/header>/.test(html), '머리줄에 [먼치킨 모바일] 단추(모바일.먼치킨.com)가 있어야 해요');
  for (const [rel, t] of [['index.html', html], ['renew.js', read('renew.js')]]) for (const old of ['밤톨', '달무리', '별사탕', '구름빵', '모카', '어느 DJ']) ok(!t.includes(old), `${rel}: 예시 이름 "${old}" 대신 청취자A~ · DJ A 를 써요`);
  ok(html.includes('rn-player') && html.includes('곡마다 소리 크기가 달라도 먼치킨이 알아서 맞춰요.'), '자동 신청곡은 재생 바 그림과 볼륨 자동 글이 있어야 해요');
  for (const m of ['media/radio-capture.jpg', 'media/mobile-home.webp', 'media/sounddeck-home.webp', 'media/radio-album-pc.jpg', 'media/radio-album-phone.jpg', 'media/dusk.png', 'media/diary.png']) ok(html.includes(m) && fs.existsSync(path.join(DOCS, m)), `${m} 이 페이지와 폴더에 있어야 해요`);
  const bankTab = (html.match(/id="p-bank"[\s\S]*?id="p-deck"/) || [''])[0];
  for (const c of ['!실드', '!룰렛', '!뽑기', '!펀딩', '!메뉴']) ok(bankTab.split(c).length > 2, `통장 시스템 탭에 ${c} 예시가 있어야 해요`);
  ok(html.includes('PC 송출과 라이브콜은 무료예요.') && html.includes('AI 챗봇이 명령어와 설정 방법을 안내해요.'), '사용자가 정한 글(무무스튜디오 · AI 챗봇)이 있어야 해요');
  for (const t of ['입장 인사', '감사 인사', '단축 명령어', '후원 효과음', '후원 TTS', '애청지수', 'VIP 등급', '금지어 알림', '방송 요약 리포트', '운세·궁합']) ok(block(html, 'basic').includes(`<li>${t}</li>`), `기본 기능에 "${t}" 이 있어야 해요`);
  ok(block(html,'move').includes('명령어와 답장') && block(html,'move').includes('팬분들의 기록'), '옮기는 항목을 안내해요');
}
// 6. 장면 고양이 그림
for (const f of ['bank', 'lottery', 'tax', 'chatbot', 'tools', 'moving']) {
  ok(fs.existsSync(path.join(DOCS, 'art', f + '.webp')), `docs/art/${f}.webp 가 있어야 해요`);
}
// 7. 문장마다 줄바꿈(11/23 규칙 · 11/28 사용자 "마침표 했으면 다음줄에 쓰라고"): 문장 끝(한글 + . ? !) 뒤에 글이 이어지면
//    그 사이에 <br class="br-s"> 가 있어야 해요. 글 조각만 봐요(script·style 안, 봇 채팅 말풍선 .h-bub·.rn-bub, 윈도·엣지 창 그림 .shot 은 빼요).
//    앞 문장이 3자 이하("네.")면 괜찮아요.
{
  const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'use', 'path', 'circle', 'rect', 'line', 'polyline', 'wbr']);
  const parts = html.split(/(<[^>]+>)/);
  const stack = [], tags = [];
  let skip = 0;
  const missing = [];
  parts.forEach((tok, i) => {
    if (tok.startsWith('<')) {
      const m = /^<\s*(\/)?\s*([a-zA-Z0-9]+)/.exec(tok);
      if (!m || tok.startsWith('<!')) return;
      const name = m[2].toLowerCase();
      if (['script', 'style', 'title', 'textarea'].includes(name)) skip += m[1] ? -1 : 1;
      if (m[1]) { const k = tags.lastIndexOf(name); if (k >= 0) { stack.length = k; tags.length = k; } }
      else if (!tok.endsWith('/>') && !VOID.has(name)) { stack.push((/class="([^"]*)"/.exec(tok) || [])[1] || ''); tags.push(name); }
      return;
    }
    if (skip > 0 || !tok.trim() || stack.some((c) => c.split(/\s+/).some((x) => x === 'shot' || x === 'h-bub' || x === 'h-float' || x === 'rn-bub'))) return;
    let from = 0;
    for (const m of tok.matchAll(/([가-힣][.?!]+)[ \t\n]+/g)) {
      const before = tok.slice(from, m.index + m[1].length), after = tok.slice(m.index + m[0].length);
      from = m.index + m[0].length;
      const next = parts[i + 1] || '';
      if (!after.trim() && (!next || next.startsWith('</') || /^<br/i.test(next))) continue;
      if (before.replace(/\s/g, '').length <= 3) continue;
      missing.push(before.trim().slice(-20) + ' / ' + (after.trim() || next).slice(0, 15));
    }
  });
  ok(missing.length === 0, `문장 끝 뒤에 줄바꿈(<br class="br-s">)이 없어요: ${missing.join(' | ')}`);
}

// 약관·개인정보처리방침(2026-12-11 박제관에서 옮겨 옴 — 박제관 시험 readable·terms-renew·bakje-letter-site·bakje-beta 가 보던 글을 여기서)
{
  const terms = read('terms.html'), privacy = read('privacy.html');
  ok(terms.length > 0 && privacy.length > 0, 'docs/terms.html · docs/privacy.html 을 읽지 못했어요');
  const toolsPage = read('tools/index.html');
  const liveDocs = ['live-terms.html', 'live-privacy.html'].map((f) => [f, read(f)]);
  const notice = markup.match(/<aside class="rn-programs"[\s\S]*?<\/aside>/)?.[0] || '';
  const footer = markup.match(/<footer[\s\S]*?<\/footer>/)?.[0] || '';
  ok(notice.includes('먼치킨 BOT</dt><dd>스푼 공식 Open API') && notice.includes('2026년 10월 7일에 스푼 운영 승인을 받았어요.'), '받기 근처에 BOT의 연결 방식과 운영 승인일이 있어야 해요');
  ok(notice.includes('무무스튜디오</dt>') && notice.includes('비공식 PC 송출') && notice.includes('스푼의 승인을 받지 않았어요.'), '받기 근처에 무무스튜디오의 비공식 안내가 있어야 해요');
  ok(footer.includes('먼치킨 BOT은 스푼 운영 승인을 받았어요.') && footer.includes('스푼의 승인 없이'), '바닥글에 BOT과 무무스튜디오의 승인 여부를 구분해요');
  const request = '스푼은 언제든 개발사(뉴비랩)에 배포 중단을 요청할 수 있고, 요청이 오면 무무스튜디오 제공이 중단될 수 있어요.';
  const clause = '스푼은 언제든 개발사인 뉴비랩에 무무스튜디오의 배포 중단을 요청할 수 있어요. 뉴비랩이 이 요청을 받으면 무무스튜디오 제공이 중단될 수 있어요.';
  for (const [where, source] of [['받기', notice], ['바닥글', footer], ['도구', toolsPage], ['계정 약관', terms], ...liveDocs]) {
    const copy = source.replace(/<br>/g, ' ').replace(/<[^>]*>/g, '');
    ok(['받기', '바닥글'].includes(where) ? copy.includes('스푼이 언제든 개발사에 배포 중단을 요청할 수 있고, 요청이 오면 중단될 수 있어요.') : copy.includes(request) || copy.includes(clause), where + '에 스푼이 개발사에 배포 중단을 요청할 경우의 안내가 있어야 해요');
    ok(!/스푼의? (정책|조치|요청이나 조치)|계정 (정지|위험)|이용에 유의/.test(copy), where + '에 예전 무무스튜디오 주의 문구가 남아 있어요');
  }
  for (const [file, doc] of liveDocs) {
    ok(doc.includes('무무스튜디오') && doc.includes('비공식') && doc.includes('스푼의 승인을 받지 않'), file + '에 무무스튜디오의 승인 여부가 있어야 해요');
    for (const [where, source] of [['받기', notice], ['바닥글', footer], ['도구', toolsPage], ['계정 약관', terms], ['계정 방침', privacy], ...liveDocs]) {
      ok(source.includes('href="/' + file + '"'), where + '에서 ' + file + '로 갈 수 있어야 해요');
    }
  }
  // 한 항목(li·td·doc-lead)에 붙은 문장은 줄로 나눠요
  for (const [f, doc] of [['terms.html', terms], ['privacy.html', privacy], ...liveDocs]) {
    const items = [...doc.matchAll(/<(li|td|p)\b[^>]*>([\s\S]*?)<\/(li|td|p)>/g)].map((m) => m[2]);
    ok(items.length > 10, `${f}: 항목이 10개보다 많아야 해요 — 지금 ${items.length}개`);
    const glued = items.filter((t) => /[가-힣)"][.?!](<\/b>)? [가-힣(<"]/.test(t));
    ok(glued.length === 0, `${f}: 한 항목에 문장이 붙어 있어요(줄을 나눠요): ${glued.map((t) => t.slice(0, 40)).join(' | ')}`);
  }
  const itemOf = (doc, tag, needle) => [...doc.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>[\\s\\S]*?</${tag}>`, 'g'))].map((m) => m[0]).find((x) => x.includes(needle)) || '';
  // 약관: 화면 이름은 "정기결제"(옛 "자동 갱신" 없음) · 끄는 단추 이름 · 1년·계좌이체·할부
  ok(!terms.includes('자동 갱신') && !privacy.includes('자동 갱신'), '약관·방침에 옛 이름 "자동 갱신" 이 남아 있어요(화면 이름은 "정기결제")');
  ok(terms.includes('내 정보 › 이용권 › [정기결제 끄기]'), '약관 14번에 "내 정보 › 이용권 › [정기결제 끄기]" 가 있어야 해요(화면 단추 이름과 같게)');
  ok(terms.includes('1년 이용권과 계좌이체에는 정기결제가 없어요.'), '약관 14번: "1년 이용권과 계좌이체에는 정기결제가 없어요."');
  ok(terms.includes('<li>정기결제는 할부로 결제할 수 없어요.</li>'), '약관 14번: "정기결제는 할부로 결제할 수 없어요."');
  // 정기결제는 시작할 때 첫 달 값을 바로 결제(서버 sub-start start 'pay' — 동의 글 sub-2, 2026-12-11 검토) · 1/1 전이면 1/1 부터 30일
  const FIRST = '정기결제를 시작할 때 첫 달 값', JAN = '2027년 1월 1일 전에 시작하면 이용 기간은 2027년 1월 1일부터 1월 31일까지예요.';
  ok(itemOf(terms, 'li', '결제 방법은 세 가지예요.').includes(FIRST) && itemOf(terms, 'li', '결제 방법은 세 가지예요.').includes(JAN), '약관 3번: 정기결제 첫 달은 시작할 때 바로 결제 · 1/1 전이면 1/1 부터 30일');
  ok(itemOf(terms, 'li', '오전 10시(한국 시각)').includes(FIRST) && itemOf(terms, 'li', '오전 10시(한국 시각)').includes(JAN), '약관 14번: 정기결제 첫 달은 시작할 때 바로 결제 · 1/1 전이면 1/1 부터 30일');
  ok(block(html, 'goods').includes(FIRST) && block(html, 'goods').includes(JAN), '첫 페이지 상품 안내(#goods) 정기결제 줄: 첫 달은 시작할 때 바로 결제 · 1/1 전이면 1/1 부터 30일');
  ok(/<b>1개월 이용권\(1회 결제\)<\/b>[\s\S]*<b>1개월 정기결제\(매월 자동결제\)<\/b>[\s\S]*<b>1년 이용권/.test(itemOf(terms, 'li', '결제 방법은 세 가지예요.')), '약관 3번: 결제 방법 세 가지(1개월 이용권(1회 결제) · 1개월 정기결제(매월 자동결제) · 1년 이용권) 순서');
  ok(/카드 번호 대신 결제 회사\(포트원\)가 만든 결제용 번호\(빌링키\)를 암호화해서 보관해요/.test(terms) && /먼치킨은 받지 않아요/.test(itemOf(terms, 'li', '빌링키)를 암호화')), '약관 14번: 빌링키 줄(카드 번호 대신 · 암호화 · 카드 번호는 먼치킨이 받지 않음)');
  ok(/사이트와 먼치킨 프로그램 알림/.test(itemOf(terms, 'li', '결제 7일 전')) && !/메일/.test(itemOf(terms, 'li', '결제 7일 전')), '약관 14번: 결제 7일 전 알림은 사이트·먼치킨 프로그램 알림(메일 아님)');
  ok(terms.includes('SoundDeck 값은 이용권 값에 들어 있지 않아요.'), '약관 3번: SoundDeck 무료 제공 안내');
  for (const [file, source] of [['상품 안내', block(html, 'goods')], ['계정 약관', terms], ['무무스튜디오 약관', read('live-terms.html')]]) {
    ok(['무료', '명령어 10개까지', '녹화·재방송', '먼치킨 PLUS', '먼치킨 PRO', '같은 시간 비교', '다시보기', '묶음 저장', '기록 서버 보관'].every(t => source.includes(t)), file + '에 무료와 유료 등급, PLUS 기록 기능을 안내해요');
  }
  // 방침: 정기결제 줄 · 보관(끄거나 멈추거나 탈퇴하면 지움) · 포트원 맡김 · 편지함 · 베타테스터
  const subRow = itemOf(privacy, 'tr', '정기결제(매월 자동결제)를 켤 때');
  ok(subRow && ['빌링키', '암호화', '가려진 끝 4자리', '다음 결제일', '회차', '결제가 안 된 횟수'].every((t) => subRow.includes(t)) && subRow.includes('먼치킨 서버가 결제 회사로 넘기기만 하고 저장하지 않아요'),
    '방침 1번: "정기결제(매월 자동결제)를 켤 때" 줄(빌링키·암호화·가려진 끝 4자리·다음 결제일·회차·결제가 안 된 횟수 · 이름·휴대폰·이메일은 넘기기만)');
  ok(/먼치킨 서버에는 저장하지 않아요/.test(itemOf(privacy, 'tr', '카드로 결제할 때')), '방침 1번: 카드로 결제할 때 — "먼치킨 서버에는 저장하지 않아요"');
  ok(/끄거나, 정기결제가 멈추거나, 탈퇴하면/.test(itemOf(privacy, 'li', '빌링키')), '방침 3번: 빌링키는 끄거나·멈추거나·탈퇴하면 지움');
  ok(/카드 결제창·본인인증 창 연결과 결과 확인, 정기결제\(빌링키 보관·결제\)/.test(itemOf(privacy, 'tr', '포트원(코리아포트원')), '방침 6번: 포트원 — 카드 결제창·본인인증 창 · 정기결제(빌링키 보관·결제)');
  const letter = privacy.match(/<tr><th scope="row">추억앨범 편지함으로 편지를 보낼 때<\/th><td>([\s\S]*?)<\/td><\/tr>/)?.[1] || '';
  ok(letter && ['보내는 이름', '글', '사진', '회원 번호', '다시 풀 수 없게 바꾼 값', '그 앨범의 DJ', '방송이 끝나면', '늦어도 받은 뒤 하루'].every((t) => letter.includes(t)) && !/7일/.test(letter), '방침 1번: 편지함 줄(모으는 것·누가 보나·방송이 끝나면 지움·늦어도 하루)');
  const keep = privacy.slice(privacy.indexOf('<h2>3. 보관하는 기간</h2>'), privacy.indexOf('<h2>4.'));
  ok(keep.includes('추억앨범 편지함') && keep.includes('방송이 끝나면') && keep.includes('모두 풀기'), '방침 3번: 편지함 보관(방송이 끝나면 · 막은 사람 모두 풀기)');
  ok(privacy.slice(privacy.indexOf('<h2>2. 쓰는 곳</h2>'), privacy.indexOf('<h2>3.')).includes('추억앨범 편지함'), '방침 2번: 쓰는 곳에 추억앨범 편지함');
  ok(privacy.includes('<th scope="row">베타테스터를 신청할 때</th><td>스푼 닉네임, (뽑힌 뒤) 주소 이름·앨범 이름, 하고 싶은 말(선택),') && !privacy.includes('원하는 주소 이름·앨범 이름'), '방침 1번: 베타테스터 줄(뽑힌 뒤 주소 이름·앨범 이름)');
  for (const [f, doc] of [['terms.html', terms], ['privacy.html', privacy]]) ok(/<p class="doc-date">20\d\d년 \d+월 \d+일부터 적용해요/.test(doc), `${f}: 적용 날짜 줄(doc-date)이 있어야 해요`);
}

// 페이지가 부르는 그림·영상 파일이 다 있어야 해요
const assets = [...new Set([...html.matchAll(/\b(?:src|poster|srcset)="([^"#:]+?)"/g)].map((m) => m[1].split('?')[0]))];
const gone = assets.filter((a) => !fs.existsSync(path.join(DOCS, a)));
ok(gone.length === 0, `없는 파일을 불러요: ${gone.join(', ')}`);

// 신규 신청은 세 등급만 허용. 기존 단독 상품 권리와 결제·약관 검사는 별도로 유지.
{
const albumJS=read('album/album.js'), boot=read('album/index.html'), terms=read('terms.html');
const goods=block(html,'goods');
const contains=(source,parts)=>parts.every(t=>source.includes(t));
ok(!html.includes('PLUS 추억앨범')&&!boot.includes('PLUS 추억앨범')&&!html.includes('data-plan="album"'),'신규 단독 상품 카드와 앨범 초기 가격표를 검사해요');
ok(contains(mkPay,['무료','PLUS','PRO','3,000원','30,000원','5,000원','50,000원']),'월·연 요금 표시');
ok(contains(goods,['1개월 이용권 (1회 결제)','1개월 정기결제 (매월 자동결제)','1년 이용권 (1회 결제)','1월 10일에 결제하면 2월 9일까지예요.','12개월','자동으로 연장되거나 다시 결제되지 않아요.']),'세 결제 방식과 연간 단건');
ok(contains(goods,['3일 전에','결제 7일 전에','정기결제 끄기','최대 24시간','BC카드','3개월','6개월','할부가 안 돼요','준비 중']),'정기 안내와 공급·할부');
ok(contains(goods,['3일 안','할인 전','남은 날','7일 안','한 번도 쓰지 않았다면','/terms.html#refund','/terms.html#renew']),'환불 두 갈래와 약관 링크');
ok(contains(terms,['id="refund"','id="renew"','7일 안','한 번도 쓰지 않았다면']),'두 환불 조항으로 바로 가기');
for (const f of ['terms.html','live-terms.html'])ok(contains(read(f),['기존에 구매한 먼치킨 PLUS 추억앨범','신규 판매하지 않아요','정기결제와 환불 조건은 그대로 유지돼요.']),f+'의 기존 회원 권리');
for (const path of ['/terms.html','/privacy.html','/live-terms.html','/live-privacy.html'])ok(block(html,'main').includes('href="'+path+'"')||html.slice(html.indexOf('<footer')).includes('href="'+path+'"'),'같은 도메인 '+path);
ok(contains(albumJS,['PortOne.requestPayment(', 'PortOne.requestIssueBillingKey(', 'if (!S.subAgree)', '결제 금액, 결제 주기, 해지 방법을 확인했으며 매월 자동결제에 동의합니다.', '(필수)']),'카드창 분리와 별도 필수 동의');
ok(contains(albumJS,["const SUB_PLANS = ['munchkin', 'bundle']","const ALBUM_PLANS = [['munchkin'"])&&!/const (?:plans|ALBUM_PLANS) = .*\['album',/.test(albumJS),'앨범 신청과 신규 정기결제에 단독 판매 없음');
ok(contains(html,['class="foot-biz"','호스팅 서비스 제공자','GitHub Pages','사업자등록번호','통신판매업 신고번호','전화번호'])&&!html.includes('<details class="foot-biz"'),'사업자 정보 항상 표시');
ok(contains(albumJS,["h('section', { class: 'foot-biz' }",'GitHub Pages','사업자등록번호','통신판매업 신고번호']),'앨범 사업자 정보');
ok(contains(html,['카드 결제와 정기결제는 준비 중이에요.','지금은 1회 결제만 계좌이체로']),'일반 회원에게 현재 결제 상태 알림');
}

for(const file of ['index.html','tools/index.html','album/index.html','album/album.js','terms.html','privacy.html','live-terms.html','live-privacy.html']){
  const copy=read(file);
  ok(copy.includes('무무스튜디오') && !/(?:먼치킨 (?:LIVE|송출)|BOT·LIVE|LIVE (?:이용약관|개인정보)|BOT과 함께 설치|함께 설치되지만)/.test(copy),file+' 제품명 및 설치 안내');
}
{
const box=block(html,'move');
for(const name of ['지*팬','구*봇','에*봇','에*냥'])ok(box.includes(name),name+' 이전 안내');
ok(!/지지팬|구니봇|에디봇|에디냥|ZIZI/i.test(html+read('dj.js')),'다른 봇 이름 가리기');
ok(block(html,'carry-commands').includes('복사해서')&&block(html,'carry-fans').includes('룰렛권'),'복사와 기록 이전 범위 구분');
ok(block(html,'carry-settings').includes('단축 명령어')&&block(html,'carry-settings').includes('실드 수량'),'파일 형식에 따른 차이');
ok(html.includes('무료로 시작하기')&&html.includes('이용권은 필요할 때만')&&block(html,'choose').includes('MUMU Studio'),'무료 시작과 선택 결제, 프로그램 비교');
ok(!/<button|<details|data-source/.test(box)&&box.includes('소중한 팬분들이 모은'),'봇별 탭이나 접힘 없는 이전 안내');
ok(block(html,'programs').includes('휴대폰으로 방송한다면')&&block(html,'programs').includes('PC로 방송한다면')&&!block(html,'choose').includes('먼치의 방송'),'방송 기기별 선택');
ok(html.includes('기능 미리보기')&&!html.includes('방송 중에 이런 순간')&&html.includes('data-app="studio"'),'제품별 기능 미리보기');
ok(block(html,'p-bank').includes('한 번만')&&block(html,'p-bank').includes('자동으로')&&block(html,'p-bank').includes('팬분들이'),'통장 사용 방식');
}

ok(block(html,'support').includes('https://pf.kakao.com/_hxivxmX/chat')&&block(html,'support').includes('https://discord.gg/XjfyZDfBtW'),'카카오톡과 디스코드 챗봇');
ok(['문제가 있나요?', '프로그램 자체 오류 문의', '보내기', '문제 보고 파일 만들기'].every(s=>block(html,'support').includes(s)),'프로그램별 오류 제보 안내');
ok(['p-live','p-mix','p-call','p-letter'].every(s=>!block(html,s).includes('먼치킨'))&&['p-bank','p-song','p-game','p-pick'].every(s=>!/무무|MUMU/i.test(block(html,s))),'두 제품 미리보기 분리');
ok(read('album/album.js').includes('서아의 추억앨범')&&read('album/album.js').includes('media/dj-rina.png'),'앨범 DJ 프로필과 닉네임');
ok(["letter-phone","letter-list","letter-bg-photo","letter-bg-text","album-home","demo-boards","album-calendar","pick-phone","feed-mdc","spoon-post"].every(k=>fs.existsSync(path.join(DOCS,'media/radio-'+k+'.jpg'))),'앨범 및 편지함 사진 예시');
ok(!/thanks-cookie|munchkin-64|munchkin-256|cat-|livecall-poster|mumu-studio\.png|mumu-songs\.png/.test(['p-live','p-mix','p-call','p-letter','live'].map(k=>block(html,k)).join('')),'MUMU에서 예전 캐릭터 예시 제외');
if (fails.length) {
  for (const f of fails) console.log('✗ ' + f);
  console.log(`검사 실패 ${fails.length}개 (통과 ${passed}개)`);
  process.exit(1);
}
console.log(`검사 통과 ${passed}개`);
