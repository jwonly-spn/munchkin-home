// 무무 주요공지 파일 만들기(2026-12-19 지원 님 "공지 게시판에 사진 올릴 수 있어?" → "ㄱㄱ").
//  원본은 docs/mumu/notices-v2.json 하나예요. 글 안에 한 줄로 [사진: img/파일.png] 를 쓰면 무무 0.1.7부터 그 자리에 사진이 나와요.
//  사진 파일은 docs/mumu/img/ 에 넣어요(png·jpg·jpeg·webp·gif).
//  무무 0.1.6까지는 사진 줄을 글자로 보여 주니까, 이 도구가 사진 줄을 뺀 docs/mumu/notices.json 을 만들어요(0.1.6은 이 파일을 읽어요).
//  사용: node tools/mumu-notices.mjs          → 검사 + notices.json 새로 쓰기
//        node tools/mumu-notices.mjs --확인만 → 쓰지 않고 검사만(틀린 곳이 있으면 끝 코드 1)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'mumu');
const SRC = path.join(DIR, 'notices-v2.json'), OUT = path.join(DIR, 'notices.json');
const PHOTO_LINE = /^\[사진\s*:\s*(\S+?)\s*\]$/;
const PHOTO_PATH = /^(?!.*\.\.)(?!\/)[A-Za-z0-9][A-Za-z0-9._\/-]{0,199}\.(?:png|jpe?g|webp|gif)$/i;
const ORIGINS = ['https://xn--s22bu18a0ub.com/mumu/', 'https://먼치킨.com/mumu/'];

const checkOnly = process.argv.includes('--확인만');
const src = JSON.parse(fs.readFileSync(SRC, 'utf8'));
if (!Array.isArray(src?.notices)) throw Error('notices-v2.json 에 "notices" 목록이 없어요.');
const problems = [];
let photos = 0;
const old = src.notices.map((n) => {
  if (typeof n?.body !== 'string') return n;
  const lines = [];
  for (const line of n.body.split('\n')) {
    const m = PHOTO_LINE.exec(line.trim());
    if (!m) { lines.push(line); continue; }
    let p = m[1];
    for (const o of ORIGINS) if (p.startsWith(o)) p = p.slice(o.length);
    if (!PHOTO_PATH.test(p)) problems.push(`${n.id}: 사진 경로가 이상해요 — ${m[1]}`);
    else if (!fs.existsSync(path.join(DIR, p))) problems.push(`${n.id}: 사진 파일이 없어요 — docs/mumu/${p}`);
    else photos++;
  }
  return {...n, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()};
});
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const text = JSON.stringify({notices: old}, null, 2) + '\n';
if (checkOnly) { console.log(`검사 통과: 공지 ${old.length}개 · 사진 ${photos}장`); process.exit(0); }
fs.writeFileSync(OUT, text, 'utf8');
console.log(`notices.json 새로 씀: 공지 ${old.length}개 · 사진 ${photos}장(0.1.6용 파일에서는 사진 줄을 뺌)`);
