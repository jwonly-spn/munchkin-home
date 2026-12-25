// 방송 중 PC 저장 공간 알림 한 줄(2026-12-22). 값은 봇 상태(/api/live-bot 의 storage — live-bot.mjs view)에서 온다.
import {look,named,has} from '../look-name.js';
import {api} from '../api.js';
import {notify} from '../ui/common.js';
// 봇일 때만: 스푼 다시 연결 · 매니저 지정 방법(엔진이 trouble.fix 로 알려 줘요)
const own=has.air?null:await import('/bot/v/5b9e5a7f8311/munchkin/home/fixes.js');
export function storageText(s){
  if(s?.text)return s.text;   // 휴대폰 봇: 엔진이 PC 이야기를 뺀 글을 준다(bot-face.mjs webStorage)
  if(s?.held)return `저장하지 못한 후원이 ${s.held}개 있어요. `+(s.full||s.low?`${named('를')} 끄지 말고 필요 없는 PC 파일을 지워 주세요.`:`다시 저장하고 있으니 ${named('를')} 끄지 마세요.`);
  if(s?.away)return `다른 계정으로 방송할 때 받은 후원 ${s.away}개를 아직 저장하지 못했어요. 그 계정으로 바꾸면 저장해요.`;
  if(s?.full)return 'PC 저장 공간이 꽉 찼어요. 필요 없는 파일을 지워 주세요.';
  if(s?.slow)return `통장 저장이 1분 넘게 안 끝나고 있어요. 계속 그대로면 ${named('를')} 껐다가 다시 켜 주세요.`;   // 엔진 runtime.bankSlow(봇, 2026-12-24)
  if(s?.low)return `PC 저장 공간이 ${Number.isFinite(s.freeMb)?s.freeMb.toLocaleString('ko-KR')+'MB':'조금'} 남았어요. 필요 없는 파일을 지워 주세요.`;
  return '';
}
// 봇이 답하지 않거나 일부가 쉴 때의 한 줄(live-bot.mjs botTrouble). '꺼 둔 것'은 DJ가 고른 것일 수 있어 닫을 수 있다.
const offKey=id=>'mumu-bot-off-'+id;
function closedOff(bot){try{return localStorage.getItem(offKey(bot.accountId))==='1';}catch{return false;}}
export function troubleText(bot){
  const t=bot?.trouble;
  return t?.text&&!(t.kind==='off'&&closedOff(bot))?t.text:'';
}
// 방송 화면의 경고 자리(#warnings)에 줄을 하나씩 두고 바뀐 때만 고친다.
function paintLine(box,id,text){
  let line=box.querySelector('#'+id);
  if(!line){
    if(!text)return;
    line=document.createElement('p');line.id=id;line.setAttribute('role','alert');
    line.append(document.createElement('span'));
    box.prepend(line);
  }
  line.hidden=!text;
  if(line.firstChild.textContent!==text)line.firstChild.textContent=text;
  return line;
}
// 줄마다 누를 단추 하나: 꺼진 봇은 전에 쓰던 그대로 켜고, 먼치킨 봇이 맡고 있으면 무무가 이어받는다. 나머지는 저절로 다시 해 본다.
const FIX={
  off:['봇 켜기',bot=>['/api/live-bot',{accountId:bot.accountId,wake:true}]],
  bot:[`${look.name} 봇 쓰기`,()=>['/api/bot-seat',{action:'switch'}]],
  start:['지금 다시',bot=>['/api/live-bot',{accountId:bot.accountId,recheck:true}]],
  module:['지금 다시',bot=>['/api/live-bot',{accountId:bot.accountId,recheck:true}]]
};
function lineButton(line,cls,text){
  let b=line.querySelector('.'+cls);
  if(!b){b=document.createElement('button');b.type='button';b.className=(cls==='botFix'?'primary ':'plain ')+cls;line.append(' ',b);}
  if(b.textContent!==text)b.textContent=text;
  return b;
}
export function paintStorage(root,bot,more){
  const box=root.querySelector('#warnings');if(!box)return;
  const kind=bot?.trouble?.kind,line=paintLine(box,'botNotice',troubleText(bot));
  if(line&&!line.hidden){
    const mine=own?.fixes[bot.trouble.fix],[text,ask]=mine||FIX[kind]||[],fix=lineButton(line,'botFix',text||''),close=lineButton(line,'botClose','닫기');
    fix.hidden=!text;close.hidden=kind!=='off';
    fix.onclick=async()=>{
      if(mine)return ask(more||{});
      fix.disabled=true;
      try{
        const r=await api(...ask(bot));
        if(kind==='bot'&&r.blocked)notify(r.error||(has.air?`먼치킨 봇을 닫으면 ${look.name} 봇이 저절로 이어받아요.`:own.blocked));
        else if(kind==='off')notify('봇을 켰어요. 전에 쓰던 인사와 명령어를 그대로 써요.');
      }catch(e){notify(e.message);}
      finally{fix.disabled=false;}
    };
    close.onclick=()=>{try{localStorage.setItem(offKey(bot.accountId),'1');}catch{}line.hidden=true;};
  }
  paintLine(box,'storageNotice',storageText(bot?.storage));
}
