// 팀 대항전: 팀마다 색이 있는 점수판이 나란히 있고, 점수가 오르면 막대가 차요. 가장 높은 팀이 이겨요.
import {pane,word,stepper,toggle,field,empty,fold,button,choose,paint,wire,num,esc} from './kit.js';
import {GIFT_KIND,giftText,newGift,OWN,onSet} from './match-parts.js';
import {rewardChoices,nyangOpen,NYANG_GONE} from '../../../season-kind.js';

const BASIC={kind:'lotto',amount:1};
const NAMES=['파랑','빨강','초록','노랑'],KINDS=['lotto','roulette','nyang','custom'];
const BARS=28;
// 엔진이 받는 간격만 골라요(teams.mjs).
const every=(text,v)=>`<label class="every"><b>${text}</b><select data-set="announceEveryMin">${[0,3,5,10,15,20,30,60].map(m=>`<option value="${m}"${m===v?' selected':''}>${m?m+'분마다':'안 알리기'}</option>`).join('')}</select></label>`;
const when=t=>new Date(t).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'});

export function mount(box,kit){
 let hideAt=0,give={id:'',rows:[]};
 box.innerHTML='<section class="hill"></section><div class="stgGrid"><div class="a"></div><div class="b"></div><div class="c"></div></div><div class="deep"></div>';
 const [hill,a,b,c3,deep]=['.hill','.a','.b','.c','.deep'].map(s=>box.querySelector(s));
 const cfg=()=>({teamCount:2,teamNames:NAMES,rewards:[],chatWeight:1,heartWeight:1,minScore:1,announceEveryMin:10,autoStart:false,settleOnEnd:true,cmd:'!팀',adminCmd:'!팀전',...kit.config});
 // 고른 선물이 없으면 엔진이 예전 한 칸(reward)을 줘요. 화면도 실제로 나가는 선물을 보여요.
 const prizes=c=>c.rewards?.length?c.rewards:[c.reward?.kind&&c.reward.kind!=='none'?c.reward:BASIC];
 const names=c=>NAMES.map((n,i)=>c.teamNames?.[i]||n);
 // 점수판 한 칸. ratio 는 0~1, 막대가 찬 만큼이에요.
 const bar=ratio=>`<div class="bar">${Array.from({length:BARS},(_,k)=>`<i${k<BARS*ratio?` class="on" style="--ratio:${Math.min(1,BARS*ratio-k)}"`:''}></i>`).join('')}</div>`;
 const card=(i,{inside,bottom='',pill=''})=>`<div class="card t${i}">${inside}${bottom}${pill?`<span class="pill">${esc(pill)}</span>`:''}</div>`;
 const scored=(teams,winners,end)=>{const top=Math.max(0,...teams.map(t=>t.score));return teams.map((t,i)=>{const lead=top>0&&t.score===top;return card(t.index??i,{inside:`<b style="--letters:${[...String(t.name||'')].length||1}">${esc(t.name)}</b><strong style="--digits:${num(t.score).length}">${num(t.score)}</strong>`,bottom:bar(top?t.score/top:0)+`<small>${num(t.members)}명</small>`,pill:end?lead&&winners.includes(t.index??i)?'승리':'':lead?'선두':''});}).join('');};
 function update(){
  const c=cfg(),s=kit.state,g=s.current,h=s.history||[],x=!g&&h[0]&&h[0].endAt>hideAt&&Date.now()-h[0].endAt<600000?h[0]:null,n=c.teamCount,list=names(c);
  hill.dataset.now=g?'live':x?'end':'ready';
  if(g)paint(hill,`<div class="cards n${g.teams.length}">${scored(g.teams)}</div><p class="state">진행 중</p><div class="ground"><span class="join">${word(c.cmd)} <b>치면 팀이 돼요</b></span>${g.status==='live'?button('끝내고 선물 주기',{run:'end',kind:'go'}):`<b class="wait">${g.status==='paused'?'방송이 끊겨서 잠깐 멈췄어요':'선물을 주고 있어요'}</b>`}<span class="end">${button('선물 없이 그만두기',{run:'cancel',kind:'quiet'})}</span></div>`);
  else if(x){
   const w=x.winners||[],who=w.map(i=>x.teams[i]?.name).filter(Boolean).join(' · ');
   paint(hill,`<h2 class="result">${x.status==='cancelled'?'그만뒀어요':w.length>1?esc(who)+' 비겼어요!':who?esc(who)+' 이겼어요!':'아무도 점수가 없어요'}</h2><div class="cards n${x.teams.length}">${scored(x.teams,w,true)}</div><p class="state">종료</p><div class="ground"><span></span>${button('한 번 더',{run:'again',kind:'go'})}<span class="end">${x.rewarded&&!(x.rewards||[]).some(r=>r.kind==='custom')?`<b>${num(x.rewarded)}명이 선물을 받았어요</b>`:''}</span></div>`);
  }else paint(hill,`<div class="cards n${n}">${list.slice(0,n).map((t,i)=>card(i,{inside:`<input style="--letters:${[...t].length}" data-set="teamNames.${i}" value="${esc(t)}" maxlength="10" aria-label="${i+1}번째 팀 이름">`})).join('')}</div><div class="ground"><div class="count" role="group" aria-label="팀 수">${[2,3,4].map(k=>`<button type="button" data-do="count:${k}" aria-pressed="${k===n}">${'<i></i>'.repeat(k)}<b>${k}팀</b></button>`).join('')}</div>${button('시작',{run:'start',kind:'go',disabled:!kit.live})}<span class="end">${kit.live?'':'<b>방송을 켜면 시작할 수 있어요</b>'}</span></div>`);
  const rewards=g?g.rewards||[]:prizes(c);
  const prize=pane('이긴 팀 선물',g?`<ul class="got">${rewards.map(r=>`<li>${GIFT_KIND[r.kind]?.[1]||''}<b>${esc(giftText(r))}</b></li>`).join('')||'<li><b>없음</b></li>'}</ul>`
   :`<div class="giftKinds" role="group" aria-label="선물">${rewardChoices(KINDS,rewards.some(r=>r.kind==='nyang')).map(k=>`<button type="button" data-do="gift:${k}" aria-pressed="${rewards.some(r=>r.kind===k)}">${GIFT_KIND[k][1]}<span>${k==='nyang'&&!nyangOpen()?NYANG_GONE:GIFT_KIND[k][0]}</span></button>`).join('')}</div>${rewards.map((r,i)=>r.kind==='custom'?field('','무엇을 줄까요',r.text||'',{run:`rewards.${i}.text`,max:60,placeholder:'노래 한 곡 불러 주기'}):r.kind==='nyang'?'':stepper('',GIFT_KIND[r.kind][0],r.amount||1,{min:1,max:1000,unit:'장',run:`rewards.${i}.amount`})+(r.kind==='roulette'&&kit.options?.roulettes?.length?`<label class="stgField"><b>어느 룰렛</b><select data-set="rewards.${i}.rouletteId">${[{id:'basic',name:'기본 룰렛'},...kit.options.roulettes.filter(w=>w.id!=='basic')].map(w=>`<option value="${esc(w.id)}"${w.id===(r.rouletteId||'basic')?' selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`:'')).join('')}`,g?'<span class="sub">한 사람마다</span>':'');
  if(g){
   paint(a,pane('팀마다 잘하는 사람',`<div class="tops">${g.teams.map((t,i)=>`<div class="t${t.index??i}"><h3>${esc(t.name)}</h3>${t.top?.length?`<ol>${t.top.map(p=>`<li><span>${esc(p.nickname)}</span><b>${num(p.score)}</b></li>`).join('')}</ol>`:'<p>아직 없어요</p>'}</div>`).join('')}</div>`));
   paint(b,pane('점수 알리기',every('채팅에',c.announceEveryMin)+button('지금 채팅에 알리기',{run:'announce',icon:'MessageCircle'})));
   paint(c3,prize);
  }else{
   paint(a,prize);
   paint(b,pane('점수',stepper('','채팅 한 번',c.chatWeight,{min:0,max:100,unit:'점',run:'chatWeight'})+stepper('','하트 하나',c.heartWeight,{min:0,max:100,unit:'점',run:'heartWeight'})+`<div class="say">${word(c.cmd)}<span>치면 차례대로 팀이 돼요</span></div>`));
   const rows=x&&give.id===x.id?give.rows:[];
   if(x&&give.id!==x.id){give={id:x.id,rows:[]};if(x.manual>0||(x.rewards||[]).some(r=>r.kind==='custom'))void load(x.id);}
   paint(c3,rows.length?pane('직접 줄 선물',`<ul class="stgPeople">${rows.map(r=>`<li><span class="stgFace">${esc((r.nickname||'?').slice(0,1))}</span><span class="grow"><b>${esc(r.nickname)}</b><small>${esc(r.text||'')}</small></span><button type="button" class="${r.done?'soft':'primary'}" data-do="given:${esc(r.id)}" aria-pressed="${!!r.done}">${r.done?'줬어요':'주기'}</button></li>`).join('')}</ul>`,`<b>${rows.filter(r=>!r.done).length}명 남음</b>`)
    :pane('지난 대결',h.length?`<ul class="log">${h.slice(0,4).map(y=>`<li><time>${when(y.endAt)}</time><span>${y.teams.map((t,i)=>`<i class="t${i}${y.winners?.includes(i)?' w':''}"><em>${esc(t.name)}</em>${num(t.score)}</i>`).join('')}</span></li>`).join('')}</ul>`:empty('아직 없어요')));
  }
  paint(deep,fold('더 정하기',`<div class="stgGrid two"><div>${g?'':every('채팅에 점수 알리기',c.announceEveryMin)}${stepper('','선물 받으려면',c.minScore,{min:1,max:100000,unit:'점부터',run:'minScore'})}${toggle('','방송을 켜면 저절로 시작',c.autoStart,{run:'autoStart'})}${toggle('','방송이 끝나면 저절로 끝내고 선물 주기',c.settleOnEnd,{run:'settleOnEnd'})}</div><div>${field('','팀 들어가는 말',c.cmd,{run:'cmd',max:20})}${field('','시작하고 끝내는 말',c.adminCmd,{run:'adminCmd',max:20})}<div class="stgWords">${[c.adminCmd+' 시작 '+n,c.adminCmd+' 종료',c.adminCmd+' 취소'].map(word).join('')}</div></div></div>`));
 }
 async function load(id){const r=await kit.call('rewards/custom');give={id,rows:(r.rows||[]).filter(q=>String(q.id).startsWith(`reward:team:${id}:`))};if(kit.alive())update();}
 const set=(k,v)=>{kit.change(k,v);update();};
 const post=async(path,body={})=>{await kit.call('f/teams/'+path,body);await kit.refresh();};
 wire(box,kit,{
  count:v=>set('teamCount',Number(v)),
  gift(k){const l=prizes(cfg()),i=l.findLastIndex(r=>r.kind===k);if(i>=0&&l.length===1)return kit.notify('선물은 하나 남겨 주세요.');if(i<0&&l.length>=4)return kit.notify('선물은 네 가지까지예요.');set('rewards',i<0?[...l,{...newGift(k),...(k==='nyang'?{amount:100}:{})}]:l.filter((_,n)=>n!==i));},
  start(){const c=cfg();return post('start',{teamCount:c.teamCount,names:names(c).slice(0,c.teamCount)});},
  async end(){if(await kit.ask('끝내고 선물을 줄까요?','점수가 가장 높은 팀이 받아요.','끝내기','계속하기'))await post('end');},
  async cancel(){if(await kit.ask('선물 없이 그만둘까요?','점수가 모두 사라져요.','그만두기','계속하기',true))await post('cancel');},
  async announce(){const r=await kit.call('f/teams/announce',{});kit.notify(r.announced===false?'방금 알렸어요. 조금 뒤에 다시 눌러 주세요.':'채팅에 알렸어요.');},
  again(){hideAt=kit.state.history?.[0]?.endAt||Date.now();update();},
  async given(id){const r=give.rows.find(q=>q.id===id);await kit.call('rewards/custom',{id,done:!r.done});r.done=!r.done;update();}
 });
 onSet(box,(path,v)=>{
  const [k,i,key]=path.split('.');
  if(k==='teamNames'){const l=names(cfg());if(!v||l.some((t,n)=>n!==Number(i)&&t===v)){kit.notify(v?'같은 이름이 있어요.':'이름을 적어 주세요.');box.querySelector(`[data-set="${path}"]`).value=l[i];return;}l[i]=v;set(k,l);}
  else if(k==='rewards')set(k,prizes(cfg()).map((r,n)=>n===Number(i)?{...r,[key]:key==='text'?v||OWN:v}:r));
  else set(path,path==='announceEveryMin'?Number(v):v);
 });
 return {update};
}
