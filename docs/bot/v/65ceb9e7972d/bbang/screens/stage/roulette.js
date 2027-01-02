// 룰렛: 가운데 세로 슬롯, 왼쪽에서 룰렛 고르기, 오른쪽에서 칸 고치기. 가운데 금색 줄이 결과예요.
// 깜짝찬스도 같은 판·같은 칸 고치기를 써요(보상 종류만 달라요).
import {pane,word,words,toggle,stepper,field,choose,fold,facts,empty,more,button,paint,wire,num,esc,ico} from './kit.js';
import {presets,surprisePreset} from './roulette-presets.js';
import {SPIN_MS,around,reelOrder,runReel,slotStar} from './slot.js';
import {spark} from './once.js';

const BONUS='surprise';
// 보상마다 색이 달라요. 이웃한 같은 보상은 두 색을 번갈아 써요.
const tint={none:['#fff7e8','#f3e4c8'],lotto:['#ffd560','#fdc02f'],ticket:['#ff9bab','#fb7c91'],jackpot:['#8f6df2','#7650e0'],defense:['#74d8ae','#4fc495'],shield:['#a9bcff','#8aa2f6'],keep:['#8fd0f6','#69bbec'],duplicate:['#74d8ae','#4fc495'],refund:['#ff9bab','#fb7c91']};
const kinds=[['none','말·벌칙'],['lotto','복권'],['ticket','룰렛권'],['jackpot','보물'],['defense','방어권'],['shield','실드']];
const bonusKinds=[['none','꽝'],['ticket','룰렛권'],['lotto','복권'],['keep','보관 보상'],['duplicate','한 번 더'],['refund','돌려받기']];
const unit={lotto:'장',ticket:'장',jackpot:'조각',defense:'장',shield:'개',keep:'개',duplicate:'개',refund:'장'};
const kindOf=x=>x.reward?.type&&x.reward.type!=='none'?x.reward.type:x.keep?'keep':'none';
// 실제로 뽑히는 크기: 켠 칸의 확률이 모두 0이면 똑같이 나눠요(2026-12-22 지원 님 "확률 그딴거 상관없이 되게하라고"). 룰렛 모듈 evenIfZero 와 같아요.
const written=x=>Math.max(0,Number(x.probability)||0);
const even=list=>!list.some(x=>x.enabled!==false&&written(x)>0);
const share=(list,x)=>x.enabled===false?0:even(list)?1:written(x);
const live=list=>list.filter(x=>share(list,x)>0);
const total=list=>live(list).reduce((n,x)=>n+share(list,x),0);
const pct=n=>Number(n.toFixed(n<10?2:1))+'%';
// 판 색과 도는 빠르기는 봇 꾸미기 창(decor-ui.js)과 같은 이 PC 값을 써요.
const looks={reward:{label:'보상마다'},munchkin:{label:'먼치킨',fill:['#6B46E5','#ECEEF1','#15171C','#F1EDFF','#4B5160','#FFFFFF'],ink:['#fff','#15171C','#fff','#3B2A86','#fff','#15171C']},pastel:{label:'파스텔',fill:['#F6C9D3','#C9E4F6','#D7F0C9','#F6E7C1','#DCD0F6','#C1EFE7'],ink:['#5A2A36','#1F4660','#2E5222','#5E4712','#3B2E66','#1C5249']},night:{label:'밤',fill:['#1E2233','#2E3550','#3E4870','#262B40','#515E8F','#1A1D2B'],ink:['#fff']},mono:{label:'흑백',fill:['#15171C','#FFFFFF','#5B6170','#F4F5F7','#2B2E36','#DADDE3'],ink:['#fff','#15171C']}};
const speeds={spin:['빙글',SPIN_MS],fast:['빠르게',1700],none:['안 돌기',0]};
const decor=()=>{let v={};try{v=JSON.parse(localStorage.getItem('jun-decor')||'{}');}catch{}return {...v,palette:looks[v.wheel]?v.wheel:'reward',motion:speeds[v.motion]?v.motion:'spin'};};
const saveDecor=o=>{try{localStorage.setItem('jun-decor',JSON.stringify({...JSON.parse(localStorage.getItem('jun-decor')||'{}'),...o}));}catch{/* 저장이 막힌 창에서는 이번에만 바뀌어요 */}};
function slices(items){
 const list=items.map((x,i)=>({x,i})).filter(({x})=>share(items,x)>0),sum=total(items)||1;
 const raw=list.map(({x})=>Math.max(2.2,share(items,x)/sum*360)),all=raw.reduce((n,v)=>n+v,0);
 let from=0,last='',turn=0;
 return list.map(({x,i},n)=>{
  const kind=kindOf(x),size=raw[n]*360/all;
  turn=kind===last?1-turn:0;last=kind;
  const look=looks[decor().palette];
  const row={x,i,from,to:from+size,color:look.fill?.[n%6]||tint[kind][turn],ink:look.ink?.[n%look.ink.length]||(kind==='jackpot'?'#fff':'#2a1a10'),kind};from+=size;return row;
 });
}
// 칸 하나 = 슬롯의 한 줄. 양옆 별 색이 판 색이에요.
const slotRow=({x,i,color},cls='',tap=true)=>`<${tap?`button type="button" data-do="seg:${i}" title="이 칸 고치기"`:'div'} class="row${cls}${[...x.name].length>11?' long':''}" style="--c:${color}">${slotStar}<b>${esc(x.name)}</b>${slotStar}</${tap?'button':'div'}>`;
const miniSlot=items=>{const rows=slices(items),pick=around(rows.length,0).map(i=>rows[i]);return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#17171a"/>${[0,1,2].map(k=>`<rect x="7" y="${6+k*12.5}" width="34" height="11" rx="2.5" fill="${pick[k]?.color||'#3a3a40'}" opacity="${k===1?1:.5}"/>`).join('')}<rect x="5" y="17" width="38" height="14" rx="3.5" fill="none" stroke="#ffcf86" stroke-width="2"/></svg>`;};
const bulbs=`<i class="bulbs" aria-hidden="true">${'<s></s>'.repeat(10)}</i>`;
const chest='<svg class="chest" viewBox="0 0 120 92" aria-hidden="true"><path d="M12 40V28A20 20 0 0 1 32 8h56a20 20 0 0 1 20 20v12Z" fill="#a8652a"/><path d="M12 40h96v38a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6Z" fill="#c67c35"/><path d="M12 38h96v7H12ZM28 9h9v75h-9ZM83 9h9v75h-9Z" fill="#f0c453"/><rect x="50" y="32" width="20" height="24" rx="4" fill="#ffe08a"/><circle cx="60" cy="42" r="3.4" fill="#6b3d12"/><path d="M60 43v7" stroke="#6b3d12" stroke-width="3"/></svg>';
const newItem=()=>({id:'item_'+crypto.randomUUID(),name:'새 칸',probability:5,enabled:true,keep:false,keepAmount:1,reward:{type:'none',amount:0}});

// 엔진이 대박 룰렛으로 보는 것(rouletteRoleMatch 와 같은 기준)
const jackpotOf=list=>list.find(w=>w.id==='jackpot'||w.name==='대박 룰렛'||w.aliases?.includes('!대박')||w.items?.some(x=>x.reward?.type==='jackpot'))?.id||'jackpot';
// 엔진(modules/roulette)이 이름에서 복권 수를 읽는 방법과 같아요.
const lottoIn=name=>{const t=String(name||'').normalize('NFKC'),m=t.match(/복권\s*([0-9]{1,4})\s*장/);return m&&!/(모으|모아|모을|쓰면|사용|소모|교환|필요|수집)/.test(t.slice(m.index+m[0].length))?Math.min(1000,Number(m[1])):0;};
export function mount(box,kit){
 const wheels=()=>Array.isArray(kit.config.rouletteDefinitions)?kit.config.rouletteDefinitions:[];
 const chance=()=>Array.isArray(kit.config.surpriseDefinitions)?kit.config.surpriseDefinitions:[];
 let now=wheels()[0]?.id||'',pick=-1,making=false,spinning=0,won=null,recent=[],uses=0,bag=null,epoch=null,seq=0;
 box.innerHTML='<div class="floor"><div class="rail"></div><section class="show"><p class="title"></p><div class="slotBox">'+bulbs+'<div class="window"><div class="reel"></div></div><i class="mark" aria-hidden="true"></i>'+bulbs+'</div><p class="plate" role="status"></p><div class="under"></div></section><div class="edit"></div></div><div class="stgGrid rowA"></div><div class="stgGrid rowB"></div><div class="folds"></div>';
 const $=s=>box.querySelector(s),reel=$('.reel'),slotBox=$('.slotBox'),plate=$('.plate');
 // 체크칸을 막 눌렀을 때도 딸린 칸이 바로 나오고, 펼쳐 둔 칸은 펼친 채로 다시 그려요.
 const put=(el,html)=>{
  const at=document.activeElement,tick=el.contains(at)&&at.type==='checkbox'?at.dataset.field:'',open=[...el.querySelectorAll('details')].map(d=>d.open).reverse();
  if(tick)at.blur();
  if(paint(el,html))[...el.querySelectorAll('details')].reverse().forEach((d,i)=>{d.open=!!open[i];});
  if(tick)el.querySelector('[data-field="'+CSS.escape(tick)+'"]')?.focus({preventScroll:true});
 };
 // 대박 룰렛은 엔진과 같은 기준으로 찾아요.
 const jackpotId=()=>jackpotOf(wheels());
 const index=()=>wheels().findIndex(w=>w.id===now);
 const isBonus=()=>now===BONUS;
 const wheel=()=>wheels()[index()];
 const items=()=>isBonus()?chance():wheel()?.items||[];
 const base=()=>isBonus()?'surpriseDefinitions':'rouletteDefinitions.'+index()+'.items';
 const nameOf=id=>wheels().find(w=>w.id===id)?.name||'지운 룰렛';
 const cmd=w=>w?.aliases?.[0]||'';
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

 const thumb=(id,name,list,off,note='')=>`<button type="button" class="pickWheel" data-do="wheel:${esc(id)}" aria-pressed="${now===id}"${off?' data-off':''}><span class="mini">${miniSlot(list)}</span><span><b>${esc(name)}</b><small>${esc(off?'꺼 둠':note)}</small></span></button>`;
 function rail(){
  const list=wheels();
  if(!list.length)return '';
  return list.map(w=>thumb(w.id,w.name,w.items,w.active===false,cmd(w))).join('')+thumb(BONUS,'깜짝찬스',chance(),!kit.config.surpriseEnabled,kit.config.surpriseRequiredUses+'번마다')+
   (list.length<10?`<button type="button" class="pickWheel add" data-do="make" aria-pressed="${making}"><span class="mini">${ico('Plus')}</span><span><b>룰렛 만들기</b></span></button>`:'');
 }
 const sample=(id,name,list,line)=>`<button type="button" class="sampleWheel" data-do="new:${id}"><span class="mini">${list?miniSlot(list):ico('Plus')}</span><span><b>${esc(name)}</b><small>${esc(line)}</small></span></button>`;
 function maker(){
  const has=id=>wheels().some(w=>w.id===id);
  return pane(wheels().length?'룰렛 만들기':'어떤 판으로 시작할까요?',
   (has('basic')?'':sample('basic','기본 룰렛',presets.basic().items,'복권 · 리액션 · 벌칙 '+usable(presets.basic().items,'basic').length+'칸'))+(has('jackpot')?'':sample('jackpot','대박 룰렛',presets.jackpot().items,'보물 · 큰 복권 '+usable(presets.jackpot().items,'jackpot').length+'칸'))+sample('blank','빈 판',null,'칸을 하나씩 넣어요'),
   making?button('닫기',{run:'make',kind:'plain'}):'','maker');
 }
 function rowText(x){
  const r=x.reward||{},kind=kindOf(x);
  if(r.type==='ticket')return nameOf(r.targetRouletteId)+'권 '+r.amount+'장';
  if(r.type==='jackpot')return '보물 · '+(r.required??3)+'조각 모으면 완성';
  if(r.type==='shield')return '실드 '+(r.amount>0?'+':'')+r.amount;
  if(r.type==='lotto'||r.type==='defense')return (r.type==='lotto'?'복권 ':'방어권 ')+r.amount+'장';
  return kind==='keep'?'보관함에 들어가요':'';
 }
 const same=(a,b)=>a.replace(/[\s+·장]/g,'')===b.replace(/[\s+·장]/g,'');
 function listPane(){
  const list=items(),sum=total(list),shown=slices(list);
  const rows=list.map((x,i)=>{
   const line=rowText(x),color=shown.find(s=>s.i===i)?.color;
   return `<button type="button" class="slot" data-do="seg:${i}"${x.enabled===false?' data-off':''}><i style="background:${color||'var(--layer)'}"></i><span><b>${esc(x.name)}</b>${line&&!same(line,x.name)?`<small>${esc(line)}</small>`:''}</span><strong>${x.enabled===false?'꺼 둠':pct(sum?share(list,x)/sum*100:0)}</strong></button>`;
  }).join('');
  return `<section class="stgPane slots"><header class="between"><h2>${esc(isBonus()?'깜짝찬스':wheel().name)} <small>${list.length}칸</small></h2>${button('칸 넣기',{run:'add',icon:'Plus'})}</header>${rows?`<div class="slotList">${rows}</div>`:empty('아직 칸이 없어요.')}</section>`;
 }
 function editPane(){
  const x=items()[pick],p=base()+'.'+pick,r=x.reward||{type:'none',amount:0},sum=total(items()),real=sum?share(items(),x)/sum*100:0,rows=isBonus()?bonusKinds:kinds;
  const targets=wheels().filter(w=>!isBonus()||w.id!==jackpotId()).map(w=>[w.id,w.name]);
  return `<section class="stgPane editor"><header class="between"><button type="button" class="plain back" data-do="seg:-1">${ico('ChevronRight')}모든 칸</button><button type="button" class="plain icon" data-do="drop" aria-label="이 칸 지우기" title="이 칸 지우기">${ico('Trash2')}</button></header>
   ${field(p+'.name','이름',x.name,{max:80})}
   ${stepper(p+'.probability','확률',x.probability,{min:0,max:100,step:.5,unit:'%'})}
   ${x.enabled!==false&&even(items())?`<small class="real">모두 같은 확률로 뽑아요. 이 칸은 ${pct(real)}예요.</small>`:x.enabled!==false&&Math.abs(sum-100)>.001?`<small class="real">모든 칸을 더하면 ${pct(sum)}라서 실제로는 ${pct(real)}예요.</small>`:''}
   <div class="gifts"><b>나오면</b><div role="group" aria-label="보상">${rows.map(([k,t])=>`<button type="button" data-do="kind:${k}" aria-pressed="${(r.type||'none')===k}"><i style="background:${tint[k][1]}"></i>${t}</button>`).join('')}</div></div>
   ${r.type&&r.type!=='none'?stepper(p+'.reward.amount','몇 '+(unit[r.type]||'개'),r.amount??1,{min:r.type==='shield'?-1000:1,max:1000,unit:unit[r.type]}):''}
   ${r.type==='ticket'||r.type==='refund'&&wheels().some(w=>!w.requireTicket)?choose('target',r.targetRouletteId,targets,'어느 룰렛권'):''}
   ${r.type==='jackpot'?stepper(p+'.reward.required','다 모으려면',r.required??3,{min:1,max:999,unit:'조각'}):''}
   ${isBonus()?(r.type==='keep'?field(p+'.reward.keepName','보관할 이름',r.keepName||''):''):toggle(p+'.keep','보관함에 넣기',x.keep,{line:'나중에 '+(kit.config.keepUseCommand||'!킵사용')+' 으로 써요'})}
   <details class="fine"><summary>더 보기</summary>${toggle(p+'.enabled','이 칸 쓰기',x.enabled!==false)}${isBonus()?'':(x.keep?stepper(p+'.keepAmount','보관 수량',x.keepAmount??1,{min:1,max:999})+toggle(p+'.memoryOnUse','쓸 때 추억으로 남기기',x.memoryOnUse??(r.type==='none'))+toggle(p+'.favoriteAllowed','즐겨찾기 허용',x.favoriteAllowed??x.keep):'')}<div class="row">${button('앞으로',{run:'move:-1',disabled:!pick})}${button('뒤로',{run:'move:1',disabled:pick===items().length-1})}</div></details></section>`;
 }
 const who=list=>`<ol class="won">${list.map(s=>`<li><span class="stgFace">${esc(s.nickname.slice(0,1))}</span><span class="grow"><b>${esc(s.nickname)}</b><small>${esc(s.roulette)}${s.count>1?' '+s.count+'번':''}${s.surprise?.length?' · 깜짝찬스 '+esc(s.surprise.join(', ')):''}</small></span><strong>${esc(s.results[0])}${s.results.length>1?` 외 ${s.results.length-1}개`:''}</strong></li>`).join('')}</ol>`;
 function below(){
  const c=kit.config,has=wheels().length>0;
  const people=bag?.rows||[],holders=people.filter(u=>u.pieces).sort((a,b)=>b.pieces-a.pieces).slice(0,4);
  put($('.rowA'),!has?'':
   pane('방금 뽑은 사람',recent.length?who(recent.slice(0,6)):empty('청취자가 돌리면 여기에 쌓여요.'))+
   pane('청취자 보관함',people.length?`<ol class="won bag">${people.slice(0,5).map(u=>`<li><button type="button" data-do="user:${esc(u.id)}"><span class="stgFace">${esc(u.nickname.slice(0,1))}</span><b class="grow">${esc(u.nickname)}</b><span title="룰렛권">${ico('Sticker')}${num(u.tickets)}</span><span title="킵">${ico('Gift')}${num(u.keeps)}</span></button></li>`).join('')}</ol><p class="key"><span>${ico('Sticker')}룰렛권</span><span>${ico('Gift')}킵</span></p>`:empty('룰렛권이나 킵을 가진 청취자가 없어요.'),bag?.total>5?more(num(bag.total)+'명 모두',"bag"):word(c.keepCommand||'!킵'))+
   pane('보물',`<div class="treasure">${chest}${holders.length?`<ol class="won">${holders.map(u=>`<li><b class="grow">${esc(u.nickname)}</b><strong>${num(u.pieces)}조각</strong></li>`).join('')}</ol>`:'<p>조각을 다 모으면 보물이 열려요.</p>'}</div>`,word(c.jackpotKeepCommand||'!보물')));
  put($('.rowB'),!has?'':
   pane('깜짝찬스',toggle('surpriseEnabled','쓰기',c.surpriseEnabled)+(!c.surpriseEnabled?'':stepper('surpriseRequiredUses','몇 번 돌리면',c.surpriseRequiredUses,{min:1,max:100000,unit:'번'})+choose('scope',c.surpriseScope,[['global','다 같이 세기'],['personal','따로 세기']],'횟수 세기')+(c.surpriseScope==='personal'?'':`<p class="left">다음 깜짝찬스까지 <b>${num(Math.max(1,c.surpriseRequiredUses-uses))}번</b></p>`)),more('판 보기','wheel:'+BONUS))+
   pane('단골 보너스',toggle('bonusEnabled','쓰기',c.bonusEnabled)+(!c.bonusEnabled?'':stepper('bonusRequiredUses','몇 번 돌리면',c.bonusRequiredUses,{min:1,max:100000,unit:'번'})+choose('bonus',c.bonusRewardType,[['ticket','룰렛권'],['lotto','복권'],['keep','보관 보상']],'보너스')+
    (c.bonusRewardType==='keep'?field('bonusKeepName','보관할 이름',c.bonusKeepName):'')+(c.bonusRewardType==='ticket'&&wheels().length>1?choose('bonusWheel',c.bonusRewardRouletteId,wheels().filter(w=>w.id!==jackpotId()).map(w=>[w.id,w.name]),'어느 룰렛권'):'')+stepper('bonusRewardAmount','몇 개',c.bonusRewardAmount,{min:1,max:9999})))+
   pane('통장으로 돌리기',toggle('bankSpinEnabled','룰렛권이 없으면 통장에서 빼기',c.bankSpinEnabled)+(!c.bankSpinEnabled?'':stepper('bankSpinPrice','한 번에',c.bankSpinPrice,{min:1,max:1000000,step:5,unit:'스푼'})+stepper('bankSpinMax','한꺼번에 최대',c.bankSpinMax,{min:1,max:100,unit:'번'})),word('!룰렛')));
  const w=wheel(),p='rouletteDefinitions.'+index();
  put($('.folds'),!has?'':
   (w?fold(w.name+' 설정',`<div class="fields">${field(p+'.name','룰렛 이름',w.name,{max:80})}${field('','명령어',(w.aliases||[]).join(', '),{run:'aliases'})}${field(p+'.ticketName','룰렛권 이름',w.ticketName||'')}</div>${toggle(p+'.active','이 룰렛 쓰기',w.active!==false)}${toggle(p+'.requireTicket','룰렛권이 있어야 돌리기',w.requireTicket)}${toggle(p+'.allowSingle','한 번 돌리기',w.allowSingle!==false)}${toggle(p+'.allowTen','열 번 돌리기',w.allowTen!==false)}${w.id==='basic'?'':stepper(p+'.maxDrawCount','한 번에 최대',Math.min(10,w.maxDrawCount??10),{min:1,max:10,unit:'번'})}<b>결과 알리기</b>${choose('show',w.presentation||'instant',[['instant','바로'],['short','조금 뜸 들이기'],['long','오래 뜸 들이기']],'결과 알리기')}<div>${button('이 룰렛 지우기',{run:'remove',icon:'Trash2'})}</div>`):'')+
   fold('판 꾸미기',`<b>색</b>${choose('palette',decor().palette,Object.entries(looks).map(([k,v])=>[k,v.label]),'판 색')}<b>빠르기</b>${choose('motion',decor().motion,Object.entries(speeds).map(([k,v])=>[k,v[0]]),'도는 빠르기')}<div class="row">${button('도는 소리 · 당첨 소리 고르기',{act:'tool:decor',icon:'Volume2'})}</div>`)+
   fold('보관함 · 보물 명령어',`<div class="fields">${[['keepCommand','보관함 보기'],['keepUseCommand','보관한 것 쓰기'],['jackpotKeepCommand','보물 보기'],['jackpotUseCommand','보물 쓰기'],['favoriteRegisterCommand','즐겨찾기 넣기'],['favoriteCommand','즐겨찾기 보기'],['favoriteDeleteCommand','즐겨찾기 빼기'],['defenseCommand','방어권 보기']].map(([k,t])=>field(k,t,c[k]||'')).join('')}</div>`)+
   fold('그 밖의 설정',toggle('autoLottoRewards','복권은 바로 주기',c.autoLottoRewards)+toggle('shieldFloorZero','실드가 0개 아래로 안 내려가게',c.shieldFloorZero!==false)+toggle('delayedPresentation','뜸 들이기 쓰기',c.delayedPresentation)+stepper('shortDelayMs','조금 뜸 들이기',c.shortDelayMs,{min:0,max:5000,step:100,unit:'밀리초'})+stepper('longDelayMs','오래 뜸 들이기',c.longDelayMs,{min:0,max:10000,step:100,unit:'밀리초'})));
 }
 function update(){
  const has=wheels().length>0;
  if(has&&!isBonus()&&!wheel())now=wheels()[0].id;
  if(!items()[pick])pick=-1;
  box.toggleAttribute('data-empty',!has);
  put($('.rail'),rail());
  const rows=slices(items());
  if(!spinning){
   const hit=pick>=0?rows.findIndex(r=>r.i===pick):won?rows.findIndex(r=>r.x.id===won.hit):-1,mid=hit>=0?hit:0;
   slotBox.toggleAttribute('data-hit',hit>=0);
   put(reel,rows.length?around(rows.length,mid).map((n,k)=>slotRow(rows[n],k===1?' mid':'')).join(''):'<div class="row"></div><div class="row mid"><i></i><b>?</b><i></i></div><div class="row"></div>');
  }
  const w=wheel();
  $('.title').textContent=isBonus()?'깜짝찬스':w?.name||'';
  put($('.under'),!has?'<b>아직 룰렛이 없어요</b>':(isBonus()?`<b>${num(kit.config.surpriseRequiredUses)}번 돌릴 때마다 한 번 열려요</b>`:words([cmd(w),w.allowTen!==false?cmd(w)+' 10':'']))+button(spinning?"돌아가는 중…":"돌려 보기",{run:'spin',kind:'spinBtn',disabled:!!spinning||!live(items()).length}));
  put($('.edit'),!has||making?maker():pick>=0?editPane():listPane());
  put(plate,spinning?'<span>추첨 중</span>':won?`<span>${esc(won.nickname)}</span><i>·</i><b>${esc(won.results[0])}</b><small>${won.results.length>1?`외 ${won.results.length-1}개`:'당첨'}</small>`:'<span></span>');
  below();
 }
 // 결과 칸에서 멈추게 돌려요. quick 이면 바로 그 자리에 놓아요.
 function turn(id,result){
  stop();
  const rows=slices(items()),hit=rows.findIndex(r=>r.x.id===id),ms=calm()?0:speeds[decor().motion][1];
  won={...result,hit:id};pick=-1;
  // 그사이 고치거나 지운 칸이면 이름만 보여 줘요.
  if(hit<0||!ms)return update();
  spinning=1;update();
  put(reel,reelOrder(rows.length,hit).map((n,k)=>slotRow(rows[n],k===1?' mid':'',false)).join(''));
  slotBox.dataset.spin='';
  const done=()=>{stop();update();spark(slotBox);};
  if(runReel(reel,ms))spinning=setTimeout(()=>kit.alive()&&done(),ms+40);else done();
 }
 // 아직 없는 룰렛의 룰렛권을 주는 칸은 넣지 않아요(그대로 두면 저장이 막혀요).
 const usable=(list,id)=>list.filter(x=>!x.reward.targetRouletteId||x.reward.targetRouletteId===id||wheels().some(w=>w.id===x.reward.targetRouletteId));
 const stop=()=>{clearTimeout(spinning);spinning=0;delete slotBox.dataset.spin;for(const a of reel.getAnimations?.()||[])a.cancel();};
 function make(id){
  stop();
  const list=structuredClone(wheels()),used=new Set(list.flatMap(w=>w.aliases||[]));
  let w;
  if(presets[id]){
   w=presets[id]();w.aliases=w.aliases.filter(a=>!used.has(a));
   if(!w.aliases.length){let n=2;while(used.has('!룰렛'+n))n++;w.aliases=['!룰렛'+n];}
  }else{
   let alias='!룰렛';for(let n=list.length+1;used.has(alias);n++)alias='!새룰렛'+n;
   w={id:'roulette_'+crypto.randomUUID(),name:'새 룰렛',aliases:[alias],ticketName:'새 룰렛권',requireTicket:true,presentation:'instant',allowSingle:true,allowTen:true,maxDrawCount:10,active:true,items:[{id:'miss',name:'꽝',probability:100,enabled:true,keep:false,keepAmount:1,reward:{type:'none',amount:0}}]};
  }
  const ids=new Set([...list.map(x=>x.id),w.id]);
  w.items=usable(w.items,w.id);
  list.push(w);
  // 짝이 되는 룰렛을 나중에 만들면, 먼저 만든 견본에서 빼 두었던 룰렛권 칸을 돌려놔요.
  const mate={jackpot:'basic',basic:'jackpot'}[id],first=mate&&list.find(x=>x.id===mate);
  if(first&&!first.items.some(y=>y.reward?.targetRouletteId===id))for(const x of presets[mate]().items)if(x.reward.targetRouletteId===id&&!first.items.some(y=>y.id===x.id))first.items.push(x);
  if(!chance().length)kit.change('surpriseDefinitions',surprisePreset().filter(x=>!x.reward.targetRouletteId||ids.has(x.reward.targetRouletteId)));
  if(!ids.has(kit.config.bonusRewardRouletteId))kit.change('bonusRewardRouletteId',(list.find(x=>x.id!==jackpotOf(list))||w).id);
  kit.change('rouletteDefinitions',list);now=w.id;making=false;pick=-1;won=null;update();
 }
 const setItems=list=>kit.change(base(),list);
 const patch=(key,value)=>{kit.change(base()+'.'+pick+'.'+key,value);update();};
 async function openUser(id){
  const u=await kit.call('roulette/user?'+new URLSearchParams({id}));
  if(!kit.alive())return;
  const own=new Map((u.ticketRows||[]).map(t=>[t.id,t.qty]));
  const row=(map,key,name,qty,what,line='')=>`<div class="stgStep"><b>${esc(name)}${line?`<small>${esc(line)}</small>`:''}</b><span><button type="button" class="plain icon" data-step="-1" aria-label="${esc(name)} 줄이기">−</button><input type="number" min="0" max="99999" value="${qty}" data-map="${map}" data-key="${esc(key)}" data-was="${qty}" aria-label="${esc(name)}"><em>${what}</em><button type="button" class="plain icon" data-step="1" aria-label="${esc(name)} 늘리기">+</button></span></div>`;
  const part=(title,html)=>html?`<h3>${title}</h3>${html}`:'';
  // 지운 룰렛의 룰렛권도 남아 있으면 보여요(봇 화면과 같은 말).
  const gone=(u.ticketRows||[]).filter(t=>t.qty>0&&!wheels().some(w=>w.id===t.id)).map(t=>row('tickets',t.id,'지운 룰렛의 룰렛권',t.qty,'장','더는 쓸 수 없어요 · 0으로 지울 수 있어요')).join('');
  const d=kit.dialog(u.nickname+'님의 보관함',`<div class="stg-rouletteUser">${part('룰렛권',wheels().map(w=>row('tickets',w.id,w.ticketName||w.name+'권',own.get(w.id)||0,'장')).join('')+gone)}${part('킵',(u.keepRows||[]).map(k=>row('keep',k.key,k.name,k.qty,'개')).join(''))}${part('보물 조각',(u.jackpotRows||[]).map(k=>row('jackpot',k.key,k.name,k.qty,'조각',k.required?k.required+'조각 모으면 완성':'')).join(''))}<p role="alert"></p><div class="row"><button type="button" class="soft" data-wipe>모두 지우기</button><button type="button" class="primary" data-save>저장하기</button></div></div>`,'pDialog');
  const say=d.querySelector('[role=alert]'),send=async(path,body,text)=>{try{await kit.call(path,body);d.close();kit.notify(text);await loadBag();}catch(e){say.textContent=e.message;}};
  d.addEventListener('click',e=>{
   const step=e.target.closest('[data-step]');
   if(step){const input=step.parentElement.querySelector('input');input.value=Math.min(99999,Math.max(0,Number(input.value)+Number(step.dataset.step)));}
   if(e.target.closest('[data-save]')){
    const edit={base:{}};
    for(const i of d.querySelectorAll('[data-map]'))if(i.value!==''&&i.value!==i.dataset.was){const {map,key,was}=i.dataset;(edit[map]??={})[key]=Number(i.value);(edit.base[map]??={})[key]=Number(was);}
    void send('roulette/user',{id,edit},'보관함을 고쳤어요.');
   }
   if(e.target.closest('[data-wipe]'))void kit.ask(u.nickname+'님의 보관함을 지울까요?','룰렛권과 킵, 보물 조각이 모두 없어져요.','지우기').then(ok=>ok&&send('roulette/remove',{ids:[id],confirm:'지우기'},'보관함을 지웠어요.'));
  });
 }
 async function loadBag(){bag=await kit.call('roulette');if(kit.alive())update();}
 async function openBag(){
  let page=1,q='',turnNo=0;
  const d=kit.dialog('청취자 보관함','<div class="stg-rouletteUser"><input type="search" placeholder="닉네임 찾기" aria-label="닉네임 찾기"><div class="found"></div></div>','pDialog'),found=d.querySelector('.found');
  const load=async()=>{const mine=++turnNo,r=await kit.call('roulette?'+new URLSearchParams({q,page}));if(mine!==turnNo||!d.isConnected)return;page=r.page;
   found.innerHTML=(r.rows.map(u=>`<button type="button" class="soft" data-id="${esc(u.id)}"${u.guest?' data-guest':''}><b>${esc(u.nickname)}</b><small>룰렛권 ${num(u.tickets)} · 킵 ${num(u.keeps)} · 보물 ${num(u.pieces)}${u.guest?' · 들어오면 저절로 이어져요':''}</small></button>`).join('')||'<p>찾는 청취자가 없어요.</p>')+(r.pages>1?`<div class="row"><button type="button" class="soft" data-page="-1"${page===1?' disabled':''}>이전</button><span>${page} / ${r.pages}</span><button type="button" class="soft" data-page="1"${page===r.pages?' disabled':''}>다음</button></div>`:'');};
  d.querySelector('input').oninput=e=>{q=e.target.value;page=1;void load().catch(err=>kit.problem(err.message));};
  found.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('guest' in b.dataset)return void kit.notify('봇에 있는 보관함이에요. 방송에 들어오면 저절로 이어져요.');if(b.dataset.page){page+=Number(b.dataset.page);void load().catch(err=>kit.problem(err.message));}else{d.close();void openUser(b.dataset.id).catch(err=>kit.problem(err.message));}};
  await load();
 }
 // 최근 기록은 룰렛이 저장한 것을 그대로 읽어요(채팅에 나간 결과와 같은 기록).
 async function readRecent(){const r=await kit.call('roulette/recent');if(!kit.alive())return;recent=r.rows;uses=r.surpriseUses;update();}
 // 방송에서 청취자가 돌리면 알림 번호가 늘어요. 그때만 기록을 새로 읽고 같은 칸에서 멈춰요.
 async function listen(){
  const r=await kit.call('f/decor/spins'+(epoch?'?after='+seq:''));
  if(!kit.alive())return;
  if(r.epoch!==epoch){const opened=epoch===null;epoch=r.epoch;seq=opened?r.seq:0;if(opened||!r.spins.length)return;}
  const fresh=r.spins.filter(x=>x.seq>seq);seq=Math.max(seq,r.seq);
  if(!fresh.length)return;
  const old=recent[0]?.id;
  await Promise.all([readRecent(),loadBag()]);
  const s=recent[0];
  if(!kit.alive()||!s||s.id===old||pick>=0||making||spinning)return;
  // 설정을 만지는 중에는 다른 룰렛으로 넘기지 않아요(고친 것이 엉뚱한 룰렛에 들어가지 않게).
  if(now!==s.rouletteId&&(box.querySelector('.folds details[open]')||box.contains(document.activeElement)&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)))return;
  if(wheels().some(w=>w.id===s.rouletteId)){if(now!==s.rouletteId){now=s.rouletteId;update();}turn(s.items[0],s);}
 }
 wire(box,kit,{
  wheel(id){stop();now=id;pick=-1;won=null;making=false;update();},
  seg(i){if(spinning)return;pick=pick===+i?-1:+i;won=null;making=false;update();},
  make(){making=!making;pick=-1;update();},
  new:make,
  add(){setItems([...items(),newItem()]);pick=items().length-1;update();box.querySelector('.editor .stgField input')?.select();},
  async drop(){const x=items()[pick];if(await kit.ask('‘'+x.name+'’ 칸을 지울까요?','','지우기')){setItems(items().filter((_,i)=>i!==pick));pick=-1;update();}},
  move(by){const list=[...items()],to=pick+Number(by);[list[pick],list[to]]=[list[to],list[pick]];setItems(list);pick=to;update();},
  kind(k){
   const x=items()[pick],old=x.reward||{},won=lottoIn(x.name);
   // 이름이 ‘복권 N장’이면 엔진은 이름대로 복권을 줘요. 그래서 이름과 보상을 늘 같게 맞춰요.
   if(won&&!['lotto','ticket','shield'].includes(k))patch('name',{none:'새 칸',keep:'새 칸',defense:'방어권',jackpot:'보물'}[k]||'새 칸');
   if(won&&k==='lotto')old.amount=won;
   patch('reward',{type:k,amount:k==='none'?0:Math.max(1,Number(old.amount)||1),...(['ticket','refund'].includes(k)?{targetRouletteId:old.targetRouletteId||wheels()[0]?.id||''}:{}),...(k==='jackpot'?{required:old.required||3}:{})});
  },
  target(id){patch('reward.targetRouletteId',id);},
  scope(v){kit.change('surpriseScope',v);update();},
  bonus(v){kit.change('bonusRewardType',v);update();},
  bonusWheel(v){kit.change('bonusRewardRouletteId',v);update();},
  show(v){kit.change('rouletteDefinitions.'+index()+'.presentation',v);update();},
  palette(v){saveDecor({wheel:v});update();},
  motion(v){saveDecor({motion:v});update();},
  async remove(){
   const w=wheel();
   if(!await kit.ask('‘'+w.name+'’ 룰렛을 지울까요?','청취자가 가진 '+(w.ticketName||'룰렛권')+'도 쓸 수 없게 돼요.','지우기'))return;
   const clean=list=>list.map(x=>['ticket','refund'].includes(x.reward?.type)&&x.reward.targetRouletteId===w.id?{...x,reward:{type:'none',amount:0}}:x);
   const left=wheels().filter(x=>x.id!==w.id).map(x=>({...x,items:clean(x.items)}));
   stop();
   kit.change('surpriseDefinitions',clean(chance()));
   if(kit.config.bonusRewardRouletteId===w.id)kit.change('bonusRewardRouletteId',left.find(x=>x.id!==jackpotOf(left))?.id||'');
   if(kit.config.donationTargetRouletteId===w.id)kit.change('donationTargetRouletteId','');
   kit.change('rouletteDefinitions',left);now=left[0]?.id||'';pick=-1;won=null;update();
  },
  spin(){
   const list=live(items());if(!list.length)return kit.notify('켜 둔 칸이 없어서 이 룰렛은 쉬어요.');let left=Math.random()*total(items());
   const hit=list.find(x=>(left-=share(items(),x))<=0)||list.at(-1);
   turn(hit.id,{nickname:'돌려 봤어요',results:[hit.name]});
  },
  user:openUser,bag:openBag
 });
 // 다 적은 뒤: 비우거나 벗어난 숫자는 쓸 수 있는 값으로, 비운 이름·명령어는 원래대로, ‘복권 N장’은 이름과 수량을 같게 맞춰요.
 function tidy(t){
  const path=t.dataset.field;if(!path)return;
  const save=v=>{t.value=v;kit.change(path,v);};
  if(t.type==='number'){
   const min=Number(t.min),max=Number(t.max),n=t.value===''?NaN:Number(t.value);
   if(!Number.isFinite(n))save(Math.max(1,min));else if(n<min||n>max)save(Math.min(max,Math.max(min,n)));
  }else if(t.type==='text'&&!t.value.trim()&&/(^|\.)(name|ticketName)$|Command$/.test(path)&&t.defaultValue)save(t.defaultValue);
  const x=items()[pick],r=x?.reward,won=x?lottoIn(x.name):0;
  if(!r)return;
  if(path.endsWith('.reward.amount')){
   if(r.type==='shield'&&!Number(r.amount))save(Number(t.defaultValue)>0?-1:1);
   if(r.type==='lotto'&&won&&won!==r.amount)kit.change(base()+'.'+pick+'.name',x.name.normalize('NFKC').replace(/복권\s*\d{1,4}\s*장/,'복권 '+r.amount+'장'));
  }else if(path===base()+'.'+pick+'.name'&&won&&!['ticket','shield'].includes(r.type))kit.change(base()+'.'+pick+'.reward',{...r,type:'lotto',amount:won});
 }
 // 값을 고치면 판도 바로 바뀌어요.
 const typed=e=>{
  if(e.target.dataset.set==='aliases'&&e.type==='change')kit.change('rouletteDefinitions.'+index()+'.aliases',e.target.value.split(',').map(x=>x.trim()).filter(Boolean).map(x=>x.startsWith('!')?x:'!'+x).slice(0,4));
  if(e.type==='change')tidy(e.target);
  setTimeout(()=>kit.alive()&&update());
 };
 box.addEventListener('input',typed);box.addEventListener('change',typed);
 update();
 void readRecent().catch(()=>{});void loadBag().catch(()=>{});
 let reading=false;
 const poll=setInterval(()=>{if(!kit.live||reading||!kit.alive())return;reading=true;void listen().catch(()=>{}).finally(()=>{reading=false;});},1500);
 return {update,dispose(){clearTimeout(spinning);clearInterval(poll);}};
}
