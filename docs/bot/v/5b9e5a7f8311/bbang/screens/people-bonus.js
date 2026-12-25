// 청취자 화면의 ‘통장 더 넣기’ 창(2026-12-25 people.js 에서 그대로 옮겼어요).
import {toggle} from '../ui/common.js';
import {field} from './people-scores.js';

export async function bonus({bot,active,formDialog,choices,checked,fmt}){
 const {settings,groupRevision,catalog}=await bot('f/sticker/book');
 if(!active())return;
 const stickers=new Map(settings.rules.map(r=>[r.code,r]));
 for(const c of catalog?.categories||[])for(const s of c.stickers)if(s.state==='selling')stickers.set(s.code,s);
 if(!stickers.size)throw Error('적립할 스티커가 없어요.');
 const list=[...stickers.values()],box=formDialog('통장 더 넣기',toggle('on','스티커 보상',settings.enabled)+
  `<label>스티커${choices('item',Object.fromEntries(list.map((s,i)=>[i,s.label||s.title])), '0')}</label>${field('pct','추가 적립 %',0,true)}<p class="pSum"></p>`,'저장',async(v,box)=>{
   const s=list[v.item],rules=settings.rules.slice(),i=rules.findIndex(r=>r.code===s.code);
   if(i>=0)rules[i]={...rules[i],bankPct:+v.pct};
   else if(+v.pct)rules.push({code:s.code,price:s.price,title:s.label,on:true,bankPct:+v.pct});
   await bot('settings',{group:'stickerSettings',value:{...settings,enabled:checked(box,'on'),rules},groupRevisions:{stickerSettings:groupRevision}});
  });
 const select=box.querySelector('select'),pct=box.querySelector('[name=pct]');
 pct.max=100;
 pct.oninput=()=>{
  const base=list[select.value].price;
  box.querySelector('.pSum').textContent='기본 '+fmt(base)+'스푼 · 추가 '+fmt(+pct.value?Math.max(1,Math.floor(base*Number(pct.value)/100)):0)+'스푼';
 };
 select.onchange=()=>{pct.value=settings.rules.find(r=>r.code===list[select.value].code)?.bankPct||0;pct.oninput();};
 select.onchange();
}
