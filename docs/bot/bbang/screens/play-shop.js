import {ask,esc,notify} from '../ui/common.js';
import {has} from '../look-name.js';
import {readTheme,saveTheme} from '../../desk-theme.js';
import {readDock,writeDock} from '../../desk-dock-store.js';
import {makeShareCode,readShareCode} from '../../desk-share.js';
import {newSceneId,SCENE_MAX} from '../../board-scenes.js';

const kinds={theme:'테마',layout:'배치',commands:'내 명령어',sounds:'효과음',flows:'자동화',starter:'시작 세트'};
export async function shop({request,input,button,check,panel}){
 const send=(path,data)=>request('f/mkshop/'+path,data);
 const board=layout=>request('f/board/layout',layout?{layout}:undefined);
 async function apply(client){
  const shared=client?.layout?.code?readShareCode(client.layout.code):{};
  const before={},theme=client?.theme||shared.theme;
  if(shared.board?.scenes?.length){
   const {layout}=await board();
   before.board=structuredClone(layout);
   for(const s of shared.board.scenes){
    if(layout.scenes.length>=SCENE_MAX){notify('상황판 장면을 더 넣을 자리가 없어요.');break;}
    layout.scenes.push({id:newSceneId(layout.scenes),name:(s.name+' (받음)').slice(0,20),cards:s.cards});
   }
   await board(layout);
  }
  if(theme){before.theme=readTheme();saveTheme({...before.theme,...theme});}
  if(shared.dock){before.dock=readDock();writeDock(shared.dock);}
  return before;
 }
 async function publish(){
  const pick=await send('pick');
  const parts=['commands','sounds','flows'];
  const choices=parts.map(k=>'<h3>'+kinds[k]+'</h3>'+pick[k].map((x,i)=>check(k+i,x.trigger||x.name||x.title,false)).join('')).join('');
  panel('묶음 올리기',input('authorName','표시할 이름')+input('title','묶음 이름')+input('note','설명')+
   '<label class="pField">종류<select name="kind">'+Object.entries(kinds).map(([key,title])=>'<option value="'+key+'">'+title+'</option>').join('')+'</select></label>'+
   choices+check('theme','시작 세트에 테마 넣기')+check('layout','시작 세트에 배치 넣기')+button('put','공개할 내용 확인'),async(k,v,y,box)=>{
    const kind=v('kind'),data={kind,title:v('title'),note:v('note'),authorName:v('authorName')},summary=[];
    for(const part of parts)if(kind===part||kind==='starter'){
     const items=pick[part].filter((_,i)=>y(part+i));
     data[part]=items.map(x=>part==='commands'?x.trigger:x.id);
     summary.push(...items.map(x=>x.trigger||x.name||x.title));
    }
    if(kind==='theme'||kind==='starter'&&y('theme')){data.theme=readTheme();summary.push('테마');}
    if(kind==='layout'||kind==='starter'&&y('layout')){data.layoutCode=makeShareCode({board:(await board()).layout,dock:readDock()});summary.push('배치');}
    if(!summary.length)throw Error('공유할 항목을 골라 주세요.');
    if(!await ask('가게에 공개할까요?',[data.authorName,data.title,data.note,...summary,'선택한 명령어의 답변과 소리 파일도 공개돼요.'].join('\n'),'공개하기'))return;
    await send('put',data);box.close();notify('묶음을 올렸어요.');
   });
 }
 async function list(kind='all',sort='new',page=0){
  const mine=kind==='mine';
  const data=await send(mine?'mine':'list?kind='+kind+'&sort='+sort+'&page='+page);
  panel('먼치킨 가게','<div class="row" style="flex-wrap:wrap">'+Object.entries({all:'전체',...kinds,mine:'내 묶음'}).map(([key,text])=>button('kind-'+key,(kind===key?'✓ ':'')+text)).join('')+'</div>'+
   button('sort',sort==='new'?'인기순 보기':'최신순 보기')+button('put','내 설정 공유')+
   (data.items.map((x,i)=>button('item-'+i,x.title+' · '+(kinds[x.kind]||'묶음'))).join('')||esc(data.message||'등록된 묶음이 없어요.'))+
   (page?button('prev','이전'):'')+(data.more?button('next','다음'):''),async(k,v,y,box)=>{
    const [act,index]=k.split('-');
    if(act==='put')return publish();
    if(act!=='item'){
     await list(act==='kind'?index:kind,act==='sort'?(sort==='new'?'pop':'new'):sort,act==='next'?page+1:act==='prev'?page-1:0);
     box.close();return;
    }
    const {id,title}=data.items[index],info=await send('get',{id});
    panel(title,info.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+button('apply','가져오기')+button('like','좋아요')+
     (mine?button('del','가게에서 내리기'):input('why','신고 이유')+button('report','신고하기')),async(action,read,yes,d)=>{
      if(action==='apply'){
       if(!await ask('설정을 가져올까요?',info.lines.join('\n'),'가져오기'))return;
       const r=await send('apply',{id});
       let before;
       try{before=await apply(r.client);}catch(e){if(r.undo)await send('undo',{token:r.undo});throw e;}
       if((r.undo||Object.keys(before).length)&&await ask('설정을 적용했어요.',r.lines.join('\n'),'되돌리기','확인')){
        // 휴대폰에는 엔진 글이 말하는 백업을 꺼낼 길이 없어요. 할 수 있는 일로 바꿔 말해요
        if(r.undo)await send('undo',{token:r.undo}).catch(e=>{throw has.mobile&&/백업/.test(e.message)?Error('그사이 설정이 바뀌어서 되돌리지 못했어요. 가져온 것은 봇의 내 명령어와 자동화에서 지워 주세요.'):e;});
        if(before.board)await board(before.board);
        if('dock' in before)writeDock(before.dock);
        if(before.theme)saveTheme(before.theme);
        // 창이 닫힌 뒤에 알려요. 먼저 알리면 알림이 이 창 안에 붙어 창과 함께 사라져요
        d.close();notify('되돌렸어요.');return;
       }
       d.close();return;
      }
      if(!await ask(({like:'좋아요를 보낼까요?',del:'가게에서 내릴까요?',report:'신고할까요?'})[action],title,'확인'))return;
      await send(action,{id,why:read('why')});d.close();notify('반영했어요.');
      if(action==='del'){box.close();await list('mine');}
     });
   });
 }
 await list();
}
