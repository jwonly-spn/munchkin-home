// chips(keys): "문구에 넣기" 단추(core-editor.js 가 준다 — 변수 이름을 한글로 보여 주고, 누르면 고르던 칸에 넣는다)
export function miscEditor({draft,tab,input,text,select,field,table,audio,chips=()=>'',bot=false}){
 const p='miscSettings',cfg=draft[p],tabs={dice:'주사위',timer:'타이머',dday:'디데이',pick:'청취자 추첨',memo:'메모',leave:'퇴장 감지'};
 // 채팅에 나가는 답(textarea)은 한 줄 전체·3줄 높이(settings.css 의 .st-wide)
 const controls=rows=>`<div class="form-grid">${rows.map(([key,label,type='text',options])=>type==='textarea'?field(label,text(p+'.'+key,label,'',3),'st-wide'):field(label,type==='select'?select(p+'.'+key,label,options,'all'):input(p+'.'+key,label,{type,...options}))).join('')}</div>`;
 if(!Object.hasOwn(tabs,tab))tab='dice';
 const count=key=>key==='dday'?(cfg.ddays||[]).length:key==='memo'?(cfg.memos||[]).length:null;
 let content='';
 if(tab==='dice')content='<p class="st-hint">1부터 6까지 같은 확률로 뽑아요.</p>'+chips(['user','result'])+controls([['diceCmd','주사위 명령어'],['diceMsg','주사위 답','textarea']]);
 if(tab==='timer')content='<p class="st-hint">DJ·매니저가 <b>명령어 분 내용</b>으로 맞춰요. 예: !타이머 3 상담 끝. 보는 것은 누구나 할 수 있고, 다른 방송으로 넘어가면 앞 방송의 타이머는 취소돼요.</p>'+chips(['min','content'])+controls([['timerCmd','타이머 명령어'],['timerSetMsg','타이머를 맞췄을 때 답','textarea'],['timerAlertMsg','시간이 됐을 때 알림','textarea']])+'<div class="field" style="margin-top:12px" data-pc-only><span>알림 소리</span>'+audio('timerSound','타이머',{always:true})+'</div>'+'<p class="st-hint" data-pc-only>소리 파일을 넣지 않으면 기본 알림 소리가 나요.</p><div class="panel-head"><h2>지금 돌아가는 타이머</h2><button id="reload-timers" type="button">새로고침</button></div><div id="misc-timers"></div>';
 if(tab==='dday')content='<p class="st-hint">DJ·매니저가 <b>명령어 날짜 내용</b>으로 더해요. 예: !디데이 2026-12-25 크리스마스 방송. 12-25처럼 월·일만 적으면 올해 날짜로 넣어요. 지난 날짜는 D+로 보여요.</p>'+chips(['date','content'])+controls([['ddayCmd','디데이 명령어'],['ddaySetMsg','디데이를 더했을 때 답','textarea']])+table(p+'.ddays',[['날짜','key'],['내용','main']],(q,i)=>[input(q+'.date',`디데이 날짜 ${i+1}`,{type:'date'}),input(q+'.content',`디데이 내용 ${i+1}`,{placeholder:'무슨 날인지'})],'디데이');
 if(tab==='pick')content='<p class="st-hint">DJ·매니저만 쓸 수 있어요. 지금 방에 있는 청취자 가운데 한 명을 같은 확률로 뽑아요.</p>'+chips(['nickname'],{nickname:'뽑힌 사람 닉네임'})+controls([['pickCmd','추첨 명령어'],['pickMsg','추첨 답','textarea']]);
 if(tab==='memo')content='<p class="st-hint">메모 보기·더하기·지우기는 DJ·매니저만 할 수 있어요. 명령어만 치면 목록을 보여 줘요. 채팅에서 모두 지우려면 초기화 명령어 뒤에 ‘확인’을 붙여요.</p>'+controls([['memoCmd','메모 보기·더하기 명령어'],['memoDelCmd','메모 지우기 명령어'],['memoResetCmd','메모 모두 지우기 명령어']])+table(p+'.memos',[['메모','main']],(q,i)=>[text(q+'.content',`메모 ${i+1}`)],'메모');
 // 봇 프로그램: 봇이 하나뿐이고 예전 방식(스푼 웹 연결)이 없어서 따로 정할 값이 없다 → 두 칸을 보이지 않는다(저장된 값은 그대로 둔다).
 if(tab==='leave')content=bot
  ?'<p class="st-hint">청취자 목록에서 연달아 빠진 것이 확인될 때만 나간 것으로 봐요. 목록을 받지 못했거나 연결이 막 다시 이어진 때에는 기다려요.</p><p class="st-hint">봇은 0.5초마다 목록을 보고, 새로 받은 목록에서 두 번 연달아 빠지면 나간 것으로 봐요(2~3초 안에). 따로 정할 값은 없어요.</p>'
  :'<p class="st-hint">청취자 목록에서 연달아 빠진 것이 확인될 때만 나간 것으로 봐요. 목록을 받지 못했거나 연결이 막 다시 이어진 때에는 기다려요.</p><p class="st-hint">스푼 API 봇은 아래 값과 관계없이 0.5초마다 보고, 새로 받은 목록에서 두 번 연달아 빠지면 나간 것으로 봐요(2~3초 안에). 아래 값은 예전 방식(스푼 웹 연결)에서만 써요.</p>'+controls([['leavePollSec','목록을 확인하는 간격 (초)','number',{min:1,max:300}],['leaveAbsenceStrikes','몇 번 연달아 빠지면 나간 것으로 볼지','number',{min:2,max:100}]]);
 return `<div class="tabs">${Object.entries(tabs).map(([key,label])=>`<button data-tab="${key}" class="${tab===key?'active':''}">${label}${count(key)?` <span class="st-count">${count(key)}</span>`:''}</button>`).join('')}</div><section class="panel"><h2>${tabs[tab]}</h2>${content}</section>`;
}
