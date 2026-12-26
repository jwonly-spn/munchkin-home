// 지금 기록을 파일로 받기 · 옮겨 오기 되돌리기(2026-12-23, 가져오기-17).
//  새 서버 길 없이 이미 있는 두 길만 써요: 기록 창의 백업(/api/live-records?action=backup)으로 받고, 이사 파일 올리기(/web/import-pc)로 되돌려요.
import {uploadBackup} from '../web/web-import.js';
import {importResult} from '../web/gate-flow.js';

export const KEEP_NAME = '지금 기록 파일로 받기';
export const NOT_KEPT = '지금 기록을 받아 두지 못해서 옮기지 않았어요. 잠시 뒤 다시 해 주세요.';
export const fileName = (now = new Date()) => `먼치킨-기록-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}.munchkin`;

/** 지금 봇 기록 전체를 파일로. 기록이 아직 없으면 null */
export async function takeBackup(accountId, {fetch: get = globalThis.fetch} = {}) {
  const r = await get('/api/live-records?action=backup&account=' + accountId, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'});
  if (r.ok) { const b = await r.blob(); if (b.size) return b; throw Error('기록 파일이 비어 있어요. 다시 해 주세요.'); }
  const e = await r.json().catch(() => ({}));
  if (e?.code === 'NO_RECORDS') return null;
  throw Error(e?.error || e?.message || '기록을 파일로 받지 못했어요. 다시 해 주세요.');
}
export function saveFile(blob, name = fileName(), doc = document) {
  const a = doc.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; doc.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
/** 받아 둔 기록으로 통째로 되돌려요. 되면 '' · 안 되면 까닭 글 */
export async function putBack(blob, {web = globalThis.MUNCHKIN_WEB, upload = uploadBackup} = {}) {
  const r = importResult(await upload(blob, {web, replace: true}));
  return r.ok ? '' : r.text || '되돌리지 못했어요. 다시 해 주세요.';
}
