// 키우기 화면 공용 도우미. 먼치킨 봇과 무무스튜디오가 이 폴더를 똑같이 써요. 앱 이름을 보고 갈라지는 코드는 넣지 않아요.
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const KST={timeZone:'Asia/Seoul'};
const dayKey=ms=>new Intl.DateTimeFormat('en-CA',KST).format(Number(ms)||0);
export function dayText(ms,now=Date.now()){
 const k=dayKey(ms);
 if(k===dayKey(now))return '오늘';
 if(k===dayKey(now-864e5))return '어제';
 return new Intl.DateTimeFormat('ko-KR',{...KST,month:'long',day:'numeric'}).format(Number(ms)||0);
}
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
// 자기 그림자 뿌리 안에 그려서 앱마다 다른 전역 스타일이 섞이지 않게 한다. 색은 --kh-* 변수로 받는다.
export function shell(host,doc=host.ownerDocument){
 const root=host.shadowRoot||host.attachShadow({mode:'open'});
 const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./kiugi-home.css',import.meta.url).href;
 const box=doc.createElement('div');box.hidden=true;
 const ready=new Promise(done=>{link.onload=link.onerror=()=>{box.hidden=false;done();};});
 root.replaceChildren(link,box);
 return {root,box,ready};
}
