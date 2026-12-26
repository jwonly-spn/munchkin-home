import {has,look} from '../look-name.js';
// 청취자 찾기(이름·초성·번호·고유닉)와 거르기·정렬 — people.js 에서 나눴다(12/21, 화면 파일 5만 바이트 아래로).
const initial=s=>s.replace(/[가-힣]/g,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]);
export const key=s=>String(s||'').normalize('NFC').replace(/\s+/g,'').toLowerCase();
const collator=new Intl.Collator('ko',{numeric:true});
export function indexPeople(rows){
 for(const p of rows){
  const text=[p,...p.history||[]].map(h=>key(h.nickname)+' '+key(h.tag)).join(' ');
  p.search=text+' '+initial(text);
 }
 return rows;
}
export function match(p,q){
 if(!p)return false;
 if(!q)return true;
 if(/^#?\d+$/.test(q)&&(p.numbers||[p.number]).includes(Number(q.replace('#',''))))return true;
 return p.search.includes(q.replace(/^@/,''));
}
export function findPeople(rows,text,filter,sort){
 const q=key(text);
 const result=rows.filter(p=>(filter===1||filter===0&&p.present||filter===2&&(own?.isRegular(p)||p.days>=30)||filter===3&&p.away)&&match(p,q));
 if(sort==='name')result.sort((a,b)=>collator.compare(a.nickname,b.nickname));
 else if(sort!=='number')result.sort((a,b)=>(b[sort]||0)-(a[sort]||0)||a.number-b.number);
 return result;
}
// 봇에만 있는 일(여러 명 지우기 · 거래 자세히). 무무는 null 이에요
export const own=has.air?null:await import('/bot/v/476f00c527e3/munchkin/home/people-more.js');
export const hm=at=>new Date(at).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'});
// 방문 기록이 없는 엔진(visits:false)이면 늘 비는 방문 글 · 거르기 · 정렬을 보이지 않는다
export const visit=(data,text)=>data?.visits===false?'':text,filtersOf=(data,names)=>data?.visits===false?names.slice(0,3):names;
export const sorts=(now,data)=>[['number','번호순'],['name','이름순'],['last','최근 방문순'],['days','방문순'],['points','포인트순'],['balance','잔액순']].filter(([v])=>visit(data,1)||v!=='last'&&v!=='days').map(([v,s])=>`<option value="${v}" ${v===now?'selected':''}>${s}</option>`).join('');
export const reasons={'admin-adjust':'잔액 수정','donation-auto-deposit':'후원 적립','point-credit':'포인트 지급','point-spend':'포인트 사용',interest:'주간 이자','menu-purchase':'메뉴 구매'};
// 봇은 새 번호와 옛 기록을 한 명씩만 이을 수 있다. 엔진이 줄마다 이을 수 있는 쪽(join)을 알려 준다(bot-face-people.mjs joinable)
export const joins=p=>has.air||!!p?.join,mates=(p,x)=>has.air?x.editable:x.join&&x.join.side!==p.join?.side&&(!p.join?.only||p.join.only.includes(x.number));
// 옛 기록을 합치고 풀 때 봇에서 더 묻는 말(무무는 앞과 같다)
export const joinNote=look.id==='munchkin'?'\n통장도 합쳐요.\n풀면 합치기 전 통장으로 나뉘어요.':'';
// 날짜는 한 덩어리로만 다음 줄로 넘어가요(빈칸을 줄이 안 바뀌는 빈칸으로)
export const date=t=>t?new Date(t).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}).replace(/ /g,'\xa0'):'—';
