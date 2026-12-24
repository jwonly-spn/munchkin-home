// 새 놀이 화면이 함께 쓰는 부품. 본보기는 키우기 홈이에요:
// 큰 그림 하나(지금 상태 + 할 일 단추) · 옆에 할 일 · 아래에 진짜 내용.
// 글은 꼭 필요한 한 줄만 써요. 이름만 보면 아는 칸에는 설명을 붙이지 않아요.
import {esc} from '../../ui/common.js';
import {ico} from '../../icons.js';
import {pressing} from '../../ui/pressing.js';

export {esc,ico};
export const num=n=>(Number(n)||0).toLocaleString('ko-KR');

// 바뀐 때만 다시 그려요. 글을 쓰는 중인 칸이 있으면 그 부분은 그대로 둬요(3초마다 새로 읽어도 커서가 안 튀게).
// 단추를 누르고 있는 동안에도 미뤄요. 그 사이 단추가 새것으로 바뀌면 누른 것이 사라져요(다음에 읽을 때 그려요).
// 펼쳐 둔 칸은 다시 그려도 펼친 채로 둬요.
export function paint(box,html,force=false){
 if(!box||box.stgLast===html||!force&&pressing(box))return false;
 const now=document.activeElement;
 if(!force&&box.contains(now)&&/^(INPUT|TEXTAREA|SELECT)$/.test(now.tagName))return false;
 const key=box.contains(now)?now.dataset.act?'[data-act="'+CSS.escape(now.dataset.act)+'"]':now.dataset.do?'[data-do="'+CSS.escape(now.dataset.do)+'"]':'':'';
 const top=box.scrollTop;
 const open=[...box.querySelectorAll('.stgFold')].map(n=>n.open);
 box.stgLast=html;box.innerHTML=html;box.scrollTop=top;
 const folds=box.querySelectorAll('.stgFold');
 if(folds.length===open.length)folds.forEach((n,i)=>{if(open[i])n.open=true;});
 if(key)box.querySelector(key)?.focus({preventScroll:true});
 return true;
}
const attrs=o=>Object.entries(o||{}).map(([k,v])=>v===false||v==null?'':v===true?' '+k:' '+k+'="'+esc(v)+'"').join('');
// 단추. data-act 는 play.js 가 처리하는 일(start·stop·toggle…), data-do 는 그 화면이 직접 처리하는 일이에요.
export const button=(text,{act,run,icon,kind='soft',...rest}={})=>
 `<button type="button" class="${kind}"${attrs({'data-act':act,'data-do':run,...rest})}>${icon?ico(icon):''}${esc(text)}</button>`;

// 큰 그림 자리. art 에는 그 놀이 자체(판·어항·그래프)를 그려 넣어요.
export const hero=({now='',title='',line='',go='',art='',tone=''}={})=>
 `<section class="stgHero ${tone}"><div class="stgArt">${art}</div><div class="stgSay">${now?`<b class="stgNow">${esc(now)}</b>`:''}${title?`<h2>${esc(title)}</h2>`:''}${line?`<p>${esc(line)}</p>`:''}</div>${go?`<div class="stgGo row">${go}</div>`:''}</section>`;
// 할 일 줄: 아이콘 + 이름 + (꼭 필요할 때만) 한 줄. 첫 줄만 진하게 할 수 있어요.
export const todo=rows=>rows.filter(Boolean).map(({icon,text,line,act,run,main})=>
 `<button type="button" class="stgDo${main?' main':''}"${attrs({'data-act':act,'data-do':run})}>${ico(icon)}<span><b>${esc(text)}</b>${line?`<small>${esc(line)}</small>`:''}</span></button>`).join('');
export const pane=(title,body,more='',cls='')=>
 `<section class="stgPane ${cls}">${title||more?`<header class="between"><h2>${esc(title)}</h2>${more}</header>`:''}${body}</section>`;
