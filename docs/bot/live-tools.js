import {plusPages} from './plan-ui.js';
import {giftReviewList} from './gift-review-ui.js';
import {confirmGameStart} from './game-start.js';
import {PAGE_FAMILIES} from './shell-search.js';

export const sections={
 '게임':PAGE_FAMILIES.events.pages,
 '콘텐츠':[['playroom','방송 놀이'],['songs','신청곡'],['roulette','룰렛'],['pick','뽑기판'],['fortune','운세'],['funding','펀딩'],['shield','실드'],['sticker','스티커 앨범'],['firstboard','최초 박제판'],['kiugi','키우기'],['battle','방 대항전'],['shop','메뉴판 신청'],['mkshop','먼치킨 가게'],['flows','자동화'],['mood','방송 분위기'],['album','추억앨범'],['quickdeck','바로 버튼 판'],['toolbox','유용한 도구']],
 '봇 반응':[['diagnosis','봇 반응 진단'],['entry','입장·퇴장·예약 문구'],['thanks','후원·좋아요·팬 등록 감사'],['greetings','지정 인사'],['subscriber','구독자 혜택'],['tone','봇 말투'],['sound','효과음·TTS'],['hotkeys','내 명령어·단축키'],['manual','명령어 모음'],['misc','기타 기능']],
 '청취자':[['people','청취자 카드'],['bank','통장·메뉴판'],['activity','애청지수'],['contents','방송 종류별 설정'],['phoneremote','휴대폰 리모컨'],['managers','매니저 명령']],
 '통계':[['board','방송 상황판'],['report','방송 리포트'],['thanklist','후원 감사 목록']]
};
const descriptions={
 playroom:'방송에서 함께할 놀이를 골라요',
 games:'채팅으로 초성퀴즈와 업다운을 해요',
 ox:'O와 X 중 정답을 골라 살아남아요',
 balance:'두 가지 선택지로 투표해요',
 lucky:'참여한 청취자 중에서 뽑아요',
 gauge:'방송 하트 목표를 정해요',
 teams:'팀별 점수를 겨뤄요',
 auction:'최고 입찰가와 남은 시간을 봐요',
 soundshop:'청취자가 효과음을 골라 틀어요',
 stock:'가상 주식을 사고팔아요',
 life:'채팅으로 캐릭터의 인생을 키워요',
 songs:'신청곡 대기 순서를 관리해요',
 roulette:'돌림판의 칸과 당첨 확률을 정해요',
 pick:'번호를 골라 당첨 결과를 확인해요',
 fortune:'오늘의 운세를 알려 줘요',
 funding:'후원 목표와 모인 스푼을 확인해요',
 shield:'방송 실드를 더하고 빼요',
 sticker:'받은 스티커와 보상을 관리해요',
 firstboard:'박제판에 후원한 청취자 이름을 넣어요',
 kiugi:'청취자가 모은 냥으로 캐릭터를 키워요',
 battle:'다른 방송과 대결해요',
 shop:'청취자가 신청한 메뉴를 확인해요',
 mkshop:'다른 DJ와 설정을 주고받아요',
 flows:'조건에 맞춰 여러 동작을 실행해요',
 mood:'숫자 돌파 축하와 금지어를 설정해요',
 album:'박제판과 방송 추억을 모아 봐요',
 quickdeck:'자주 쓰는 동작을 한곳에 모아요',
 toolbox:'방송에 필요한 도구를 골라 써요',
 diagnosis:'자동 답장이 나가지 않은 이유를 확인해요',
 entry:'들어오고 나갈 때 보낼 인사를 정해요',
 thanks:'반응에 따라 보낼 감사 인사를 정해요',
 greetings:'청취자마다 다른 인사를 남겨요',
 subscriber:'구독자에게 줄 혜택을 정해요',
 tone:'자동 답장의 말투를 골라요',
 sound:'효과음과 채팅 읽기를 설정해요',
 hotkeys:'직접 만든 명령어로 답장해요',
 manual:'지금 쓸 수 있는 명령어를 확인해요',
 misc:'주사위와 타이머 등을 설정해요',
 people:'청취자별 기록을 살펴봐요',
 bank:'통장 잔액과 사용 내역을 관리해요',
 activity:'방송 참여도를 확인해요',
 contents:'방송마다 쓸 기능을 따로 정해요',
 phoneremote:'휴대폰에서 방송을 조작해요',
 managers:'매니저에게 맡길 명령을 정해요',
 board:'지금 방송의 주요 알림을 봐요',
 report:'방송 결과를 한눈에 봐요',
 thanklist:'후원한 청취자를 확인해요'
};
const pages=Object.values(sections).flat(),labels=Object.fromEntries(pages);

