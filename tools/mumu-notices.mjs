// 무무 주요공지 파일 만들기(2026-12-19 지원 님 "공지 게시판에 사진 올릴 수 있어?" → "ㄱㄱ").
//  원본은 docs/mumu/notices-v2.json 하나예요. 글 안에 한 줄로 [사진: img/파일.png] 를 쓰면 무무 0.1.7부터 그 자리에 사진이 나와요.
//  사진 파일은 docs/mumu/img/ 에 넣어요(png·jpg·jpeg·webp·gif).
//  무무 0.1.6까지는 사진 줄을 글자로 보여 주니까, 이 도구가 사진 줄을 뺀 docs/mumu/notices.json 을 만들어요(0.1.6은 이 파일을 읽어요).
//  사용: node tools/mumu-notices.mjs          → 검사 + notices.json 새로 쓰기
//        node tools/mumu-notices.mjs --확인만 → 쓰지 않고 검사만(틀린 곳이 있으면 끝 코드 1)
//        node tools/mumu-notices.mjs --표에서 → 운영자 앱 "무무 공지"의 글을 받아 두 파일 새로 쓰기(옛 앱용 · GitHub Actions 30분마다)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'mumu');
const SRC = path.join(DIR, 'notices-v2.json'), OUT = path.join(DIR, 'notices.json');
const PHOTO_LINE = /^\[사진\s*:\s*(\S+?)\s*\]$/;
const PHOTO_PATH = /^(?!.*\.\.)(?!\/)[A-Za-z0-9][A-Za-z0-9._\/-]{0,199}\.(?:png|jpe?g|webp|gif)$/i;
const ORIGINS = ['https://xn--s22bu18a0ub.com/mumu/', 'https://먼치킨.com/mumu/'];
// 운영자 앱(한이준.com/ops/ "무무 공지" 탭, 12/21)이 올린 사진: 공지 사진 버킷 공개 주소. 0.1.14 앞 앱은 이 줄을 보여 주지 못하고 조용히 빼요.
const BUCKET_BASE = 'https://aksegkhhugqvvaidgvro.supabase.co/storage/v1/object/public/mumu-notices/';

const checkOnly = process.argv.includes('--확인만');
// --표에서: 운영자가 운영자 앱(한이준.com/ops/)에서 쓴 공지(Supabase 표 jl_mumu_notices, 공개 읽기)를 받아 notices-v2.json 을 새로 써요.
//  0.1.13 이하 앱은 이 정적 파일만 읽으니, 사이트를 올릴 때 이것부터 돌리면 옛 앱에도 같은 글이 보여요.
//  옛 앱은 '고정'을 모르니 고정 글은 '중요'로도 표시해요(새 앱은 pinned 를 그대로 읽어요).
if (process.argv.includes('--표에서')) {
  const REST = 'https://aksegkhhugqvvaidgvro.supabase.co/rest/v1/jl_mumu_notices?select=id,date,title,body,important,pinned,program,until&deleted_at=is.null&order=pinned.desc,important.desc,date.desc,id.desc&limit=50';
  const KEY = 'sb_publishable_45cIqG4dGLSlev-rmNiVDg_uG8szVzD';
  const res = await fetch(REST, {headers: {apikey: KEY, Accept: 'application/json'}, signal: AbortSignal.timeout(15000)});
  // 표를 아직 만들지 않았으면(404) 파일은 그대로 두고 조용히 끝내요(자동 맞춤이 실패로 쌓이지 않게)
  if (res.status === 404) { console.log('표가 아직 없어요. notices-v2.json 은 그대로예요.'); process.exit(0); }
  if (!res.ok) { console.error(`표를 읽지 못했어요 (${res.status}). notices-v2.json 은 그대로예요.`); process.exit(1); }
  const rows = await res.json();
  if (!Array.isArray(rows)) { console.error('표 답이 이상해요. notices-v2.json 은 그대로예요.'); process.exit(1); }
  const notices = rows.map((r) => {
    const n = {id: r.id, date: r.date, title: r.title, body: r.body || ''};
    if (r.important || r.pinned) n.important = true;
    if (r.pinned) n.pinned = true;
    if (r.program && r.program !== 'studio') n.program = r.program;
    if (r.until) n.until = r.until;
    return n;
  });
  if (!checkOnly) fs.writeFileSync(SRC, JSON.stringify({notices}, null, 2) + '\n', 'utf8');
  console.log(`표에서 공지 ${notices.length}개를 받았어요${checkOnly ? '(확인만 — 쓰지 않음)' : ' → notices-v2.json'}.`);
}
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
    if (p.startsWith(BUCKET_BASE)) { if (PHOTO_PATH.test(p.slice(BUCKET_BASE.length))) photos++; else problems.push(`${n.id}: 사진 주소가 이상해요 — ${m[1]}`); continue; }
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
