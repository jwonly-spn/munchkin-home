const defaults={assist:true,warnMuted:true,awayPost:false,awayText:'잠시 자리를 비울게요. 곧 돌아올게요!',holdKey:'',takeSeconds:10,remember:true,saveHistory:true,focus:false,recover:true,preview:true};
export const owner=ctx=>ctx?.state?.bridge?.account?.id??ctx?.bot?.accountId;
const storageKey=(ctx,name)=>'mumu.ease.'+owner(ctx)+'.'+name;
export function readEase(ctx,name,otherwise){
 try{const value=JSON.parse(localStorage.getItem(storageKey(ctx,name)));return value??otherwise;}catch{return otherwise;}
}
export function saveEase(ctx,name,value){
 if(!owner(ctx))throw Error('스푼 계정을 먼저 연결해 주세요.');
 try{localStorage.setItem(storageKey(ctx,name),JSON.stringify(value));}
 catch{throw Error('설정을 저장하지 못했어요. 남은 공간을 확인해 주세요.');}
}
export const preferences=ctx=>({...defaults,...readEase(ctx,'choices',{})});
export const patchPrefs=(ctx,patch)=>saveEase(ctx,'choices',{...preferences(ctx),...patch});

export function rememberMenu(ctx,name,pin=false){
 const key=pin?'pinned':'recent',data=readEase(ctx,key,[]);
 if(!pin&&!preferences(ctx).remember)return;
 const same=n=>n.replace(/^키우기 시즌 \d+$/,'키우기'),list=data.filter(n=>same(n)!==same(name)); // 시즌이 바뀌어 이름이 달라져도 같은 메뉴예요
 if(!pin||list.length===data.length)list.unshift(name);
 saveEase(ctx,key,pin?list:list.slice(0,10));
}
export const isEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fields=['micVolume','pcVolume','micMuted','pcMuted','micMono','duck'];
export const portableAudio=settings=>Object.fromEntries(fields.filter(k=>k in settings).map(k=>[k,settings[k]]));
export function changes(next,previous){
 const labels={micVolume:'마이크 크기',pcVolume:'PC 소리 크기',micMuted:'마이크 음소거',pcMuted:'PC 음소거',micMono:'마이크 모노',duck:'말할 때 음악 줄이기',lockMic:'마이크 고정',focus:'집중 모드',warnMuted:'음소거 알림',awayPost:'자리 비움 공지',awayText:'자리 비움 문구',holdKey:'꾹 눌러 끄기',takeSeconds:'미리 듣는 시간',remember:'최근 사용 기록',preview:'결과 미리보기',recover:'작성 중 복원',assist:'챗봇 설정 도움',device:'마이크',title:'제목',topic:'주제',tags:'태그',notice:'공지',type:'공개 범위',goal:'목표',options:'방송 옵션',background:'배경'};
 return Object.keys(labels).filter(k=>!isEqual(next[k],previous[k])).map(k=>labels[k]);
}
export function historyPush(ctx,kind,before,after){
 if(!preferences(ctx).saveHistory||isEqual(before,after))return;
 const at=Date.now(),rows=readEase(ctx,'history',[]),last=rows[0];
 if(last&&last.kind===kind&&at-last.at<3500&&isEqual(last.after,before)){before=last.before;rows.shift();}
 const fields=changes(after,before);
 if(fields.length)rows.unshift({kind,at,before,after,fields});
 saveEase(ctx,'history',rows.slice(0,30));
}
let last;
export function syncHistory(ctx){
 const settings=ctx.state?.inputMixer?.settings;
 if(!owner(ctx)||!settings){last=null;return;}
 const next={id:owner(ctx),audio:{...portableAudio(settings),lockMic:!!settings.lockMic},prefs:preferences(ctx)};
 if(last?.id===next.id&&next.prefs.saveHistory&&last.prefs.saveHistory){
   historyPush(ctx,'audio',last.audio,next.audio);
   historyPush(ctx,'prefs',last.prefs,next.prefs);
 }
 last=next;
}