export function liveTools({nextLive,modal,node,click,input,api,post,current,alertUser,save,d,go}){
 const key=()=> 'jun.live.pins.'+current().accountId;
 const pinned=()=>new Set((localStorage.getItem(key())||'').split(',').filter(k=>labels[k]));
 function button(text,fn,cls='btn sm'){
  const b=node('button',cls,text);click(b,fn);return b;
 }
 function locked(page){return (!!plusPages[page]||['album','flows'].includes(page))&&nextLive?.locked(page);}
 async function editor(page,openImport=false,kind=''){
  if(locked(page))return nextLive.example(page);
  await api('/api/live-tools');
  const m=modal(labels[page]),frame=node('iframe','live-edit');
  m.body.parentElement.className='live-editor';
  frame.title=labels[page];
  frame.onload=()=>{
   const doc=frame.contentDocument,css=doc.createElement('style');
   css.textContent='body[data-embed="1"] .embed-head,body[data-embed="1"][data-workspace-page="playroom"] .page-head{display:none} body{font-family:Pre,Pretendard,"맑은 고딕",sans-serif} @font-face{font-family:Pre;src:url(/bot/fonts/PretendardVariable.woff2);font-weight:100 900}';
   doc.head.append(css);
  };
  frame.src='/bot/manager.html?embed=1&live=1&page='+encodeURIComponent(page)+(openImport?'#import-commands':kind?'#'+encodeURIComponent(kind):'');
  m.body.append(frame);
  m.body.parentElement.oncancel=ev=>{
   if(frame.contentWindow.junEmbed?.unsaved?.()&&!window.confirm('저장하지 않은 내용을 닫을까요?'))ev.preventDefault();
  };
  m.body.querySelector('button').onclick=()=>{
   if(!frame.contentWindow.junEmbed?.unsaved?.()||window.confirm('저장하지 않은 내용을 닫을까요?'))m.close();
  };
 }
 async function play(){
  const path='/api/bot/f/games/',state=await api(path+'state');
  const m=modal('미니게임'),confirmStart=confirmGameStart();
  const canStart=state.running||!!current().liveId&&current().connected;
  m.body.append(node('p','',state.active?state.active.title+' 진행 중':canStart?'채팅에서 답을 받아요. 한 번에 한 게임만 진행할 수 있어요.':'봇을 방송에 연결하면 시작할 수 있어요.'));
  if(state.active)m.button('진행 중인 게임 종료',async()=>{await post(path+'stop',{game:state.active.kind});await play();});
  else for(const [game,name] of [['updown','업다운'],['chosung','초성퀴즈']]){
   if(game==='updown'&&!current().plus){m.button('업다운 · 잠김',()=>nextLive.example('games'));continue;}
   m.button(name+' 시작',async b=>{
    if(!confirmStart(b))return;
    b.disabled=true;
    try{await post(path+'start',{game});await play();}finally{b.disabled=false;}
   },true).disabled=!canStart;
  }
  m.button('게임 설정',()=>editor('games'));
 }
 async function library(category='사용 중',term=''){
  const m=modal('확장·콘텐츠'),dialog=m.body.parentElement;
  dialog.className='live-library';
  const q=input(term,'기능 찾기'),tabs=node('div','row library-tabs'),grid=node('div','library-grid');
  m.body.append(q,tabs,grid);
  const pins=pinned();
  let status=await api('/api/live-tools'),reviews;
  async function resolveGift(g,duplicate,candidate){
   const {source,liveId,receipt}=g;
   try{
    reviews=(await post('/api/bot/gift-review',{source,liveId,receipt,duplicate,candidate})).rows;
    alertUser(duplicate?'이미 적립한 후원으로 표시했어요.':'후원 '+g.count+'스푼을 적립했어요.');
   }catch(error){reviews=undefined;throw error;}
   finally{draw();}
  }
  async function toggle(f,b){
   b.disabled=true;
   try{
    const {settings,revision}=await api('/api/bot/settings');
    await post('/api/bot/settings',{revision,group:f.group,value:{...settings[f.group],enabled:!f.enabled}});
    status=await api('/api/live-tools');draw();
   }finally{b.disabled=false;}
  }
  function draw(){
   grid.replaceChildren();tabs.replaceChildren();
   for(const k of ['사용 중','전체','고정',...Object.keys(sections)]){
    tabs.append(button(k,()=>{category=k;q.value='';draw();},'btn sm'+(k===category?' selected':'')));
   }
   if(category==='청취자'&&!reviews){
    reviews=[];
    api('/api/bot/gift-review').then(r=>{reviews=r.rows;draw();}).catch(()=>alertUser('후원 확인 대기 목록을 불러오지 못했어요.'));
   }
   if(category==='청취자')grid.append(...giftReviewList(d,reviews,resolveGift,alertUser));
   const search=q.value.trim().toLowerCase();
   for(const [page,label] of sections[category]||pages){
    const f=status.features.find(f=>f.name===(page==='thanklist'?'thanks':page==='thanks'?'':page)),pin=pins.has(page);
    if(!search&&(category==='사용 중'&&!f?.enabled||category==='고정'&&!pin))continue;
    if(search&&!label.toLowerCase().includes(search))continue;
    const hint=node('small','',descriptions[page]);
    const card=node('div','library-card'),top=node('div','row between'),actions=node('div','row');
    top.append(node('h3','',label));
    if(locked(page)){
     top.append(node('span','next-tag',page==='album'?'PLUS 추억앨범':'잠김 · PLUS'));
     if(!nextLive.busy()){
      const sample=node('div','locked-sample');sample.ariaHidden='true';card.append(top,hint,sample,button('예시 보기',()=>editor(page)));
     }else card.append(top,hint,node('small','','방송 뒤 설정에서 확인해 주세요.'));
     card.dataset.feature=page;grid.append(card);continue;
    }
    if(f?.group&&!['playroom','managers','report','people'].includes(page)){
     const sw=button('',b=>toggle(f,b),'switch'+(f.enabled?'':' off'));
     sw.role='switch';sw.ariaLabel=label+' 사용';sw.ariaChecked=String(f.enabled);
     top.append(sw);
    }
    const mark=button(pin?'★ 고정됨':'☆ 고정',()=>{
     if(pin)pins.delete(page);else pins.add(page);
     localStorage.setItem(key(),[...pins].join(','));draw();paintPins();
    },'small '+(pin?'accent':'mut'));
    const spacer=node('span','fill');
    actions.append(mark,spacer,button('설정',()=>editor(page)));
    if(page==='games')actions.append(button('게임 고르기',play,'btn sm primary'));
    card.dataset.feature=page;card.append(top,hint,actions);grid.append(card);
   }
   if(!grid.childElementCount)grid.append(node('p','mut','표시할 기능이 없어요. 전체에서 찾아보세요.'));
  }
  q.oninput=()=>{category='전체';draw();};draw();
 }
 function paintPins(){
  const head=d.querySelector('.quick h3');
  if(!head)return;
  head.querySelector('button')?.remove();
  if(pinned().size)head.append(button('★ 고정 '+pinned().size,()=>library('고정'),'accent small'));
 }
 function remote(){
  const todo=d.querySelector('.todo'),preview=d.querySelector('.preview');
  const state=current(),room=state.remote;
  const request=(action,link)=>post('/api/live-remote',{action,link,accountId:state.accountId});
  const link=input('','방송 번호 또는 방송 링크'),result=node('div','remote-result');
  todo.classList.add('remote-home');
  todo.replaceChildren(node('div','count','다른 기기에서 방송하기'),node('h2','',room?'내 방송에 연결했어요.':'봇을 연결할 방송을 찾아요.'));
  if(room){
   todo.append(node('h3','',room.title),node('p','mut','방송 번호 '+room.liveId+' · 연결을 끊어도 다른 기기의 방송은 계속돼요.'),
    button('봇 연결 끊기',async()=>{await request('disconnect');await save({mode:'together'});go(5);}));
  }else{
   const row=node('div','row nowrap'),find=button('방송 찾기',async()=>{
    result.replaceChildren();
    const found=await request('find',link.value);
    result.append(node('b','',found.title),button('봇 연결',async()=>{await request('connect',String(found.liveId));await refresh();},'btn primary'));
   },'btn primary');
   link.oninput=()=>result.replaceChildren();row.append(link,find);
   todo.append(node('p','mut','스푼 앱이나 다른 PC에서 이 계정으로 방송을 시작한 뒤 번호나 링크를 넣어 주세요.'),row,result);
  }
  async function refresh(){await save({mode:'remote'});go(5);}
  preview.replaceChildren(node('h2','','봇 반응 확인'),node('b','remote-status'),node('div','remote-log'));
  preview.append(button('봇 반응 설정',()=>library('봇 반응')));
  preview.classList.add('remote-preview');
  remoteStatus();
 }
 async function remoteStatus(){
  const state=current(),status=d.querySelector('.remote-status');
  if(!status)return;
  status.textContent=!state.remote?'방송 연결 대기 중':state.owner==='off'?'자동 기능 꺼짐':state.owner==='bot'?'중복 답장을 막고 있어요.':state.connected&&state.owner==='live'?'LIVE 봇 연결됨':'채팅 연결 확인 중';
  const list=d.querySelector('.remote-log');
  if(!state.remote){list.textContent='연결하면 이곳에서 최근 채팅과 봇 답장을 볼 수 있어요.';return;}
  const chat=await api('/api/chat');
  if(chat.liveId!==state.remote.liveId)return;
  list.replaceChildren(...chat.messages.filter(m=>m.text).slice(-8).map(m=>node('p',m.automatic?'accent':'',m.nickname+'　'+m.text)));
 }
 return {library,editor,paintPins,remote,remoteStatus,search:[['미니게임 · 게임 고르기 · 초성퀴즈 · 업다운',play],...pages.map(([p,label])=>[label+' · 설정 열기',()=>editor(p),p])]};
}

