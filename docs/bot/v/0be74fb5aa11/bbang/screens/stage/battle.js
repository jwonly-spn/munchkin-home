// 방 대항전: 파란 우리 방과 빨간 상대 방이 마주 보는 무대예요. DJ 대결과 청취자 대결을 위에서 골라요.
// 엔진은 features/battle.mjs 하나예요. 서버에는 판돈 합계와 낸 손만 가요(청취자 이름은 우리 방에만 보여요).
import {pane,word,facts,empty,fold,button,paint,wire,num,esc,ico} from './kit.js';
import {HAND_NAME} from './match-parts.js';
import {hand3,bigHand,throwHands,shakeHands} from './hand3d.js';
import {once,spark} from './once.js';
import {motion} from '../../ui/motion.js';

const GAME={rps:'가위바위보',one:'하나빼기',mon:'몬스터 대전'},MODE={dj:'DJ 대결',fan:'청취자 대결'};
export function mount(box,kit){
 let mode='dj',picks=[],hideAt=0,rooms=0,out=false,lookAt=0;
 const bridge=window.studioWindow;
 // 무무는 먼치킨 계정에 로그인해야 신청해요. 그래야 봇에서 쓰던 방과 땅을 그대로 써요.
 const look=async()=>{lookAt=Date.now();const a=await bridge?.account?.('status').catch(()=>null),next=!!a&&!a.unavailable&&a.loggedIn===false;if(next!==out&&kit.alive()){out=next;update();}};
 box.innerHTML='<section class="arena"></section><div class="low"></div><div class="deep"></div>';
 const [arena,low,deep]=['.arena','.low','.deep'].map(s=>box.querySelector(s));
 const plus=()=>kit.bot?.plan?.plus!==false;
 const me=()=>kit.state.name||kit.bot?.nickname||'우리';
 // 고르는 자리: 방식 둘이 그림 단추예요.
 const picker=now=>`<div class="modes" role="group" aria-label="대결 방식">${[['dj',ico('Headphones')],['fan',ico('Users')]].map(([id,i])=>`<button type="button" data-do="mode:${id}" aria-pressed="${now===id}">${i}<b>${MODE[id]}</b>${id==='fan'&&!plus()?'<em>PLUS</em>':''}</button>`).join('')}</div>`;
 // 판돈의 단위: 1월 1일 0시부터 원(엔진이 알려 줘요)
 const unit=(x=kit.state.match||kit.state)=>x?.unit||'냥',money=()=>unit()==='원'?'돈':'냥';
 const tone=side=>side==='us'?'blue':'gold';
 // 낸 손을 아직 모르면 주먹(준비)이에요.
 const sideBox=(side,{name,under='',pot=null,people=null,body='',known=true,hand=null,label=''})=>`<div class="side ${side}${known?'':' unknown'}"><div class="head"><b>${esc(name)}</b>${under?`<span>${esc(under)}</span>`:''}${pot!=null?`<strong>${num(pot)}<small>${unit()}</small></strong>`:''}${people!=null?`<span>${num(people)}명 응원</span>`:''}</div><div class="body">${body||bigHand(hand,tone(side))}${label?`<b class="did">${label}</b>`:''}</div></div>`;
 const clock=(n,text)=>`<div class="clock"><b>${num(n)}</b><span>${esc(text)}</span></div>`;
 const vs='<div class="vs">VS</div>';
 const bar=m=>{const a=Number(m.pot)||0,b=Number(m.themPot)||0;return m.stake!=null?`<div class="stake">${num(m.stake)}${unit(m)}씩 걸었어요</div>`:`<div class="tug"><i style="flex:${Math.max(1,a)}"></i><i style="flex:${Math.max(1,b)}"></i></div>`;};
 const handKeys=(act,list=[0,1,2],off=false)=>`<div class="handKeys">${list.map((k,i)=>`<button type="button" data-do="${act}:${k}" aria-pressed="${picks.includes(k)}"${off?' disabled':''}>${hand3(k)}<b>${HAND_NAME[k]}${act==='drop'?' 빼기':''}</b></button>`).join('')}</div>`;
 function match(m){
  const fanMode=m.mode==='fan',rep=m.rep?.nickname,us={name:me()+'님 방',pot:m.pot,people:m.people,label:'준비'},them={name:m.them+'님 방',pot:m.themPot,label:'준비'};
  let mid=vs,foot='';
  const cheerLine=m.cheer===false?'':`<div class="chatGo">${word('!응원 100')}${word('!올인')}</div>`;
  if(m.phase==='betting'){mid=clock(m.betLeft,'응원');foot=cheerLine;}
  else if(m.phase==='call'){mid=clock(m.callLeft,'우리 차례');foot=`<p class="tell">${num(Math.max(0,(m.themPot||0)-(m.pot||0)))}${unit(m)} 모자라요</p>${cheerLine}${m.canFold?button('그냥 이대로 겨루기',{run:'fold',kind:'go'}):`<p class="tell">${esc(m.folder||'')} !다이</p>`}`;}
  else if(m.phase==='wait')foot='<p class="tell">상대 방이 더 걸지 고민해요</p>';
  else if(m.phase==='locked')foot='<p class="tell">응원 끝! 곧 겨뤄요</p>';
  else if(m.phase==='hand'){
   mid=m.handLeft!=null?clock(m.handLeft,m.round>1?m.round+'번째 판':'손 내기'):vs;
   foot=m.thrown?'<p class="tell">냈어요. 상대 방을 기다려요</p>':fanMode?`<p class="tell"><b>${esc(rep||'대표')}</b>님이 채팅에 쳐요</p><div class="chatGo">${HAND_NAME.map(h=>word('!'+h)).join('')}</div>`:handKeys('hand',[0,1,2],!m.canThrow);
  }else if(m.phase==='two'){
   mid=m.handLeft!=null?clock(m.handLeft,'두 손 내기'):vs;
   foot=m.thrown?'<p class="tell">냈어요. 상대 방을 기다려요</p>':fanMode?`<p class="tell"><b>${esc(rep||'대표')}</b>님이 두 손을 쳐요</p><div class="chatGo">${word('!가위 바위')}</div>`:handKeys('two',[0,1,2],!m.canTwo);
  }else if(m.phase==='drop'){
   mid=m.handLeft!=null?clock(m.handLeft,'하나 빼기'):vs;
   const pair=(t,side)=>`<div class="pair">${(t||[]).map(k=>hand3(k,side)).join('')}</div>`;
   us.body=pair(m.two,'blue');them.body=pair(m.theirTwo,'gold');us.label=them.label='';
   foot=m.thrown?'<p class="tell">뺐어요. 상대 방을 기다려요</p>':fanMode?`<p class="tell"><b>${esc(rep||'대표')}</b>님이 뺄 손을 쳐요</p><div class="chatGo">${word('!빼기 '+HAND_NAME[m.two?.[0]??0])}</div>`:handKeys('drop',m.two||[],!m.canDrop);
  }else if(m.phase==='mon'){
   const mo=m.mon||{};mid=mo.left!=null?clock(mo.left,'몬스터 대전'):vs;
   foot=mo.step==='pick'?`<p class="tell">내보낼 청취자를 채팅에 쳐요</p><div class="chatGo">${word('!닉네임')}</div>`:mo.step==='go'?`<p class="tell"><b>${esc(mo.rep||'대표')}</b>님이 몬스터를 내보내요</p><div class="chatGo">${word('!출전 몬스터이름')}</div>`:`<p class="tell">${mo.sent?`<b>${esc(mo.sent.name)} Lv.${num(mo.sent.lv)}</b> 나갔어요`:'상대 방을 기다려요'}</p>`;
  }else foot='<p class="tell">결과가 곧 나와요</p>';
  if(fanMode&&rep)us.under='대표 '+rep;
  return `<div class="top"><div class="tag">${esc(MODE[m.mode])}${m.game&&m.game!=='rps'?' · '+esc(GAME[m.game]):''}${m.war?' · 땅이 걸린 판':''}</div><button type="button" class="quit" data-do="quit">그만두기</button></div>${sideBox('us',us)}<div class="mid">${mid}</div>${sideBox('them',them)}${bar(m)}<div class="foot">${foot}</div>`;
 }
 function ended(x){
  // 손은 방금 끝난 그 대결 것일 때만 보여요(몬스터 대전 · 그만둔 대결은 주먹).
  const last=kit.state.hands,h=last&&last.name===x.them&&Math.abs(x.at-last.at)<120000?last:{};
  const won=x.result==='win',lost=x.result==='lose',land=x.land?.kind==='colony'?(won?`상대 땅 ${x.land.pct}%를 가져왔어요`:`땅 ${x.land.pct}%를 내줬어요`):x.land?.kind==='free'?(won?'빼앗긴 땅을 되찾았어요':'상대가 땅을 되찾았어요'):'';
  const line=[x.stake?(won?`+${num(x.stake)}${x.won?'원':'냥'}`:lost?`−${num(x.stake)}${x.won?'원':'냥'}`:'건 '+money()+'은 돌려줬어요'):'',land].filter(Boolean).join(' · ');
  return `<div class="tag">${esc(MODE[x.mode])}${x.game&&x.game!=='rps'?' · '+esc(GAME[x.game]):''}</div><i class="shade"></i>${sideBox('us',{name:me()+'님 방',hand:h.me,label:HAND_NAME[h.me]||''})}<div class="mid">${vs}</div>${sideBox('them',{name:x.them+'님 방',hand:h.them,label:HAND_NAME[h.them]||''})}<div class="foot"><div class="over">${won||lost?`<span>${esc(won?me():x.them)}</span>님 방 승리`:x.result==='draw'?'비겼어요':'그만뒀어요'}</div>${line?`<p class="tell"><b>${esc(line)}</b></p>`:''}${button('한 번 더',{run:'again',kind:'go'})}</div>`;
 }
 const why=s=>!s.available?'먼치킨 봇이 있어야 겨룰 수 있어요':s.blocked?'지금은 이 방에서 쓸 수 없어요':!s.running?'방송을 켜면 겨룰 수 있어요':!s.kiugi?'키우기를 켜면 겨룰 수 있어요':s.busy?s.busy.title+'이 끝나면 할 수 있어요':out&&!s.joined?'먼치킨 계정으로 로그인하면 신청할 수 있어요':s.others||'';
 function ready(s){
  const l=s.local||{},wait=['finding','challenging'].includes(l.phase),stop=why(s),now=wait?l.mode:mode;
  const go=wait?button(l.phase==='finding'?'그만 찾기':'신청 거두기',{run:'cancel',kind:'go'}):stop&&s.running&&!s.kiugi?button('키우기 열기',{run:'kiugi',kind:'go'}):!s.joined&&out&&s.available&&s.running&&!s.blocked&&!s.busy?button('로그인하기',{run:'login',kind:'go'}):!s.joined?button('신청하기',{run:'join',kind:'go',disabled:!!stop}):button('상대 찾기',{run:'find',kind:'go',icon:'Search',disabled:!!stop});
  return `${wait?`<div class="tag">${MODE[l.mode]}</div>`:picker(now)}${sideBox('us',{name:me()+'님 방'})}<div class="mid">${wait?clock(l.left,l.phase==='finding'?'찾는 중':'기다리는 중'):vs}</div>${sideBox('them',{name:l.phase==='challenging'?l.to+'님 방':'어느 방?',known:l.phase==='challenging'})}<div class="foot">${stop?`<p class="tell">${esc(stop)}</p>`:now==='fan'&&!wait?'<p class="tell">'+money()+'을 가장 많이 건 청취자가 대표예요</p>':''}${go}</div>`;
 }
 const recent=s=>{const x=s.log?.[0];return x&&x.at>hideAt&&Date.now()-x.at<180000?x:null;};
 const roomNote=r=>[r.busy?'대결 중':r.waiting?MODE[r.waiting]+' 찾는 중':'방송 중',r.war===false?'가위바위보만':'',r.today?`오늘 ${num(r.today)}번 겨룸`:''].filter(Boolean).join(' · ');
 function update(){
  const s=kit.state,m=s.match,x=!m&&s.local?.phase==='idle'?recent(s):null;
  if(m?.phase!=='two')picks=[];
  arena.dataset.phase=m?m.phase:x?'end':'ready';
  arena.dataset.win=x?{win:'us',lose:'them'}[x.result]||'draw':'';
  paint(arena,m?match(m):x?ended(x):ready(s));
  // 새 장면이 되었을 때만 한 번: 손을 낼 차례면 주먹을 흔들고, 끝나면 두 손을 같이 펴요.
  if(once('battle',m?m.id+':'+m.phase+':'+m.round:x?'end:'+x.at:'ready')){
   if(x)throwHands(arena,ms=>{for(const el of arena.querySelectorAll('.did,.foot'))motion(el,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],220,ms);if(x.result==='win'||x.result==='lose')spark(arena.querySelector(x.result==='win'?'.us':'.them'),ms);motion(arena.querySelector('.shade'),{opacity:['0','1']},260,ms);});
   else if(m?.phase==='hand')shakeHands(arena);
  }
  const asked=s.incoming||[],list=s.rooms?.list||[],dis=!!why(s)||!s.canPlay||s.local?.phase!=='idle'||!!m;
  const row=(name,line,acts)=>`<li><span class="stgFace">${esc(name.slice(0,1))}</span><span class="grow"><b>${esc(name)}님 방</b><small>${esc(line)}</small></span>${acts}</li>`;
  const asks=pane('받은 신청',asked.length?`<ul class="stgPeople">${asked.map(c=>row(c.from,`${MODE[c.mode]} · ${num(c.left)}초 남음`,button('받기',{run:'accept:'+c.id,kind:'primary',disabled:dis})+button('거절',{run:'decline:'+c.id}))).join('')}</ul>`:empty('다른 방이 신청하면 여기 떠요'),asked.length?word('!수락'):'');
  const open=pane('지금 방송 중인 방',!s.joined?empty('신청하면 다른 방이 보여요'):list.length?`<ul class="stgPeople">${list.map(r=>row(r.name,roomNote(r),button('도전',{run:'challenge:'+r.rid,disabled:dis||r.busy||r.full}))).join('')}</ul>`:empty('지금은 없어요'),s.joined&&s.running?button('',{run:'rooms',icon:'Refresh13',kind:'plain icon','aria-label':'새로 보기',title:'새로 보기'}):'');
  const help=s.unit==='원'&&s.cheer===false?'':pane('청취자가 치는 말',`<dl class="cmds">${[...(unit(s)==='원'?[['!응원 1000','우리 방에 1,000원 걸기'],['!올인','걸 수 있는 만큼 모두 걸기']]:[['!응원 100','우리 방에 100냥 걸기'],['!올인',`${num(s.rules?.allinMin||10000)}냥부터 전부 걸기`]]),['!다이','더 안 걸고 겨루기']].map(([c,t])=>`<div><dt>${word(c)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>`);
  const past=(s.log||[]).slice(0,5),log=pane('지난 대결',past.length?`<ul class="log">${past.map(p=>`<li data-r="${p.result}"><em>${{win:'승',lose:'패',draw:'무',cancel:'–'}[p.result]||''}</em><span class="grow"><b>${esc(p.them)}님 방</b><small>${esc(MODE[p.mode]||'')}${p.game&&GAME[p.game]?' · '+GAME[p.game]:''}</small></span><strong>${p.result==='win'&&p.stake?'+'+num(p.stake)+(p.won?'원':'냥'):p.result==='lose'&&p.stake?'−'+num(p.stake)+(p.won?'원':'냥'):''}</strong></li>`).join('')}</ul>`:empty('아직 겨룬 방이 없어요'));
  low.className='low stgGrid';
  paint(low,m?help+log+asks:(asked.length||!list.length&&!s.joined?asks+open:open+asks)+(s.joined&&past.length?log:help));
  paint(deep,fold('더 보기',`<div class="stgGrid two"><div>${facts([['응원 시간',(s.rules?.betSec||60)+'초'],['손 내는 시간',(s.rules?.handSec||30)+'초'],['가장 적게 거는 '+money(),num(s.rules?.min||10)+unit(s)],['이기면','진 방이 건 '+money()+'을 나눠 가져요'],['비기거나 그만두면','모두 돌려줘요']])}</div><div class="more">${button('자동 영지전 대표팀',{run:'kiugi',icon:'Cat'})}${s.joined?button('방 대항전 그만하기',{run:'leave',disabled:!!m}):''}${!m&&past.length?`<div class="cmds">${words()}</div>`:''}</div></div>`));
 }
 const words=()=>`<p>청취자가 치는 말</p><div class="stgWords">${['!응원 100','!올인','!다이'].map(word).join('')}</div>`;
 const post=async(path,body={})=>{await kit.call('f/battle/'+path,body);await kit.refresh();};
 const cancel=()=>{const s=kit.state,m=s.match||s.local;return post('cancel',{mode:m.mode,match:m.id});};
 wire(box,kit,{
  mode(v){if(v==='fan'&&!plus())return kit.notify('청취자 대결은 PLUS부터 쓸 수 있어요.');mode=v;update();},
  join:()=>post('join'),async login(){await bridge.account('login');await look();},find:()=>post('find',{mode}),rooms:()=>post('rooms'),cancel,
  async quit(){if(await kit.ask('대결을 그만둘까요?','건 '+money()+'은 모두 돌려줘요.','그만두기','계속하기',true))await cancel();},
  async leave(){if(await kit.ask('방 대항전을 그만할까요?','다른 방 목록에서 빠져요.','그만하기','취소',true))await post('leave');},
  again(){hideAt=kit.state.log?.[0]?.at||Date.now();mode=kit.state.log?.[0]?.mode||mode;update();},
  challenge:to=>post('challenge',{to,mode}),
  accept:match=>post('answer',{match,accept:true}),decline:match=>post('answer',{match,accept:false}),
  fold:()=>post('fold'),hand:v=>post('hand',{hand:Number(v)}),drop:v=>post('drop',{hand:Number(v)}),
  async two(v){v=Number(v);if(picks.includes(v)){picks=[];return update();}picks.push(v);if(picks.length<2)return update();const hands=picks;picks=[];await post('two',{hands});},
  kiugi:()=>kit.go('kiugi')
 });
 // 참가 중이면 방 목록을 15초마다 새로 받아요(봇 화면과 같아요).
 void look();
 const timer=setInterval(()=>{const s=kit.state;if(kit.alive()&&!s.joined&&!document.hidden&&Date.now()-lookAt>15000)void look();if(kit.alive()&&s.joined&&s.running&&!s.match&&!document.hidden&&Date.now()-rooms>15000){rooms=Date.now();void post('rooms').catch(()=>{});}},3000);
 return {update,dispose(){clearInterval(timer);}};
}
