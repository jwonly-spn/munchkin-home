// 놀이마다 따로 만든 화면. 파일 하나가 놀이 하나를 맡아요(stage/<놀이>.js · 모양은 stage/<놀이>.css).
// 새 화면이 없는 놀이(mount 가 null)는 예전 설정 화면(play.js detail)이 그대로 나와요.
// 키우기(kiugi)는 화면이 따로 있어서 여기에 없어요. 통장(bank)과 메뉴판(menu)은 왼쪽 메뉴 화면이에요(screens/pages.js).
import {esc} from '../../ui/common.js';
import {ico} from '../../icons.js';

const ids=new Set('roulette russian pick draw firstboard catchmind stock fish typing rps battle funding shield gauge bid lotto life chosung updown ox balance dice reaction lucky pinball teams auction letters fortune rank slides songs bank menu'.split(' '));

// 놀이 하나의 모양 파일은 그 놀이를 처음 열 때 한 번만 실어요. 규칙은 모두 .stg-<놀이> 로 시작해야 해요.
const sheets=new Map();
export function sheet(name){
 if(!sheets.has(name))sheets.set(name,new Promise(done=>{
  const link=document.createElement('link');
  link.rel='stylesheet';link.href=new URL('./'+name+'.css',import.meta.url).href;
  link.onload=()=>done();
  link.onerror=()=>{sheets.delete(name);link.remove();done();}; // 못 받았으면 다음에 열 때 다시 받아요
  document.head.append(link);
 }));
 return sheets.get(name);
}
export async function stageOf(id){
 if(!ids.has(id))return null;
 const module=await import('./'+id+'.js').catch((e)=>import('../../../m/late.js').then((l)=>l.lost(e)));
 if(!module.mount)return null;
 await Promise.all([sheet('kit'),sheet(id)]);
 return module;
}
// 켜고 끄는 미는 스위치(12/22 지원 님 "슬라이드 버튼식으로"). 새 화면과 예전 설정 화면이 같이 써요.
export const powerSwitch=(act,name,on,{disabled=false,why=''}={})=>
 `<button type="button" class="plain stgPower" data-act="${esc(act)}" role="switch" aria-checked="${!!on}" aria-label="${esc(name)}"${disabled?` disabled title="${esc(why)}"`:''}><i></i><span>${on?'켜짐':'꺼짐'}</span></button>`;
// 새 화면의 맨 윗줄. 시안 찍는 도구(tools/stage-shot)도 이것을 그대로 써요.
// home:false — 왼쪽 메뉴에서 바로 여는 화면(통장·메뉴판)은 돌아갈 목록이 없어서 화살표와 별이 없어요.
export const stageHead=(item,{star=false,tier='',home=true}={})=>
 `<header class="between stgHead"><div class="row">${home?`<button type="button" class="plain icon" data-act="home" aria-label="놀이 목록으로" title="놀이 목록으로"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>`:''}<h1 tabindex="-1">${esc(item.name)}</h1>${tier}</div>
  <div class="row"><small class="saved" role="status">자동 저장됨</small><button type="button" class="soft stgRetry" data-act="save">다시 저장</button><span class="stgPowerSlot"></span>${home?`<button type="button" class="plain icon" data-act="star:${item.id}" aria-label="즐겨찾기" title="즐겨찾기" aria-pressed="${star}">${ico('Star')}</button>`:''}</div></header>`;
