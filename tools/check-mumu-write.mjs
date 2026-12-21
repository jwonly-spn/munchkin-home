// 무무 공지 쓰기 화면(docs/mumu/write.*) 검사 — 이 PC 에서만 쓰는 도구예요(브라우저 없이).
//   node tools/check-mumu-write.mjs → 통과면 "검사 통과 N개"(종료 코드 0), 실패면 빠진 것을 한 줄씩(종료 코드 1).
//   지키는 것: 검색엔진에 안 잡힘 · CSP(서버는 Supabase 한 곳만) · 비밀 키 없음 · 사진 주소 규칙(앱과 같게) · 문장마다 줄 바꾸기.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'mumu');
const html = fs.readFileSync(path.join(DIR, 'write.html'), 'utf8'), js = fs.readFileSync(path.join(DIR, 'write.js'), 'utf8');
const fails = []; let passed = 0;
const ok = (c, m) => { if (c) passed++; else fails.push(m); };
ok(/<meta name="robots" content="noindex, nofollow/.test(html), 'noindex 가 없어요');
ok(/connect-src https:\/\/aksegkhhugqvvaidgvro\.supabase\.co;/.test(html), 'CSP connect-src 가 Supabase 한 곳이 아니에요');
ok(/script-src 'self';/.test(html) && !/unsafe-inline|unsafe-eval/.test(html), 'CSP script-src 가 느슨해요');
ok(!/service_role|sb_secret_|eyJhbGciOi/.test(js + html), '비밀 키처럼 보이는 글이 있어요');
ok(/sb_publishable_/.test(js), '공개 키가 없어요');
ok(/mk_session/.test(js), '먼치킨.com 로그인 세션을 읽지 않아요');
ok(/confirm\(`"\$\{n\.title\}" 공지를 지울까요\?/.test(js), '지우기 전에 한 번 더 묻지 않아요');
const m = await import(pathToFileURL(path.join(DIR, 'write.js')).href);
const B = 'https://aksegkhhugqvvaidgvro.supabase.co/storage/v1/object/public/mumu-notices/';
ok(m.photoSrc(B + 'n/2026-12/a.jpg') === B + 'n/2026-12/a.jpg', '버킷 사진 주소를 못 받아요');
ok(m.photoSrc('img/a.png') === '/mumu/img/a.png', 'mumu/ 아래 사진을 못 받아요');
for (const bad of [B + '../x.png', 'https://evil.example/a.png', B + 'a.svg', '//x/a.png', 'javascript:alert(1)']) ok(m.photoSrc(bad) === null, '막아야 할 사진 주소: ' + bad);
ok(m.breakSentences('안녕하세요. 반가워요! 괜찮나요? 네') === '안녕하세요.\n반가워요!\n괜찮나요?\n네', '문장마다 줄 바꾸기가 틀려요');
ok(m.breakSentences('0.1.14 가 나왔어요.') === '0.1.14 가 나왔어요.', '판 번호를 나눠요');
ok(m.breakSentences(`다음. 글\n[사진: ${B}a.jpg]`) === `다음.\n글\n[사진: ${B}a.jpg]`, '사진 줄을 건드려요');
ok(m.photoCount(`a\n[사진: ${B}a.jpg]\n [사진: img/b.png] \nb`) === 2, '사진 수가 틀려요');
const bl = m.blocks(`첫 줄\n둘째 줄\n[사진: ${B}a.jpg]\n\n다음 문단\n[사진: https://evil.example/x.png]`);
ok(JSON.stringify(bl) === JSON.stringify([{text: ['첫 줄', '둘째 줄']}, {photo: B + 'a.jpg'}, {text: ['다음 문단']}, {bad: '[사진: https://evil.example/x.png]'}]), '미리 보기 덩이가 틀려요');
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
console.log(`검사 통과 ${passed}개`);
