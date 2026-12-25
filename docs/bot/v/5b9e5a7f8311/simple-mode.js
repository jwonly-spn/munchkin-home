// 간단 모드(2026-11-07 — 사용자 11/5·11/7 "UI 너무 복잡", 보고서 12번). 방송 관리 창(봇 프로그램)에서만.
// 켜면 메뉴(왼쪽 아이콘 줄·펼침·전체 메뉴·묶음 화면 위 탭)에 자주 쓰는 화면만 보인다 — 무엇이 남는지는 shell-search.js SIMPLE_PAGES.
// 화면을 지우거나 막지 않는다: 메뉴 찾기(Ctrl+K)·즐겨찾기·다른 화면의 › 단추·전체 메뉴의 [모든 메뉴 보기]로는 모든 화면이 그대로 열린다.
// 값: 이 PC 화면 설정 localStorage 'jun-simple'('1' 켜짐 · '0' 꺼짐). ui-preferences 가 기록 폴더 옆에 보관해 백업·PC 옮기기에 함께 간다.
// 처음 값(아직 없을 때): 엔진 상태를 처음 받았을 때 정한다 — 기록이 아직 없으면(새 설치) 켜고, 기록이 있으면(이미 쓰던 기록) 끈다.
// 바뀌면 body[data-simple=on|off] 와 window 'jun-simple' 알림(control-desk.js·manager.js 가 메뉴를 다시 그린다).
import {SIMPLE_KEY,readSimple,simpleDefault} from './shell-search.js';

const app=()=>globalThis.window?.junApp||null;
const store=()=>{try{return globalThis.localStorage||null;}catch{return null;}};
const read=()=>{try{return readSimple(store()?.getItem(SIMPLE_KEY));}catch{return null;}};
const write=on=>{try{store()?.setItem(SIMPLE_KEY,on?'1':'0');}catch{}};
// 봇 프로그램만(판을 모르는 동안·통합판·송출은 없다)
export const simpleAvailable=()=>app()?.program==='bot';
export const simpleOn=()=>simpleAvailable()&&read()===true;
export const SIMPLE_TEXT=Object.freeze({
 on:'간단 모드를 켰어요. 자주 쓰는 메뉴만 보여요. 다른 화면은 메뉴 찾기(Ctrl+K)나 전체 메뉴의 [모든 메뉴 보기]로 열 수 있어요.',
 off:'간단 모드를 껐어요. 모든 메뉴가 보여요.',
 turnOn:'간단 모드 켜기',turnOff:'간단 모드 끄기',
 title:'자주 쓰는 메뉴만 보이게 해요. 숨긴 화면도 메뉴 찾기(Ctrl+K)로 언제든 열 수 있어요.'
});
// 봇 프로그램(2026-11-19 화이트 갤러리 — 왼쪽 [전체 메뉴] 단추가 [찾기]): 자리 말만 다르다. 그 밖의 판은 위 글 그대로.
export const SIMPLE_TEXT_BOT=Object.freeze({...SIMPLE_TEXT,
 on:'간단 모드를 켰어요. 자주 쓰는 메뉴만 보여요. 다른 화면은 왼쪽 [찾기](Ctrl+K) 창의 [모든 메뉴 보기]로 열 수 있어요.',
 title:'자주 쓰는 메뉴만 보이게 해요. 숨긴 화면도 왼쪽 [찾기](Ctrl+K)로 언제든 열 수 있어요.'
});
export const simpleText=(bot=globalThis.document?.body?.dataset?.program==='bot')=>bot?SIMPLE_TEXT_BOT:SIMPLE_TEXT;
// 처음 정하기(값이 없고 판·기록 상태를 알 때 한 번). → 정했으면 true
export function settleSimple(status,{build=app()?.build,storage=store()}={}){
 try{if(readSimple(storage?.getItem(SIMPLE_KEY))!==null)return false;}catch{return false;}
 if(build?.features?.program!=='bot'||typeof status?.imported!=='boolean')return false;
 try{storage.setItem(SIMPLE_KEY,simpleDefault({imported:status.imported,flavor:build.flavor})?'1':'0');return true;}catch{return false;}
}
let installed=false;
export function installSimpleMode({toast=()=>{},doc=globalThis.document,win=globalThis.window}={}){
 if(installed||!doc?.body||!win)return null;installed=true;
 if(!doc.querySelector('link[href="/bot/v/5b9e5a7f8311/simple-mode.css"]')){const l=doc.createElement('link');l.rel='stylesheet';l.href='/bot/v/5b9e5a7f8311/simple-mode.css';doc.head?.append(l);}
 let last=null,button=null;
 // ⋯ 메뉴의 단추(화면 설정 묶음 맨 앞 — 어두운 화면 위). 봇 프로그램이 아니면 숨긴다.
 const paintButton=()=>{
  const menu=doc.getElementById('more-menu');if(!menu)return;
  if(!button){button=doc.createElement('button');button.type='button';button.id='simple-toggle';button.onclick=()=>set(!simpleOn());const theme=doc.getElementById('theme-toggle');if(theme&&theme.parentNode===menu)menu.insertBefore(button,theme);else menu.append(button);}
  // 같은 값이면 다시 쓰지 않는다(묶음 9 — 상태를 받을 때마다 같은 글·표시를 다시 써서 ⋯ 메뉴가 1초마다 다시 정리되던 것)
  const hide=!simpleAvailable(),text=simpleOn()?SIMPLE_TEXT.turnOff:SIMPLE_TEXT.turnOn,title=simpleText().title,pressed=String(simpleOn());
  if(button.hidden!==hide)button.hidden=hide;if(button.textContent!==text)button.textContent=text;if(button.title!==title)button.title=title;if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
 };
 const paint=()=>{
  const v=simpleAvailable()?(simpleOn()?'on':'off'):'';
  if(v){if(doc.body.dataset.simple!==v)doc.body.dataset.simple=v;}else if('simple' in doc.body.dataset)delete doc.body.dataset.simple;
  paintButton();
  if(v!==last){last=v;win.dispatchEvent(new CustomEvent('jun-simple',{detail:{on:v==='on'}}));}
 };
 function set(on){write(Boolean(on));paint();toast(on?simpleText().on:SIMPLE_TEXT.off);}
 // 판(build-info)을 알았을 때 manager.js 가 부른다: 상태를 이미 받았으면 그때 처음 값을 정한다
 const refresh=()=>{settleSimple(app()?.status?.());paint();};
 // 다른 화면 조각(control-desk.js 전체 메뉴)이 쓰는 길
 if(win.junApp)win.junApp.simple={on:simpleOn,available:simpleAvailable,set,refresh};
 win.addEventListener('jun-status',e=>{settleSimple(e.detail);paint();});
 win.addEventListener('storage',e=>{if(e.key===SIMPLE_KEY||e.key===null)paint();});
 paint();
 return{set,refresh};
}
