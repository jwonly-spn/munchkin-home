// 설정 화면의 방송 조작 키 — settings.js 에서 나눴다(2026-12-25, 화면 파일 5만 바이트 아래로). 하는 일은 그대로예요.
import {RESERVED_KEYS,actionsFor,eventKey,keyOf,keyLabel,pauseKeys,setKey} from '../../keymap.js';
import {has} from '../look-name.js';
import {$,esc,dialog} from '../ui/common.js';
import {ico} from '../icons.js';
import {button,row} from './settings-row.js';

export const actions=actionsFor('studio').filter(a=>a.id.startsWith('studio.')&&a.scope!=='fixed'&&(has.viewer||a.id!=='studio.listenerView')&&(has.mixer||a.id!=='studio.voice'));
const fixed=[['이전 단계와 다음 단계','← / →'],['콘텐츠 첫 단계와 마지막 단계','Home / End'],['다음 단계','Space'],['바로 버튼 판','F1~F8'],['장면 또는 배경 바꾸기','1~9'],['후원 카드 감사 인사','Alt+Enter']].filter(([n])=>(has.content||!/단계/.test(n))&&(has.backgrounds||!/배경/.test(n)));
const reserved=k=>RESERVED_KEYS.some(r=>!r.web&&r.key===k)||/^Ctrl\+(Alt\+)?(Shift\+)?K$/i.test(k)||/^(Ctrl\+K|F[1-8]|[1-9]|Alt\+Enter|Esc|Space|Home|End|Left|Right|ArrowLeft|ArrowRight|Tab|Enter)$/i.test(k);

export function keyboard(){
 const keys=k=>'<kbd>'+esc(keyLabel(k))+'</kbd>';
 return row('기능 찾기','',keys('Ctrl+K'))+actions.map(a=>row(a.label,'',button('key:'+a.id,keys(keyOf(a.id))+ico('Pencil'),'plain'))).join('')+
  fixed.map(([n,k])=>row(n,'',keys(k))).join('')+button('reset','기본 단축키로 되돌리기','plain');
}

export function changeKey(a,remember,heldKey){
 const box=dialog(a.label,'<p role="status">새 단축키를 눌러 주세요.</p>'+button('clear','안 씀'));
 pauseKeys(true);
 box.addEventListener('close',()=>pauseKeys(false));
 function choose(k){
  const msg=$('p',box);
  if(k&&(k===heldKey||reserved(k)||actions.some(other=>other!==a&&keyOf(other.id)===k))){msg.textContent='이미 쓰는 단축키예요.';return;}
  const old=keyOf(a.id);
  if(!setKey(a.id,k)){msg.textContent='Ctrl 또는 Alt와 함께 눌러 주세요.';return;}
  remember(()=>setKey(a.id,old));box.close();
 }
 box.onkeydown=e=>{
  if(e.key==='Escape'||e.key==='Tab'||e.isComposing)return;
  e.preventDefault();e.stopPropagation();
  const k=eventKey(e);if(k)choose(k);
 };
 $('[data-op]',box).onclick=()=>choose('');
}
