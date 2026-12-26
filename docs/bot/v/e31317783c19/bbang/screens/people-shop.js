// 청취자 도구의 메뉴판 신청 창 — people.js 에서 나눴다(2026-12-25, 화면 파일 5만 바이트 아래로). 하는 일은 그대로예요.
import {esc,toggle} from '../ui/common.js';
import {field} from './people-scores.js';
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';

export async function shop({bot,active,formDialog,checked,btn,empty,run,load}){
 const [state,bank]=await Promise.all([bot('f/shop/state'),bot('modules/bank')]);
 if(!active())return;
 const items=JSON.parse(bank.config.menuDefinitions||'[]');
 const row=(m,i)=>`<div class="pItem">${field('name'+i,'메뉴',m.name)}${field('price'+i,'가격',m.price,true)}${toggle('menu'+i,'사용',m.enabled!==false)}</div>`;
 const box=formDialog('메뉴판 신청',`<h3>신청 목록</h3><div class="pOptions"></div><h3>메뉴판</h3><div class="pItems">${items.map(row).join('')}</div>${btn('new','메뉴 추가')}`,'저장',async(values,box)=>{
  const next=items.map((m,i)=>{
   const name=values['name'+i].trim(),price=+values['price'+i];
   if(!name||!Number.isSafeInteger(price)||price<0)throw Error('메뉴와 가격을 확인해 주세요.');
   return {...m,name,price,enabled:checked(box,'menu'+i)};
  });
  await bot('modules/bank',{revision:bank.revision,config:{...bank.config,menuDefinitions:JSON.stringify(next)}});
  if(active())await load();
 });
 box.querySelector('[data-do=new]').onclick=()=>{
  const m={id:crypto.randomUUID(),type:'reaction',amount:0,order:items.length,name:'',price:''};
  box.querySelector('.pItems').insertAdjacentHTML('beforeend',row(m,items.length));items.push(m);
  box.querySelector('.pItem:last-child input').focus();
 };
 function draw(list){
  const target=box.querySelector('.pOptions');
  target.innerHTML=list?.map((m,i)=>`<div class="between"><span>${esc(m.nickname)} · ${esc(m.itemName)} × ${fmt(m.quantity)}</span>${btn('order:'+i,m.handled?'되돌리기':'완료')}</div>`).join('')||empty(esc(state.todoError||'신청이 없어요.'));
  target.onclick=e=>{
   const op=e.target.closest('[data-do]')?.dataset.do;
   if(!op)return;
   const item=list[+op.split(':')[1]];
   run(async()=>{
    const result=await bot('f/shop/todo',{id:item.id,done:!item.handled});
    if(active()&&box.open)draw(result.todo);
   },box);
  };
 }
 draw(state.todo);
}
