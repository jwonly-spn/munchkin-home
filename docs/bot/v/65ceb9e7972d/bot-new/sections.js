import {preferences,preferencePages} from './preferences.js';
import {commands,flows} from './commands.js';
import {audio} from './audio.js';
import {btn,esc,icon} from './ui.js';
import {badge} from '../plan-ui.js';
import {records} from './records.js';

const mounts={...Object.fromEntries(preferencePages.map(key=>[key,preferences])),manual:commands,hotkeys:commands,flows,sound:audio,quickdeck:audio,report:records,diagnosis:records,album:records};
export const sectionPage=key=>Object.hasOwn(mounts,key);
export function links(items,current){
 return items.map(([id,title,tier])=>btn(id,'<span>'+esc(title)+(tier?badge(tier):'')+'</span>'+icon(['compare','replay','vault'].includes(id)?'ExternalLink':'ChevronRight'),'','between '+(id===current?'soft accent':''),'aria-pressed="'+(id===current)+'"')).join('');
}
export async function mountSection(ctx){
 const {view,host,key,renderSection,isCurrent,navigate,tools,toast}=ctx;
 const form=document.createElement('div'),stops=[];
 form.className='crowdForm sectionForm';form.dataset.screen=key;
 host.host.append(form);
 const $=s=>view.querySelector(s);
 const watch=(node,draw,options={childList:true})=>{
  const observer=new MutationObserver(draw);
  observer.observe(node,options);stops.push(()=>observer.disconnect());draw();
 };
 const render=async(page=key,target=form,onPreview)=>{
  const stop=await renderSection(page,target,isCurrent,onPreview);
  if(typeof stop==='function'){if(isCurrent())stops.push(stop);else stop();}
  return isCurrent();
 };
 const frame=(rail,body='<slot></slot>',cls='')=>{
  view.innerHTML='<div class="grow uGrid sectionGrid '+cls+'">'+(rail?'<section class="panel col uRail">'+rail+'</section>':'')+
   '<section class="panel uBody">'+body+'</section></div>';
 };
 let action,ready=false;
 view.onclick=async e=>{
  if(!ready)return;
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  try{
   if(a.startsWith('@'))await tools.show(a.slice(1));
   else if(!action||!await action(a))await navigate(a);
  }catch(err){toast(err.message);}
 };
 try{
  action=await mounts[key]({...ctx,form,render,frame,watch,$,links,stops});
  ready=true;
 }catch(err){for(const stop of stops)stop();throw err;}
 return ()=>{for(const stop of stops)stop();};
}
