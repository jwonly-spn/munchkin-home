// 안내(guide.js)와 매니저 안내(air.js) · 한 줄 알림(launch.js)이 같이 쓰는 옷 입히기와 멈춘 그림 판단
const sheets=new Map();
function sheet(name){
  const href=new URL(name,import.meta.url).href;
  if(!sheets.has(href))sheets.set(href,new Promise(done=>{const l=document.createElement('link');l.rel='stylesheet';l.href=href;l.onload=l.onerror=()=>done();document.head.append(l);}));
  return sheets.get(href);
}
// 화면 색(tokens.css)이 없는 자리에서는 심플 화이트 · 심플 블랙 값을 써요
const plain=()=>!getComputedStyle(document.documentElement).getPropertyValue('--edge2').trim();
const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')??{matches:false};
/** 움직이지 않을 때: PC 사양이 ‘좋음’이 아니거나, 움직임 줄이기를 켰을 때 */
export const still=()=>{const root=document.documentElement,mode=root.dataset.pcMode;
  return !!mode&&mode!=='best'||root.classList.contains('bbang-no-motion')||quiet.matches;};
export async function dress(node,dark=()=>false){
  const bare=plain();
  if(bare)node.dataset.plain=dark()?'dark':'light';
  node.dataset.night=dark()?'on':'off';node.classList.toggle('mgStill',still());
  await Promise.all([sheet('guide.css'),...(bare?[sheet('plain.css')]:[])]);
}
