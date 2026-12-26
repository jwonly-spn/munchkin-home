import {pageHidden} from '../board-kit.js';
export {pageHidden};
export function onReturn(fn){
 let hidden=pageHidden();
 const check=()=>{const prev=hidden;hidden=pageHidden();if(prev&&!hidden)fn();};
 const timer=setInterval(check,750);
 document.addEventListener('visibilitychange',check);
 window.addEventListener('focus',check);
 return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check);window.removeEventListener('focus',check);};
}
import {icons} from './icons.js';
export const icon=n=>icons[n]?'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+icons[n]+'</svg>':'';
export const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const btn=(a,t,i='',c='',attrs='')=>'<button type="button" class="'+c+'" data-a="'+esc(a)+'" '+attrs+'>'+icon(i)+t+'</button>';
export const sw=(a,label,on)=>btn(a,'<i></i>','','switch','role="switch" aria-label="'+esc(label)+'" aria-checked="'+!!on+'"');
export const selected=(a,n,yes)=>btn(a,n,'',yes?'selected':'','aria-pressed="'+yes+'"');
// 잠긴 기능: 자물쇠만 두지 않고 어떤 이용권이 필요한지 글로 함께 보여 준다.
export const lockText=(tier='PLUS')=>tier+' 이용권이 있으면 쓸 수 있어요. 설정 → 내 계정과 이용권에서 볼 수 있어요.';
export const lockBtn=(a,name,tier='PLUS',text='이용권 보기')=>btn(a,text,'Lock','plain','title="'+esc(lockText(tier))+'" aria-label="'+esc((name?name+' 잠김. ':'')+lockText(tier))+'"');
export const fmt=n=>Number(n??0).toLocaleString('ko-KR');
// 엔진 오류 원문(영어·코드)은 화면에 내보내지 않는다. 쉬운 한국어 안내면 그대로, 아니면 "무슨 일 + 다음 할 일"로 바꾸고 원문은 개발자 기록에만 남긴다.
const rawError=/[A-Za-z]{3,}(Error|Exception)\b|\bHTTP\b|\bfetch\b|\bE[A-Z]{4,}\b|\bundefined\b|\bnull\b|\bNaN\b|\bstatus\s*\d|\b(API|Request|Response|token|port)\b|=>/i;
export function friendly(err,fail='하던 일을 끝내지 못했어요.',next='잠시 뒤 한 번 더 해 주세요.'){
 const text=String(err?.message??err??'').replace(/^Error invoking remote method '[^']+': /,'').replace(/^(?:[A-Za-z]*Error:\s*)+/,'').trim();
 if(text&&/[가-힣]/.test(text)&&!rawError.test(text))return text;
 if(text)try{console.warn('[먼치킨 봇] 화면에 숨긴 오류:',text);}catch{}
 return fail+' '+next;
}
export function paint(el,html){
 if(el&&el._last!==html){el.innerHTML=html;el._last=html;}
}
// 같은 문서 안에서 한 번 준비하고 본문을 붙이기 전에 적용한다.
let sheetTask;
export function prepareSheet(){
 if(!sheetTask)sheetTask=(async()=>{
  const files=['badges','screen'];
  const styles=await Promise.all(files.map(async name=>{
   const r=await fetch('/bot/v/ceb52036917d/bot-new/'+name+'.css');
   if(!r.ok)throw Error('화면을 준비하지 못했어요.');
   return (await r.text()).replace(/^@import\s+['"]\.\/badges\.css['"];\s*/,'');
  }));
  if(!styles[1].includes('--vio:'))throw Error('화면을 준비하지 못했어요.');
  const sheet=new CSSStyleSheet();
  sheet.replaceSync(styles.join('\n'));
  if(!sheet.cssRules.length)throw Error('화면을 준비하지 못했어요.');
  return sheet;
 })().catch(err=>{sheetTask=null;throw err;});
 return sheetTask;
}
export function panel(parent,id,sheet){
 const host=document.createElement('div');
 host.id=id;
 host.classList.toggle('dark',document.body.dataset.theme==='on');
 parent.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<div class="col" id="view"></div>';
 if(sheet)root.adoptedStyleSheets=[sheet];
 else{
  host.style.visibility='hidden';
  const ready=()=>host.style.removeProperty('visibility');
  prepareSheet().then(shared=>{root.adoptedStyleSheets=[shared];ready();}).catch(()=>{
   const fallback=document.createElement('link');
   fallback.rel='stylesheet';fallback.href='/bot/v/ceb52036917d/bot-new/screen.css';
   fallback.onload=ready;root.prepend(fallback);
  });
 }
 return root;
}
