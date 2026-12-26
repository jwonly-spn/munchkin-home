// 같은 알림 다시 보지 않기(2026-12-19 지원 님 "해당 디제이 프로그램에도 알림이 너무 많이 떠서 정신 없대. 같은 알림 다시 보지 않기 버튼 만들자").
//  위쪽 띠(live.js #trouble)와 아래 알림 글(common.js notify 의 mute 알림)에 [다시 보지 않기]. 누르면 같은 알림(종류|제목)은 이 PC 에서 다시 띄우지 않는다.
//  본체에도 넘겨 Windows 알림도 멈춘다(desktop/alert-mute.cjs — 열쇠 모양이 같다). 되돌리기는 설정 → [숨긴 알림 다시 보기].
//  자동 오류 보고는 그대로 간다(숨겨도 개발자는 알아야 해서).
import {has} from '../look-name.js';
const KEY = 'mumu.mutedAlerts', MAX = 50;
export const alertKey = (a) => `${String(a?.kind || '')}|${String(a?.title || '').trim()}`.slice(0, 160);
function read() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((k) => typeof k === 'string').slice(-MAX) : []; } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch {}
  if (has.air) try { void window.studioWindow?.muteAlerts?.(list.slice(-MAX))?.catch?.(() => {}); } catch {}
  try { window.dispatchEvent(new CustomEvent('mumu-muted-alerts')); } catch {}
}
export const mutedCount = () => read().length;
export const isMuted = (a) => read().includes(typeof a === 'string' ? a : alertKey(a));
export function muteAlert(a) {
  const key = typeof a === 'string' ? a : alertKey(a);
  if (!key.includes('|') || key === '|') return;
  write([...read().filter((k) => k !== key), key]);
}
export function unmuteAll() { write([]); }
// 켤 때 한 번: 화면의 목록을 본체에 맞춘다(본체 파일이 지워졌어도 화면 기억대로)
export function syncMutedAlerts() { const list = read(); if (list.length) write(list); }
