import {api} from '../api.js';
import {ask,dialog,esc,notify} from '../ui/common.js';
import {has} from '../look-name.js';
import {ALL_CELLS,cellName,cardWidth,cardHeight,newSceneId,SCENE_MAX,withBox} from '../../board-scenes.js';

export function cells(layout,content,cards){
 const scene=layout?.scenes?.find(s=>s.id===(layout.studio||layout.current))||layout?.scenes?.[0];
 const choices=(layout?.scenes||[]).map(s=>'<button class="soft" data-do="scene" data-id="'+esc(s.id)+'" aria-pressed="'+(s===scene)+'">'+esc(s.name)+'</button>').join('');
 const tile=(key,c)=>{
  if(!c)return '';
  return '<h3>'+esc(c.title)+'</h3>'+c.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+
   c.acts.map(a=>'<button class="soft" data-do="card" data-key="'+esc(key)+'" data-id="'+esc(a.id)+'" data-subject="'+esc(c.subject||'')+'" data-confirm="'+esc(a.confirm||'')+'">'+esc(a.label)+'</button>').join('');
 };
 for(const [id,title] of [['running','진행 중'],['starts','바로 시작']]){
  const entries=Object.entries(cards).filter(([,c])=>id==='running'?c.state==='live':c.state==='idle'&&c.acts.some(a=>['start','chosung','updown'].includes(a.id)));
  content[id]='<h3>'+title+'</h3>'+(entries.map(([key,c])=>tile(key,c)).join('')||'<p>지금은 없어요.</p>');
 }
 // null 은 이 화면에 없는 칸이라 자리도 두지 않아요(모바일의 놓친 질문). 빈 글은 '대기 중'이에요.
 const selected=(scene?.cards||Object.keys(content).map(k=>[k,'l'])).filter(([k])=>content[k]!==null);
 const grid=selected.map(card=>{
  const key=card[0],body=key.startsWith('f:')?tile(key.slice(2),cards[key.slice(2)]):content[key];
  return '<section style="grid-column:span '+cardWidth(card)+';'+(cardHeight(card)?'height:'+cardHeight(card)+'px':'')+'">'+(body||'<h3>'+esc(cellName(key))+'</h3><p>대기 중</p>')+'</section>';
 }).join('');
 return '<div class="muSceneTabs">'+choices+'<button class="soft" data-do="layout">장면 편집</button></div><div class="muScene">'+grid+'</div>';
}

export async function boardAction(button,valid,refresh){
 const {do:op,id,key,subject,confirm}=button.dataset;
 const path='/api/bot/f/board/layout';
 if(op==='card'){
  if(confirm&&!await ask('실행할까요?',confirm,'실행'))return;
  if(!valid())return;
  const r=await api('/api/bot/cards/act',{key,act:id,subject});notify(r.done||'실행했어요.');return;
 }
 const {layout}=await api(path);
 if(!valid())return;
 if(op==='scene')return api(path,{layout:{...layout,studio:id}});
 const {scenes}=layout;
 let scene=scenes.find(s=>s.id===(layout.studio||layout.current))||scenes[0];
 const box=dialog('상황판 장면 편집','<div class="pStack"></div><p role="alert"></p>','pEditor pDialog muSceneEditor');
 const root=box.querySelector('.pStack');
 const btn=(a,text)=>'<button class="soft" data-cmd="'+a+'">'+text+'</button>';
 function draw(){
  const available=ALL_CELLS.filter(([key])=>!scene.cards.some(c=>c[0]===key)&&!(has.mobile&&key==='miss'));
  root.innerHTML='<label class="pField">장면<select name="scene">'+scenes.map((s,i)=>'<option value="'+i+'" '+(s===scene?'selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></label>'+
   '<label class="pField">장면 이름<input name="name" maxlength="20" value="'+esc(scene.name)+'"></label>'+
   '<div class="muSceneTabs">'+btn('new','새 장면')+btn('copy','복제')+(scenes.length>1?btn('remove','장면 빼기'):'')+'</div>'+
   scene.cards.map((c,i)=>'<div class="pRow"><strong>'+esc(cellName(c[0]))+'</strong>'+
    '<label class="pField">너비 (1~12칸)<input type="number" min="1" max="12" name="w" data-i="'+i+'" value="'+cardWidth(c)+'"></label>'+
    '<label class="pField">높이 (0은 자동)<input type="number" min="0" name="h" data-i="'+i+'" value="'+cardHeight(c)+'"></label>'+
    (i?btn('up-'+i,'위로'):'')+(i+1<scene.cards.length?btn('down-'+i,'아래로'):'')+btn('drop-'+i,'빼기')+'</div>').join('')+
   (available.length?'<select aria-label="추가할 칸" name="cell">'+available.map(([k,t])=>'<option value="'+k+'">'+esc(t)+'</option>').join('')+'</select>'+btn('add','칸 추가'):'')+btn('save','장면 저장');
 }
 root.oninput=e=>{
  const {name,value,dataset}=e.target;
  if(name==='name')scene.name=value;
  if(name==='w'||name==='h')scene.cards[dataset.i]=withBox(scene.cards[dataset.i],{[name]:Number(value)});
 };
 root.onchange=e=>{if(e.target.name==='scene'){scene=scenes[+e.target.value];draw();}};
 root.onclick=async e=>{
  const b=e.target.closest('[data-cmd]');if(!b||box.busy||!valid())return;
  const [cmd,num]=b.dataset.cmd.split('-'),i=Number(num);
  box.busy=true;
  try{
   if(cmd==='save'){
    const fresh=await api(path);
    if(!valid()||!box.open)return;
    await api(path,{layout:{...fresh.layout,scenes,studio:scene.id,current:scenes.some(s=>s.id===layout.current)?layout.current:scene.id}});
    box.close();await refresh();notify('장면을 저장했어요.');return;
   }
   if(cmd==='new'||cmd==='copy'){
    if(scenes.length>=SCENE_MAX)throw Error('장면을 '+SCENE_MAX+'개까지 만들 수 있어요.');
    scene={id:newSceneId(scenes),name:cmd==='copy'?(scene.name+' 복사').slice(0,20):'새 장면',cards:cmd==='copy'?structuredClone(scene.cards):[['nums','l']]};scenes.push(scene);
   }else if(cmd==='remove'){
    if(!await ask('장면을 뺄까요?',scene.name,'빼기'))return;
    scenes.splice(scenes.indexOf(scene),1);scene=scenes[0];
   }else if(cmd==='add')scene.cards.push([root.querySelector('[name=cell]').value,'m']);
   else if(cmd==='drop')scene.cards.splice(i,1);
   else scene.cards.splice(i+(cmd==='up'?-1:1),0,scene.cards.splice(i,1)[0]);
   draw();
  }catch(e){box.querySelector('[role=alert]').textContent=e.message;}
  finally{box.busy=false;}
 };
 draw();
}
