// 먼치킨 무대에 무엇을 올릴지 고르는 순수 함수 모음(화이트 갤러리 2026-11-19). 화면(DOM)도 import 도 없다 — 시험이 바로 부른다. 그리는 일은 board-stage(Task 4)가 한다.
// 입력은 상황판이 이미 받은 GET /api/bot/board 응답(board = {features:{board,thanks,games,gauge,…}, scope, …})뿐이다 — 새로 묻지 않는다.
// 쿠키 공방(2026-11-18) board-stage.js 의 pickMoment·stamp·giftText 를 그대로 옮기고, 차례(문제 → 후원 → 게임 → 대기)와 문제 판단을 더했다.

// 후원 줄의 지금 모습(줄 열쇠:이어 보낸 횟수). 같은 사람이 20초 안에 이어 보내면 엔진이 같은 줄에 합치고 횟수만 는다(features/thanks.mjs).
export const stamp=r=>`${r.key}:${r.events||1}`;
// 카드가 바뀐 뒤 이만큼은 단추 누름을 받지 않는다 · [감사 인사] 뒤 "감사 인사를 했어요"를 보이는 시간(ms)
export const GUARD_MS=500,HOLD_MS=1000;
// [나중에]를 누른 후원 모습(stamp)·방금 무대에서 감사한 줄 열쇠 — 기본값은 빈 집합(화면이 자기 것을 넘긴다)
const NO_SKIP=new Set(),NO_DONE=new Set();

// 무대에 올릴 후원 고르기. data = features.thanks, skip = [나중에] 누른 모습들, done = 방금 무대에서 감사한 열쇠들
//  → {kind:'gift',row,rest} 감사할 후원(rest = 감사할 후원 건수에서 지금 것을 뺀 값) · {kind:'first'} 방송 중인데 아직 후원 없음
//    · {kind:'done',later,donors,spoon,heart} 모두 감사했거나 나중으로 미룸 · {kind:'idle'} 방송 전 · null 받지 못함(그대로 둔다)
export function pickMoment(data,skip=NO_SKIP,done=NO_DONE){
 if(!data||data.error||!Array.isArray(data.rows))return null;
 // below: 후원 폭주 모드의 "N스푼 이상만 카드"로 카드에서 뺀 줄(엔진 thanks.mjs cardRows) — 감사 목록에는 남고 카드로는 띄우지 않는다
 const gone=data.rows.filter(r=>r&&!r.thanked&&!r.below&&done.has(r.key)).length;
 const waiting=data.rows.filter(r=>r&&!r.thanked&&!r.below&&r.key&&!done.has(r.key)),open=waiting.filter(r=>!skip.has(stamp(r)));
 // 남은 수는 엔진이 모든 줄로 센 값(waiting — 상황판에는 30줄만 온다)에서 방금 무대에서 감사한 것을 뺀다
 const all=Number.isFinite(Number(data.waiting))?Number(data.waiting)-gone:waiting.length;
 if(open.length)return{kind:'gift',row:open[0],rest:Math.max(0,all-1)};
 if(data.rows.length)return{kind:'done',later:Math.max(waiting.length,all),donors:Number(data.donors)||new Set(data.rows.map(r=>r.tag)).size,spoon:Number(data.sum?.spoon)||0,heart:Number(data.sum?.heart)||0};
 return{kind:data.onAir?'first':'idle'};
}
// "100스푼을" · "하트지원 30개를"
export const giftText=r=>`${r?.amountText||''}${r?.kind==='paid-heart'?'를':'을'}`;
// 쿠키 숫자 크기 단계: 숫자 자리 수(쉼표 빼고) 3 이하 'n' · 4~5 'l' · 6 이상 'xl' ("100"=n · "10,000"=l · "1,000,000"=xl)
export function amountFit(text){const d=String(text??'').replace(/\D/g,'').length;return d<=3?'n':d<=5?'l':'xl';}

// 진행 중인 게임류 → [{key,title}]. 상황판 "진행 중" 칸(각 화면의 boardWidget)이 보이는 조건과 같다. 신청곡·메뉴판은 넣지 않는다.
//  games = features.games.active{kind:'chosung'|'updown'} · gauge/teams/auction = features.X.active === true · ox/lucky/balance = features.X.active(객체)
//  pick = features.pick.board.state==='live' · battle = features.battle.active(객체) 또는 local.phase 'finding'|'challenging'(상대 찾는 중·신청함)
export function runningGames(board){
 const f=board&&!board.error&&board.features&&typeof board.features==='object'?board.features:null;if(!f)return[];
 const ok=k=>f[k]&&typeof f[k]==='object'&&!f[k].error?f[k]:null,out=[];
 const g=ok('games')?.active;if(g&&(g.kind==='chosung'||g.kind==='updown'))out.push({key:'games',title:g.kind==='chosung'?'초성퀴즈':'업다운'});
 if(ok('gauge')?.active===true)out.push({key:'gauge',title:'하트 게이지'});
 if(ok('teams')?.active===true)out.push({key:'teams',title:'팀대항전'});
 if(ok('ox')?.active)out.push({key:'ox',title:'OX 서바이벌'});
 if(ok('lucky')?.active)out.push({key:'lucky',title:'럭키 드로우'});
 if(ok('balance')?.active)out.push({key:'balance',title:'밸런스 게임'});
 if(ok('pick')?.board?.state==='live')out.push({key:'pick',title:'뽑기판'});
 if(ok('auction')?.active===true)out.push({key:'auction',title:'경매'});
 const bt=ok('battle');if(bt&&(bt.active||['finding','challenging'].includes(bt.local?.phase)))out.push({key:'battle',title:'방 대항전'});
 return out;
}

