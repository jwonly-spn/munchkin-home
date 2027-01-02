import {motion,check} from '../ui/motion.js';
import {api, addBackground} from '../api.js';
import {ico} from '../icons.js';
import {errorText,$, dialog, esc, label, notify} from '../ui/common.js';

const revision=p=>[p.createdAt,p.updatedAt,p.size,p.revision].join(':');
export const source=(item,size)=>'/api/backgrounds/'+encodeURIComponent(item.id)+'/'+size+(item.source==='folder'&&item.revision?'?v='+encodeURIComponent(revision(item)):'');
function matches(name,text) {
  const query=[...text.toLowerCase().replace(/\s/g,'')];
  const chars=[...name.toLowerCase().replace(/\s/g,'')];
  return !query.length || chars.some((_,i)=>query.every((ch,k)=>ch===chars[i+k] ||
    ch==='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((chars[i+k]?.charCodeAt(0)-44032)/588)]));
}

export function backgrounds(ctx, lock, livePhone=null) {
  const bar=$('.backdrops'), cover=$('.cover');
  const key='jun.bbang.backgroundStars.'+ctx.bot.accountId;
  const history=field=>{
    try{const ids=JSON.parse(localStorage.getItem(key+field));return Array.isArray(ids)?ids:[];}catch{return [];}
  };
  const save=(field,ids)=>{try{localStorage.setItem(key+field,JSON.stringify(ids));}catch{notify('배경 기록을 저장하지 못했어요.');}};
  const recent=history('.recent');
  const seen=new Map(history('.seen').map(entry=>Array.isArray(entry)?entry:[entry,null]));
  function markSeen(item){
    if(item?.source!=='folder')return;
    seen.set(item.id,revision(item));save('.seen',[...seen]);
  }
  let stars=[], list=[], busy=false, stepImage;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) stars=saved;
  } catch {}
  function ordered(items) {
    const ranks=new Map(stars.map((id,i)=>[id,i]));
    return [...items].sort((a,b)=>(ranks.get(b.id)??-1)-(ranks.get(a.id)??-1));
  }
  // 보기 방식은 선택·전송과 분리한다. 방송 중에도 보관함에서 비교할 수 있다.
  let fit='original';
  function viewSwitch(host,container){
    host.setAttribute('role','group');
    host.setAttribute('aria-label','배경 미리보기 비율');
    host.innerHTML='<button type="button" data-fit="original" title="사진 전체를 잘리지 않게 보기">사진 그대로</button>'+
     '<button type="button" data-fit="phone" title="청취자 미리보기와 같은 세로 비율로 보기">휴대폰처럼</button>';
    function apply(){
      container.dataset.view=fit;
      for(const b of host.children)b.setAttribute('aria-pressed',String(b.dataset.fit===fit));
    }
    host.onclick=e=>{
      const b=e.target.closest('button[data-fit]');
      if(!b)return;
      fit=b.dataset.fit;apply();
    };
    apply();
    return apply;
  }
  const syncView=livePhone?null:viewSwitch($('.bgView',ctx.root),bar);
  if(!livePhone){
    $('#openGallery',ctx.root).onclick=()=>{if(!busy)gallery();};
    bar.addEventListener('load',e=>{
      const img=e.target;
      if(img.tagName!=='IMG'||!img.naturalHeight)return;
      const ratio=img.naturalWidth/img.naturalHeight;
      img.parentElement.style.setProperty('--photo-ratio',Math.min(1,Math.max(390/844,ratio)));
    },true);
  }
  let requested,version=0,previousId,overlay;
  function showCover(url){
    if(requested===url)return;
    requested=url;
    const ticket=++version;
    if(!url){overlay?.remove();cover.hidden=true;cover.removeAttribute('src');return;}
    if(cover.getAttribute('src')===url)return;
    const next=new Image();
    next.src=url;
    next.decode().then(()=>{
      if(version!==ticket||!ctx.active())return;
      overlay?.remove();
      const old=cover.hidden||!cover.naturalWidth?null:cover.cloneNode();
      cover.src=url;
      cover.hidden=false;
      if(!old)return;
      old.removeAttribute('id');
      old.alt='';
      overlay=old;
      cover.after(old);
      const fade=motion(old,{opacity:[1,0]},160);
      if(fade)fade.finished.then(()=>old.remove(),()=>old.remove());
      else old.remove();
    },()=>{
      if(version===ticket&&ctx.active()){
        requested=null;
        if(!cover.hasAttribute('src'))cover.hidden=true;
        notify('미리보기 사진을 불러오지 못했어요.');
      }
    });
  }
  function paintBar() {
    if(livePhone)return;
    const selected=list.find(b=>b.selected);
    const shown=ordered(list).slice(0,8);
    // 선택한 사진은 두 보기 모두에서 첫 네 장에 둔다.
    if(selected&&!shown.slice(0,4).includes(selected)){
      const index=shown.indexOf(selected);
      if(index>=4)shown[index]=shown[3];
      shown[3]=selected;
    }
    bar.innerHTML=shown.map((item,i)=>`<button ${i>=4?'data-extra':''} data-bg="${esc(item.id)}" title="${esc(item.name)}" aria-label="${esc(item.name)}" aria-pressed="${!!item.selected}">
      <img alt="" src="${source(item,'thumb')}">${item.selected?`<i>${ico('Check')}</i>`:''}</button>`).join('');
    bar.hidden=!shown.length;
    $('#openGallery span',ctx.root).textContent=list.length?'전체 보기 · '+list.length+'장':'배경 사진 추가';
    if(previousId!==undefined&&previousId!==selected?.id)check($('[aria-pressed=true] i',bar));
    previousId=selected?.id;
    showCover(stepImage||(selected?source(selected,'image'):''));
    const light=$('#preview .previewLight');
    if(light){
      light.hidden=!selected||!!stepImage;
      if(light.hidden)light.removeAttribute('src');
      else light.src=source(selected,'thumb');
    }
  }
  async function run(task,box,readOnly=false) {
    if (busy || !ctx.active()) return;
    busy=true;
    if(box){box.setAttribute('aria-busy','true');$('.shelf',box).inert=true;}
    if(!readOnly)lock(true);
    try {await task();}
    catch (error) {
      if (box?.open) $('#picNote',box).textContent=errorText(error.message);
      else notify(error.message);
    } finally {busy=false;if(box){box.removeAttribute('aria-busy');$('.shelf',box).inert=false;}if(!readOnly)lock(false);}
  }
  function choose(id,box) {
    return run(async()=>{
      const item=list.find(row=>String(row.id)===id);
      if (!item) return;
      let result;
      if (livePhone || !item.selected) result=await api('/api/backgrounds/select',{id:item.id,...(livePhone?{liveId:ctx.state.broadcast.liveId}:{})});
      if(!ctx.active())return;
      if(recent.includes(id))recent.splice(recent.indexOf(id),1);
      recent.unshift(id);recent.splice(50);save('.recent',recent);
      markSeen(item);
      await ctx.refresh();
      box?.close();
      if (result?.warning) notify(result.warning);
    },box);
  }
  function gallery() {
    const box=dialog('배경 보관함',`<div class="shelf">
      <div class="shelfNav"></div><div class="shelfMain">
      <div class="row"><label class="searchBox">${ico('Search')}<input id="picSearch" placeholder="이름으로 검색" aria-label="배경 이름 검색"></label>
      <div class="bgView"></div><button id="scalePics" class="icon" title="그림 크기 바꾸기">${ico('SlidersHorizontal')}</button></div>
      <div class="shelfInfo"></div><div class="photos picGrid" tabindex="0" aria-label="배경 사진"></div>
      <div class="between shelfBottom"><button class="soft" id="addPhoto">${ico('Plus')}사진 넣기</button>
      <input id="addLocal" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden>
      <small id="picNote" role="status">사진을 끌어 놓아도 돼요</small></div></div>
      <div class="copyPhone"><div id="shelfPhone"></div><button class="primary" id="usePic">이 배경 쓰기</button></div></div>`,'gallery');
    const phone=(livePhone||$('#preview .phone')).cloneNode(true);
    if(livePhone)phone.querySelector('#phoneChat')?.remove();
    $('#showTitle',phone).className='shelfTitle';
    for (const el of phone.querySelectorAll('[id]')) el.removeAttribute('id');
    $('#shelfPhone',box).append(phone);
    const grid=$('.picGrid',box), search=$('#picSearch',box), nav=$('.shelfNav',box);
    viewSwitch($('.bgView',box),grid);
    if(syncView)box.addEventListener('close',syncView,{once:true});
    const info=$('.shelfInfo',box), use=$('#usePic',box), note=$('#picNote',box);
    let folders=ctx.current().state.backgroundFolders||[], group=0, cursor=0, rows=[];
    let selected=list.find(item=>item.selected)?.id;
    const missing=new Set();
    box.addEventListener('error',e=>{
      if(e.target.tagName!=='IMG')return;
      const id=e.target.closest('[data-pic]')?.dataset.pic||selected;
      missing.add(id);e.target.hidden=true;
      if(id===selected)use.disabled=true;
      note.textContent='사진 파일을 찾을 수 없어요.';
    },true);
    function mark() {
      for (const el of grid.querySelectorAll('[data-pic]')) el.setAttribute('aria-pressed',el.dataset.pic===selected);
      const item=list.find(p=>p.id===selected), preview=$('.cover',phone);
      use.disabled=preview.hidden=!item||missing.has(selected);
      if (item) preview.src=source(item,'image');
    }
    function render() {
      const linked=list.filter(p=>p.source==='folder');
      let migrated=false;
      for(const item of linked)if(seen.get(item.id)===null){seen.set(item.id,revision(item));migrated=true;}
      if(migrated)save('.seen',[...seen]);
      const scenes=list.filter(p=>p.capture||p.group==='박제').reverse();
      const byId=new Map(list.map(p=>[p.id,p]));
      const groups=[{id:0,name:'전체',items:list,icon:'Image'},{id:1,name:'최근',items:recent.map(id=>byId.get(id)).filter(Boolean),icon:'Image'},
        {id:2,name:'즐겨찾기',items:ordered(list.filter(p=>stars.includes(p.id))),icon:'Star'},
        {id:3,name:'새로 들어옴',items:linked.filter(p=>seen.get(p.id)!==revision(p)),icon:'Folder'},
        {id:4,name:'자동 박제',items:scenes,icon:'Camera'}];
      if (folders.length || linked.length) {
        groups.push({id:6,name:'방송 사진',items:linked,icon:'Folder'});
        const children=new Map();
        for (const p of linked) {
          if (!p.group || p.group==='박제') continue;
          if (!children.has(p.group)) children.set(p.group,[]);
          children.get(p.group).push(p);
        }
        for (const [name,items] of children) groups.push({id:groups.length+1,name,items,icon:'Folder'});
      }
      const active=groups.find(g=>g.id===group) || groups[0];
      group=active.id;
      nav.innerHTML=groups.map(g=>`${g.id===6?'<small>연결한 폴더</small>':''}<button data-group="${g.id}" class="${g.id>6?'subFolder':''}" aria-pressed="${group===g.id}">${ico(g.icon)}<span class="cut">${esc(g.name)}</span>${g.id===4?label('PLUS'):''}<small>${g.items.length}</small></button>`).join('')
        +`<button id="linkFolder">${ico('Folder')}사진 폴더 연결</button>`;
      info.innerHTML=group>=6?`<div class="row folderActions"><span>연결됨 · ${linked.length}장</span><button id="rescanPics">새로고침</button></div>
        ${folders.map((path,i)=>`<div class="between"><span class="cut" title="${esc(path)}">${esc(path)}</span><button data-unlink="${i}">연결 끊기</button></div>`).join('')}
        <small>연결을 끊어도 사진은 지워지지 않아요.</small>`:'';
      rows=active.items.filter(p=>matches(p.name,search.value));
      if(group!==1&&group!==4)rows=ordered(rows);
      cursor=0;
      grid.innerHTML=rows.map(p=>`<div class="tile"><button data-bg="${esc(p.id)}" data-pic="${esc(p.id)}"><span class="bgFrame"><img loading="lazy" alt="" src="${source(p,'thumb')}"></span><span class="cut">${esc(p.name)}</span></button>
        <button data-star="${esc(p.id)}" aria-pressed="${stars.includes(p.id)}" aria-label="${esc(p.name)} 즐겨찾기">${ico('Star')}</button></div>`).join('');
      grid.scrollTop=0;
      mark();
    }
    async function sync(data) {
      if (!ctx.active()) return;
      list=data.backgrounds;
      folders=data.folders??folders;
      if (box.open) render();
      await ctx.refresh();
    }
    nav.onclick=e=>{
      const b=e.target.closest('button');
      if (!b || busy) return;
      if (b.id==='linkFolder') return run(async()=>{
        const path=await window.studioWindow.pickFolder();
        if (!path || !box.open) return;
        const data=await api('/api/backgrounds/folder',{path});
        group=6;search.value='';
        await sync(data);
      },box);
      group=Number(b.dataset.group);
      search.value='';
      render();
    };
    info.onclick=e=>{
      const b=e.target.closest('button');
      if (!b) return;
      run(async()=>{
        if (b.id==='rescanPics') {
          await sync(await api('/api/backgrounds/rescan',{}));
          note.textContent='새로고침했어요 · '+list.filter(p=>p.source==='folder').length+'장';
        } else if (b.hasAttribute('data-unlink')) {
          const data=await api('/api/backgrounds/folder',{path:folders[b.dataset.unlink],remove:true});
          group=0;search.value='';
          await sync(data);
          note.textContent='연결만 끊었어요. 사진은 그대로예요.';
        }
      },box);
    };
    grid.onclick=e=>{
      const b=e.target.closest('button');
      if (!b || busy) return;
      if (b.dataset.star) {
        const id=b.dataset.star;
        const next=stars.includes(id)?stars.filter(x=>x!==id):[...stars,id];
        try {localStorage.setItem(key,JSON.stringify(next));}
        catch {note.textContent='저장하지 못했어요. 한 번 더 해 주세요.';return;}
        stars=next;
        render();paintBar();
        return;
      }
      selected=b.dataset.pic;
      if(group===3)markSeen(list.find(p=>p.id===selected));
      cursor=rows.findIndex(p=>p.id===selected);
      mark();
      if (e.detail>1) use.click();
    };
    search.oninput=render;
    $('#scalePics',box).onclick=()=>grid.classList.toggle('smallPics');
    use.onclick=()=>choose(selected,box);
    $('.shelf',box).onkeydown=e=>{
      if (!rows.length || e.isComposing || e.keyCode===229 || e.target.closest('button:not([data-pic])')) return;
      if (e.target===search && ['ArrowLeft','ArrowRight'].includes(e.key)) return;
      const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols,Enter:0}[e.key];
      if (move===undefined) return;
      e.preventDefault();
      const tiles=grid.querySelectorAll('[data-pic]');
      if (e.target.dataset.pic) cursor=[...tiles].indexOf(e.target);
      cursor=Math.max(0,Math.min(rows.length-1,cursor+move));
      selected=rows[cursor].id;
      tiles[cursor].focus();
      mark();
      if (move===0) use.click(); // Enter만 이동 없이 현재 사진을 적용한다.
    };
    const input=$('#addLocal',box);
    // 목록을 읽는 사이에 고른 사진도 버리지 않고, 다 읽으면 이어서 넣어요.
    const add=async files=>{files=[...files];while(busy&&box.open)await new Promise(r=>setTimeout(r,50));return run(async()=>{
      for (const file of files) {
        if (!file.type.startsWith('image/') || !box.open) continue;
        const data=await addBackground(file);
        selected=data.backgrounds.find(p=>!list.some(old=>p.id===old.id))?.id??selected;
        group=0;search.value='';
        await sync(data);
      }
      input.value='';
    },box);};
    $('#addPhoto',box).onclick=()=>input.click();
    input.onchange=()=>add(input.files);
    box.ondragover=e=>e.preventDefault();
    box.ondrop=e=>{e.preventDefault();add(e.dataTransfer.files);};
    render();
    let version=ctx.current().state.backgroundsVersion;
    const watch=setInterval(()=>{
      const state=ctx.current().state;
      if(!box.open||!ctx.active()||busy||version===state.backgroundsVersion)return;
      version=state.backgroundsVersion;
      list=state.backgrounds||list;folders=state.backgroundFolders||folders;missing.clear();render();
    },1000);
    box.addEventListener('close',()=>clearInterval(watch),{once:true});
    search.focus();
    // 목록을 읽는 동안 창을 닫아도 다른 화면으로 바로 갈 수 있어야 한다.
    void run(async()=>{
      const data=await api('/api/backgrounds');
      if(box.open)await sync(data);
    },box,true);
  }
  if(livePhone)return ()=>{list=ctx.current().state.backgrounds||[];gallery();};
  bar.onclick=e=>{
    const button=e.target.closest('button');
    if (!button || busy) return;
    void choose(button.dataset.bg);
  };
  return (state,image)=>{
    if (list===state.backgrounds&&image===stepImage) return;
    stepImage=image;
    list=state.backgrounds;
    paintBar();
  };
}
