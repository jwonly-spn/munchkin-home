// 먼치킨 소개·다운로드 페이지(먼치킨.com)를 만든다.
// 현재 첫 화면은 docs/index.html이 원본이다. 무무만 바꾸려면 --studio <공개한 설치 파일 경로>.
// 예전 페이지 원본은 claude.ai 페이지용 `다운로드페이지\jun-live-download.html`(doctype·head 없이 쓰는 모양)이라,
// 여기서 앞쪽 <title>·<meta>·<link> 를 head 로 옮기고 claude.ai 가 넣어 주던 기본 틀(글자 모양·여백·[hidden])을 직접 넣어 docs/index.html 로 쓴다.
// 사용: node tools/build-home.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..'), WORK = path.join(ROOT, '..');
const SOURCE = path.join(WORK, '다운로드페이지', 'jun-live-download.html');
const DOCS = path.join(ROOT, 'docs');
// 새 주소(한글 도메인은 브라우저가 알아보는 영문 표기로 적는다)
export const HOME = 'https://xn--s22bu18a0ub.com/';   // 먼치킨.com
// 키우기.com — 인증서가 나오기 전에는 https 가 열리지 않아 http 로 건다(인증서가 나와 https 강제가 켜지면 http 는 https 로 저절로 넘어간다, 2026-10-08)
export const KIUGI = 'https://xn--ok0bp87bn6g.com/'; // 2026-11-08 Cloudflare 로 https