// 문제 글(오늘 화면과 같은 글). 먼치킨 화면의 bot-shell.js ENGINE_DOWN_TEXT·PAUSED_TEXT 와 같다(이 파일은 import 가 없어 복사).
const DOWN_TEXT='먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.',PAUSED_TEXT='봇을 멈춰 두었어요. 인사·명령어·포인트가 쉬고 있어요.',MANAGER_TITLE='먼치킨이 매니저가 아니라 입장 인사를 못 해요';
// 지금 무대 위에 알려야 할 문제 하나(없으면 null). board = /api/bot/board 응답, status = {down?:true|글} — 엔진이 응답하지 않을 때 화면이 넘긴다(board-ui 의 down).
//  → {kind:'down'|'paused'|'link'|'manager', title, action}. action = 화면이 이미 가진 단추 이름: 'resume'(봇 다시 켜기) · 'regrade'(봇 다시 연결) · null(누를 것 없음)
//  차례: 엔진 꺼짐 → 봇 멈춤 → 연결 문제 → 매니저 아님. board-ui paintBanner 와 같은 조건이고, 'manager' 는 bot-shell alertFor 의 방송 중 'join'(입장 알림이 오지 않음)과 같다:
//  엔진은 입장 알림 경고일 때만 link.regrade=true 로 보낸다(board.mjs link) — 그래서 연결 문제('link')는 regrade 가 아닌 경고·오류만이다.
export function boardProblem(board,status){
 const down=status?.down;if(down)return{kind:'down',title:typeof down==='string'&&down.trim()?down.trim():DOWN_TEXT,action:null};
 const b=board&&!board.error?board.features?.board:null;if(!b||b.error)return null;
 if(b.onAir!==true&&b.liveNow===true)return{kind:'paused',title:PAUSED_TEXT,action:'resume'};
 const link=b.link||{};if(link.state!=='warn'&&link.state!=='error')return null;
 if(link.regrade===true)return{kind:'manager',title:MANAGER_TITLE,action:'regrade'};
 return{kind:'link',title:String(link.message||'연결을 확인해 주세요.'),action:null};
}

// 무대에 올릴 것 하나. board = /api/bot/board 응답, problem = boardProblem 의 답, gift = pickMoment 의 답, games = runningGames 의 답(없으면 board 로 센다),
//  peekGame = DJ 가 아래 줄의 진행 중 게임을 눌렀다: true 이거나, 누른 때의 후원 모습(stamp) — 새 후원이 오면(stamp 가 바뀌면) 저절로 거짓이 된다.
//  → {kind:'problem',problem} · {kind:'gift',row,rest,band?} · {kind:'game',games,game,moment,band?} · {kind:'idle',moment} · null(board 를 못 받음 — 지난 모습 유지)
//  차례: 문제 → 후원 → 게임 → 아무 일 없음. 문제가 있는데 후원이 오면 후원 + 위에 한 줄 띠(band). peekGame 이면 후원보다 게임을 먼저.
export function pickStage({board=null,problem=null,gift=null,games,peekGame=false}={}){
 if(!problem&&(!board||board.error))return null;
 const list=Array.isArray(games)?games:runningGames(board),isGift=gift?.kind==='gift'&&gift.row;
 const peek=Boolean(peekGame)&&list.length>0&&(peekGame===true||!isGift||peekGame===stamp(gift.row));
 const band=problem?{band:problem}:{};
 if(isGift&&!peek)return{...gift,kind:'gift',...band};
 if(problem&&!peek)return{kind:'problem',problem};
 if(list.length)return{kind:'game',games:list,game:list[0],moment:gift||null,...band};
 return{kind:'idle',moment:gift||null};
}

// 아래 "기다리는 일" 줄에 보일 수 = 감사 전 후원 건수 + 답 안 한 질문 + 기다리는 신청곡 + 확인 안 한 메뉴판 신청. 응답이 없거나 칸이 오류면 그 칸은 0.
//  thanks.waiting(없으면 감사 안 한 줄 수) · board.questionCount(없으면 questions 길이) · songs.waiting · shop.todo 중 handled 아닌 것
export function listCount(board){
 const f=board&&!board.error&&board.features&&typeof board.features==='object'?board.features:null;if(!f)return 0;
 const ok=k=>f[k]&&typeof f[k]==='object'&&!f[k].error?f[k]:null,whole=n=>Number.isFinite(Number(n))&&Number(n)>0?Math.floor(Number(n)):0;
 const t=ok('thanks'),b=ok('board'),s=ok('songs'),shop=ok('shop');
 const thanks=!t?0:t.waiting!==undefined&&Number.isFinite(Number(t.waiting))?whole(t.waiting):Array.isArray(t.rows)?t.rows.filter(r=>r&&!r.thanked).length:0;
 const questions=!b?0:b.questionCount!==undefined&&Number.isFinite(Number(b.questionCount))?whole(b.questionCount):Array.isArray(b.questions)?b.questions.length:0;
 const shopOpen=Array.isArray(shop?.todo)?shop.todo.filter(r=>r&&!r.handled).length:0;
 return thanks+questions+whole(s?.waiting)+shopOpen;
}
