// 실드가 0 아래로 떨어질 때만 금이 가요.
import {esc,num,pane,words,toggle,stepper,fold,button,empty,paint,wire} from './kit.js';
import {spoon,sets,ago} from './fund-art.js';
import {mini,wall,shieldKey} from './shield-art.js';
import {motion} from '../../ui/motion.js';

const from={manual:'이 화면',chat:'채팅',bank:'통장',roulette:'룰렛'};

export function mount(box,kit){
 const key=shieldKey();
 let amount=10,note='',exact=null,sending=false,lastCount=null;
 box.innerHTML='<div class="stgTop"><section class="stgHero"></section><div class="buy"></div></div><div class="stgGrid two"><div class="log"></div><div class="hand"></div></div>';
 const at=c=>box.querySelector(c);
 async function push(kind,value,seen=kit.state){
  const s=kit.state;if(sending)return;sending=true;update();
  try{const r=await kit.call('shield/change',{kind,value,requestId:crypto.randomUUID(),expectedRevision:seen.revision,profileId:seen.profileId,note:note.trim()});
   if(r?.count!=null){s.count=r.count;s.revision=r.revision;}note='';await kit.refresh();
  }finally{sending=false;if(kit.alive())update();}
 }
 function update(){
  const s=kit.state,count=Number(s.count)||0,stop=sending||s.canManage===false?' disabled':'';
  const quick=n=>`<button type="button" class="soft tap" data-do="add:${n}"${stop}>${n>0?'+':'−'}${Math.abs(n)}</button>`;
  paint(at('.stgHero'),`<div class="crest">${wall(count,key)}<output class="count" style="--n:${Math.min(75,Math.floor(158/(num(count).length*.62)))}px" aria-label="지금 실드">${num(count).replace('-','−')}<small>개</small></output><i class="pulse" aria-hidden="true"></i></div><div class="taps">${quick(-10)}${quick(-1)}<i></i>${quick(1)}${quick(10)}</div>`);
  if(lastCount!=null&&lastCount!==count){
   if(count>lastCount&&count>=0)motion(at('.pulse'),{transform:['scale(.7)','scale(1.05)'],opacity:[.9,0]},530);
   const el=at('.shield');if(el)motion(el,{transform:['scale(1)','scale(1.08)','scale(1)']},380);}
  lastCount=count;
  const direct=kit.config.directShield!==false;
  paint(at('.buy'),pane('통장으로 바꾸기',`<div class="price${direct?'':' dim'}"><span>${spoon}<b>1스푼</b></span><em>=</em><span>${mini}<b>1개</b></span></div>${toggle('directShield','청취자가 바로 쓰기',direct)}${direct?words(['!실드 +100','!실드 -100','!실드'])+'<small>더할 때도 뺄 때도 통장 스푼이 빠져요.</small>':'<small>지금은 DJ만 바꿔요.</small>'}`));
  const rows=s.history||[];
  paint(at('.log'),pane('바뀐 기록',rows.length?`<ol class="moves">${rows.slice(0,30).map(r=>`<li><strong class="${r.delta<0?'down':''}">${r.delta>0?'+':'−'}${num(Math.abs(r.delta))}</strong><span><b>${esc(r.nickname||(r.source==='manual'?'DJ':'이름 지움'))}</b><small>${esc([from[r.source]||r.source,r.source==='bank'?'':r.note].filter(Boolean).join(' · '))}</small></span><small>${esc(ago(r.at))}</small><em>${num(r.count).replace('-','−')}개</em></li>`).join('')}</ol>`:empty('아직 없어요')));
  paint(at('.hand'),pane('직접 바꾸기',stepper('','몇 개',amount,{min:1,max:1e9,step:10,unit:'개',run:'amount'})+`<label class="stgField"><input data-set="note" aria-label="메모" placeholder="메모 (예: 이벤트 보상)" maxlength="200" value="${esc(note)}"></label><div class="row two">${button('빼기',{run:'take',disabled:!!stop})}${button('더하기',{run:'give',kind:'primary',disabled:!!stop})}</div>`)
   +fold('실드 수를 딱 정하기',stepper('','몇 개로',exact??count,{min:-1e9,max:1e9,step:1,unit:'개',run:'exact'})+button('이 수로 바꾸기',{run:'set',disabled:!!stop})));
 }
 wire(box,kit,{
  add:n=>push('adjust',Number(n)),give:()=>push('adjust',amount),take:()=>push('adjust',-amount),
  async set(){const v=exact??kit.state.count,{revision,profileId}=kit.state;if(await kit.ask(`실드를 ${num(v)}개로 바꿀까요?`,'','바꾸기'))await push('set',v,{revision,profileId});}
 });
 sets(box,kit,{amount(v){amount=v;},note(v){note=v;},exact(v){exact=v;}});
 return {update};
}