export const more=(text,run)=>`<button type="button" class="plain stgLink"${attrs({'data-do':run})}>${esc(text)}${ico('ChevronRight')}</button>`;
export const facts=rows=>`<dl class="stgFacts">${rows.filter(Boolean).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
export const empty=(text,action='')=>`<div class="stgEmpty"><p>${esc(text)}</p>${action}</div>`;
// 청취자가 채팅에 치는 말. 누르면 복사돼요(copyWords 를 걸어 둔 화면에서).
export const word=cmd=>`<button type="button" class="stgWord"${attrs({'data-copy':cmd,title:'복사'})}>${esc(cmd)}</button>`;
export const words=list=>`<div class="stgWords">${list.filter(Boolean).map(word).join('')}</div>`;
// 사람 줄: 순위 · 이름 · 값
export const people=(rows,{rank=false}={})=>`<ol class="stgPeople">${rows.map((r,i)=>
 `<li>${rank?`<i class="stgRank">${i+1}</i>`:''}${r.icon?`<span class="stgFace">${r.icon}</span>`:`<span class="stgFace">${esc(String(r.name||'?').slice(0,1))}</span>`}<span class="grow"><b>${esc(r.name)}</b>${r.line?`<small>${esc(r.line)}</small>`:''}</span>${r.value!=null?`<strong>${esc(r.value)}</strong>`:''}</li>`).join('')}</ol>`;
// 켜고 끄기 · 숫자 올리고 내리기. data-field 는 play.js 가 저장해요.
export const toggle=(field,text,on,{line='',disabled=false,run}={})=>
 `<label class="stgSwitch${disabled?' off':''}"><span><b>${esc(text)}</b>${line?`<small>${esc(line)}</small>`:''}</span><input type="checkbox"${attrs({'data-field':run?null:field,'data-set':run,checked:!!on,disabled})}><i></i></label>`;
export const stepper=(field,text,value,{min=0,max=999999,step=1,unit='',run}={})=>
 `<div class="stgStep"><b>${esc(text)}</b><span><button type="button" class="plain icon" data-step="-${step}" aria-label="${esc(text)} 줄이기">−</button><input type="number" inputmode="numeric" aria-label="${esc(text)}"${attrs({'data-field':run?null:field,'data-set':run,value,min,max,step})}>${unit?`<em>${esc(unit)}</em>`:''}<button type="button" class="plain icon" data-step="${step}" aria-label="${esc(text)} 늘리기">+</button></span></div>`;
export const field=(path,text,value,{placeholder='',max=200,run,type='text'}={})=>
 `<label class="stgField"><b>${esc(text)}</b><input${attrs({type,'data-field':run?null:path,'data-set':run,value,placeholder,maxlength:max})}></label>`;
// 여러 가지 가운데 하나(탭과 같은 모양). rows: [값, 이름]
export const choose=(run,value,rows,label='')=>
 `<div class="stgChoose" role="group" aria-label="${esc(label)}">${rows.map(([id,text])=>`<button type="button" aria-pressed="${id===value}" data-do="${esc(run+':'+id)}">${esc(text)}</button>`).join('')}</div>`;
// 자주 안 쓰는 값은 여기 접어 둬요.
export const fold=(title,body)=>`<details class="stgFold"><summary>${esc(title)}</summary><div>${body}</div></details>`;

// − · + 단추와 명령어 복사를 한 번에 걸어요. 화면마다 mount 에서 한 번만 불러요.
export function wire(box,kit,on={}){
 box.addEventListener('click',e=>{
  const step=e.target.closest('[data-step]');
  if(step){
   const input=step.parentElement.querySelector('input'),by=Number(step.dataset.step);
   const next=Math.min(Number(input.max),Math.max(Number(input.min),(Number(input.value)||0)+by));
   if(String(next)!==input.value){input.value=next;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}
   return;
  }
  const copy=e.target.closest('[data-copy]');
  if(copy){void navigator.clipboard.writeText(copy.dataset.copy).then(()=>kit.notify('복사했어요.'),()=>kit.notify('복사하지 못했어요.'));return;}
  const hit=e.target.closest('[data-do]');
  if(!hit||hit.disabled)return;
  const [name,...rest]=hit.dataset.do.split(':');
  void Promise.resolve(on[name]?.(rest.join(':'),hit)).catch(err=>{if(kit.alive())kit.problem(err.message);});
 });
}
