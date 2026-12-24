// 먼치킨 봇의 작은 창 아래 칸(2026-12-23 고른 시안): ‘지금 1등’ 한 줄 + [힌트 주기] · [끝내기]. 무무는 이 파일의 값을 쓰지 않아요.
//  무무에서 단추가 없던 글 놀이에도 되는 단추만 더해요. 놀이마다 끄기는 놀이 화면 맨 윗줄의 [작은 창] 하나로 해요.
import {esc} from './common.js';
const end=(label='끝내기')=>({op:'stop',label,sure:true});
const run=(name,args)=>['f/playroom/run',{name,args}];
const EXTRA={
 chosung:{list:v=>[{op:'hint',label:'힌트 주기',now:true,off:v?.hint!==true},end()],act:op=>op==='hint'?['f/games/hint',{}]:['f/games/stop',{game:'chosung'}]},
 updown:{list:()=>[end()],act:()=>['f/games/stop',{game:'updown'}]},
 balance:{list:()=>[end()],act:()=>['f/balance/stop',{}]},
 teams:{list:()=>[end()],act:()=>['f/teams/end',{}]},
 auction:{list:()=>[end('여기서 낙찰')],act:()=>['f/auction/end',{}]},
 bid:{list:()=>[end('여기서 낙찰')],act:()=>run('!후원경매',['종료'])}
};
/** 단추: 무무에 있으면 그대로, 글 놀이는 위의 것. */
export const botActions=(id,v,on)=>!on?[]:EXTRA[id]?EXTRA[id].list(v):(v?.actions||[]);
export const botAct=(id,op)=>EXTRA[id]?.act(op)||null;
/** 아래 한 줄. 아직 1등이 없으면 비워요. 이름이 길면 이름만 줄어요. */
export function botLead(id,v,on){
 if(!on)return null;
 if(v?.lead)return id==='teams'?{who:v.lead,what:'팀이 앞서요'}:{who:v.lead+'님',what:'지금 1등'};
 if(id==='typing'&&v?.rows?.[0]?.name)return {who:v.rows[0].name+'님',what:'지금 1등'};
 return v?.more?{who:'',what:v.more}:null;
}
/** 창 안의 글(시안의 104px 칸). words: 글로 하는 놀이라 큰 글자와 시간 막대만. 아니면 무무 그림 오른쪽의 글.
 *  wait: 그림이 아직 결과를 안 보여 줬을 때의 글(글이 먼저 결과를 말하지 않게). */
export function botInfo({id,v,wait,words,left,total,lead}){
 const main=String(wait??v?.main??''),sub=wait==null?lead?`${lead.who} ${lead.what}`.trim():v?.sub||(v?.sides||[]).map(s=>s.name+' '+s.value).join(' · '):'';
 const small=sub?`<p class="gpSub" title="${esc(sub)}">${esc(sub)}</p>`:'';
 if(!words)return `<p class="gpMain" title="${esc(main)}">${esc(main)}</p>`+small;
 const letters=[...main],tiles=id==='chosung'&&letters.length<=9;
 return (tiles?`<p class="gpCho" aria-label="${esc(main)}">${letters.map(c=>c.trim()?`<b>${esc(c)}</b>`:'<i></i>').join('')}</p>`:`<p class="gpBig" data-long="${letters.length>12}" title="${esc(main)}">${esc(main)}</p>`)+small
  +(left!=null&&total>0?`<i class="gpTime"><i style="width:${Math.round(Math.min(1,left/total)*100)}%"></i></i>`:'');
}
