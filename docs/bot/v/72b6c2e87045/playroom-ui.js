const titles={music:'PC 음악 제어',rank:'월간 DJ 순위',fish:'낚시와 어항',typing:'타자 대결',clock:'예약·반복 메시지',reaction:'리액션 뽑기',slides:'방송 배경 슬라이드',russian:'러시안 룰렛',bid:'후원 경매'};
const hints={
 music:'멜론이나 유튜브 뮤직에서 먼저 음악을 틀어 주세요. Windows 미디어 키를 받는 앱만 움직여요. 여러 앱이 열려 있으면 다른 앱이 반응할 수 있어요.',
 rank:'10분 간격으로 내 공개 순위를 확인해요. 검색은 스푼 공개 목록에서 최대 1만 명까지 확인해요. 이번 달 순위가 바뀌면 채팅으로 알려요.',
 fish:'세 마리마다 낚싯대가 3단계까지 자라요. 단계만큼 던져 가장 큰 한 마리를 잡아요. 미끼가 있으면 20cm 더 커져요.',
 clock:'이 PC 시각을 기준으로 해요. 봇을 끄거나 방송이 끝나면 예약을 확인해 주세요.',
 slides:'LIVE에서 등록한 사진을 골라 순서를 정해요. PC 송출 중에만 바뀌어요.',
 bid:'시작 뒤 들어온 후원을 합쳐요. 동점은 먼저 도달한 분이 이겨요. 포인트 입찰과 별개예요.',
 russian:'여섯 칸 중 한 칸에 걸리면 탈락하고 다시 장전해요. 마지막 한 명이 모인 포인트를 모두 받아요.',
};
export async function render({plan,preview,broadcastBusy,root,api,escape:e,head,toast,isCurrent,navigate,changed,saved}){
 const [data,res]=await Promise.all([api('f/playroom/state'),api('settings')]);
 if(!isCurrent())return;
 const group='playroomSettings',draft=structuredClone({...res.defaults[group],...res.settings[group]});
 let revision=res.groupRevisions[group],busy=false,dirty=false;
 const keys=[...new Set(data.commands.map(r=>r[0]))].sort((a,b)=>Number(b==='russian')-Number(a==='russian'));
 const links=[['games','초성퀴즈'],['ox','OX 퀴즈'],['balance','밸런스 게임'],['roulette','룰렛'],['misc','주사위'],['kiugi',Date.now()<Date.parse('2027-01-01T00:00:00+09:00')?'키우기 시즌 2':'키우기 시즌 3'],['funding','펀딩'],['catchmind','캐치마인드',1],['life','인생게임',1],['pick','추억의 뽑기판',1],['lucky','럭키 드로우',1],['teams','팀 대항전',1],['battle','방 대항전']];
 const locked=k=>data.locked?.includes(k);
 const showLock=k=>broadcastBusy?.()?toast('잠긴 기능이에요. 설정은 그대로 남아 있어요.'):preview(links.some(([id])=>id===k)?k:'playroom');

 let selected=keys.find(k=>window.junPlayKind===k||location.hash==='#'+k)||keys.find(k=>draft.on[k])||keys[0];
 delete window.junPlayKind;
 root.innerHTML=head('방송 놀이')+'<div class="playroom"></div>';
 const box=root.querySelector('.playroom');
 function mark(){dirty=true;changed();box.querySelector('[data-save]').disabled=false;}
 async function save(){
  if(busy)return;
  busy=true;box.inert=true;
  try{
   const r=await api('settings',{group,value:draft,groupRevisions:{[group]:revision}});
   revision=r.groupRevisions[group];dirty=false;saved();toast('방송 놀이 설정을 저장했어요.');return true;
  }catch(err){toast(err.message);return false;}
  finally{busy=false;box.inert=false;}
 }
 const remove=i=>`<button data-remove="${i}" aria-label="${i+1}번째 줄 빼기">빼기</button>`;
 function roundHtml(){
  const g=data.russian;
  const open=data.liveStart&&(!data.running||!draft.on.russian);
  return `<div class="pr-top"><strong>${g.started?'진행 중':'참가'} ${g.count} / ${g.limit??draft.limit}명</strong><span>모인 포인트 ${g.total.toLocaleString('ko-KR')}</span></div>
   ${g.rows.length?'<div class="pr-status">'+e(g.rows.join('\n'))+'</div>':''}
   <div class="pr-row"><button class="primary" data-game="!시작" ${g.started||!open&&(!data.running||!draft.on.russian||g.count<2)?'disabled':''}>${open&&g.count<2?'참가 받기':'시작'}</button>
    ${g.count?'<button data-game="cancel-russian">중단하고 돌려주기</button>':'<span>두 명부터 시작할 수 있어요.</span>'}</div>`;
 }
 function details(){
  if(selected==='russian')return `<div class="pr-row pr-options">
   <label>참가 포인트 <input type="number" min="0" step="1" data-rule="stake" value="${draft.stake??0}"></label>
   <label>최대 인원 <input type="number" min="2" step="1" data-rule="limit" value="${draft.limit??10}"></label></div>
   <p>0포인트로도 참가할 수 있어요. 설정을 바꾸면 다음 판부터 적용해요.<br>연결이 끊기거나 방송이 끝나면 참가 포인트를 돌려드려요.</p>
   <div data-round>${roundHtml()}</div>`;
  if(selected==='music')return '<div class="pr-row">'+['이전','재생','다음','정지'].map(key=>'<button data-media="'+key+'" '+(!draft.on.music?'disabled':'')+'>'+(key==='재생'?'재생 / 일시정지':key)+'</button>').join('')+'</div>';
  if(selected==='rank')return '<div class="pr-row"><select aria-label="월간 순위 종류"><option value="choice">초이스</option><option value="like">좋아요</option><option value="time">방송 시간</option></select><input data-term placeholder="닉네임 또는 @고유닉"><button data-search '+(!draft.on.rank?'disabled':'')+'>순위 찾기</button></div><div class="pr-status" data-found></div>';

  if(selected==='reaction')return draft.reactions.map((r,i)=>`<div class="pr-row"><input aria-label="리액션 ${i+1}" placeholder="뽑히면 보낼 문구" data-field="text" data-i="${i}" value="${e(r.text)}"><button data-audio="${i}">${e(r.fileName||'소리 선택')}</button>${r.audioData?`<button data-silent="${i}">소리 빼기</button>`:''}${remove(i)}</div>`).join('')+'<button data-add>문구와 소리 추가</button>';
  if(selected==='slides')return `<label>자동 전환 간격 <input type="number" min="0" data-seconds value="${draft.seconds}"> 초 (0이면 명령으로만)</label>
   <div class="pr-row">${data.pictures.map((r,i)=>`<button data-pic="${i}"><img width="54" height="44" alt="" src="/api/backgrounds/${encodeURIComponent(r.id)}/image"> + ${e(r.name)}</button>`).join('')||'방송 배경에서 사진을 먼저 추가해 주세요.'}</div>
   ${draft.slides.map((id,i)=>`<div class="pr-row"><b>${i+1}. ${e(data.pictures.find(r=>r.id===id)?.name||'사진 확인 필요')}</b>${i?`<button data-up="${i}">위로</button>`:''}${remove(i)}</div>`).join('')}`;
  if(selected==='clock')return '<button data-go="entry">저장한 반복 문구</button> <button data-go="misc">타이머 설정</button>';
  return '';
 }
 function draw(){
  const on=draft.on[selected]===true;
  const game=selected==='russian',progress=game?data.russian.history:data.progress?.[selected]||[];
  box.innerHTML=`<div class="pr-top"><strong>게임 바로 가기</strong><button class="primary" data-save ${dirty?'':'disabled'}>저장</button></div>
   <div class="pr-links">${links.filter(([id])=>id!=='catchmind'||window.top?.document?.querySelector('.tools-catch')).map(([id,title,paid])=>'<button data-link="'+id+'">'+title+(paid&&plan?.plus===false?' · 잠김':'')+'</button>').join('')}</div>
   <div class="pr-layout"><div class="pr-list">${keys.map(k=>`<button data-kind="${k}" aria-pressed="${selected===k}">${titles[k]}<small>${locked(k)?'잠김':draft.on[k]?'켜짐':'꺼짐'}</small></button>`).join('')}</div>
   <section class="pr-main"><div class="pr-top"><h2>${titles[selected]}</h2><button data-switch role="switch" aria-checked="${on}" class="${on?'primary':''}">${on?'켜짐':'꺼짐'}</button></div>
   ${hints[selected]?`<p>${hints[selected]}</p>`:''}
   ${game?details():''}
   <div class="${game?'pr-instructions':''}">${data.commands.filter(([k])=>k===selected).map(([,cmd,desc,admin])=>`<div class="pr-cmd"><b>${e(cmd)}</b> ${admin==='DJ'?'DJ만':admin?'진행자':''}<div>${e(desc)}</div></div>`).join('')}
   </div>${game?'':details()+'<p>진행자는 DJ와 이벤트 권한이 있는 매니저예요.</p>'}
   <div class="pr-top"><b>${game?'최근 결과':selected==='fish'?'PC에 쌓인 기록':'이번 방송'}</b><button data-refresh>새로 고침</button></div>
   <div class="pr-status" data-records>${e([...progress,...(game?[]:data.status)].join('\n')||(game||data.running?'아직 진행 기록이 없어요.':'방송에 연결하면 채팅 명령을 받아요.'))}</div>
   </section></div>`;
  if(locked(selected))box.querySelector('.pr-main').innerHTML=`<h2>${titles[selected]} · 잠김</h2><p>${hints[selected]||'채팅에서 함께하는 놀이예요.'}</p><div class="pr-blur" aria-hidden="true">${data.commands.filter(([k])=>k===selected).map(([,cmd,desc])=>'<div class="pr-cmd">'+e(cmd)+'　'+e(desc)+'</div>').join('')}</div>${broadcastBusy?.()?'<p>방송을 마친 뒤 설정에서 확인해 주세요.</p>':'<button data-preview>이용권 보기</button>'}`;
 }
 const rows=()=>selected==='reaction'?draft.reactions:draft.slides;
 box.oninput=({target:t})=>{
  if(t.dataset.rule)draft[t.dataset.rule]=t.valueAsNumber;
  else if(t.dataset.field)rows()[t.dataset.i][t.dataset.field]=t.value;
  else if(t.hasAttribute('data-seconds'))draft.seconds=t.valueAsNumber;else return;
  mark();
 };
 box.onclick=async ev=>{
  const b=ev.target.closest('button');if(!b||busy)return;
  const d=b.dataset,r=rows();
  if('preview' in d)return showLock('playroom');
  if(d.link){
   if(plan?.plus===false&&links.find(([id])=>id===d.link)?.[2])return showLock(d.link);
   if(d.link!=='catchmind')return navigate(d.link);
   const button=window.top.document.querySelector('.tools-catch');
   if(button){
    window.parent.document.querySelector('dialog.live-editor[open]')?.close();
    button.click();
   }
   return;
  }
  if(d.media||'search' in d){
   b.disabled=true;
   try{
    if(d.media)toast((await api('f/playroom/music',{key:d.media})).message);
    else{
     const found=box.querySelector('[data-found]');found.textContent='공개 순위를 확인하고 있어요.';
     const result=await api('f/playroom/rank',{type:box.querySelector('select').value,term:box.querySelector('[data-term]').value});
     found.textContent=[result.month+'  '+result.checked+'명 확인'+(result.partial?' (일부)':''),...result.rows.map(r=>r.rank+'위  '+r.nickname+(r.tag?'  @'+r.tag:'')),...(!result.rows.length?['일치하는 DJ가 없어요.']:[])].join('\n');
    }
   }catch(err){toast(err.message);const found=box.querySelector('[data-found]');if(found)found.textContent='';}
   finally{b.disabled=false;}
   return;
  }
  if(d.game){
   busy=true;b.disabled=true;
   try{
    const open=d.game==='!시작'&&data.liveStart&&(!data.running||!draft.on.russian);
    toast((await api('f/playroom/run',{name:d.game})).message);
    Object.assign(data,await api('f/playroom/state'));
    if(open){
     const latest=await api('settings');
     revision=latest.groupRevisions[group];draft.on.russian=true;
    }
   }
   catch(err){toast(err.message);}finally{busy=false;}
  }
  else if(d.kind)selected=d.kind;
  else if(d.go)return navigate(d.go);
  else if('refresh' in d){try{Object.assign(data,await api('f/playroom/state'));}catch(err){toast(err.message);}}
  else if('save' in d)await save();
  else if('switch' in d){
   const before=!!draft.on[selected];draft.on[selected]=!before;
   if(dirty)mark();else if(!await save())draft.on[selected]=before;
  }else if('audio' in d){
   const file=document.createElement('input');file.type='file';file.accept='audio/*';
   file.onchange=()=>{
    const f=file.files[0];if(!f)return;const reader=new FileReader(),row=r[d.audio];
    reader.onload=()=>{row.audioData=reader.result;row.fileName=f.name;mark();draw();};
    reader.onerror=()=>toast('소리 파일을 읽을 수 없어요.');reader.readAsDataURL(f);
   };return file.click();
  }else{
   if('silent' in d){delete r[d.silent].audioData;delete r[d.silent].fileName;}
   if('remove' in d)r.splice(+d.remove,1);
   if('add' in d)r.push({text:''});
   if('pic' in d)r.push(data.pictures[d.pic].id);
   if('up' in d){const i=+d.up;[r[i-1],r[i]]=[r[i],r[i-1]];}
   mark();
  }
  draw();
 };
 draw();
 async function poll(){
  if(!isCurrent()||!box.isConnected)return;
  if(!busy&&!locked('russian')&&selected==='russian'&&draft.on.russian){
   try{
    const next=await api('f/playroom/round');
    if(!busy&&selected==='russian'&&JSON.stringify(next)!==JSON.stringify({running:data.running,russian:data.russian})){
     Object.assign(data,next);
     box.querySelector('[data-round]').innerHTML=roundHtml();
     box.querySelector('[data-records]').textContent=data.russian.history.join('\n')||'아직 진행 기록이 없어요.';
    }
   }catch{}
  }
  setTimeout(poll,1500);
 }
 setTimeout(poll,1500);
}
