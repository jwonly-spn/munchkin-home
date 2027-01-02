// 최초 박제판 일꾼(방송 관리 본 창에서만 돈다 — manager.js): 엔진이 낸 배사 일(GET f/firstboard/job)을 가져가(claim) 그림을 그려 넘긴다(push).
// 엔진은 캔버스가 없어 그림을 그리지 못한다. 박제판 화면·방송판 칸·송출 봇 칸의 [배사로 올리기]와 "칸이 채워지면 저절로"가 모두 이 일꾼을 거친다.
// 2초마다 작은 답(일이 없으면 {job:null})만 묻는다. 그림은 판의 그림 번호(art)가 같으면 다시 받지 않는다. 같은 일은 엔진이 한 번만 내준다(claim).
// 추억앨범 일(2026-11-03, 개인용 먼치킨만 — 엔진이 album 을 붙여 줄 때만): 이름이 적힌 박제판을 큰 그림(긴 쪽 2560)·작은 그림(긴 쪽 720) JPEG 로 그려
//  album-push 로 넘긴다(올리기는 엔진이 한다). 배사 일과 따로 돈다.
import {loadImage,renderBoard,backgroundBytes,tallBoard,toBlob,blobBase64,BG_MAX_SIDE} from './firstboard-draw.js';

export const ALBUM_FULL_SIDE=2560,ALBUM_THUMB_SIDE=720;
const images=new Map();// 판 번호 → {art, img}
async function boardImage(api,board){
 const c=images.get(board.id);if(c&&c.art===board.art)return c.img;
 const a=await api('f/firstboard/art?id='+encodeURIComponent(board.id)),img=await loadImage(a.data);
 images.clear();images.set(board.id,{art:a.rev,img});return img;
}
let busy=false,albumBusy=false;
// 지금 나와 있는 일을 한 번 한다(박제판 화면이 [배사로 올리기]를 누른 뒤 바로 부른다 — 2초를 기다리지 않게). → 한 일이 있으면 true
export async function runBackgroundJob(api,{answer=null,tall=false}={}){
 if(busy)return false;busy=true;
 try{
  const {job}=answer||await api('f/firstboard/job');if(!job)return false;
  const c=await api('f/firstboard/claim',{id:job.id});if(!c?.ok)return false;
  // tall 이 함수면 배경까지 세로로 새로 그린 판을 먼저 써요(못 그리면 정사각형 판의 위아래를 채워요)
  const phone=typeof tall==='function'?await tall(c.board,c.fills).catch(()=>null):null;
  const canvas=phone||await renderBoard({image:await boardImage(api,c.board),board:c.board,fills:c.fills,maxSide:BG_MAX_SIDE});
  await api('f/firstboard/push',{id:job.id,...await backgroundBytes(tall&&!phone?tallBoard(canvas):canvas)});
  return true;
 }finally{busy=false;}
}
// 긴 쪽을 side 까지 줄인 사본(그림이 더 작으면 그대로)
function scaled(canvas,side){
 const k=Math.min(1,side/Math.max(canvas.width,canvas.height));if(k>=1)return canvas;
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(canvas.width*k));c.height=Math.max(1,Math.round(canvas.height*k));
 const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(canvas,0,0,c.width,c.height);return c;
}
// 추억앨범 일 한 번: 가져가기 → 그리기(이름 적힌 판) → 큰 그림·작은 그림 → 넘기기. → 한 일이 있으면 true
export async function runAlbumJob(api,album){
 if(albumBusy||!album?.id)return false;albumBusy=true;
 try{
  const c=await api('f/firstboard/album-claim',{id:album.id});if(!c?.ok)return false;
  const canvas=await renderBoard({image:await boardImage(api,c.board),board:c.board,fills:c.fills,maxSide:ALBUM_FULL_SIDE});
  const full=await toBlob(canvas,'image/jpeg',0.9),small=scaled(canvas,ALBUM_THUMB_SIDE),thumb=await toBlob(small,'image/jpeg',0.82);
  await api('f/firstboard/album-push',{id:album.id,full:await blobBase64(full),thumb:await blobBase64(thumb),w:canvas.width,h:canvas.height});
  return true;
 }finally{albumBusy=false;}
}
let timer=null;
export function startFirstBoardAgent({api,every=2000}){
 if(timer)return;
 timer=setInterval(()=>{void(async()=>{
  const answer=await api('f/firstboard/job');
  if(answer?.album)void runAlbumJob(api,answer.album).catch(()=>{});
  if(answer?.job)await runBackgroundJob(api,{answer});
 })().catch(()=>{});},every);
}
