// 무무를 켤 때 연결을 기다리는 예전 청취자 기록이 있으면 화면 가운데에 큰 설명서 창을 띄워요.
// 사진은 가상 기록(지어낸 DJ "먼치")으로 찍은 실제 무무 화면을 720×450으로 잘라 둔 것이에요(guide/stepN.webp).
// 자동 안내만 이 PC의 방송 계정마다 한 번 보여요. 대기 기록과 수동 연결은 그대로 둬요.
import {look} from '../look-name.js';
import {$,esc} from '../ui/common.js';

const number=n=>Number(n||0).toLocaleString('ko-KR');
const shown=new Set();
const guideKey=id=>'jun.bbang.record-guide.seen.'+id;
export function recordGuideShown(id){
 if(shown.has(String(id)))return true;
 try{return localStorage.getItem(guideKey(id))==='1';}catch{return false;}
}

function steps(n){
 return [
  {t:'설정 열기',s:'왼쪽 아래 톱니바퀴',ring:[132,392,40,44],dir:'left',cap:'왼쪽 아래 톱니바퀴를 눌러 설정을 열어요.'},
  {t:'데이터와 백업',s:'설정 왼쪽 목록',ring:[46,210,217,48],dir:'left',cap:'설정 왼쪽 목록에서 ‘데이터와 백업’을 눌러요.'},
  {t:'직접 확인 '+number(n)+'명',s:'기다리는 기록 열기',ring:[554,173,102,38],dir:'down',cap:'‘직접 확인 '+number(n)+'명’을 누르면 기다리는 기록이 나와요.'},
  {t:'확실한 짝 한 번에',s:'같은 사람인 것이 확실한 사람',ring:[64,131,582,38],dir:'up',
   cap:'‘확실한 짝 한 번에 연결’을 누르고 ‘연결’을 눌러요.<br>누르지 않아도 켤 때와 방송 뒤에 저절로 이어요.'},
  {t:'남은 사람은 골라서',s:'모두 선택 · 이름 누르기',ring:[302,200,130,38],dir:'up',tip:'같은 사람을 눌러요',
   cap:'후보가 한 명이면 ‘모두 선택’, 여럿이면 같은 사람 이름을 눌러요.<br>마지막에 ‘N명 연결하기’를 눌러요.'}];
}

// 실제로 열린 뒤에만 표시한 것으로 기억해요.
export function showRecordGuide(ctx,pending,valid=()=>true){
 const id=ctx.bot?.accountId;
 if(!id||!(pending>0)||recordGuideShown(id)||!valid()||$('dialog.recordGuide[open]'))return false;
 const list=steps(pending);
 const box=document.createElement('dialog');
 box.className='recordGuide';
 box.setAttribute('aria-labelledby','recordGuideTitle');
 box.innerHTML=`<div class="rgHead"><div>
   <p class="rgEyebrow">먼치킨 봇 기록 잇기</p>
   <h2 id="recordGuideTitle">예전 청취자 기록 <b>${esc(number(pending))}명</b>이 연결을 기다려요</h2>
   <p class="rgLead">이어야 예전 스푼 잔액·포인트·룰렛권을 ${look.name}에서 그대로 써요.<br>아래 순서대로 한 번만 해 주세요.</p>
  </div><button class="rgClose" data-rg="later" aria-label="닫기">×</button></div>
  <div class="rgBody">
   <ol class="rgSteps">${list.map((s,i)=>`<li><button data-step="${i}"><span class="rgN">${i+1}</span><span><span class="rgT">${esc(s.t)}</span><span class="rgS">${esc(s.s)}</span></span></button></li>`).join('')}</ol>
   <div class="rgView">
    <div class="rgFrame"><img alt=""><div class="rgRing"></div><div class="rgTip"></div></div>
    <div class="rgCaption"><p></p><div class="rgPager"><button data-rg="prev">이전</button><span></span><button data-rg="next">다음</button></div></div>
   </div>
  </div>
  <div class="rgFoot">
   <small>이 안내는 한 번만 떠요.<br>설정 → 데이터와 백업에서 언제든 이어 주세요.</small>
   <div class="rgActions"><button class="rgLater" data-rg="later">닫기</button><button class="rgGo" data-rg="go">지금 바로 열기</button></div>
  </div>`;
 const img=$('.rgFrame img',box),ring=$('.rgRing',box),tip=$('.rgTip',box),cap=$('.rgCaption p',box),count=$('.rgPager span',box);
 let at=0;
 function show(i){
  at=Math.max(0,Math.min(list.length-1,i));
  const s=list[at],F=$('.rgFrame',box).clientWidth||640,S=F/720;
  const was=document.activeElement;
  img.src=look.art.steps+(at+1)+'.webp';
  const [x,y,w,h]=s.ring,pad=8,L=x*S-pad,T=y*S-pad,W=w*S+pad*2,H=h*S+pad*2;
  Object.assign(ring.style,{left:L+'px',top:T+'px',width:W+'px',height:H+'px'});
  tip.textContent=s.tip||'여기를 눌러요';
  tip.className='rgTip '+({left:'left',right:'right',down:'up',up:'down'})[s.dir];
  tip.style.left='0px';tip.style.top='0px';
  const tw=tip.offsetWidth,th=tip.offsetHeight;
  if(s.dir==='left'||s.dir==='right'){
   tip.style.left=(s.dir==='left'?L+W+14:L-tw-14)+'px';tip.style.top=(T+H/2-th/2)+'px';
  }else{
   tip.style.left=Math.min(F-tw-12,Math.max(12,L+W/2-tw/2))+'px';
   tip.style.top=(s.dir==='down'?T+H+14:T-th-14)+'px';
  }
  cap.innerHTML=s.cap;
  count.textContent=(at+1)+' / '+list.length;
  const prev=$('[data-rg=prev]',box),next=$('[data-rg=next]',box);
  prev.disabled=at===0;next.disabled=at===list.length-1;
  // 꺼진 단추에 초점이 있으면 창 밖으로 빠지지 않게 옆 단추로 옮겨요.
  if(was?.disabled&&box.contains(was))(was===next?prev:next).focus();
  box.querySelectorAll('.rgSteps button').forEach((b,j)=>{
   if(j===at)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
   b.classList.toggle('done',j<at);
  });
 }
 box.addEventListener('click',e=>{
  const step=e.target.closest('[data-step]');
  if(step)return show(Number(step.dataset.step));
  const act=e.target.closest('[data-rg]')?.dataset.rg;
  if(act==='prev')show(at-1);
  else if(act==='next')show(at+1);
  else if(act==='later')box.close();
  else if(act==='go'){box.close();ctx.navigate('import','pending');}
 });
 box.addEventListener('keydown',e=>{
  if(e.target.closest('input,select,textarea'))return;
  if(e.key==='ArrowRight')show(at+1);else if(e.key==='ArrowLeft')show(at-1);
 });
 const fit=()=>show(at);
 addEventListener('resize',fit);
 box.addEventListener('close',()=>{removeEventListener('resize',fit);box.remove();},{once:true});
 document.body.append(box);
 box.showModal();
 shown.add(String(id));
 try{localStorage.setItem(guideKey(id),'1');}catch{/* 저장이 막혀도 이번 실행에서는 반복하지 않아요. */}
 show(0);
 $('[data-rg=go]',box).focus();
 return true;
}