// 재생은 이 창의 PC 출력으로만 보낸다. 송출 믹서에는 직접 넣지 않는다.
import {playClip} from './pc-clip.js';
export function playLiveSounds(api,current,alertUser,mix=()=>null){
 const apply=a=>{
  const level=mix();
  a.volume=a.originalVolume*(level?.volume??100)/100;
  a.muted=!!level?.muted;
 };
 const playing=new Set();
 let pending=false,last;
 setInterval(async()=>{
  for(const audio of playing)apply(audio);
  if(pending)return;
  const state=current();
  const stop=()=>{for(const a of playing)a.pause();playing.clear();};
  if(state.owner!=='live'||!state.connected){stop();return;}
  pending=true;
  try{
   const {events,generation,spin}=await api('/api/live-sounds');
   if(last!==generation){stop();last=generation;}
   if(current().owner!=='live'||current().accountId!==state.accountId)return;
   if(spin)window.dispatchEvent(new CustomEvent('jun-russian',{detail:spin}));
   for(const e of events){
    if(e.audioClip){
     void playClip(e,playing).catch(err=>{if(err.name!=='AbortError')alertUser('효과음을 재생하지 못했어요. PC 소리 설정을 확인해 주세요.');});
     continue;
    }
    const a=new Audio(e.source);a.originalVolume=e.volume;apply(a);playing.add(a);
    a.onended=()=>playing.delete(a);
    a.play().catch(()=>{playing.delete(a);alertUser('효과음을 재생하지 못했어요. PC 소리 설정을 확인해 주세요.');});
   }
  }catch{stop();}finally{pending=false;}
 },220);
}
