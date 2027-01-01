// 키우기 화면: 봇·무무가 같이 쓰는 public/kiugi-home/ 을 봇 메뉴와 잇는다.
import {icon} from './ui.js';
import {mountKiugiHome,PLACES} from '../kiugi-home/index.js';
import {seasonLine} from '../kiugi-home/views.js';

const KEY='jun.bot.petTab';
// 0.39 까지의 탭 번호(키우기 홈·몬스터·냥·시즌과 영토·설정·기록·명령어)와 방 대항전 칸 이름. 없어진 자리는 홈이나 방 대항전 탭으로 연다.
const OLD=['home','pets','pets','home','set','home','cmd'],BATTLE={log:'war',commands:'cmd',setup:'war'};
const known=p=>PLACES.some(([k])=>k===String(p).split(':')[0]);
const current=p=>/^[0-6]$/.test(p)?OLD[p]:known(p)?String(p):'';
// 앞의 api(route, body) 를 공용 부품의 api(method, path, body) 로 바꾼다
export const petApi=api=>(method,path,body)=>method==='GET'?api(path):api(path,body??{});
// 옛 저장값(jun.bot.petTab, pet:3, pet:1:2)도 새 자리로 연다. 자리가 없으면 지난번에 보던 탭, 방 대항전 메뉴는 방 대항전 탭.
export function petPlace({key='kiugi',kind,saved=''}={}){
 const m=/^pet:([a-z0-6]+(?::dex)?)/.exec(kind||''),from=m&&current(m[1]);
 if(from)return from;
 if(key==='battle')return BATTLE[kind]||'war';
 return current(saved??'')||'home';
}
export function mountPets({api,view,key,kind,navigate,toast,openPerson,isCurrent,onPetPlace,onPetState}){
 let saved='';try{saved=localStorage.getItem(KEY);}catch{}
 const place=petPlace({key,kind,saved});
 const root=document.createElement('div');root.className='kiugiHome';view.replaceChildren(root);
 onPetPlace?.(place.split(':')[0],true);
 const openSite=typeof window.studioWindow?.openKiugi==='function'?()=>window.studioWindow.openKiugi():undefined;
 const home=mountKiugiHome({root,api:petApi(api),icon,go:navigate,toast,openPerson,openSite,isCurrent,place,duel:true,
  onState:s=>onPetState?.(seasonLine(s)),
  onPlace:p=>{try{localStorage.setItem(KEY,p);}catch{}onPetPlace?.(p);}});
 return home.dispose;
}
