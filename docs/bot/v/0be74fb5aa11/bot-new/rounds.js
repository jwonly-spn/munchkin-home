import {nyangOpen} from '../season-kind.js';
import {btn,esc,fmt,icon,sw,lockBtn} from './ui.js';
import {progress} from './progress.js';
import {lastLine} from '../games-ui.js';
import {badge,locked} from '../plan-ui.js';

export const line=(a,b)=>'<div class="between metric"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';
export const note=s=>s?'<p class="mut">'+esc(s)+'</p>':'';
const field=(id,label,attrs='')=>'<label class="field row">'+label+'<input class="grow" id="'+id+'" '+attrs+'></label>';
const action=(k,n,i='Play')=>btn(k,n,i,'soft');
const list=rows=>rows.map(note).join('');
const routes={roulette:'modules/roulette',lotto:'activity',shield:'shield',activity:'activity',sticker:'f/sticker/book'};
export function route(g){
 if(routes[g.id])return routes[g.id];
 if(['games','balance','ox','lucky','teams','gauge','auction','pick','battle','stock','life','soundshop'].includes(g.page))return 'f/'+g.page+'/state';
}
export function settingsOf(g,settings,index){
 const group=index.pages[g.page]?.group||({playroom:'playroomSettings',activity:'actSettings',misc:'miscSettings'})[g.page];
 const value={...settings.defaults[group],...settings.settings[group]};
 const cfg=g.page==='games'?{...settings.defaults.gameSettings[g.id],...value[g.id]}:value;
 return {group,value,cfg};
}
export function enabled(g,settings,index){
 const {value,cfg}=settingsOf(g,settings,index);
 if(g.page==='playroom')return !!value.on[g.id];
 if(['auto','rps'].includes(g.id))return !!cfg.enabled;
 return index.pages[g.page]?.enabled;
}
export async function toggleGame(g,on,{api,settings,index}){
 const {group,value}=settingsOf(g,settings,index);
 if(g.page==='playroom')value.on={...value.on,[g.id]:on};
 else if(['auto','rps'].includes(g.id))value[g.id]={...settings.defaults[group][g.id],...value[g.id],enabled:on};
 else value.enabled=on;
 await api('settings',{group,value,groupRevisions:{[group]:settings.groupRevisions[group]}});
}
export function rewardText(r){
 if(r?.kind==='nyang'&&!nyangOpen())r={...r,kind:'points'};
 const name=({lotto:'복권',roulette:'룰렛권',points:'포인트',nyang:'냥',custom:'직접 지급'})[r?.kind];
 return name?'보상 · '+name+' '+(r.amount??r.text??'')+(r.kind==='lotto'?'장':''):'';
}
export function commands(g,ctx){
 const c=settingsOf(g,ctx.settings,ctx.index).cfg;
 const cmd=({lotto:c.cmdLotto||'!복권',dice:c.diceCmd,draw:c.pickCmd})[g.id]||c.cmd;
 const rows=g.page==='playroom'?ctx.room.commands.filter(([k])=>k===g.id).map(([,n,d])=>[n,d]):
  ctx.index.commands.filter(x=>x.page===g.page&&
    (!['games','misc'].includes(g.page)&&g.id!=='lotto'||x.name===cmd)).map(x=>[x.name,x.label]);
 if(!rows.length&&cmd)rows.push([cmd,g.description]);
 return rows.map(([n,d])=>line(n,d)).join('')||note('명령어 모음에서 사용할 수 있는 명령을 확인해 주세요.');
}
export function wheel(doc,which,result,plan){
 const rows=JSON.parse(doc.config.rouletteDefinitions||'[]'),row=rows[which]||rows[0];
 if(!row)return note('룰렛을 먼저 만들어 주세요.')+action('edit:items','룰렛 추가','Plus');
 const items=row.items.filter(i=>i.enabled!==false&&Number(i.probability)>0),total=items.reduce((s,i)=>s+Number(i.probability),0);
 // 보이는 %는 합계로 나눈 실제 비율(2026-12-18 — 확률 합이 100이 아니어도 비율대로 돌린다)
 const share=x=>total>0?Number((Number(x.probability)*100/total).toFixed(2)):0;
 const colors=['#6041dc','#e1ddff','#332b64','#bcb2f7','#8b76ec','#877bea','#c9bef5'];
 let a=0,labels='';
 const slices=items.map((x,i)=>{
  const w=Number(x.probability)*360/total,start=a;a+=w;
  if(w>=25)labels+='<b style="--angle:'+(a-w/2)+'deg;color:'+([0,2].includes(i%7)?'white':'#211e45')+'">'+share(x)+'%</b>';
  return colors[i%7]+' '+start+'deg '+a+'deg';
 });
 return '<div class="between wrap"><div class="row wrap">'+rows.map((x,i)=>btn('wheel:'+i,esc(x.name),'',row===x?'primary':'soft')).join('')+action('edit:add','룰렛 추가','Plus')+'</div><div class="row">청취자가 채팅으로 자기 통장에서 쓰기 '+badge()+
  (locked(plan,'bankDirect')?lockBtn('bankLock','통장에서 쓰기'):sw('bankSpin','통장에서 쓰기',doc.config.bankSpinEnabled))+'</div></div>'+
  '<div class="wheelRow"><div class="wheel" style="background:conic-gradient('+(slices.join(',')||'#999,#999')+')">'+labels+'</div><div class="grow prizes">'+items.map((x,i)=>'<div class="between metric"><span><i style="background:'+colors[i%7]+'"></i>'+esc(x.name)+'</span><b>'+share(x)+'%</b></div>').join('')+'</div></div>'+
  line('돌려 본 결과',result||'아직 돌리지 않았어요.')+'<div class="row center">'+action('spin','돌려 보기','RotateCcw')+action('edit:items','항목 고치기','PencilLine')+'</div>';
}
function ended(g,d){
 const last=g.id==='auction'?d.history?.[0]:d.last||d.history?.[0];
 if(!last)return '';
 if(g.page==='games')return last.kind===g.id?line('지난 판',lastLine(last)):'';
 if(g.id==='ox')return line('지난 판',fmt(last.players)+'명 참가 · '+fmt(last.survivors)+'명 생존');
 if(g.id==='balance')return line('지난 판',last.q||'투표 결과')+line(last.a,fmt(last.votes?.[0])+'표')+line(last.b,fmt(last.votes?.[1])+'표');
 if(g.id==='teams')return '<h2>지난 판</h2>'+last.teams.map(t=>line(t.name,fmt(t.score)+'점')).join('');
 if(g.id==='lucky')return line('지난 판',fmt(last.pool)+'명 중 '+fmt(last.winners?.length??last.winners)+'명 당첨');
 if(g.id==='auction')return line('지난 경매',last.item)+line('결과',last.status==='cancelled'?'취소':last.winner?.nickname||'낙찰 없음');
 if(g.id==='pick')return line('지난 판',fmt(last.opened)+'칸 열림 · '+fmt(last.won)+'개 당첨');
 const result=last.winner?.nickname||last.winner||last.item||last.result||last.title;
 const winners=last.winners?.map?.(w=>w.nickname||w.name||w).join(', ');
 return line('지난 판',winners|| (typeof result==='string'?result:'종료'))+
  (last.total!=null?line('참여',last.total):'')+(last.a!=null&&typeof last.a==='string'?line(last.a,last.b):'');
}
export function roundBody(g,ctx){
 const {state:d,board,room,settings,index}=ctx,id=g.id,c=settingsOf(g,settings,index).cfg;
 const card=board.cards[g.page],active=d.active;
 const stage=progress(id,ctx);
 if(stage)return stage;
 const recent=ended(g,d),stats=card?.lines||[];
 if(id==='roulette')return wheel(d,ctx.which,ctx.result,ctx.status().plan);
 if(id==='rps')return '<div class="row hands">'+['Scissors','HandFist','Hand'].map((i,n)=>'<div>'+icon(i)+'<b>'+['가위','바위','보'][n]+'</b></div>').join('')+'</div>'+line('이번 방송',fmt(d.rps?.played)+'판')+line('청취자 승',fmt(d.rps?.win))+line('봇 승',fmt(d.rps?.lose))+line('무승부',fmt(d.rps?.draw))+note(c.cmd+' 가위 / 바위 / 보');
 if(id==='auto')return line('쉬는 시간',c.gapSec+'초')+line('이어 갈 게임',(c.games||[]).map(n=>n==='chosung'?'초성퀴즈':'업다운').join(', '))+list(stats);
 if(g.page==='games'){
  return line('문제 수',c.rounds+'문제')+line('제한 시간',c.timeLimitSec+'초')+
    (id==='chosung'?line('힌트',c.hintAfterSec+'초 뒤'):line('숫자 범위','1 ~ '+c.max))+recent+note(active?'다른 게임이 진행 중이에요.':'');
 }
 if(id==='ox')return line('낼 수 있는 문제',fmt(d.questions)+'개')+line('응답 시간',c.answerSec+'초')+recent;
 if(id==='balance')return line('낼 수 있는 질문',fmt(d.questions)+'개')+line('투표 시간',c.voteSec+'초')+recent;
 if(id==='auction')return (field('item','경매 물건')+line('시작가',fmt(c.startPrice)+'포인트')+line('시간',c.durationMin+'분'))+list(stats)+recent;
 if(id==='gauge'){
  const b=d.current;
  return note(b?.title||c.title||'목표 하트')+'<h1>'+fmt(b?.progress)+' / '+fmt(b?.goal??c.goal)+'</h1>'+
   '<progress max="100" value="'+Number(b?.percent||0)+'"></progress>'+line('최소 참여 하트',fmt(c.minHearts)+'개')+
   line('유료 하트 포함',c.includePaidHearts?'켜짐':'꺼짐')+(b?line('참여',fmt(b.senders)+'명')+note(b.status==='cancelled'?'지난 게이지를 취소했어요.':b.status==='done'?'목표를 채웠어요.':''):note(d.reason));
 }
 if(id==='teams')return list(stats)+line('채팅 한 번',fmt(c.chatWeight)+'점')+line('하트 한 개',fmt(c.heartWeight)+'점')+recent;
 if(id==='lucky')return list(stats)+line('추첨 방식',c.mode==='first'?'먼저 뽑힌 순서':'마지막 생존')+line('자동 공개 간격',fmt(c.autoSec)+'초')+recent;
 if(id==='pick'){
  const b=d.board;
  return b?line(b.title,fmt(b.left)+'칸 남음')+'<div class="pickGrid">'+Array.from({length:b.cells},(_,i)=>'<div class="'+(b.opened?.[i+1]?'opened':'')+'">'+(i+1)+'</div>').join('')+'</div>'+recent+action('edit','판 관리','Grid3X3'):
   note('아직 뽑기판이 없어요.')+action('edit','판 만들기','Plus');
 }
 if(id==='battle')return line('영지전',d.joined?'참가 중':'참가 전')+note(d.notice?.message||d.local?.phase==='finding'&&'상대를 찾고 있어요.')+action('edit','대표팀과 대결 관리','Swords');
 if(id==='activity'||id==='lotto')return d.rows.map(p=>line(p.nickname,id==='lotto'?fmt(p.lotto)+'장':'Lv. '+fmt(p.level)+' · '+fmt(p.exp)+' 경험치')).join('')||note('아직 쌓인 기록이 없어요.');
 if(id==='stock')return (d.stale?note('새 시세를 기다리고 있어요.'):'')+
  (d.stocks||[]).map(x=>line(x.name,fmt(x.price)+'원 · '+x.pct+'%')).join('')+
  '<h3>이번 방송 주식왕</h3>'+(d.kings||[]).map(x=>line(x.nickname,fmt(x.profit)+'원')).join('')+
  '<h3>최근 뉴스</h3>'+list((d.news||[]).map(x=>x.text))+
  sw('stockNotice','채팅에 시세 알림',!!d.settings?.notice)+
  (window.studioWindow?.openStock?btn('stockSite','주식.먼치킨.com','ExternalLink','plain'):'<a href="https://주식.먼치킨.com" target="_blank" rel="noopener noreferrer">주식.먼치킨.com</a>');
 if(id==='life')return line('오늘 참여',fmt(d.today.people)+'명')+line('플레이',fmt(d.today.plays)+'회')+line('연결',fmt(d.today.linked)+'명');
 if(id==='soundshop')return line('보유 청취자',fmt(d.ownerCount)+'명')+line('오늘 판매',fmt(d.today.effects)+'개');
 if(id==='shield')return note('지금 실드')+'<div class="between"><h1>'+fmt(d.count)+'</h1>'+icon('ShieldCheck')+'</div>'+action('edit','실드 관리','ShieldCheck')+line('청취자가 채팅으로 자기 통장에서 쓰기',d.listenerDirect?'켜짐':'꺼짐');
 if(id==='funding')return (settings.settings.fundings||[]).map(x=>line(x.title||x.name,fmt(x.current)+' / '+fmt(x.goal))).join('')+action('edit','펀딩 관리','Goal');
 if(id==='firstboard')return list(stats)+action('edit','박제판 관리','Trophy');
 if(id==='sticker')return line('스티커 앨범',fmt(d.catalog?.categories?.reduce((sum,c)=>sum+c.stickers.length,0))+'개')+action('edit','앨범과 보상 보기','Sticker');
 if(id==='music')return note('멜론이나 유튜브 뮤직에서 먼저 음악을 틀어 주세요. Windows 미디어 키를 받는 앱만 움직여요.')+'<div class="row">'+['이전','재생','다음','정지'].map(n=>action('media:'+n,n==='재생'?'재생 / 일시정지':n,'Music2')).join('')+'</div>'+note(ctx.result);
 if(id==='clock')return '<h2>메시지 예약</h2><div class="row wrap">'+field('time','시각','type="time"')+field('repeat','또는 반복 간격(분)','type="number" min="0"')+'</div>'+field('message','보낼 글')+action('schedule','예약하기','AlarmClock')+'<h2>예약 목록</h2>'+(room.schedules||[]).map(x=>'<div class="between metric">'+esc(x.label+'　'+x.message)+action('unschedule:'+x.id,'취소','X')+'</div>').join('');
 if(id==='typing')return field('phrase','따라 쓸 문장')+action('typing','타자 대결 시작')+note(ctx.result?.startsWith('게임 종료')?ctx.result:'');
 if(id==='bid')return (field('auctionTitle','경매 제목')+action('bid','후원 경매 시작'))+list(room.progress.bid)+note(room.status.find(s=>s.startsWith('후원 경매')));
 if(id==='russian')return list(room.russian.rows)+line('참가',room.russian.count+'명')+line('모인 포인트',fmt(room.russian.total))+note('채팅에서 !참가로 모인 뒤 두 명부터 시작할 수 있어요.')+(room.russian.count>=2&&!room.russian.started?action('russian','시작'):'')+(room.russian.count?action('refund','중단하고 돌려주기','Square'):'')+list(room.russian.history);
 if(id==='dice'||id==='draw')return note(id==='dice'?'채팅에서 숫자 뽑기':'청취자 한 명 뽑기')+'<h1>'+esc(id==='dice'?c.diceCmd:c.pickCmd)+'</h1>'+line('답변 문구',id==='dice'?c.diceMsg:c.pickMsg);
 if(id==='fish')return list(room.progress.fish)||note('아직 낚시 기록이 없어요.');
 if(id==='reaction')return list(c.reactions.map(r=>r.text))+action('react','리액션 뽑기','Shuffle')+note(ctx.result);
 return commands(g,ctx);
}
