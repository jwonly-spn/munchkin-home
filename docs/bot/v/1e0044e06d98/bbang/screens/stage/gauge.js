// 하트 게이지: 큰 유리병에 하트가 쌓여요. 다 차면 DJ 의 약속과 보상이 나가요.
import {esc,num,pane,people,word,toggle,stepper,field,choose,fold,button,empty,paint,wire} from './kit.js';
import {sets,ago} from './fund-art.js';
import {jar,jarKey} from './gauge-art.js';
import {motion} from '../../ui/motion.js';
import {look} from '../../look-name.js';

const kinds=[['none','없음'],['lotto','복권'],['points','포인트'],['roulette','룰렛권'],['custom','직접 주기']];
const units={lotto:'장',points:'포인트',roulette:'장'};

export function mount(box,kit){
 const key=jarKey();
 let again=false,celebrated=null;
 box.innerHTML='<div class="stgTop"><section class="stgHero"></section><div class="side"></div></div><div class="stgGrid two"><div class="what"></div><div class="past"></div></div><div class="more"></div>';
 const at=c=>box.querySelector(c);
 function update(){
  const s=kit.state,c=kit.config,g=s.current,live=g?.status==='live',done=g?.status==='done'&&!again,idle=!live&&!done;
  const cmd=s.command||c.cmd||'!하트게이지',marks=[...new Set([...(live||done?g.milestones:c.milestones)||[],100])];
  const share=idle?0:g.progress/Math.max(1,g.goal),reward=c.reward||{kind:'none'};
  const why=!kit.live?'방송을 켜면 시작할 수 있어요':s.canStart===false?s.reason:'';
  paint(at('.stgHero'),`<div class="stgArt">${jar(share,marks,key,idle?null:g.percent)}</div><div class="stgSay">${idle
    ?'<h2>하트를 몇 개 모을까요?</h2>'
    :`<b class="stgNow">${live?'지금 모인 하트':'다 모았어요!'}</b><h2 class="big">${num(g.progress)}</h2><p>목표 ${num(g.goal)}개</p>${live?`<p class="left">${num(Math.max(0,g.goal-g.progress))}개 남았어요</p>`:''}`}</div>
   <div class="stgGo row">${idle?stepper('goal','',c.goal??1000,{min:10,max:1e6,step:100,unit:'개'})+button('게이지 시작',{act:'start',kind:'primary',disabled:!!why,title:why||null})+(why?`<small>${esc(why)}</small>`:'')
    :live?button('채팅에 알리기',{run:'announce',kind:'primary'})+button('끝내기',{act:'stop'})
    :button('새 게이지',{run:'again',kind:'primary'})}</div>`);
  const gKey=g?g.startAt??g.id??g.title:null; // 다 찬 순간에만 한 번 강조해요
  if(done&&gKey!=null&&celebrated!==gKey){celebrated=gKey;const el=at('.heart');if(el)motion(el,{transform:['scale(1)','scale(1.06)','scale(1)']},460);}
  else if(!done)celebrated=null;
  const promise=idle?c.title:g.title,gift=idle?'':g.rewardLabel;
  paint(at('.side'),idle?pane('다 차면',field('title','DJ가 할 것',c.title||'',{placeholder:'노래 한 곡 불러요',max:40})
    +`<div class="stgField"><b>하트 보낸 사람에게</b>${choose('kind',reward.kind||'none',kinds,'보상')}</div>`
    +(units[reward.kind]?stepper('reward.amount','한 사람에',reward.amount||1,{min:1,max:reward.kind==='points'?1e5:1000,step:reward.kind==='points'?100:1,unit:units[reward.kind]}):'')
    +(reward.kind==='roulette'?`<label class="stgField"><b>룰렛</b><select data-field="reward.rouletteId">${(kit.options.roulettes||[]).map(r=>`<option value="${esc(r.id)}"${r.id===reward.rouletteId?' selected':''}>${esc(r.name)}</option>`).join('')}</select></label>`:'')
    +(reward.kind==='custom'?field('reward.text','무엇을 줄까요',reward.text||'',{placeholder:'신청곡 먼저 듣기',max:60}):''))
   :pane(`많이 누른 사람`,people((g.people||[]).slice(0,30).map(p=>({name:p.nickname,value:num(p.hearts)+'개',line:done?{granted:'보상 받음',pending:'주는 중',queued:'주는 중',failed:'못 줬어요',manual:'직접 주세요'}[p.state]:''})),{rank:true}),`<small>${num(g.senders)}명</small>`));
  paint(at('.what'),idle?pane('지금 얼마나 찼는지 볼 때',word(cmd)):pane(done?'약속한 것':'다 차면',`<div class="deal"><p>${promise?`<b>${esc(promise)}</b><small>DJ가 해요</small>`:'<b>약속 없음</b>'}</p>${gift&&g.reward?.kind!=='none'?`<p><b>${esc(gift)}</b><small>${g.minHearts>1?`하트 ${num(g.minHearts)}개 넘게 보낸 사람 모두`:'하트 보낸 사람 모두'}${done?` · ${num(g.grants.granted)}명 받음`:''}</small></p>`:''}</div>${done&&g.owed?.unpaid?button('못 준 보상 다시 주기',{run:'retry'}):live?`<div class="look">${word(cmd)}<small>지금 얼마나 찼는지 봐요</small></div>`:''}`));
  const h=s.history||[];
  paint(at('.past'),pane('지난 게이지',h.length?`<ol class="olds">${h.slice(0,5).map(x=>`<li><i style="--p:${Math.min(100,Math.round(x.progress/x.goal*100))}%"></i><span><b>${esc(x.title||'하트 '+num(x.goal)+'개')}</b><small>${esc(ago(x.startAt))}</small></span><strong>${num(x.progress)} / ${num(x.goal)}개</strong></li>`).join('')}</ol>`:empty('아직 없어요')));
  paint(at('.more'),fold('더 바꾸기',`<div class="stgGrid two">${toggle('enabled','하트 게이지 명령 받기',c.enabled!==false)}${toggle('autoStart','방송을 켜면 저절로 시작',c.autoStart)}${toggle('includePaidHearts','하트지원도 세기',c.includePaidHearts!==false)}${stepper('minHearts','보상 받을 하트',c.minHearts||1,{min:1,max:1e5,unit:'개'})}<div class="stgField"><b>중간에 알리기</b>${choose('marks',(c.milestones||[]).join(','),[['25,50,75','25 · 50 · 75%'],['50','50%'],['','안 함']],'중간에 알리기')}</div>${field('cmd','명령어',c.cmd||'!하트게이지',{max:30})}${stepper('announceCooldownSec','알림 사이',c.announceCooldownSec??60,{max:3600,step:10,unit:'초'})}${stepper('statusCooldownSec','명령어 답 사이',c.statusCooldownSec??10,{max:3600,step:5,unit:'초'})}</div>`));
 }
 wire(box,kit,{
  kind(v){
   // 직접 주기는 빈 글이면 저장이 안 돼서 봇에서는 처음 글을 먼저 채워요.
   if(v==='custom'&&look.id==='munchkin'&&!kit.config.reward?.text?.trim())kit.change('reward',{...kit.config.reward,kind:v,text:'노래 한 곡'});
   else kit.change('reward.kind',v);
   if(units[v]&&!kit.config.reward.amount)kit.change('reward.amount',1);update();
  },
  marks(v){kit.change('milestones',v?v.split(',').map(Number):[]);update();},
  again(){again=true;update();},
  async announce(){await kit.call('f/gauge/announce',{});kit.notify('채팅에 알렸어요.');},
  async retry(){await kit.call('f/gauge/retry',{});await kit.refresh();}
 });
 sets(box,kit,{});
 return {update(){if(kit.state.current?.status==='live')again=false;update();}};
}
