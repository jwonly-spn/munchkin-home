// 운세: 점집 탁자 위 종이 세 장이 곧 명령어 세 개예요. 누르면 채팅에 나오는 답이 아래에 보여요.
// 답은 엔진이 실제로 계산한 글이에요(fortune/say). 내 생일은 채팅에도 이 화면에도 글자로 나오지 않아요.
import {look} from '../../look-name.js';
import {pane,field,choose,paint,wire,button,esc} from './kit.js';
import {art,star} from './fortune-art.js';

// [이름표, 치는 말, 이름, 누가, 이어 칠 수 있는 말들]
const papers={
 day:{cmd:'!운세 010203',name:'오늘의 운세',who:'DJ · 매니저',more:[['','종합'],['금전','금전'],['애정','애정'],['일','일'],['관계','관계'],['상세','자세히']]},
 match:{cmd:'!궁합 010203',name:'DJ와 궁합',who:'청취자 누구나',more:[['','양력'],['음력','음력'],['윤달','윤달']],birth:true},
 air:{cmd:'!방송운',name:'오늘 방송운',who:'DJ만',more:[['','짧게'],['상세','자세히']],birth:true},
 tarot:{cmd:'!타로 010203',name:'타로',who:'DJ · 매니저',more:[]}
};
const dayOf=(date,by)=>{const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+by);return d.toISOString().slice(0,10);};
const dayName=date=>{const [,m,d]=date.split('-');return Number(m)+'월 '+Number(d)+'일';};

