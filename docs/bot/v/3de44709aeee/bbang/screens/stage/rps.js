// 가위바위보: 손 셋이 곧 명령어 셋이에요. 누가 치면 그 손과 무무의 손이 맞붙어요.
import {look} from '../../look-name.js';
import {pane,word,stepper,toggle,field,empty,fold,paint,wire,num,esc} from './kit.js';
import {HAND_NAME,gift,giftText,newGift,OWN,onSet,at} from './match-parts.js';
import {hand3,bigHand,throwHands} from './hand3d.js';
import {once,spark} from './once.js';
import {motion} from '../../ui/motion.js';


export function mount(box,kit){
 const cfg=()=>({cooldownSec:10,cmd:'!가위바위보',reward:{kind:'none'},rewardCapPerLive:3,...kit.config.rps});
 box.innerHTML='<section class="ring"></section><div class="stgGrid"><div class="who"></div><div class="sum"></div><div class="prize"></div></div><div class="deep"></div>';
 const [ring,who,sum,prize,deep]=['.ring','.who','.sum','.prize','.deep'].map(s=>box.querySelector(s));
 const pills=small=>cfg().hands===false?`<p class="line">채팅에 ${word(cfg().cmd+' 가위')} 치면 ${look.name}도 하나를 내요</p>`:`<div class="three${small?' small':''}">${HAND_NAME.map((n,k)=>`<button type="button" data-copy="!${n}" title="복사">${hand3(k)}<b>!${n}</b></button>`).join('')}</div>`;
 function update(){
  const c=cfg(),s=kit.state.rps||{},recent=s.recent||[],x=recent[0];
  ring.dataset.result=x&&kit.live?x.outcome:'';
  const duel=x&&kit.live,win=duel?['draw','us','them'][x.outcome]:'';
  if(paint(ring,duel
   ?`<div class="duel" data-win="${win}"><i class="shade"></i><figure><figcaption>${esc(x.nickname)}</figcaption>${bigHand(x.pick,'blue')}<b>${HAND_NAME[x.pick]}</b></figure><i class="vs">VS</i><figure><figcaption>${look.mascot}</figcaption>${bigHand(x.bot,'gold')}<b>${HAND_NAME[x.bot]}</b></figure><p class="won">${x.outcome===1?esc(x.nickname)+' 승리':x.outcome===2?`${look.name} 승리`:'비겼어요'}${x.gift?`<span>${esc(x.gift)}</span>`:''}</p></div>${pills(true)}`
   :`${pills(false)}${cfg().hands===false?'':`<p class="line">채팅에 치면 ${look.name}도 하나를 내요</p>`}`)&&once('rps',duel?[s.played,x.nickname,x.pick,x.bot].join('|'):'wait')&&duel)
   throwHands(ring,ms=>{for(const el of ring.querySelectorAll('.won,figure>b'))motion(el,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],220,ms);spark(ring.querySelectorAll('figure')[win==='them'?1:0],ms);motion(ring.querySelector('.shade'),{opacity:['0','1']},260,ms);});
  paint(who,pane('방금 한 사람',recent.length?`<ul class="rows">${recent.slice(0,5).map(r=>`<li>${hand3(r.pick)}<b>${esc(r.nickname)}</b><em data-r="${r.outcome}">${['비김','이김','짐'][r.outcome]}</em>${hand3(r.bot,'gold')}</li>`).join('')}</ul>`:empty('아직 아무도 안 했어요')));
  const all=Number(s.played)||0,part=(n,t,k)=>n?`<i class="${k}" style="flex:${n}"><b>${num(n)}</b><span>${t}</span></i>`:'';
  paint(sum,pane('이번 방송',all?`<p class="big">${num(all)}<small>판</small></p><div class="bar">${part(s.win,'이김','w')}${part(s.draw,'비김','d')}${part(s.lose,'짐','l')}</div>${s.rewarded?`<p class="given">선물 ${num(s.rewarded)}번 나갔어요</p>`:''}`:empty('0판')));
  paint(prize,pane('이긴 사람 선물',gift('reward',c.reward,{wheels:kit.options.roulettes,max:3})+(c.reward?.kind&&c.reward.kind!=='none'?stepper('','한 사람이 한 방송에',c.rewardCapPerLive,{min:1,max:3,unit:'번',run:'rewardCapPerLive'}):''),giftText(c.reward)?`<b>${esc(giftText(c.reward))}</b>`:''));
  paint(deep,fold('더 정하기',`<div class="stgGrid two"><div>${stepper('','다시 하려면 기다리기',c.cooldownSec,{min:3,max:600,unit:'초',run:'cooldownSec'})}</div><div>${toggle('','!가위 !바위 !보로 하기',c.hands!==false,{run:'hands'})}${s.own?.length&&c.hands!==false?`<p class="say">${esc(s.own.join(' '))}는 내가 만든 명령어가 먼저 답해요</p>`:''}${field('','예전 명령어',c.cmd,{run:'cmd',max:20})}</div></div>`));
 }
 const set=(key,v)=>{kit.change('rps.'+key,v);update();};
 wire(box,kit,{gift(v){const [p,kind]=v.split('|');set(p,newGift(kind));}});
 onSet(box,(path,v)=>{if(path.startsWith('reward.'))set('reward',{...at(cfg(),'reward'),[path.slice(7)]:path==='reward.text'?v||OWN:v});else set(path,v);});
 return {update};
}
