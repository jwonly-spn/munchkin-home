// ‘신기능이 나왔어요!’ 그림 팝업(2026-12-23). 봇과 모바일이 같이 쓰고, 넣을 목록만 밖에서 받아요.
//  언제 띄울지는 launch.js 가 정해요. 여기는 그리기와 닫기만 해요(X · Esc · [확인했어요]).
const here=name=>new URL(name,import.meta.url).href;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const FACE='<svg viewBox="4 6 56 50" aria-hidden="true"><path d="M12 29 14 14 26 22ZM52 29 50 14 38 22Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z" fill="#fff"/><circle cx="23" cy="39" r="3.2" fill="#16171a"/><circle cx="41" cy="39" r="3.2" fill="#16171a"/></svg>';

export const shownItems=news=>(news?.items||[]).filter(x=>x?.on);

let dress=null;
// 옷 · 로고 글꼴 · 고양이를 먼저 받아 둬요. 그래야 뜰 때 글자와 그림이 늦게 바뀌지 않아요.
//  옷을 못 받으면 오류예요. 글꼴과 고양이는 5초까지만 기다리고, 늦으면 없는 채로 띄워요.
export function prepareNews(doc=document){
  return dress??=(async()=>{
    const res=await fetch(here('news.css'));
    if(!res.ok)throw Error('신기능 팝업의 옷을 받지 못했어요.');
    const css=await res.text(),win=doc.defaultView;
    const font=new win.FontFace('MK News Title',`url("${here('/bot/munchkin/news/title.woff2')}")`);
    const cat=new win.Image();cat.src=here('/bot/munchkin/news/cat.webp');
    await Promise.race([
      Promise.allSettled([font.load().then(f=>doc.fonts.add(f)),cat.decode()]),
      new Promise(done=>setTimeout(done,5000))
    ]);
    return css;
  })().catch(e=>{dress=null;throw e;});
}

// → 닫으면 끝나는 약속(closed)을 가진 창. 다른 창이 떠 있으면 null
export function openNews({news,css,doc=document}){
  const items=shownItems(news),title=news.title||'신기능이 나왔어요!';
  if(!items.length||doc.querySelector('dialog[open]'))return null;
  const box=doc.createElement('dialog'),frame=doc.createElement('div'),frameCss=doc.createElement('style');
  box.className='mkNews';frame.className='mkNewsBody';box.setAttribute('aria-label','먼치킨 '+title);
  // 화면 틀(ui/usage.js)은 큰 창이 뜨면 챗봇 단추를 창 안으로 옮겨요. 좁은 화면에서 [확인했어요]를 가려서 여기서는 숨겨요. 닫으면 제자리로 가요.
  // 바깥 화면의 dialog 옷이 섞이지 않게 창 틀은 여기서 못박아요
  frameCss.textContent=`dialog.mkNews{--news-high:calc(100dvh - 2*max(16px,env(safe-area-inset-top,0px),env(safe-area-inset-bottom,0px)));
position:fixed!important;inset:0!important;margin:auto!important;padding:0!important;border:0!important;width:min(580px,calc(100% - 24px))!important;height:fit-content!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:var(--news-high)!important;
border-radius:26px!important;background:transparent!important;color:#16171a!important;box-shadow:0 30px 90px rgb(10 10 14/.38)!important;overflow:hidden!important;opacity:1!important;transform:none!important;animation:none!important}
dialog.mkNews>:not(.mkNewsBody){display:none!important}
dialog.mkNews::backdrop{background:rgb(18 19 23/.5)!important;backdrop-filter:none!important}
@media(max-width:520px){dialog.mkNews{border-radius:22px!important}}`;
  const root=frame.attachShadow({mode:'open'}),cat=here('/bot/munchkin/news/cat.webp');
  root.innerHTML=`<style>${css}</style>
<div class="sheet" tabindex="-1" autofocus>
<button type="button" class="x" aria-label="닫기"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
<header><div class="brand">${FACE}<span>MUNCHKIN</span></div><h2>${esc(title).replace(' ',' <br>')}</h2><img class="cat" src="${cat}" alt=""></header>
<div class="scroll" tabindex="0"><div class="list">${items.map(x=>`<article${x.film?' class="big"':''}>${x.film?'<canvas class="film" role="img"></canvas>':x.art?.(cat)??''}<div><h3>${esc(x.title)}${x.badge?` <b>${esc(x.badge)}</b>`:''}</h3><p>${esc(x.text)}</p>${x.who?`<p class="who">${esc(x.who)}</p>`:''}</div></article>`).join('')}</div>
${news.end===''?'':'<p class="end">앞으로 먼치킨에 찾아올 새 기능도 많이 기대해 주세요!</p>'}</div>
<footer><button type="button" class="ok">확인했어요</button></footer></div>`;
  box.append(frameCss,frame);
  for(const button of root.querySelectorAll('button'))button.onclick=()=>box.close();
  // 움직이는 장면(film)이 있는 항목은 큰 칸에 그려요. 창을 닫으면 같이 멈춰요
  const films=[];
  box.closed=new Promise(done=>box.addEventListener('close',()=>{for(const f of films)f?.stop?.();box.remove();done();},{once:true}));
  doc.body.append(box);
  try{box.showModal();}catch(e){box.remove();throw e;}
  // 장면을 못 그려도 글과 단추는 그대로 써요
  const still=doc.documentElement.dataset.motion==='reduce'||Boolean(doc.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  root.querySelectorAll('.film').forEach((cv,i)=>{const x=items.filter(y=>y.film)[i];cv.setAttribute('aria-label',x.title+'이 움직이는 모습');try{films.push(x.film(cv,{still}));}catch(e){console.error(e);cv.remove();}});
  // 단추가 아니라 창에 자리를 둬요. 글을 치다 누른 Enter 로 바로 닫히지 않아요
  root.querySelector('.sheet').focus({preventScroll:true});
  return box;
}
