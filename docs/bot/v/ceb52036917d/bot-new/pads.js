import {btn,esc,icon} from './ui.js';
import {playClip} from '../pc-clip.js';

export function padEvent(deck,n){
 const row=deck.pads[n-1];
 if(!row?.audioData)return null;
 return {source:row.audioData,audioClip:row.audioClip||{start:0},volume:(row.volume??15)*(deck.master??100)/10000};
}
export function padMarkup(deck,index){
 return deck.pads.map((row,i)=>btn('pad:'+i,
  '<small class="between">F'+(i+1)+icon(row?.audioData?'PencilLine':'Plus')+'</small><b>'+esc(row?.audioData?row.fileName||'내 소리':'소리 넣기')+'</b>'+
  (row?.audioData?'<svg class="padWave" aria-hidden="true" viewBox="0 0 220 26" preserveAspectRatio="none"><path/></svg>':''),
  '','soft col','aria-pressed="'+(i===index)+'"')).join('');
}
export function padWave(buffer,clip){
 const first=Math.round((clip?.start||0)*buffer.sampleRate);
 const last=Math.round((clip?.end??buffer.duration)*buffer.sampleRate);
 const data=buffer.getChannelData(0).subarray(first,last);
 const peaks=Array.from({length:44},(_,i)=>{
  let peak=0;
  for(let j=Math.floor(i*data.length/44);j<(i+1)*data.length/44;j+=Math.ceil(data.length/22000)){
   peak=Math.max(peak,Math.abs(data[j]));
  }
  return peak;
 });
 const scale=13/Math.max(.001,...peaks);
 return peaks.map((p,i)=>{
  const h=Math.max(1,Math.round(p*scale));
  return 'M'+(i*5)+' '+(13-h)+'h3v'+(2*h)+'h-3Z';
 }).join('');
}

// 파일을 넣은 칸만 PC의 바로 버튼보다 먼저 처리한다. 원래 방송판 배치는 바꾸지 않는다.
const playing=new Set();
let connection;
function database(){
 return connection??=new Promise((resolve,reject)=>{
  const request=indexedDB.open('jun.bot.soundPads',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('decks');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>{connection=null;reject(Error('효과음판을 열지 못했어요.'));};
 });
}
async function access(profile,deck){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('decks',deck?'readwrite':'readonly'),store=tx.objectStore('decks');
  const request=deck?store.put(deck,profile):store.get(profile);
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(Error('효과음판을 열거나 저장하지 못했어요. PC 저장 공간을 확인해 주세요.'));
 });
}
export async function readPads(api){
 const {profile}=await api('first-choice?welcome=1');
 if(!profile)throw Error('기록을 먼저 연결해 주세요.');
 return {profile,deck:await access(profile)||{pads:Array(8).fill(null),master:100}};
}
export const savePads=(profile,deck)=>access(profile,deck);
// 파일명이 같아도 다른 소리일 수 있어 원본 바이트로 배정을 찾는다.
async function soundHash(data){
 const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function exportPads(deck){
 const pads=[];
 for(const row of deck.pads){
  pads.push(row?.audioData?{hash:await soundHash(row.audioData),volume:row.volume??15,audioClip:row.audioClip||{start:0}}:null);
 }
 return {master:deck.master,pads};
}
export async function resolvePads(assignments,sounds){
 const found=new Map(),wanted=new Set(assignments.pads.filter(Boolean).map(p=>p.hash));
 for(const row of sounds){
  if(!wanted.size)break;
  if(!row?.audioData)continue;
  const hash=await soundHash(row.audioData);
  if(wanted.delete(hash))found.set(hash,row);
 }
 const missing=[];
 const pads=assignments.pads.map((p,i)=>{
  if(!p)return null;
  const row=found.get(p.hash);
  if(!row){missing.push('F'+(i+1));return null;}
  return {audioData:row.audioData,fileName:row.fileName,volume:p.volume,audioClip:p.audioClip};
 });
 return {deck:{master:assignments.master,pads},missing};
}
export async function playPad(api,n){
 const {deck}=await readPads(api);
 const event=padEvent(deck,n);
 if(!event)return false;
 try{await playClip(event,playing);}
 catch(e){if(e.name!=='AbortError')throw Error('효과음 파일과 구간을 확인해 주세요.');}
 return true;
}
globalThis.addEventListener?.('bot-clip-stop',()=>{for(const handle of playing)handle.pause();});
