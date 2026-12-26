// 먼치킨 화면 다섯 가지(2026-12-23). 봇에서는 bbang/ui/appearance.js 대신 이 파일이 나가요(같은 주소, 같은 <mumu-theme> 부품).
//  첫 색이 비치지 않게 <head> 맨 앞에서 바로 돌아요(옛 방식 글). 고른 옷 하나만 읽고, 누르면 새로 고침 없이 바꿔요.
//  다른 화면(처음 안내)에서는 <mumu-theme> 또는 window.munchkinLook {list, current(), set(id)} 를 써요.
(()=>{
  const root=document.documentElement,KEY=root.dataset.themeKey||'munchkin.theme',DIR='/bot/v/476f00c527e3/munchkin/looks/';
  const themes=[
    {id:'white',name:'심플 화이트',appearance:'light',palette:'mono',bg:'#fff'},
    {id:'black',name:'심플 블랙',appearance:'dark',palette:'mono',bg:'#000'},
    {id:'jelly',name:'말랑 젤리',appearance:'light',palette:'color',bg:'#fbf1f5'},
    {id:'moon',name:'달밤 창가',appearance:'dark',palette:'color',bg:'#1a1545'},
    {id:'face',name:'빵떡 얼굴',appearance:'light',palette:'color',bg:'#eff0f2'}
  ].map(t=>({...t,image:'/bot/munchkin/looks/art/look-'+t.id+'.webp'}));
  const find=id=>themes.find(t=>t.id===id);
  function read(){
    try{
      const saved=localStorage.getItem(KEY);
      if(saved!==null)return find(saved)||themes[0];
      // 옛 봇 화면에서 어둡게 보던 DJ(jun-theme='1')는 심플 블랙으로 시작해요.
      if(localStorage.getItem('jun-theme')==='1'){
        try{localStorage.setItem(KEY,'black');}catch{}
        return themes[1];
      }
    }catch{}
    return themes[0];
  }
  const sheet=(href)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=DIR+href;return l;};
  // 옷 파일이 도착하기 전에도 바탕색은 바로 맞아요.
  const first=document.createElement('style');
  first.id='lookFirst';
  let current;
  root.append(first,sheet('base.css'));
  function apply(theme){
    current=theme;
    const data=root.dataset;
    data.theme=theme.id;
    data.appearance=theme.appearance;
    data.palette=theme.palette;
    first.textContent='html,body{background:'+theme.bg+'}';
    if(!root.querySelector('link[data-look="'+theme.id+'"]:last-of-type')){
      const next=sheet(theme.id+'.css');
      next.dataset.look=theme.id;
      // 새 옷이 다 온 뒤에 앞 옷을 벗겨요. 빠르게 여러 번 눌러도 마지막 것만 남아요.
      const tidy=()=>{if(current!==theme)return;for(const old of root.querySelectorAll('link[data-look]'))if(old!==next)old.remove();};
      next.onload=tidy;
      root.append(next);
    }
    for(const control of document.querySelectorAll('mumu-theme'))control.update?.();
  }
  apply(read());
  window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)apply(read());});
  function choose(theme){
    try{localStorage.setItem(KEY,theme.id);}
    catch{return false;}
    apply(theme);
    return true;
  }
  window.munchkinLook={list:themes.map(({id,name,image})=>({id,name,image})),current:()=>current.id,set:id=>Boolean(find(id))&&choose(find(id))};

  // 화면 크기와 채팅 글자 크기. 저장하는 이름은 옛 봇 화면과 같아서(jun-zoom · jun-bot-chat-size) 쓰던 크기가 이어져요.
  //  화면 크기는 창의 배율이라 먼치킨 창에서만 바꿀 수 있어요(브라우저로 열면 브라우저 배율을 써요).
  const SIZES={zoom:['jun-zoom','1','1.15','1.3'],chat:['jun-bot-chat-size','normal','big','huge']};
  const sizeOf=what=>{const [key,...all]=SIZES[what];let v;try{v=localStorage.getItem(key);}catch{}return all.includes(v)?v:all[0];};
  const bridge=()=>window.studioWindow?.setZoom;
  function fit(){root.dataset.chatSize=sizeOf('chat');void bridge()?.(Number(sizeOf('zoom')))?.catch?.(()=>{});}
  const resize=what=>v=>{if(!SIZES[what].slice(1).includes(v))return false;try{localStorage.setItem(SIZES[what][0],v);}catch{return false;}fit();return true;};
  window.munchkinSize={get canZoom(){return Boolean(bridge());},zooms:[['1','보통'],['1.15','크게'],['1.3','아주 크게']],chats:[['normal','보통'],['big','크게'],['huge','아주 크게']],
    zoom:()=>sizeOf('zoom'),chat:()=>sizeOf('chat'),setZoom:resize('zoom'),setChat:resize('chat')};
  fit();

  customElements.define('mumu-theme',class extends HTMLElement{
    connectedCallback(){
      this.setAttribute('role','group');
      this.setAttribute('aria-label','화면 색상');
      this.classList.add('mkLooks');
      this.closest('.sBar')?.classList.add('mkLookBar');
      this.replaceChildren();
      if(this.hasAttribute('preview')){
        const img=document.createElement('img');
        img.className='mkLookBig';img.width=480;img.height=300;
        this.append(img);
      }
      for(const theme of themes){
        const b=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span');
        b.type='button';b.value=theme.id;
        img.src=theme.image;img.alt='';img.width=480;img.height=300;
        name.textContent=theme.name;
        b.append(img,name);
        b.onclick=()=>{if(!choose(theme))this.dispatchEvent(new CustomEvent('theme-save-error',{bubbles:true}));};
        this.append(b);
      }
      this.update();
    }
    update(){
      for(const b of this.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.value===current.id));
      const big=this.querySelector('img.mkLookBig');
      if(big){big.alt=current.name+' 화면 예시';big.src=current.image;}
    }
  });

  // 옷 CSS 가 믿는 이름(시안 0-shape.js 와 같아요): html[data-sian=home|live|settings] 와 좁은 화면의 .mkPhone.
  const mark=()=>{
    const at=document.getElementById('sSettings')?'settings':document.getElementById('onAir')?'live':'home';
    if(root.dataset.sian!==at)root.dataset.sian=at;
    root.classList.toggle('mkPhone',innerWidth<600);
  };
  addEventListener('resize',mark);
  addEventListener('DOMContentLoaded',()=>{
    const app=document.getElementById('app')||document.body;
    new MutationObserver(mark).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['id']});
    mark();
  });
})();