// 새 첫 화면을 예전 통합 설치 안내로 덮어쓰지 않는다. BOT의 판은 기존 공개 도구가 관리한다.
const index = path.join(DOCS, 'index.html');
const current = fs.existsSync(index) ? fs.readFileSync(index, 'utf8') : '';
if (current.includes('rn-home') || process.argv.includes('--studio')) {
  if (!current.includes('rn-home')) throw Error('무무 받기를 넣은 첫 화면이 필요해요.');
  const pos = process.argv.indexOf('--studio');
  if (pos !== -1) {
    const file = process.argv[pos+1] || '';
    const version = /^Munchkin-Studio-Setup-(\d+\.\d+\.\d+)\.exe$/.exec(path.basename(file))?.[1];
    if (!version) throw Error('무무스튜디오 설치 파일 이름을 확인해 주세요.');
    // --studio-product 0.1.0은 무무 제품 번호, version은 서명된 업데이트 파일의 번호.
    const productPos=process.argv.indexOf('--studio-product');
    const product=productPos<0?version:process.argv[productPos+1];
    if(!/^\d+\.\d+\.\d+$/.test(product||''))throw Error('무무 제품 버전을 확인해 주세요.');
    const stat = fs.statSync(file);
    if (!stat.isFile() || !stat.size) throw Error('무무스튜디오 설치 파일을 찾지 못했어요.');
    const url = 'https://github.com/jwonly-spn/munchkin-studio-updates/releases/download/v'+version+'/MUMU-Studio-Setup-'+product+'.exe'; // 사람이 받는 이름(12/19 지원 님). 업데이트용 파일 이름은 그대로 두고 같은 릴리스에 이 이름의 사본을 따로 올려요(작업 폴더 tools\\mumu-home.cjs).
    const link = /data-dl="studio" href="[^"]*"/g;
    const label = /무무스튜디오 \d+\.\d+\.\d+ · Windows 10·11 \(64비트\) · \d+MB/g;
    if (current.match(link)?.length !== 2 || current.match(label)?.length !== 1) throw Error('무무 받기 단추와 판 표시를 확인해 주세요.');
    const marker=/<span class="rn-mumu-version"(?: data-update-build="[0-9.]+")?>/g;
    if(current.match(marker)?.length!==1)throw Error('무무 버전 표시가 필요해요.');
    const meta=product===version?'':' data-update-build="'+version+'"';
    const next = current.replace(marker,'<span class="rn-mumu-version"'+meta+'>').replace(link, 'data-dl="studio" href="'+url+'"')
      .replace(label, '무무스튜디오 '+product+' · Windows 10·11 (64비트) · '+Math.round(stat.size/1048576)+'MB');
    if (next !== current) fs.writeFileSync(index, next);
    console.log('무무스튜디오 '+product+' 받기와 용량 확인');
  }
} else {
let body = fs.readFileSync(SOURCE, 'utf8').replace(/^﻿/, '');
// 맨 앞의 <title>·<meta>·<link> 줄은 head 로 옮긴다
const head = [];
for (;;) {
  const m = body.match(/^\s*(<title>[\s\S]*?<\/title>|<meta\b[^>]*>|<link\b[^>]*>)/);
  if (!m) break;
  head.push(m[1]);
  body = body.slice(m[0].length);
}
if (!head.some((x) => x.startsWith('<title>'))) throw Error('원본 맨 앞에 <title> 이 없어요.');
// claude.ai 페이지에만 보이는 "새 주소로 옮겼어요" 안내는 뺀다
body = body.replace(/<!--ARTIFACT-ONLY-->[\s\S]*?<!--\/ARTIFACT-ONLY-->\s*/g, '');
// 키우기 사이트 주소를 새 도메인으로
body = body.replaceAll('https://jwonly-spn.github.io/jun-live-fanpage/', KIUGI);
if (body.includes('jwonly-spn.github.io/jun-live-fanpage')) throw Error('예전 키우기 주소가 남아 있어요.');

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${head.join('\n')}
<meta property="og:title" content="먼치킨 · 스푼 DJ를 위한 채팅 봇">
<meta property="og:description" content="스푼 운영 승인을 받은 DJ용 채팅 봇. 지금 무료로 받을 수 있어요.">
<meta property="og:url" content="${HOME}">
<meta property="og:image" content="${HOME}munchkin-256.png">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="munchkin-64.png">
<link rel="apple-touch-icon" href="munchkin-256.png">
<link rel="canonical" href="${HOME}">
<style>
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;background:#FFF9F3}
img{max-width:100%}
[hidden]{display:none!important}
</style>
</head>
<body>
${body.trim()}
</body>
</html>
`;

fs.mkdirSync(DOCS, {recursive: true});
fs.writeFileSync(path.join(DOCS, 'index.html'), html);
// 없는 주소는 첫 화면으로
fs.writeFileSync(path.join(DOCS, '404.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>먼치킨</title><meta http-equiv="refresh" content="0; url=/"><link rel="canonical" href="${HOME}">
<style>body{margin:0;padding:40px 16px;font:16px/1.6 system-ui,sans-serif;background:#FFF9F3;color:#3A2B24;text-align:center}a{color:#C8466B}</style>
</head><body><p>페이지를 찾을 수 없어요. <a href="/">먼치킨 첫 화면으로 가기</a></p></body></html>
`);
fs.writeFileSync(path.join(DOCS, '.nojekyll'), '');
// 아이콘
const ICONS = path.join(WORK, '아이콘');
fs.copyFileSync(path.join(ICONS, 'munchkin.ico'), path.join(DOCS, 'favicon.ico'));
for (const s of [64, 256]) fs.copyFileSync(path.join(ICONS, `munchkin-${s}.png`), path.join(DOCS, `munchkin-${s}.png`));
// 스푼 연결(OAuth)에서 돌아오는 페이지 — 키우기.com 인증서가 나오기 전까지 https 로 받을 수 있는 자리(2026-10-19).
// 원본은 팬페이지 저장소 docs/spoon.* 그대로 복사한다(글의 옛 이름 "JUN LIVE" 만 "먼치킨"으로).
const FAN = path.join(WORK, '팬페이지', 'docs');
for (const f of ['spoon.html', 'spoon.js', 'spoon.css']) {
  const src = path.join(FAN, f);
  if (!fs.existsSync(src)) throw Error(`팬페이지 docs/${f} 가 없어요.`);
  // 조사: "JUN LIVE와/는" → "먼치킨과/은"(받침) 먼저, 나머지는 그대로 이름만
  fs.writeFileSync(path.join(DOCS, f), fs.readFileSync(src, 'utf8').replaceAll('JUN LIVE와', '먼치킨과').replaceAll('JUN LIVE는', '먼치킨은').replaceAll('JUN LIVE', '먼치킨'));
}
// 자리표시가 남아 있으면 올리지 않는다(2026-10-19 W8b 권고): 이메일·시행일·확인 표시는 공개 전에 채워야 한다.
for (const f of ['index.html']) {
  const t = fs.readFileSync(path.join(DOCS, f), 'utf8');
  const left = ['[이메일 주소]', '[날짜]', '[확인 필요', '[확인]'].filter((k) => t.includes(k));
  if (left.length && !process.argv.includes('--allow-placeholders')) throw Error(`${f} 에 자리표시가 남아 있어요: ${left.join(' ')} — 채운 뒤 다시 만들어요(시험만이면 --allow-placeholders).`);
}
console.log('docs/index.html', html.length, 'bytes · head', head.length, '줄');
}
