// 봇이 할 말을 적는 칸. {nickname} 같은 기호 대신 [청취자 이름] [개수] 이름표가 글 속에 들어가요. 저장 모양은 지금과 같아요.
import {esc} from '../ui/common.js';

export const TOKENS={nickname:'청취자 이름',count:'개수'};
const same={user:'nickname','유저':'nickname','이름':'nickname',amount:'count','수량':'count'};
const PART=/(\{[^{}\s]{1,20}\})/;
export const canonical=text=>String(text??'').split(PART).map(p=>{const k=PART.test(p)&&p.slice(1,-1);return k&&same[k]?'{'+same[k]+'}':p;}).join('');
/** 미리보기에 보일 글: 이름표 자리에 지어낸 이름과 개수를 넣어요 */
export const sayText=(text,values)=>canonical(text).split(PART).map(p=>PART.test(p)?String(values[p.slice(1,-1)]??TOKENS[p.slice(1,-1)]??p.slice(1,-1)):p).join('');
const chip=key=>`<span class="sayTag" contenteditable="false" data-token="${esc(key)}">${esc(TOKENS[key]||key)}</span>`;
export const sayHtml=text=>canonical(text).split(PART).map(p=>PART.test(p)?chip(p.slice(1,-1)):esc(p)).join('');
/** 적는 칸 → 저장할 글 */
export const readSay=node=>[...node.childNodes].map(n=>n.nodeType===3?n.nodeValue:n.dataset?.token?'{'+n.dataset.token+'}':n.nodeName==='BR'?' ':readSay(n)).join('').replace(/[\u00a0\n]/g,' ').replace(/ +/g,' ');

export function sayBox(host,{value='',placeholder='',label='',tokens=['nickname'],max=200,onchange=()=>{},onenter=()=>{}}){
  host.innerHTML=`<div class="sayBox" role="textbox" contenteditable="true" aria-label="${esc(label)}" data-hint="${esc(sayText(placeholder,{nickname:'하늬',count:50}))}">${sayHtml(value)}</div>
    <div class="sayTags">${tokens.map(k=>`<button type="button" class="soft" data-token="${k}">+ ${esc(TOKENS[k])}</button>`).join('')}</div>`;
  const box=host.firstElementChild;
  let last=canonical(value),caret=null;
  const keep=()=>{const s=getSelection();if(s.rangeCount&&box.contains(s.getRangeAt(0).startContainer))caret=s.getRangeAt(0).cloneRange();};
  const changed=()=>{
    const text=readSay(box);
    if(text.length>max){set(last);return;}
    last=text;box.classList.toggle('empty',!text.trim());keep();onchange(text.trim());
  };
  function end(){const r=document.createRange();r.selectNodeContents(box);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);caret=r.cloneRange();}
  function set(text){last=canonical(text);box.innerHTML=sayHtml(text);box.classList.toggle('empty',!last.trim());if(box.contains(document.activeElement)||document.activeElement===box)end();}
  function put(node){
    box.focus({preventScroll:true});
    if(caret&&box.contains(caret.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(caret);}else end();
    const r=getSelection().getRangeAt(0);r.deleteContents();r.insertNode(node);r.setStartAfter(node);r.collapse(true);
    const s=getSelection();s.removeAllRanges();s.addRange(r);changed();
  }
  box.classList.toggle('empty',!last.trim());
  box.addEventListener('input',e=>{if(!e.isComposing)changed();});
  box.addEventListener('compositionend',changed);
  box.addEventListener('keyup',keep);box.addEventListener('mouseup',keep);box.addEventListener('blur',keep);
  box.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();onenter();}});
  // 붙여 넣는 글과 끌어 놓는 글은 모양을 빼고 글자만 받아요
  box.addEventListener('paste',e=>{e.preventDefault();put(document.createTextNode((e.clipboardData?.getData('text/plain')||'').replace(/\s+/g,' ')));});
  box.addEventListener('drop',e=>e.preventDefault());
  host.querySelector('.sayTags').addEventListener('click',e=>{
    const key=e.target.closest('[data-token]')?.dataset.token;if(!key)return;
    const t=document.createElement('template');t.innerHTML=chip(key);put(t.content.firstChild);
  });
  return {set(text){set(text);onchange(last.trim());},get value(){return readSay(box).trim();},focus(){box.focus({preventScroll:true});end();}};
}
