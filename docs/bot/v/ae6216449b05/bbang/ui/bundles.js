import {api} from '../api.js';
import {$,ask,dialog,esc,notify,toggle} from './common.js';
import {isEqual,changes,historyPush,owner,preferences,portableAudio,readEase,saveEase,patchPrefs} from './ease-store.js';
import {scopes} from '../screens/draft.js';

const currentDraft=d=>structuredClone(Object.fromEntries(['title','tags','topic','notice','device','type','planKey','goal','options'].filter(k=>Object.hasOwn(d,k)).map(k=>[k,d[k]])));
const selected=state=>state.backgrounds?.find(row=>row.selected)?.id;
const paths=ctx=>'/api/bot/contents?dj='+owner(ctx)+'&room=0';
function show(data){
 const d=data.draft||data;
 return '<div class="easePreview"><b>'+esc(d.title||'제목 없음')+'</b> · '+esc(scopes[d.type])+'<p>'+esc(d.notice||'공지 없음')+'</p><small>'+esc(d.device||'마이크를 골라 주세요.')+
 (data.audio?' · 마이크 '+(data.audio.micMuted?'꺼짐':data.audio.micVolume+'%')+' · PC '+(data.audio.pcMuted?'꺼짐':data.audio.pcVolume+'%'):'')+'</small>'+
 (data.profile?'<small>봇과 놀이 · '+esc(data.profile.name)+'</small>':'')+'</div>';
}
export function mountBundles(ctx,draft,draw,save,lock){
 const id=owner(ctx);
 const collect=()=>({...currentDraft(draft),background:selected(ctx.current().state)});
 let prior=collect(),timer;
 const check=()=>{if(!ctx.active()||owner(ctx.current())!==id||ctx.current().state.broadcast.state!=='idle')throw Error('방송이나 계정이 바뀌었어요.');};
 function mark(){
   clearTimeout(timer);timer=null;
   const d=collect();
   if(isEqual(d,prior))return;
   try{
     historyPush(ctx,'draft',prior,d);
     if(preferences(ctx).recover)saveEase(ctx,'recovery',{at:Date.now(),draft:d});
   }catch(e){notify(e.message);}
   prior=d;
 }
 function schedule(){clearTimeout(timer);timer=setTimeout(mark,450);}
 function complete(){clearTimeout(timer);timer=null;try{saveEase(ctx,'recovery',null);}catch{}}
 function restore(next){
   check();const scope=draft.type;
   Object.assign(draft,currentDraft(next));draw(scope===1&&draft.type===1);
   for(const field of ['device','options','topic'])save(field);
   mark();
 }
 async function apply(item){
   check();lock(true);
   const original=collect();
   const before=portableAudio(ctx.current().state.inputMixer.settings);
   const rollback=[];
   let switched;
   try{
     if(item.background&&item.background!==original.background&&!ctx.current().state.backgrounds?.some(b=>b.id===item.background))throw Error('저장한 배경을 찾지 못했어요. 배경을 다시 골라 주세요.');
     if(item.draft.device&&item.draft.device!==draft.device){
       const result=await api('/api/devices');
       if(!result.devices.includes(item.draft.device))throw Error('저장한 마이크가 없어요. 연결을 확인해 주세요.');
     }
     if(item.profile){
       const profiles=await api(paths(ctx));
       if(!profiles.profiles.some(p=>p.id===item.profile.id))throw Error('연결한 봇과 놀이 설정이 없어요. 다시 저장해 주세요.');
     }
     check();
     if(item.audio&&!isEqual(item.audio,before)){
       await api('/api/input-mixer',{...portableAudio(item.audio),requireIdle:true});rollback.push(()=>api('/api/input-mixer',{...before,requireIdle:true}));
     }
     check();
     if(item.background&&item.background!==original.background){
       await api('/api/backgrounds/select',{id:item.background});
       if(original.background)rollback.push(()=>api('/api/backgrounds/select',{id:original.background}));
     }
     check();
     if(item.profile)switched=await api(paths(ctx),{action:'switch',id:item.profile.id});
     restore(item.draft);
     return switched?.warnings?.length?'설정을 불러왔어요. 봇 설정에서 겹치는 명령어를 확인해 주세요.':'불러왔어요. 공개 범위와 소리를 확인해 주세요.';
   }catch(error){
     for(const undo of rollback.reverse())try{check();await undo();}catch{throw Error('일부 설정이 바뀌었어요. 마이크와 배경을 확인해 주세요.');}
     throw error;
   }finally{lock(false);await ctx.refresh().catch(()=>{});}
 }
 function open(){
   const items=readEase(ctx,'bundles',[]);
   const box=dialog('저장한 방송 설정','<p>방송 준비와 소리 크기, 봇과 놀이 설정을 함께 불러와요. 방송모드에서 고른 소리는 유지해요. 공개 범위가 바뀌면 초대 명단은 새로 골라요.</p>'+
     items.map((r,i)=>'<div class="easeItem"><b>'+esc(r.name)+'</b><button class="soft" data-load="'+i+'">불러오기</button><button class="plain" aria-label="'+esc(r.name)+' 보관 해제" data-forget="'+i+'">빼기</button></div>').join('')+
     '<details '+(items.length?'':'open')+'><summary>지금 설정 저장</summary><label>이름<input maxlength="20" placeholder="예) 밤 음악 방송"></label>'+
     '<label>봇과 놀이<select id="choice"><option value="">지금 설정 유지</option></select></label><small id="groupHelp"></small>'+
     '<div class="buttons row"><button id="savePack" class="primary">저장</button></div></details>','easeBox');
   const choice=$('#choice',box),input=$('input',box),button=$('#savePack',box);
   button.disabled=true;
   api(paths(ctx)).then(r=>{
     if(!box.open)return;
     choice.add(new Option('현재 봇과 놀이도 새로 저장','new'));
     for(const p of r.profiles)choice.add(new Option(p.name,p.id));
     choice.value='new';
     $('#groupHelp',box).textContent='저장한 봇과 놀이는 놀이의 설정 묶음에서 바꿀 수 있어요.';
   }).catch(()=>{$('#groupHelp',box).textContent='봇 설정에 연결하지 못했어요. 방송 준비와 소리만 저장해요.';}).finally(()=>{button.disabled=false;});
   let busy=false;
   box.onclick=async e=>{
     const b=e.target.closest('button');if(!b||busy)return;
     const item=items[b.dataset.load];
     busy=true;
     try{
       check();
       if(item){
         if(preferences(ctx).preview){
           const info=dialog(item.name,show(item)+'<p>마이크와 배경, 선택한 설정이 바뀌어요.</p><div class="buttons row"><button class="primary">적용</button></div>','easeBox');
           $('.primary',info).onclick=()=>info.close('apply');
           if(!await new Promise(r=>info.addEventListener('close',()=>r(info.returnValue==='apply'),{once:true})))return;
         }
         const message=await apply(item);box.close();notify(message);
       }else if(b.dataset.forget!=null){
         if(!await ask('이 프리셋을 뺄까요?','봇과 놀이의 설정 묶음은 그대로 남아요.','빼기'))return;
         items.splice(+b.dataset.forget,1);saveEase(ctx,'bundles',items);box.close();open();
       }else if(b===button){
         const name=input.value.trim();
         if(!name){input.focus();return notify('이름을 적어 주세요.');}
         const old=items.find(r=>r.name===name);
         const reuse=choice.value==='new'&&[...choice.options].find(o=>o.value&&o.value!=='new'&&o.textContent===name);
         if((old||reuse)&&!await ask('같은 이름에 저장할까요?',name+(reuse?' · 같은 이름의 기존 봇과 놀이 묶음을 연결해요. 그 묶음의 내용은 유지돼요.':''),'저장'))return;
         check();
         const state=ctx.current().state;
         let profile=null;
         if(reuse)profile={id:reuse.value,name};
         else if(choice.value==='new'){
           const r=await api(paths(ctx),{action:'create',name});
           const row=r.profiles.find(p=>p.name===name);
           if(!row)throw Error('봇과 놀이를 저장하지 못했어요.');
           profile={id:row.id,name};
         }else if(choice.value)profile={id:choice.value,name:choice.selectedOptions[0].textContent};
         saveEase(ctx,'bundles',[{name,draft:currentDraft(draft),audio:portableAudio(state.inputMixer.settings),background:selected(state),profile},...items.filter(r=>r!==old)]);
         box.close();notify('방송 설정을 저장했어요.');
       }
     }catch(error){notify(error.message);}finally{busy=false;}
   };
 }
 const header=$('#prepare .prep12',ctx.root);
 header.insertAdjacentHTML('beforeend','<div class="row prepTools"><button id="pickSound" class="soft" title="마이크만 보낼지, PC 소리도 같이 보낼지 골라요">방송모드</button><button id="pack" class="soft" title="제목 · 소리 · 봇 · 놀이 설정을 한 번에 저장하고 불러와요">저장한 방송 설정</button><button id="easeHistory" class="plain">되돌리기</button></div>');
 $('#pickSound').onclick=()=>{
   if($('#sound').hidden)return notify('일반 방송을 고르면 보낼 소리를 정할 수 있어요.');
   if($('#extras').hidden)$('#more').click();
   $('#mode [aria-pressed=true]')?.focus({preventScroll:true});$('#sound').scrollIntoView({block:'start'});
 };
 $('#pack').onclick=open;$('#easeHistory').onclick=()=>history(ctx.current(),apply);
 const pending=preferences(ctx).recover&&readEase(ctx,'recovery',null);
 if(pending?.draft&&!isEqual(currentDraft(pending.draft),currentDraft(draft))){
   header.insertAdjacentHTML('afterend','<div class="easeItem" id="recoverPending">쓰던 내용이 있어요.<button class="soft">이어 쓰기</button><button class="plain">닫기</button></div>');
   const host=$('#recoverPending');
   $('button',host).onclick=()=>{restore(pending.draft);host.remove();notify('쓰던 제목과 공지, 방송 설정을 불러왔어요.');};
   $('button:last-child',host).onclick=()=>{complete();host.remove();};
 }
 return {schedule,complete,checkBackground(state){if(selected(state)!==prior.background&&!timer)schedule();},dispose(){if(timer)mark();clearTimeout(timer);},apply};
}