export function mount(box,kit){
 let now='day',tail='',editing=false,reading=null,date='',asked='';
 const answers=new Map();
 const born=()=>String(kit.config.djBirthDate||'').trim();
 const today0=()=>new Date().toDateString();
 const mark=()=>[born(),kit.config.djBirthCalendar,kit.config.djBirthTime,kit.config.djBirthPlace,kit.config.djRealName].join('|');
 const said=id=>[papers[id].cmd,id===now&&tail].filter(Boolean).join(' ');
 const key=cmd=>cmd+'\n'+today0()+mark();
 const typing=()=>mine.contains(document.activeElement)&&document.activeElement.tagName==='INPUT';
 box.innerHTML='<div class="table"></div><div class="under"><div class="say"></div><div class="mine"></div></div>';
 const [table,say,mine]=['.table','.say','.mine'].map(s=>box.querySelector(s));

 function hear(cmd){
  const k=key(cmd);
  if(answers.has(k)||typing())return;
  answers.set(k,null);
  void kit.call('fortune/say',{words:cmd.split(' '),nickname:kit.bot?.nickname||'',
   mine:Object.fromEntries(['djBirthDate','djBirthCalendar','djBirthTime','djBirthPlace','djRealName'].map(k=>[k,String(kit.config[k]||'')]))}).then(r=>{answers.set(k,r.replies||[]);if(kit.alive())update();},
   ()=>{answers.set(k,'fail');if(kit.alive())update();});
 }
 const again=()=>{for(const [k,v] of answers)if(v==='fail')answers.delete(k);};
 function read(){
  const k=mark()+date;
  if(!born()||asked===k||typing())return;
  asked=k;
  void kit.call('fortune',{birth:born(),calendar:kit.config.djBirthCalendar||'solar',...(date?{date}:{})}).then(r=>{
   if(asked!==k||!kit.alive())return;
   reading=r;date=r.date;asked=mark()+date;update();
  },()=>{if(asked===k)reading=null;});
 }
 const paper=(id,deck='')=>{
  const p=papers[id],locked=p.birth&&!born();
  return `<button type="button" class="paper${deck}" data-do="pick:${id}" aria-pressed="${now===id}"${locked?' data-locked':''}><span class="face"><svg viewBox="0 0 120 116" aria-hidden="true">${art[id]}<g fill="currentColor" opacity=".7">${star(14,14,1.6)}${star(106,14,1.6)}${star(14,102,1.6)}${star(106,102,1.6)}</g></svg><b>${esc(p.name)}</b></span><span class="cmd">${esc(p.cmd)}</span><small>${locked?'내 생일을 넣으면 열려요':esc(p.who)}</small></button>`;
 };
 const ring=n=>`<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${n} 100"/></svg>`;
 function today(){
  if(!reading)return '<div class="today"></div>';
  return `<div class="today"><div class="total">${ring(reading.overallScore)}<strong>${reading.overallScore}<i>점</i></strong></div>
   <ul>${Object.values(reading.topics).map(t=>`<li><span>${esc(t.label)}</span><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="8" rx="4"/><rect width="${t.score}" height="8" rx="4"/></svg><b>${t.score}</b></li>`).join('')}</ul></div><p class="tip">${esc(reading.oneLine)}</p>`;
 }
 function form(){
  return field('djBirthDate','생년월일 여섯 자리',kit.config.djBirthDate||'',{placeholder:'010203',max:10,type:'password'})
   +choose('calendar',kit.config.djBirthCalendar||'solar',[['solar','양력'],['lunar','음력'],['leap','윤달']],'달력')
   +`<details${editing?' open':''}><summary>시간 · 곳 · 이름도 넣기</summary><div class="extra">${field('djBirthTime','태어난 시간',kit.config.djBirthTime||'',{placeholder:'14:30',type:'password'})}${field('djBirthPlace','태어난 곳',kit.config.djBirthPlace||'',{placeholder:'서울',type:'password'})}${field('djRealName','이름',kit.config.djRealName||'',{type:'password'})}</div></details>`
   +`<p class="tip">채팅에는 나오지 않아요.</p>`;
 }
 function update(){
  hear(said(now));read();
  paint(table,paper('day')+paper('match')+paper('air')+paper('tarot',' deck'));
  const p=papers[now],cmd=said(now),got=answers.get(key(cmd));
  paint(say,pane('채팅에 이렇게 나와요',
   `<div class="chat" tabindex="0"><p class="ask"><b>${now==='match'?'청취자':esc(kit.bot?.nickname||'DJ')}</b><button type="button" data-copy="${esc(cmd)}" title="복사">${esc(cmd)}</button></p>${got==='fail'?`<p class="bot"><b>${look.mascot}</b><span>지금은 답을 가져오지 못했어요. 종이를 다시 눌러 주세요.</span></p>`:(got||[]).map((t,i)=>`<p class="bot">${i?'':`<b>${look.mascot}</b>`}<span>${esc(t)}</span></p>`).join('')}</div>`,
   p.more.length?choose('tail',tail,p.more,'이어 치는 말'):''));
  const ready=born()&&!editing;
  paint(mine,pane(ready?'내 오늘':'내 생일',ready?today():form(),
   ready?`<span class="days"><button type="button" class="plain icon" data-do="day:-1" aria-label="하루 전">‹</button><b>${reading?dayName(reading.date):''}</b><button type="button" class="plain icon" data-do="day:1" aria-label="하루 뒤">›</button>${button('생일 바꾸기',{run:'edit'})}</span>`
    :button('다 했어요',{run:'done'})));
 }
 wire(box,kit,{
  pick(id){again();now=id;tail='';update();say.querySelector('.chat').scrollTop=0;if(papers[id].birth&&!born())mine.querySelector('input')?.focus();},
  tail(v){again();tail=v;update();say.querySelector('.chat').scrollTop=0;},
  day(by){if(reading){date=dayOf(reading.date,Number(by));update();}},
  edit(){editing=true;update();mine.querySelector('input').focus();},
  done(){if(!born())return mine.querySelector('input').focus();editing=false;date='';asked='';document.activeElement?.blur();update();},
  calendar(v){kit.change('djBirthCalendar',v);update();}
 });
 // 생일을 적는 동안에는 칸이 바뀌지 않게 두고, ‘다 했어요’를 누르면 결과로 넘어가요.
 for(const type of ['focusin','input'])mine.addEventListener(type,e=>{if(e.target.tagName==='INPUT')editing=true;});
 return {update};
}
