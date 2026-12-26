// 음성 명령(2026-12-23): 켜기 · 단축키 · 할 수 있는 말. 듣고 알아듣는 일은 옛 봇 화면과 같은 본체(desktop/voice-command.cjs)가 이 PC 안에서 해요.
//  켠 것은 옛 화면과 같은 곳(jun-labs)에 있어서 켜 둔 DJ는 그대로 이어져요. 처음에는 꺼져 있고, 꺼져 있으면 듣는 창도 단축키도 만들지 않아요.
//  준비 파일(약 80MB)을 전에 받아 둔 PC에서만 보여요. 여기서는 새로 받지 않아요.
import {allowBotKey,keyLabel,keyOf} from '/bot/v/e31317783c19/keymap.js';
import {labOn,setLab} from '/bot/v/e31317783c19/labs.js';
import {installVoice,onVoiceState,voiceAvailable,voiceCall} from '/bot/v/e31317783c19/voice-ui.js';
import {voiceList} from '/bot/v/e31317783c19/voice-words.js';
import {$,esc,notify} from '/bot/v/e31317783c19/bbang/ui/common.js';
import {chooseKey} from './keys.js';
import {node,put} from './parts.js';

const LAB='voiceCommand',KEY='bot.voiceCommand';
function install(){allowBotKey(KEY);installVoice();}
/** 앱을 켤 때 한 번(munchkin/home/sync.js). 켜 둔 DJ에게만 준비해요. */
export async function startVoice(){
  if(voiceAvailable()&&labOn(LAB)&&(await voiceCall('state')).model?.have)install();
}
/** 설정 › 단축키 칸 */
export async function voiceSettings(body){
  if(!voiceAvailable())return;
  const first=await voiceCall('state');
  if(!first.model?.have||!body.isConnected||$('#mkVoice',body))return;
  const box=node(`<section class="sBlock mkMore" id="mkVoice"><h3>음성 명령</h3><label class="switch"><span>말로 바로 버튼 누르기</span><input type="checkbox"></label>
    <p>켜면 키를 누르는 동안만 마이크를 써요.<br>목소리는 이 PC 안에서만 알아듣고 저장하지 않아요.</p>
    <div class="mkVoiceOn"><div class="sRow between"><b>누르는 동안 듣는 키</b><button type="button" class="soft" data-key><kbd></kbd></button></div><button type="button" class="soft" data-talk></button>
    <p>듣는 동안 한 말은 방송에도 나갈 수 있어요.</p><details><summary>이렇게 말해요</summary><ul>${voiceList().map(w=>`<li><b>${esc(w.label)}</b><span>${w.say.map(x=>`“${esc(x)}”`).join(' · ')}</span></li>`).join('')}</ul><p>끝내기처럼 되돌리기 어려운 일은 5초 뒤에 해요.<br>그사이 “취소”라고 말하면 하지 않아요.</p></details></div></section>`);
  const on=$('input',box),talk=$('[data-talk]',box);
  const paint=s=>{on.checked=labOn(LAB);$('.mkVoiceOn',box).hidden=!on.checked;const k=keyOf(KEY);put($('kbd',box),k?keyLabel(k):'없음');put(talk,['listening','preparing'].includes(s.phase)?'듣는 중…':'누르고 말하기');};
  on.onchange=()=>{
    if(!setLab(LAB,on.checked))notify('저장하지 못했어요. 다시 눌러 주세요.');
    else if(on.checked){install();notify('이제 키를 누르는 동안 마이크를 써요.');}
    paint(first);
  };
  $('[data-key]',box).onclick=()=>chooseKey(KEY,'음성 명령의 키','Ctrl+Alt+C',()=>paint(first));
  // 단추를 누르는 동안만 들어요
  let held=false;
  const down=()=>{if(!held){held=true;void voiceCall('down');}},up=()=>{if(held){held=false;void voiceCall('up');}};
  talk.onpointerdown=e=>{if(e.button)return;talk.setPointerCapture?.(e.pointerId);down();};
  talk.onpointerup=talk.onpointercancel=talk.onblur=up;
  talk.onkeydown=e=>{if(e.key===' '){e.preventDefault();down();}};talk.onkeyup=e=>{if(e.key===' '){e.preventDefault();up();}};
  const off=onVoiceState(s=>{if(!box.isConnected){up();return off();}paint(s);});
  body.append(box);paint(first);
}
