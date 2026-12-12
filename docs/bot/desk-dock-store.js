// 칸 나누기 판 저장(2026-12-12 대격변 묶음 2): 이 PC 의 localStorage 'jun-desk-dock' = {panels:[조각 열쇠…], layout: dockview 배치 JSON}.
// 조각 열쇠: 상황판 칸(nums·f:games …) 또는 'p:<화면>'(채팅·신청곡 같은 화면). 청취자 정보는 넣지 않는다.
import {cleanShareDock} from './desk-share.js';
export const DOCK_KEY='jun-desk-dock';
export const DOCK_MAX=6;
export function readDock(store=globalThis.localStorage){try{return cleanShareDock(JSON.parse(store?.getItem(DOCK_KEY)||'null'));}catch{return null;}}
export function writeDock(d,store=globalThis.localStorage){const c=cleanShareDock(d);try{if(c)store?.setItem(DOCK_KEY,JSON.stringify({panels:c.panels.slice(0,DOCK_MAX),layout:c.layout}));else store?.removeItem(DOCK_KEY);}catch{}return c;}
