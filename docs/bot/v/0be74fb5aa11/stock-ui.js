import {switchHtml as headSwitchHtml,paintSwitch,dockSwitch} from './board-kit.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
const signed=v=>(v>0?'+':v<0?'−':'')+fmt(Math.abs(v));
export function sparkline(values,{width=120,height=32}={}){
 const v=(Array.isArray(values)?values:[]).filter(Number.isFinite);if(v.length<2)return`<svg class="sk-spark" width="${width}" height="${height}" aria-hidden="true"></svg>`;
 const min=Math.min(...v),max=Math.max(...v),span=max-min||1,step=width/(v.length-1);
 const pts=v.map((x,i)=>`${(i*step).toFixed(1)},${(height-2-(x-min)/span*(height-4)).toFixed(1)}`).join(' ');
 const dir=v.at(-1)>v[0]?'up':v.at(-1)<v[0]?'down':'flat';
 return`<svg class="sk-spark ${dir}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const CSS=`
.sk-ui{max-width:980px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.sk-ui .panel{margin-bottom:16px}
.sk-ui h2{margin:0;font-size:18px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.sk-ui .sk-sub{color:var(--muted);font-size:15px;margin:6px 0 0;line-height:1.6}
.sk-ui button{min-height:var(--control-h,40px);font-size:15px;padding:8px 14px}
.sk-ui .sk-big{min-height:44px;padding:10px 20px;font-size:16px;font-weight:700}
.sk-ui .sk-table{list-style:none;margin:12px 0 0;padding:0}
.sk-ui .sk-table li{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:14px;align-items:center;padding:8px 4px;border-bottom:1px solid var(--line)}
.sk-ui .sk-table li:last-child{border-bottom:0}
.sk-ui .sk-table li.off{opacity:.55}
.sk-ui .sk-name{font-size:16px;font-weight:700;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.sk-ui .sk-price{font-size:18px;font-weight:800;text-align:right;min-width:60px}
.sk-ui .sk-chg{font-weight:800;min-width:64px;text-align:right}
.sk-ui .up{color:#127a3a}.sk-ui .down{color:#b3261e}.sk-ui .flat{color:var(--muted)}
body[data-theme=on] .sk-ui .up{color:#7ee2a0}body[data-theme=on] .sk-ui .down{color:#ffb4ab}
.sk-ui .sk-rows{list-style:none;margin:10px 0 0;padding:0}
.sk-ui .sk-rows li{display:flex;justify-content:space-between;gap:12px;padding:8px 4px;border-bottom:1px solid var(--line);font-size:16px}
.sk-ui .sk-rows li:last-child{border-bottom:0}
.sk-ui .sk-name{font-size:15px}
.sk-ui .sk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;margin-bottom:12px}
.sk-ui .sk-two>.panel{margin:0}
.sk-ui .sk-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById('stock-ui-css'))return;const s=document.createElement('style');s.id='stock-ui-css';s.textContent=CSS;document.head.append(s);}
export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,saved,onSaved}){
 ensureStyle();
 root.innerHTML=(head?head('냥스피','인생게임 돈으로 주식을 사고팔아요.'):'<h1>냥스피</h1>')+
  '<div class="sk-ui"><section class="panel"><div class="sk-head">'+headSwitchHtml('냥스피 쓰기',false,{attrs:'id="sk-toggle"'})+
  headSwitchHtml('채팅에 시세 알림',false,{attrs:'id="sk-notice"'})+
  '<a href="https://주식.먼치킨.com" target="_blank" rel="noopener noreferrer">주식.먼치킨.com</a></div>'+
  '<p class="sk-sub">알림을 켜면 15분마다 시세판을 올리고 새 소식을 알려요.</p></section>'+
  '<section class="panel" id="sk-market"></section><div class="sk-two"><section class="panel" id="sk-king"></section><section class="panel" id="sk-news"></section></div></div>';
 const $=q=>root.querySelector(q),wrap=$('.sk-ui'),enabled=$('#sk-toggle'),notice=$('#sk-notice');
 dockSwitch(root,enabled.parentElement);
 let stopped=false,timer,settings,busy=false;
 const alive=()=>!stopped&&isCurrent()&&wrap.isConnected;
 const site=wrap.querySelector('a');
 if(window.studioWindow?.openStock)site.onclick=e=>{e.preventDefault();void window.studioWindow.openStock().catch(err=>toast(err.message));};
 const list=(rows,render,empty)=>'<ul class="sk-rows">'+(rows?.length?rows.map(x=>'<li>'+render(x)+'</li>').join(''):'<li>'+empty+'</li>')+'</ul>';
 async function refresh(){
  clearTimeout(timer);
  try{
   const [state,data]=await Promise.all([api('f/stock/state'),api('settings')]);
   if(!alive())return;
   settings=data;
   const cfg=state.settings||data.settings?.stockSettings||{};
   paintSwitch(enabled,!!cfg.enabled);paintSwitch(notice,!!cfg.notice);
   $('#sk-market').innerHTML='<div class="sk-head"><h2>'+(state.stale?'지난 시세':'지금 시세')+'</h2><button id="sk-board" '+(state.open&&!state.stale?'':'disabled')+'>시세판 올리기</button></div>'+
    '<ul class="sk-table">'+((state.stocks||[]).map(x=>`<li><span class="sk-name">${escape(x.emoji)} ${escape(x.name)}</span>${sparkline(x.hist)}
     <b class="sk-price">${fmt(x.price)}원</b><span class="sk-chg ${x.pct>0?'up':x.pct<0?'down':'flat'}">${x.ipo?'청약 중':signed(x.pct)+'%'}</span></li>`).join('')||'<li>시세를 기다리고 있어요.</li>')+'</ul>';
   $('#sk-king').innerHTML='<h2>이번 방송 주식왕</h2>'+list(state.kings,x=>escape(x.nickname)+'<strong>'+signed(x.profit)+'원</strong>','아직 참여한 사람이 없어요.');
   $('#sk-news').innerHTML='<h2>최근 뉴스</h2>'+list(state.news,x=>escape(x.text),'아직 소식이 없어요.');
   $('#sk-board').onclick=()=>run(async()=>{await api('f/stock/board',{});toast('시세판을 올렸어요.');});
  }catch(err){if(alive())$('#sk-market').textContent=err.message;}
  finally{if(alive()){clearTimeout(timer);timer=setTimeout(refresh,5000);}}
 }
 async function run(action){
  if(busy||!settings)return;
  busy=enabled.disabled=notice.disabled=true;
  try{await action();}catch(err){toast(err.message);}
  finally{if(alive())await refresh();busy=enabled.disabled=notice.disabled=false;}
 }
 for(const [field,button] of [['enabled',enabled],['notice',notice]])button.onclick=()=>run(async()=>{
  const value={enabled:enabled.getAttribute('aria-checked')==='true',notice:notice.getAttribute('aria-checked')==='true'};
  value[field]=!value[field];
  await api('settings',{group:'stockSettings',value,groupRevisions:settings.groupRevisions});
  (saved||onSaved)?.();
 });
 await refresh();
 return ()=>{stopped=true;clearTimeout(timer);};
}
