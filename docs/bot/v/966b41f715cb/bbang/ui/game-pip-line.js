// 놀이 작은 창의 차례(2026-12-22): 청취자 명령어로 나온 결과를 온 차례대로 하나씩 꺼내요. 그리지 않고 셈만 해요.
//  같은 결과는 두 번 나오지 않고, 늦게 열었거나 다시 이어졌을 때 이미 지난 결과는 다시 보여 주지 않아요.
export const FAST_OVER=3,LINE_OVER=10,KEEP=20,NEWS_MS=12000;
const num=n=>(Number(n)||0).toLocaleString('ko-KR');
const many=list=>list[0]+(list.length>1?` 외 ${num(list.length-1)}개`:'');
const OUT=['비겼어요','이겼어요','졌어요'];
export const QUICK={
 rps:{name:'가위바위보',say:v=>OUT[v.outcome]},
 dice:{name:'주사위',say:v=>`주사위 ${num(v.value)}`},
 lotto:{name:'복권',say:v=>`복권 ${num(v.count)}장 · 경험치 ${num(v.totalExp)}`},
 fish:{name:'낚시',say:v=>`${v.kind} ${num(v.cm)}cm${v.record?' 새 기록':''}`},
 fortune:{name:'운세',say:v=>v.replies?.[0]||'오늘의 운세'},
 roulette:{name:'룰렛',say:v=>many(v.results)},
 pick:{name:'추억의 뽑기판',say:v=>`${num(v.no)}번 ${v.prize||v.blank}`}
};
export const say=row=>`${row.v.nickname||row.v.name||'청취자'}님 ${QUICK[row.game].say(row.v)}`;

export function newsLine(){
 let epoch=null,seen=0,behind=true,queue=[],lines=[];
 // 줄을 서는 동안 12초가 지난 결과는 버려요.
 const pull=(list,clock)=>{while(list.length){const x=list.shift();if(clock<=x.by)return x.row;}return null;};
 const line=row=>{lines.push(row);if(lines.length>KEEP)lines.shift();};
 return {
  get waiting(){return queue.length;},
  // 안 보고 있던 동안의 결과는 건너뛰게 표시해요.
  skip(){behind=true;queue=[];lines=[];},
  // 방송이 꺼졌다 켜지면 첫 결과부터 보여요.
  reset(){epoch=null;seen=0;behind=false;queue=[];lines=[];},
  /** 새로 온 결과를 줄에 세우고, 가장 나중 것을 돌려줘요. asText: 도는 판이 있어 그림을 바꾸지 않을 때. */
  take({epoch:now,news=[]},clock,{asText=false,want=()=>true}={}){
   if(!now)return null;
   if(epoch!==now){epoch=now;seen=0;queue=[];}
   const old=behind;behind=false;let last=null;
   for(const row of news){
    if(row.n<=seen)continue;
    seen=row.n;
    if(!Object.hasOwn(QUICK,row.game)||!want(row.game))continue;
    last=row;
    if(old||row.old||clock-row.at>NEWS_MS)continue;
    const x={row,by:clock+NEWS_MS-Math.min(NEWS_MS,Math.max(0,clock-row.at))};
    if(asText)line(x);else queue.push(x);
   }
   if(asText&&queue.length)for(const row of queue.splice(0))line(row);
   while(queue.length>LINE_OVER)line(queue.shift());
   return last;
  },
  next(clock){const fast=queue.length>FAST_OVER,row=pull(queue,clock);return row?{row,fast,id:epoch+':'+row.n}:null;},
  nextLine(clock){const row=pull(lines,clock);return row?{row,left:lines.length}:null;}
 };
}
