// 지난 방송의 한 순간을 그림으로 저장해요(2026-12-23, 기록 › 채팅 되짚기 · PLUS). 옛 봇 화면의 [그림 저장]과 같은 그림이에요.
export {endingButton} from './ending.js';
import {notify} from '/bot/v/476f00c527e3/bbang/ui/common.js';
import {node} from './parts.js';

const clock=ms=>[ms/3600000,ms/60000%60,ms/1000%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':');
const words=x=>x.gift?'선물 · '+Number(x.gift).toLocaleString('ko-KR')+'스푼':String(x.message??'');
function draw(items,room,position){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),font=(size,bold)=>(bold?'bold ':'')+size+"px Pretendard,'Malgun Gothic',sans-serif",lines=[];
  g.font=font(24);
  for(const x of items){
    lines.push([clock(x.at-room.started)+'   '+x.name,true]);
    let line='';
    for(const c of words(x)){
      if(c==='\n'||g.measureText(line+c).width>880){lines.push([line]);line='';}
      if(c!=='\n')line+=c;
    }
    lines.push([line]);
  }
  canvas.width=960;canvas.height=164+lines.length*40;
  g.fillStyle='#fff';g.fillRect(0,0,960,canvas.height);
  g.fillStyle='#171c30';g.font=font(30,true);
  g.fillText((room.title||new Date(room.started).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}))+'   '+clock(position),40,64,880);
  lines.forEach(([text,head],i)=>{g.font=font(head?22:24,head);g.fillStyle=head?'#6244d6':'#161c30';g.fillText(text,40,132+i*40,880);});
  return canvas;
}
/** bar: 재생 줄 · now(): {items: 보고 있는 시각까지의 채팅, at: 보고 있는 시각(ms)} */
export function moment(bar,room,now){
  const b=node('<button type="button" class="soft" id="mkMoment" title="보고 있는 시각의 채팅과 후원 여섯 줄을 그림으로 저장해요">그림으로 저장</button>');
  bar.append(b);
  b.onclick=()=>{
    const {items,at}=now();
    if(!items.length)return notify('저장할 채팅이 없어요. 시각을 뒤로 옮겨 주세요.');
    draw(items.slice(-6),room,at).toBlob(blob=>{
      if(!blob)return notify('그림을 만들지 못했어요. 다시 눌러 주세요.');
      const a=document.createElement('a');a.download=`먼치킨-${room.started}-${Math.floor(at/1000)}.png`;a.href=URL.createObjectURL(blob);
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      notify('이 순간을 그림으로 저장했어요. 내려받기 폴더에서 볼 수 있어요.');
    },'image/png');
  };
}
