// 시간과 단위는 원문에서 읽는다. 앞선 답의 예시 값을 후속 질문의 답으로 쓰지 않는다.
const words={한:1,두:2,세:3,네:4,다섯:5,여섯:6,일곱:7,여덟:8,아홉:9,열:10,십:10,십오:15,이십:20,삼십:30,사십:40,오십:50};
const part=/(-?\d+(?:[.]\d+)?|십오|이십|삼십|사십|오십|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|십)\s*(시간|분|초)(\s*반(?!복|응))?/g;
const scale={시간:3600,분:60,초:1};
export function duration(q){
 const parts=[...q.matchAll(part)];
 if(!parts.length)return /몇\s*(분|초|시간)|얼마|(?:분|초)\s*마다/.test(q)?null:{n:300,label:'예시로 5분'};
 let n=0,end=parts[0].index,scaleBefore=Infinity;
 for(const m of parts){
  const unit=scale[m[2]],amount=words[m[1]]??Number(m[1]);
  if(amount<0)return {n:NaN};
  if(unit>=scaleBefore||q.slice(end,m.index).trim()||/[\d.,십백천]$/.test(q.slice(0,m.index)))return null;
  n+=amount*unit+(m[3]?unit/2:0);
  end=m.index+m[0].length;scaleBefore=unit;
 }
 return {n,label:q.slice(parts[0].index,end)};
}
function clock(q){
 const m=q.match(/(오전|아침|새벽|오후|저녁|밤|낮)\s*(\d{1,2})\s*시(?:\s*(?:(\d{1,2})\s*분|(반)))?/);
 if(!m)return '';
 const h=Number(m[2]),min=m[4]?30:Number(m[3]||0);
 if(!h||h>12||min>59)return '';
 const hour=h%12+(/오후|저녁|낮/.test(m[1])||m[1]==='밤'&&h!==12?12:0);
 return [hour,min].map(x=>String(x).padStart(2,'0')).join(':');
}
export function personalize(name,q,steps){
 const lines=[...steps];
 if(name==='반복메시지'||name==='재입장 인사 간격'){
  if(name==='반복메시지'&&/멈|끄|꺼|중지|정지|그만|안\s*보내/.test(q)){
   return ['봇 → 예약 메시지 → 반복 메시지에서 멈출 공지를 찾아요.','그 문구를 ‘안 쓰기’로 바꿔요. 다시 보내려면 간격과 문구를 확인한 뒤 ‘쓰기’를 눌러요.'];
  }
  const d=duration(q),min=name==='반복메시지'?5:0;
  if(!d)return [lines[0],'간격 하나만 적어 주세요. 예를 들어 “12분 반”은 750초예요.'];
  if(!Number.isInteger(d.n)||d.n<min||d.n>86400)return [lines[0],'입력 범위는 '+min+'~86400초예요. 범위 안의 정수로 입력해 주세요.'];
  lines[1]=lines[1].replace('{seconds}',d.n+'초').replace('{duration}',d.label);
 }
 if(name==='예약메시지'){
  const time=clock(q);
  if(time)lines[1]='예약 시각은 '+time+'예요.';
  else if(/\d+\s*시/.test(q))lines[1]='오전과 오후를 확인하고 보낼 시각을 24시간 형식으로 입력해요.';
  if(/방종|방송.{0,5}(끝|종료)/.test(q))lines.unshift('종료 예고를 채팅으로 보내는 방법이에요. 방송은 계속돼요.');
 }
 if(name==='실드'&&/빼|줄이|차감|제거|[-−]\s*\d/.test(q)){
  lines[1]='청취자가 실드 한 개를 빼려면 !실드 -1을 써요. 실행 전 통장 차감 수량을 확인해요.';
 }else if(name==='실드'){
  const m=q.match(/(?:실드|쉴드)\s*(?:를|가)?\s*([1-9]\d{0,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*개/);
  if(m&&/채우|추가|더하|올리|올려/.test(q)&&!/빼|차감|줄이/.test(q))lines[1]=lines[1].replace('!실드 +1','!실드 +'+(words[m[1]]??m[1]));
 }
 if(name==='럭키 드로우'&&/(세|3)\s*명/.test(q))lines[0]=lines[0].replace('당첨 인원과','당첨 인원을 3명으로 설정하고');
 if(name==='매니저권한'&&/못|안\s*줄|안\s*주|막|금지|게임만|빼고|끄/.test(q)){
  lines[1]='맡길 항목만 켜요. 예를 들어 게임만 맡기려면 ‘게임’을 켜고 ‘포인트’, ‘복권’과 나머지 항목은 꺼요.';
 }
 return lines;
}
