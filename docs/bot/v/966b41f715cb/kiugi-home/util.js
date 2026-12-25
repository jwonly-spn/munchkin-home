// 키우기 화면 공용 도우미. 먼치킨 봇과 무무스튜디오가 이 폴더를 똑같이 써요. 앱 이름을 보고 갈라지는 코드는 넣지 않아요.
import {buildTimeline} from '../kiugi/s2/battle/timeline.js';

export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt=n=>Number(n||0).toLocaleString('ko-KR');
export const TYPES=Object.freeze({fire:['불','#E8590C'],water:['물','#1C7ED6'],grass:['풀','#2F9E44'],earth:['땅','#9C6644'],wind:['바람','#0CA678'],electric:['전기','#E0A800']});
// 왼쪽이 오른쪽을 이긴다(features/kiugi 상성과 같은 차례)
export const CHAIN=Object.freeze(['water','fire','grass','earth','electric','wind','water']);
export const typeTag=t=>`<span class="type" style="--t:${TYPES[t]?.[1]||'#999'}">${esc(TYPES[t]?.[0]||'')}</span>`;

const KST={timeZone:'Asia/Seoul'};
const part=h=>h<6?'새벽':h<12?'아침':h<18?'낮':h<20?'저녁':'밤';
// 밤 9시 30분
export function clockText(ms){
 const at=Number(ms);if(!Number.isFinite(at)||at<=0)return '';
 const [h,m]=new Intl.DateTimeFormat('en-GB',{...KST,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(at).split(':').map(Number);
 return `${part(h)} ${h%12||12}시${m?` ${m}분`:''}`;
}
export const dayKey=ms=>new Intl.DateTimeFormat('en-CA',KST).format(Number(ms)||0);
export function dayText(ms,now=Date.now()){
 const k=dayKey(ms);
 if(k===dayKey(now))return '오늘';
 if(k===dayKey(now-864e5))return '어제';
 return new Intl.DateTimeFormat('ko-KR',{...KST,month:'long',day:'numeric'}).format(Number(ms)||0);
}
export const whenText=(ms,now=Date.now())=>{const d=dayText(ms,now);return d==='오늘'?clockText(ms):`${d} ${clockText(ms)}`;};
// 남은 시간: 12분 30초
export function leftText(ms){
 const s=Math.max(0,Math.ceil((Number(ms)||0)/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;
 return [h?`${h}시간`:'',m?`${m}분`:'',!h&&(r||!m)?`${r}초`:''].filter(Boolean).join(' ');
}
export const pctText=v=>{const n=Math.abs(Number(v)||0),d=n>0&&n<0.1?2:1;return `${(Math.round(n*10**d)/10**d).toLocaleString('ko-KR',{maximumFractionDigits:d})}%`;};
export const signPct=v=>`${Number(v)<0?'−':'+'}${pctText(v)}`;

const safePath=p=>/^[a-z0-9/_.-]+$/i.test(String(p||''))?'/'+p:'';
export const monDef=(catalog,sp)=>catalog?.monsters?.find(m=>m.id===sp);
export const stageOf=m=>Math.max(1,Math.min(3,Number(m?.stage)||1));
export function monArt(catalog,m){
 if(m?.art)return safePath(m.art);
 return safePath(monDef(catalog,m?.sp||m?.id)?.art?.[stageOf(m)-1]?.file);
}
export const monName=(catalog,m)=>m?.name||monDef(catalog,m?.sp||m?.id)?.stageNames?.[stageOf(m)-1]||'몬스터';
export function monImg(catalog,m,{alt='',attrs=''}={}){
 const src=monArt(catalog,m);
 return src?`<img src="${esc(src)}" alt="${esc(alt)}" draggable="false" ${attrs}>`:`<span class="noart" ${alt?`role="img" aria-label="${esc(alt)}"`:'aria-hidden="true"'} style="--t:${TYPES[m?.type||monDef(catalog,m?.sp)?.type]?.[1]||'#999'}" ${attrs}></span>`;
}
export const monBox=(catalog,m)=>`<span class="mon">${monImg(catalog,m)}</span>`;
export const bossOf=(catalog,type)=>catalog?.bosses?.find(b=>b.type===type);
export const bossArt=(catalog,type)=>safePath(bossOf(catalog,type)?.art);

// 채팅 나눔표(\f)로 나눈 말풍선
export const chatParts=t=>String(t??'').split('\f').filter(x=>x.trim());

// 초마다 바뀌는 글자. 이 글자만 바뀌면 put 이 칸을 새로 만들지 않고 글자만 갈아 끼운다(누르던 단추가 사라지지 않게)
export const tick=text=>`<kh-t>${text}</kh-t>`;
const LIVE=/<kh-t>([^<]*)/g;
// 바뀐 칸만 다시 그린다. 안쪽 스크롤과 누르던 단추는 그대로 둔다.
export function put(el,html){
 if(!el||el._kh===html)return false;
 if(typeof el._kh==='string'&&el._kh.replace(LIVE,'<kh-t>')===html.replace(LIVE,'<kh-t>')){
  const now=[...html.matchAll(LIVE)],was=[...el._kh.matchAll(LIVE)],marks=el.querySelectorAll('kh-t');
  if(marks.length===now.length){now.forEach((m,i)=>{if(m[1]!==was[i][1])marks[i].innerHTML=m[1];});el._kh=html;return false;}
 }
 const root=el.getRootNode?.(),active=root?.activeElement,key=active&&el.contains(active)?active.dataset?.a:null;
 const areas=[...el.querySelectorAll?.('.scroll')||[]],tops=areas.map(x=>x.scrollTop);
 el.innerHTML=html;el._kh=html;
 if(tops.some(Boolean))[...el.querySelectorAll('.scroll')].forEach((x,i)=>{if(tops[i])x.scrollTop=tops[i];});
 if(key)[...el.querySelectorAll('[data-a]')].find(x=>x.dataset.a===key)?.focus({preventScroll:true});
 return true;
}
// 두 번 눌러야 하는 단추. 준비된 뒤 wait 안에 이어진 누름(더블 클릭·꾹 누른 Enter)은 확인으로 치지 않는다
export function twoTap({wait=500,hold=4000,now=Date.now}={}){
 let key='',until=0,last=0;
 return {
  on:k=>key===k&&now()<until,
  clear(){key='';},
  press(k){
   const t=now(),again=key===k&&t<until,quick=t-last<wait;last=t;
   if(!again){key=k;until=t+hold;return false;}
   if(quick)return false;
   key='';return true;
  }
 };
}
// 쪽으로 나뉜 명단 모으기. 읽는 사이 차례가 바뀌어 빠진 사람이 있으면 한 번 더 훑는다(all 일 때)
export async function gather(page,{want=1,all=false,ok=()=>true}={}){
 const found=new Map();let r=null,last=0;
 for(let round=0;round<(all?2:1);round++){
  for(let p=1;all||p<=want;p++){
   r=await page(p);if(!ok())return null;
   for(const x of r.rows)found.set(x.tag,x);
   last=p;if(p>=r.pages)break;
  }
  if(found.size>=r.total)break;
 }
 return {rows:[...found.values()],total:r?.total||0,more:!all&&last<(r?.pages||1)};
}
// 자기 그림자 뿌리 안에 그려서 앱마다 다른 전역 스타일이 섞이지 않게 한다. 색은 --kh-* 변수로 받는다.
export function shell(host,doc=host.ownerDocument){
 const root=host.shadowRoot||host.attachShadow({mode:'open'});
 const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./kiugi-home.css',import.meta.url).href;
 const box=doc.createElement('div');box.hidden=true;
 const ready=new Promise(done=>{link.onload=link.onerror=()=>{box.hidden=false;done();};});
 root.replaceChildren(link,box);
 return {root,box,ready};
}

// 보스전 대본의 끝나는 때와 지금 라운드(장면 파일과 같은 계산을 쓴다)
let lastPlan={script:null,tl:null};
export function fightPlan(d){
 if(d?.phase!=='fight'||!d.script)return null;
 if(lastPlan.key!==d.id){let tl=null;try{tl=buildTimeline(d.script);}catch{}lastPlan={key:d.id,tl};}
 const tl=lastPlan.tl;
 return {endsAt:(Number(d.startAt)||0)+(tl?.duration||90000),tl};
}
export function fightRound(d,now=Date.now()){
 const p=fightPlan(d);if(!p?.tl)return 0;
 const ms=now-Number(d.startAt);let round=0;
 for(const m of p.tl.marks)if(m.t<=ms){const r=/^round(\d+)$/.exec(m.name);if(r)round=Number(r[1]);}
 return round;
}
export function fightLine(d,now=Date.now()){
 if(d?.phase==='join'){const left=Math.ceil((Number(d.joinUntil)-now)/1000);return [left>0?`참전 모집 ${left}초`:'곧 시작해요',`참전 ${fmt(d.joined)}명`].join(' · ');}
 const p=fightPlan(d),n=d?.script?.team?.length??d?.joined??0;
 if(p&&now>=p.endsAt)return !n?'보스가 지나갔어요':`${d.script?.win===true?'이겼어요':'졌어요'} · 참전 ${fmt(n)}명`;
 const r=fightRound(d,now);
 return [r?`${r}라운드`:'싸움 시작',`참전 ${fmt(n)}명`].join(' · ');
}
// 엔진은 끝난 판을 10분 동안 더 알려 준다. 결과를 keepMs 만큼만 보여 주고 없는 판으로 본다.
export const NO_FIGHT=Object.freeze({id:null});
export function freshFight(d,{keepMs=6000,now=Date.now()}={}){
 if(!d?.id)return NO_FIGHT;
 if(d.phase==='join')return Number(d.joinUntil)&&now>Number(d.joinUntil)+60000?NO_FIGHT:d;
 const p=fightPlan(d);
 return p&&now<p.endsAt+keepMs?d:NO_FIGHT;
}
