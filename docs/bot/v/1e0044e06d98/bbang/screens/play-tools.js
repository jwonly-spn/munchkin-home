import {rewardChoices} from '../../season-kind.js';
import {shop} from './play-shop.js';
import {editBoard} from './play-board.js';
import {dialog,esc,notify,ask} from '../ui/common.js';
import {get} from './play-fields.js';

export function wheelFields(c,btn,schema){
 const wheels=c.rouletteDefinitions;
 const field=(path,label,options)=>{
  const value=get(c,path),attr='data-field="'+path+'"';
  const input=options?'<select '+attr+'>'+Object.entries(options).map(([k,n])=>'<option value="'+esc(k)+'" '+(value===k?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':
   typeof value==='boolean'?'<input '+attr+' type="checkbox" '+(value?'checked':'')+'>':
   Array.isArray(value)?'<textarea '+attr+' data-lines="text">'+esc(value.join('\n'))+'</textarea>':
   '<input '+attr+' type="'+(typeof value==='number'?'number':'text')+'" value="'+esc(value)+'">';
  return '<label class="pField">'+esc(label)+input+'</label>';
 };
 const targets=Object.fromEntries([['','기본'],...wheels.map(w=>[w.id,w.name])]);
 const items=(base,list)=>list.map((r,i)=>{
  const f=(k,t,opts)=>field(base+'.'+i+'.'+k,t,opts);
  return '<details><summary>'+esc(r.name)+' · '+esc(r.probability)+'%</summary><div class="pFields">'+
   f('name','이름')+f('probability','확률 (%)')+f('enabled','사용')+f('resultMessage','안내 문구')+
   f('reward.type','보상',{none:'없음',lotto:'복권',ticket:'룰렛권',shield:'실드',jackpot:'잭팟',refund:'돌려주기'})+
   f('reward.amount','수량')+f('reward.targetRouletteId','지급할 룰렛',targets)+f('keep','보관')+f('keepAmount','보관 수량')+
   f('memoryOnUse','사용할 때 기록')+f('favoriteAllowed','즐겨찾기 허용')+btn('dropRow:'+base+'-'+i,'항목 빼기')+'</div></details>';
 }).join('')+btn('addRow:'+base,'보상 추가','Plus');
 const cfg={bonusRewardType:{lotto:'복권',ticket:'룰렛권',keep:'보관 보상'},bonusRewardRouletteId:targets,donationTargetRouletteId:targets,surpriseScope:{global:'방송 전체',personal:'청취자마다'}};
 return '<div class="pStack">'+wheels.map((w,i)=>{
  const base='rouletteDefinitions.'+i;
  const f=(k,t,o)=>field(base+'.'+k,t,o);
  return '<details '+(i?'':'open')+'><summary>'+esc(w.name)+'</summary><div class="pFields">'+f('name','이름')+f('aliases','명령어 (한 줄에 하나씩)')+f('ticketName','룰렛권 이름')+
   f('active','사용')+f('requireTicket','룰렛권 필요')+f('allowSingle','한 번 돌리기')+f('allowTen','열 번 돌리기')+f('maxDrawCount','최대 횟수')+
   f('presentation','결과 알림',{instant:'바로',short:'짧게 기다리기',long:'길게 기다리기'})+'</div>'+items(base+'.items',w.items)+'</details>';
 }).join('')+btn('addRow:rouletteDefinitions','룰렛 추가','Plus')+'<details><summary>깜짝 찬스</summary>'+items('surpriseDefinitions',c.surpriseDefinitions)+'</details><div class="pFields">'+
 schema.filter(x=>!['rouletteDefinitions','surpriseDefinitions','bankInteropPort','bridgePort','donationInputMode','djTags'].includes(x.key)).map(x=>field(x.key,x.label,cfg[x.key])).join('')+'</div></div>';
}

export function extraView(g,s,btn){
 const b=(id,t)=>btn('tool:'+id,t);
 switch(g.id){
  case 'stock':return (s.rest?'<p>지금은 휴장 중이에요. 기존 계좌는 그대로 보관해요.</p>':'')+b('market','종목과 시세 · 순위 보기');
  case 'kiugi':return '<h3>보스 · 영토 지도</h3><p>참여 '+(s.stats?.people||0)+'명 · '+esc(s.boss?.open?.boss?.name||'보스 대기 중')+' · '+(s.map?.joined?'영토 '+(s.map.pct||0)+'%':'영토 미참가')+'</p>'+
    b('people','청취자 몬스터')+b('boss','중계 미리보기')+(s.map?.on&&!s.map.joined?b('join','지도 참가')+b('later','나중에'):'');
  case 'pick':return (s.board?.state!=='live'?b('pick','판 만들기 · 수정'):'')+(s.board?.state==='ready'?b('shuffle','섞기'):'')+(s.board?b('announce','판 안내')+b('album','앨범에 보내기'):'');
  case 'firstboard':return b('firstboard','판 만들기 · 관리');
  case 'battle':case 'fan':return b('team','대표팀 설정')+(s.joined?b('rooms','상대 찾기')+b('leave','신청 취소'):'');
  case 'letters':return b('letters','편지 읽기 · 접수 설정');
  case 'shield':return '<b>현재 실드 '+esc(s.count)+'개</b>'+b('shield','수량 바꾸기');
  case 'fortune':return b('fortune','운세 확인');
  // 룰렛·퀴즈 꾸미기(봇 decor-ui.js 의 소리 네 칸 — 방송에 나가는 소리라 봇 설정 decorSettings 에 저장)
  case 'roulette':case 'chosung':case 'updown':case 'ox':return b('decor','꾸미기 · 소리');
  default:return '';
 }
}

const input=(key,label,value='',type='text')=>'<label class="pField">'+esc(label)+'<input name="'+key+'" type="'+type+'" value="'+esc(value)+'"></label>';
const button=(act,text)=>'<button type="button" class="soft" data-key="'+esc(act)+'">'+esc(text)+'</button>';
const check=(key,text,on)=>'<label class="pField">'+esc(text)+'<input name="'+key+'" type="checkbox" '+(on?'checked':'')+'></label>';
function panel(title,body,action){
 const box=dialog(title,'<div class="pStack">'+body+'</div><p role="alert"></p>','pDialog pEditor');
 box.onclick=async e=>{
  const el=e.target.closest('[data-key]');if(!el||box.busy)return;
  box.busy=true;el.disabled=true;
  const val=k=>box.querySelector('[name="'+k+'"]')?.value;
  const yes=k=>box.querySelector('[name="'+k+'"]')?.checked;
  try{await action(el.dataset.key,val,yes,box);}
  catch(err){box.querySelector('[role=alert]').textContent=err.message;}
  finally{el.disabled=false;box.busy=false;}
 };
 return box;
}
export async function extraAction(op,env){
 const {call,ctx,config:c,state:s,item,refresh}=env;
 const request=async(path,body)=>{
  if(!ctx.active())throw Error('화면이 바뀌었어요.');
  const result=await call(path,body);
  if(!ctx.active())throw Error('화면이 바뀌었어요.');
  return result;
 };
 const f=(path,data)=>request('f/'+item.page+'/'+path,data);
 const done=async box=>{box.close();await refresh();notify('저장했어요.');};
 if(op==='commands'){
  const r=await request('settings'),group='playroomSettings',cfg=r.settings[group]||{};
  panel('외부 음악 · 예약 명령',check('music','!외부음악 · 재생, 다음, 이전, 정지',cfg.on?.music)+
   check('clock','!예약 · !반복 · 예약 목록과 취소',cfg.on?.clock)+button('save','저장하기'),async(k,v,y,box)=>{
    await request('settings',{group,revision:r.revision,groupRevisions:r.groupRevisions,value:{...cfg,on:{...cfg.on,music:y('music'),clock:y('clock')}}});
    box.close();notify('저장했어요.');
   });return;
 }
 if(op==='tools'){
  panel('유용한 도구','<p>SoundDeck은 PLUS와 PRO에 포함돼요.</p>'+button('info','이용 안내')+button('get','SoundDeck 받기'),async k=>{
   const r=await window.studioWindow?.account?.('open',{url:'https://xn--s22bu18a0ub.com/tools/'+(k==='get'?'SoundDeck.zip':'')});
   if(!r||r.error)throw Error(r?.error||'브라우저를 열지 못했어요.');
  });return;
 }
 if(op==='sets'){
  const data=await request('contents');
  panel('방송 설정 묶음',input('new','새 묶음 이름')+button('create','묶음 만들기')+data.profiles.map((p,i)=>
    '<section class="pStack">'+input('name'+i,p.active?'사용 중':'이름',p.name)+button('rename-'+i,'이름 저장')+
    (p.active?'':button('switch-'+i,'이 묶음 사용'))+check('activity'+i,'애청지수 사용',p.actEnabled!==false)+button('activity-'+i,'애청지수 저장')+
    (data.scenes?.length?'<select name="scene'+i+'"><option value="">장면 지정 안 함</option>'+data.scenes.map(x=>'<option value="'+esc(x.id)+'" '+(p.scene===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>'+button('scene-'+i,'장면 저장'):'')+
    (!p.active?button('delete-'+i,'묶음 지우기'):'')+'</section>').join(''),async(k,v,y,box)=>{
   const [action,i]=k.split('-'),p=data.profiles[i];
   if(action==='delete'&&!await ask('이 묶음을 지울까요?',p.name,'지우기'))return;
   await request('contents',{action,id:p?.id,name:v(p?'name'+i:'new'),enabled:y('activity'+i),scene:v('scene'+i)});
   box.close();await extraAction(op,env);
  });return;
 }
 if(op==='decor')return decor(request);
 if(op==='shop')return shop({request,input,button,check,panel});
 if(op==='shield'){
  const token=crypto.randomUUID();
  panel('실드 수량',input('amount','바꿀 수량',s.count,'number')+input('note','메모')+button('set','저장하기'),async(kind,v,y,box)=>{
   await request('shield/change',{kind,requestId:token,value:Number(v('amount')),note:v('note'),expectedRevision:s.revision,profileId:s.profileId});await done(box);
  });return;
 }
 if(op==='fortune'){
  panel('운세 확인',input('birth','생년월일','','password')+input('date','확인할 날짜','','date')+button('read','확인')+'<p data-reading></p>',async(k,v,y,box)=>{
   const r=await request('fortune',{birth:v('birth'),date:v('date'),calendar:c.djBirthCalendar});
   box.querySelector('[data-reading]').textContent=Object.values(r).filter(x=>typeof x==='string').join('\n');
  });return;
 }
 if(op==='letters')return ctx.navigate('album');
 if(op==='market'){
  const stocks=s.stocks||[],selected=new Set(c.stocks);
  const pick='<label class="pField">종목<select name="stock">'+stocks.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select></label>';
  panel('냥스피 시세와 거래 종목','<p>거래에 쓸 종목을 골라 주세요. 기존 주식 계좌는 그대로 둬요.</p>'+
   stocks.map((x,i)=>check('symbol'+i,x.name+' · '+x.price+'냥 · '+x.pct+'%'+(x.halt?' · 거래 중지':''),selected.has(x.id))).join('')+
   button('select','종목 선택 적용')+'<h3>수익 순위</h3>'+(s.ranking||[]).map((x,i)=>'<p>'+(i+1)+'위 '+esc(x.nickname)+' · '+esc(x.profit)+'냥</p>').join('')+
   '<p>대출 '+(s.loans?.people||0)+'명 · 총 '+(s.loans?.total||0)+'냥</p>'+
   (s.rest?'':button('board','채팅에 시세 보내기')+button('news','뉴스 보내기')+
    (s.djTrend||s.djDelist?pick:'')+
    (s.djTrend?'<label class="pField">흐름<select name="dir"><option value="0">원래대로</option><option value="1">상승</option><option value="-1">하락</option></select></label>'+
     '<label class="pField">시간<select name="minutes"><option value="15">15분</option><option value="30">30분</option><option value="60">1시간</option></select></label>'+button('trend','흐름 바꾸기'):'')+
    (s.djDelist?button('delist','상장 폐지'):'')+button('reset','장 초기화')),async(k,v,y,box)=>{
     if(k==='select'){
      const ids=stocks.filter((x,i)=>y('symbol'+i)).map(x=>x.id);
      const field=ctx.root.querySelector('[data-field="stocks"]');
      field.value=ids.join('\n');field.dispatchEvent(new Event('input',{bubbles:true}));box.close();
      ctx.root.querySelector('[data-act="save"]').click();return;
     }
     if(['reset','delist'].includes(k)&&!await ask(k==='reset'?'장을 초기화할까요?':'상장 폐지할까요?','기존 기록이 바뀌며 되돌릴 수 없어요.','확인','취소',true))return;
     await f(k,{id:v('stock'),dir:Number(v('dir')),minutes:Number(v('minutes'))});box.close();await refresh();
   });return;
 }
 if(op==='people'){
  async function show(q='',page=1){
   const r=await request('f/kiugi/people?q='+encodeURIComponent(q)+'&page='+page);
   panel('청취자 몬스터',input('query','이름으로 찾기',q)+button('search','찾기')+
    r.rows.map((x,i)=>'<details><summary>'+esc(x.nickname)+' · '+esc(x.lead?.name||'대표 없음')+' · '+esc(x.count)+'마리</summary>'+
     '<p>'+esc(x.nyang)+'냥 · 산책 '+esc(x.walks)+'회 · 오늘 무료 '+esc(x.freeToday)+'회</p>'+
     x.monsters.map(m=>'<p>'+esc([m.lead?'대표':'',m.emoji,m.name,'Lv.'+m.lv,'힘 '+m.power].filter(Boolean).join(' '))+'</p>').join('')+
     (x.siteId?'<p>사이트 아이디 '+esc(x.siteId)+'</p>'+button('id-'+i,'아이디 지우기'):'')+
     button('forget-'+i,'키우기 기록 지우기')+'</details>').join('')+
    (page>1?button('prev','이전'):'')+(page<r.pages?button('next','다음'):''),async(k,v,y,box)=>{
     if(k.includes('-')){
      const [act,i]=k.split('-'),x=r.rows[i];
      if(act==='id'){
       if(!await ask('사이트 아이디를 지울까요?',x.nickname,'지우기','취소',true))return;
       await f('forget-id',{tag:x.tag});
      }else{
       panel('키우기 기록 지우기','<p>'+esc(x.nickname)+'님의 키우기 기록을 모두 지워요. 되돌릴 수 없어요.</p>'+input('confirm','지우기라고 적어 주세요')+button('delete','기록 지우기'),async(_,read,yes,confirm)=>{
        await f('forget',{tag:x.tag,confirm:read('confirm')});confirm.close();box.close();await show(q,page);
       });return;
      }
     }
     box.close();await show(v('query'),k==='search'?1:page+(k==='prev'?-1:k==='next'?1:0));
    });
  }
  await show();return;
 }
 if(op==='boss'){
  const r=await f('boss/preview',{level:c.boss.relay});
  panel('보스 중계 미리보기','<p>'+esc([r.intro,r.lines,r.result,r.share].flat().join('\n')).replaceAll('\n','<br>')+'</p>');return;
 }
 if(op==='team'){
  const r=await f('auto');
  panel('대표팀 설정',r.monsters.map((x,i)=>check('m'+i,x.nickname+' · '+x.name+' Lv.'+x.lv,r.team.some(t=>t.key===x.key&&t.picked))).join('')+button('save','저장하기'),async(k,v,y,box)=>{
   await f('auto-team',{picks:r.monsters.filter((x,i)=>y('m'+i)).map(x=>x.key)});await done(box);
  });return;
 }
 if(op==='rooms'){
  const r=await f('rooms',{});
  panel('대결 신청',r.rooms.list.map((x,i)=>button(i,x.name||x.rid)).join('')||'지금 신청할 방이 없어요.',async(k,v,y,box)=>{
   await f('challenge',{mode:item.id==='fan'?'fan':'dj',to:r.rooms.list[k].rid});await done(box);
  });return;
 }
 if(op==='pick'){
  const b=s.board?.state==='ready'?s.board:{};
  const rows=b.prizes?.length?b.prizes:[{name:'행운',count:1,reward:{kind:'none'}}];
  const opt=(key,items,value)=>'<select name="'+key+'">'+Object.entries(items).map(([k,t])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
  const rewards={none:'없음',lotto:'복권',points:'포인트',roulette:'룰렛권',nyang:'냥',custom:'직접 전달'};
  const {roulettes=[]}=await request('rewards/options');
  const wheels=Object.fromEntries([['basic','기본 룰렛'],...roulettes.map(x=>[x.id,x.name])]);
  function prize(p,i){
   const r=p.reward||{};
   if(r.rouletteId&&!wheels[r.rouletteId])wheels[r.rouletteId]=r.rouletteId;
   return '<section data-prize="'+i+'" class="pRow">'+input('n'+i,'선물 이름',p.name)+input('c'+i,'칸 수',p.count,'number')+
    '<label class="pField">보상'+opt('kind'+i,rewardChoices(rewards,r.kind==='nyang'),r.kind)+'</label>'+input('a'+i,'보상 수량',r.amount||1,'number')+
    '<label class="pField">룰렛'+opt('r'+i,wheels,r.rouletteId)+'</label>'+input('t'+i,'직접 전달할 내용',r.text)+button('drop-'+i,'선물 빼기')+'</section>';
  }
  panel('뽑기판',input('title','판 이름',b.title||'뽑기판')+input('cells','칸 수',b.cells||30,'number')+input('blank','빈 칸',b.blank||'꽝')+
   '<div data-prizes>'+rows.map(prize).join('')+'</div>'+button('add','선물 추가')+button('save','판 저장'),async(k,v,y,box)=>{
    if(k==='add'){
     const p={name:'',count:1};box.querySelector('[data-prizes]').insertAdjacentHTML('beforeend',prize(p,rows.push(p)-1));return;
    }
    if(k.startsWith('drop-')){box.querySelector('[data-prize="'+k.slice(5)+'"]').remove();return;}
    const prizes=[...box.querySelectorAll('[data-prize]')].map(el=>{
     const i=el.dataset.prize;
     return {...rows[i],name:v('n'+i),count:Number(v('c'+i)),reward:{kind:v('kind'+i),amount:Number(v('a'+i)),text:v('t'+i),rouletteId:v('r'+i)}};
    });
    await f('save',{title:v('title'),cells:Number(v('cells')),blank:v('blank'),prizes});await done(box);
  });return;
 }
 if(op==='firstboard'){
  const boards=s.boards||[];
  panel('최초 박제판',input('title','새 판 이름')+input('art','배경 그림','','file')+input('amounts','칸별 스푼 수 (쉼표로 구분)','10, 50, 100')+button('new','판 만들기')+
   boards.map((b,i)=>'<h3>'+esc(b.title)+'</h3>'+button('edit-'+i,'칸 배치 · 글씨 · 그림 저장')+(s.active===b.id?'<b>사용 중</b>'+ (s.studio?button('show-'+i,'방송 배경으로 표시')+button('restore-'+i,'배경 되돌리기'):''):button('active-'+i,'이 판 사용'))+button('album-'+i,'앨범에 보내기')+input('end'+i,'마감일',b.ends,'date')+button('ends-'+i,'날짜 저장')+button('chat-'+i,'채팅에 안내')+b.slots.map((slot,j)=>input('slot'+i+'_'+j,slot.amount+(slot.unit==='heart'?'하찌':'스푼'),s.fills?.[b.id]?.[slot.id]?.name)+button('fill-'+i+'-'+j,'이름 저장')+(s.active===b.id&&s.recent?.length?'<select aria-label="최근 후원" name="recent'+j+'">'+s.recent.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.nickname)+' · '+esc(x.amount)+'</option>').join('')+'</select>'+button('pick-'+i+'-'+j,'최근 후원으로 채우기'):'')).join('')).join(''),async(k,v,y,box)=>{
    const [kind,i,j]=k.split('-'),b=boards[i];
    if(kind==='new'){
     const file=box.querySelector('[name=art]').files[0];if(!file)throw Error('배경 그림을 골라 주세요.');
     const art=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
     const pic=new Image();pic.src=art;await pic.decode();
     const rows=v('amounts').split(','),slots=rows.map((a,n)=>({amount:Number(a),x:.1,y:.1+.8*n/rows.length,w:.8,h:.7/rows.length}));
     await f('save',{board:{title:v('title'),w:pic.width,h:pic.height,slots},art});
    }else if(kind==='edit')return editBoard({b,f,fills:s.fills?.[b.id]||{},input,button,check,panel,done:async d=>{d.close();await done(box);}});
    else if(kind==='pick')await f('pick',{recent:v('recent'+j),slot:b.slots[j].id});
    else if(kind==='show'||kind==='restore')await f('bg',{action:kind});
    else if(kind==='album'){if(!await ask('추억앨범에 올릴까요?',b.title,'올리기'))return;await f('album',{board:b.id});}
    else if(kind==='active')await f('activate',{id:b.id});
    else if(kind==='ends')await f('ends',{board:b.id,ends:v('end'+i)});
    else if(kind==='chat')await f('chat',{board:b.id});
    else await f('fill',{board:b.id,slot:b.slots[j].id,name:v('slot'+i+'_'+j)});
    await done(box);
   });return;
 }
 if(item.id==='kiugi'&&['join','later'].includes(op))await f('map',{answer:op});
 else await f(op,{});
 await refresh();
}

// 룰렛·퀴즈 꾸미기 소리(봇 decor-ui.js · 엔진 features/decor.mjs). 고르는 것: 없음 · 미리 넣은 소리 · 내 소리 파일, 그리고 음량.
//  미리 넣은 소리는 엔진 DECOR_PRESETS 와 같은 목록이다(시험이 견준다). [듣기]는 누를 때 이 화면에서만 나요.
export const DECOR_PRESETS=Object.freeze({
 whoosh:['휙','whoosh-short.wav',40,'spin'],glide:['스르륵','transition-glide.wav',40,'spin'],
 coin:['동전','coin-collect.wav',50,'win'],fanfare:['빰빠밤','achievement.wav',55,'win'],
 chime:['딩동','success-warm-chime.wav',50,'correct'],levelup:['뾰로롱','xp-up.wav',45,'correct'],
 tick:['째깍','tap-ui-tick.wav',35,'tick']});
export const DECOR_SLOTS=Object.freeze([
 ['roulette','spin','룰렛 도는 소리','룰렛이 결과를 기다리는 동안 한 번 나요.'],
 ['roulette','win','룰렛 당첨 소리','결과가 채팅으로 나갈 때 한 번 나요.'],
 ['quiz','correct','퀴즈 정답 소리','초성 퀴즈·업다운이 맞았을 때, OX 정답을 알릴 때 나요.'],
 ['quiz','tick','퀴즈 째깍 소리','문제 시간이 5초 남았을 때부터 1초마다 나요.']]);
const DECOR_FILE_MAX=25*1024*1024;
const decorVolume=v=>!v?50:Number.isFinite(v.volume)?v.volume:DECOR_PRESETS[v.preset]?.[2]??100;
async function decor(request){
 const r=await request('settings'),group='decorSettings';
 const cur={roulette:{},quiz:{},...(r.defaults?.[group]||{}),...(r.settings?.[group]||{})};
 const files={};let player=null;
 const slot=([g,k,title,hint],i)=>{
  const v=cur[g]?.[k]||null,choice=!v?'':v.preset?'preset:'+v.preset:v.audioData?'file':'';
  const opts=[['','없음'],...Object.entries(DECOR_PRESETS).filter(([,p])=>p[3]===k).map(([id,p])=>['preset:'+id,p[0]]),
   ['file',v?.audioData?'내 소리 파일 · '+(v.fileName||'넣은 파일'):'내 소리 파일']];
  return '<section class="pStack" data-decor="'+g+'.'+k+'"><h3>'+esc(title)+'</h3><small>'+esc(hint)+'</small>'+
   '<label class="pField">소리<select name="sel'+i+'">'+opts.map(([val,n])=>'<option value="'+esc(val)+'" '+(val===choice?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'+
   '<label class="pField" '+(choice==='file'?'':'style="display:none"')+'>소리 파일<input name="file'+i+'" type="file" accept="audio/*"></label>'+
   input('vol'+i,'음량 (%)',decorVolume(v),'number')+button('play-'+i,'듣기')+'</section>';
 };
 const box=panel('룰렛·퀴즈 꾸미기','<small>방송에 함께 나가는 소리예요.<br>처음에는 모두 없음이에요.</small>'+DECOR_SLOTS.map(slot).join('')+button('save','저장하기'),async(key,val)=>{
  const pick=i=>{
   const [g,k,title]=DECOR_SLOTS[i],choice=val('sel'+i),volume=Math.trunc(Number(val('vol'+i)));
   if(!choice)return null;
   if(!(volume>=0&&volume<=100))throw Error(title+' 음량은 0~100 사이로 적어 주세요.');
   if(choice.startsWith('preset:'))return {preset:choice.slice(7),volume};
   const old=cur[g]?.[k],file=files[i]||(old?.audioData?{audioData:old.audioData,...(old.fileName?{fileName:old.fileName}:{})}:null);
   if(!file)throw Error(title+': 소리 파일을 넣어 주세요.');
   return {...file,volume};
  };
  if(key.startsWith('play-')){
   const v=pick(Number(key.slice(5)));if(!v)return;
   player?.pause();player=new Audio(v.preset?'/bot/feel/sounds/'+DECOR_PRESETS[v.preset][1]:v.audioData);player.volume=v.volume/100;
   await player.play().catch(()=>{});return;
  }
  const value={roulette:{},quiz:{}};
  DECOR_SLOTS.forEach(([g,k],i)=>{value[g][k]=pick(i);});
  await request('settings',{group,revision:r.revision,groupRevisions:r.groupRevisions,value});
  player?.pause();box.close();notify('저장했어요.');
 });
 box.addEventListener('change',async e=>{
  const name=e.target.name||'',alert=box.querySelector('[role=alert]');
  if(name.startsWith('sel')){
   const v=e.target.value,i=name.slice(3);
   box.querySelector('[name="file'+i+'"]').closest('label').style.display=v==='file'?'':'none';
   if(v.startsWith('preset:'))box.querySelector('[name="vol'+i+'"]').value=DECOR_PRESETS[v.slice(7)][2];
  }else if(name.startsWith('file')){
   const f=e.target.files?.[0],i=Number(name.slice(4));if(!f)return;
   if(f.size>DECOR_FILE_MAX||!/^audio\//.test(f.type)){alert.textContent='25MB까지의 소리 파일만 넣을 수 있어요.';e.target.value='';return;}
   const audioData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('파일을 읽지 못했어요.'));reader.readAsDataURL(f);})
    .catch(err=>{alert.textContent=err.message;return null;});
   if(audioData){files[i]={audioData,fileName:f.name};alert.textContent='';}
  }
 });
 box.addEventListener('close',()=>player?.pause());
 return box;
}
