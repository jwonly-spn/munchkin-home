// 처음 안내의 움직이는 그림(코덱스가 만든 /bbang/mumu-guide). 못 불러오면 빈자리로 두고 안내는 그대로 써요.
import {look} from '../look-name.js';
const BASE=look.art.scenes;
let loading;
// 그림은 blob·data 주소의 PNG·JPEG만 받아요. 고른 배경 사진을 작게 그려서 넘겨요.
async function smallPhoto(src){
  const img=new Image();img.src=src;await img.decode();
  const c=document.createElement('canvas'),k=Math.min(1,480/Math.max(img.naturalWidth,img.naturalHeight));
  c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85);
}
function load(){
  return loading??=new Promise((done,fail)=>{
    if(!BASE)return fail(Error('그림 없음'));
    if(window.MumuGuide)return done(window.MumuGuide);
    const js=document.createElement('script');js.src=BASE+'player.js';
    js.onload=()=>window.MumuGuide?done(window.MumuGuide):fail(Error('그림 없음'));js.onerror=()=>fail(Error('그림 없음'));
    document.head.append(js);
  }).catch(e=>{loading=null;throw e;});
}
// 화면 색 세 가지(ui/appearance.js) → 그림 색
const currentTheme=()=>{const {palette,appearance}=document.documentElement.dataset;return palette==='mono'?appearance==='light'?'milk':'space':'iris';};
const still=()=>{const mode=document.documentElement.dataset.pcMode;
  return !!mode&&mode!=='best'||document.documentElement.classList.contains('bbang-no-motion')||document.body.classList.contains('sStill')||matchMedia('(prefers-reduced-motion: reduce)').matches;};
/** 늦게 불러와도 지금 장면과 마지막 값으로 맞춰요. 장면을 바꾸면 앞 장면의 값은 버려요. */
export function guideArt(host){
  let guide,closed=false,scene='hello',values={},base={},level=0,wanted='';
  const safe=fn=>{try{fn(guide);}catch{/* 그림이 멈춰도 안내는 이어져요 */}};
  void load().then(m=>m.mount(host,{theme:currentTheme(),reducedMotion:still()})).then(g=>{
    guide=g;if(closed)return safe(()=>g.dispose());
    safe(()=>{g.set({...base,...values});g.show(scene);});
  }).catch(()=>{host.hidden=true;});
  return {
    show(key,person){
      const old=Object.fromEntries(Object.keys(values).map(k=>[k,undefined]));
      scene=key;base=person;values={};level=0;wanted='';if(guide)safe(()=>{guide.set({...old,...person});guide.show(key);});
    },
    set(next){
      if(Object.keys(next).every(k=>values[k]===next[k]))return;
      values={...values,...next};if(guide)safe(()=>guide.set(next));
    },
    /** 고른 사진. 그사이 장면이나 사진이 바뀌었으면 버려요. */
    photo(src){
      if(src===wanted)return;wanted=src;
      if(!src)return this.set({photo:undefined});
      const at=scene;void smallPhoto(src).then(photo=>{if(!closed&&wanted===src&&scene===at)this.set({photo});}).catch(()=>{});
    },
    level(v){if(Math.abs(v-level)<.02)return;level=v;if(guide)safe(()=>guide.set({level:v}));},
    close(){closed=true;if(guide)safe(()=>guide.dispose());guide=null;}
  };
}
