import {enterKey} from './calm-ui.js';
import {screens} from './live-views.js';

const launcher=window.junLauncher;
const state=await launcher.state();
if(state.bbang)document.title=state.name;
let busy=false;
const $=s=>document.querySelector(s);
function show(step){
 document.body.innerHTML=screens[step];
 const footer=document.createElement('footer');
 footer.className='legal';
 footer.innerHTML='<div role="status"></div><div class="unofficial">먼치킨 LIVE는 스푼 승인 없는 비공식 프로그램이에요.<br>스푼이 언제든 개발사에 배포 중단을 요청할 수 있고, 요청이 오면 중단될 수 있어요.</div><button>LIVE 이용약관</button>　<button>개인정보 처리방침</button>';
 if(state.bbang){
  const brand=$('header.intro>div');
  const logo=document.createElement('img');
  logo.src='bbang/cat.png';logo.alt='';logo.style.width='30rem';
  brand.replaceChildren(logo,document.createTextNode(state.name));
  brand.style.cssText='display:flex;align-items:center;gap:8rem;font-weight:700;white-space:nowrap';
  $('.caption').textContent=state.name;
  $('.steps i:last-of-type').remove();
  $('.steps span:last-child').remove();
  footer.querySelector('.unofficial').remove();
  footer.querySelector('button').textContent='이용약관';
 }
 document.body.append(footer);
 const [terms,privacy]=footer.querySelectorAll('button');
 terms.onclick=()=>launcher.open('live-terms');
 privacy.onclick=()=>launcher.open('live-privacy');
 const error=text=>($('#login-status')||footer.firstChild).textContent=text;
 $('[data-theme]').onclick=()=>document.documentElement.classList.toggle('dark');
 const [id,password]=document.querySelectorAll('input.field');
 const auto=$('.auto input');
 auto.onkeydown=e=>{
  if(!enterKey(e))return;
  e.preventDefault();
  if(!e.repeat)auto.click();
 };
 if(state.resumeLive){
  $('.steps').replaceChildren();
  $('.caption').textContent='쓰던 방송 설정은 그대로 있어요';
  $('.login-path').hidden=true;
 }
 function extra(text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;footer.append('　',b);
 }
 extra('아이디·비밀번호 찾기',()=>launcher.open('find'));
 if(state.canSkip)extra('나중에 하기',()=>launcher.skip());
 if(state.message)error(state.message);
 async function login(kakao){
  if(busy)return;
  busy=true;error('로그인 확인 중…');
  const cancel=$('.kakao');
  if(kakao){cancel.textContent='카카오 로그인 취소';cancel.onclick=()=>launcher.kakaoCancel();}
  try{
   const remember=auto.checked;
   const result=await (kakao?launcher.kakao({remember}):launcher.login({remember,loginId:id.value.trim(),password:password.value}));
   password.value='';
   if(!result?.ok)return error(result?.error||'로그인을 확인하지 못했어요.');
   if(state.resumeLive)return await launcher.done();
   const pane=$('.login');
   const path=pane.querySelector('.login-path');
   const current=$('.steps .current');current.className='done';current.nextElementSibling.nextElementSibling.className='current';
   path.classList.add('second');path.firstElementChild.textContent='✓　먼치킨 로그인';
   pane.replaceChildren();
   const label=document.createElement('h1'),next=document.createElement('button');
   label.textContent=(result.member?.nickname||'먼치킨')+' 로그인 완료';
   if(state.bbang)next.type='button';
   next.className='btn big primary';next.textContent='다음 · 스푼 연결';
   const reason=document.createElement('p');reason.textContent='이제 스푼에서 방송할 DJ 계정을 선택해요.';
   next.onclick=()=>launcher.done();pane.append(label,reason,path,next);
   error('');
  }catch{error('로그인 연결을 확인해 주세요.');}
  finally{busy=false;cancel.textContent='카카오로 로그인';cancel.onclick=()=>login(true);}
 }
 $('.kakao').onclick=()=>login(true);
 $('.primary').onclick=()=>login(false);
 const pane=$('.login'), form=document.createElement('form');
 form.className=pane.className;
 form.append(...pane.childNodes);pane.replaceWith(form);
 $('.primary').type='submit';$('.primary').onclick=null;
 form.onsubmit=e=>{e.preventDefault();void login(false);};
}
if(state.loggedIn)await launcher.start();else show(2);