export function history(ctx,apply){
 const rows=readEase(ctx,'history',[]);
 const box=dialog('설정 변경 이력','<p>방송 준비, 소리와 편의 설정의 최근 변경 30개를 보관해요. 방송 전 원하는 상태로 되돌릴 수 있어요.</p>'+
 toggle('saveHistory','변경 이력 남기기',preferences(ctx).saveHistory)+
 (rows.map((r,i)=>'<div class="easeItem"><span>'+esc(r.fields.join(' · '))+'<small>'+new Date(r.at).toLocaleString('ko-KR')+'</small></span><button class="soft" data-undo="'+i+'">되돌리기</button></div>').join('')||'<p>아직 바꾼 설정이 없어요.</p>'),'easeBox');
 $('#saveHistory',box).onchange=e=>{patchPrefs(ctx,{saveHistory:e.target.checked});};
 box.onclick=async e=>{
   const b=e.target.closest('[data-undo]');if(!b||b.disabled)return;
   const row=rows[b.dataset.undo];
   if(ctx.state.broadcast.state!=='idle')return notify('방송을 마치고 되돌릴 수 있어요.');
   const diff=Object.keys(row.before).filter(k=>!isEqual(row.before[k],row.after[k]));
   const values=Object.fromEntries(diff.map(k=>[k,row.before[k]]));
   if(!diff.length)return notify('되돌릴 변경이 없어요.');
   const pretty=v=>typeof v==='boolean'?(v?'켬':'끔'):(typeof v==='object'?'묶음':String(v??'없음'));
   const summary=diff.map(k=>changes({[k]:row.before[k]},{[k]:row.after[k]})[0]+' · '+pretty(row.after[k])+' → '+pretty(row.before[k])).join('\n');
   if(!await ask('이렇게 되돌릴까요?',summary,'되돌리기'))return;
   if(ctx.state.broadcast.state!=='idle'||!box.open)return;
   b.disabled=true;
   try{
     if(row.kind==='audio')await api('/api/input-mixer',{...values,requireIdle:true});
     else if(row.kind==='prefs')patchPrefs(ctx,values);
     else if(apply)await apply({draft:values,background:values.background});
     else return notify('방송 준비에서 되돌리기를 눌러 주세요.');
     box.close();await ctx.refresh();notify('설정을 되돌렸어요.');
   }catch(error){notify(error.message);}finally{b.disabled=false;}
 };
}
