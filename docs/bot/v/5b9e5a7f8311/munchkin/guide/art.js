// 안내 위쪽의 움직이는 그림(코덱스가 만든 munchkin-guide). 못 불러오면 자리를 비우고 안내는 그대로 써요.
const SRC=new URL('munchkin-guide/player.js',import.meta.url).href;
let loading;
function load(){
  return loading??=new Promise((done,fail)=>{
    if(window.MunchkinGuide)return done(window.MunchkinGuide);
    const js=document.createElement('script');js.src=SRC;
    js.onload=()=>window.MunchkinGuide?done(window.MunchkinGuide):fail(Error('그림 없음'));js.onerror=()=>fail(Error('그림 없음'));
    document.head.append(js);
  }).catch(e=>{loading=null;throw e;});
}
const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')??{matches:false};
/** 멈춘 그림으로 보일 때: PC 사양이 ‘좋음’이 아니거나, 움직임 줄이기를 켰을 때 */
export const still=()=>{const root=document.documentElement,mode=root.dataset.pcMode;
  return !!mode&&mode!=='best'||root.classList.contains('bbang-no-motion')||quiet.matches;};

export function guideArt(host,{dark=()=>false,labels={},onstill=()=>{}}={}){
  let guide,closed=false,scene='hello',values={};
  const safe=fn=>{if(guide&&!closed)try{fn(guide);}catch{/* 그림이 멈춰도 안내는 이어져요 */}};
  const look=()=>({theme:dark()?'space':'iris',reducedMotion:still()});
  const watch=()=>{onstill(still());safe(g=>g.set(look()));};
  const eye=new MutationObserver(watch);
  eye.observe(document.documentElement,{attributes:true,attributeFilter:['data-pc-mode','data-appearance','data-theme','class']});
  quiet.addEventListener?.('change',watch);onstill(still());
  void load().then(m=>m.mount(host,{...look(),labels,hello:labels.hello})).then(g=>{
    if(closed)return g.dispose();
    guide=g;safe(g=>{g.set(values);g.show(scene);});
  }).catch(()=>{host.hidden=true;});
  return {
    show(name,next={}){scene=name;values={text:null,defaultText:null,eventText:null,...next};safe(g=>{g.set(values);g.show(name);});},
    set(next){if(Object.keys(next).every(k=>values[k]===next[k]))return;values={...values,...next};safe(g=>g.set(next));},
    close(){if(closed)return;safe(g=>g.dispose());closed=true;guide=null;eye.disconnect();quiet.removeEventListener?.('change',watch);}
  };
}
