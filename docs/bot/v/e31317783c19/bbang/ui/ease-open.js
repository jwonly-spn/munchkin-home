import {notify,$} from './common.js';
import {features} from './ease-features.js';
import {easeOptions} from './ease-options.js';
import {owner} from './ease-store.js';
import {voiceOptions} from './voice-care.js';
import {openGuard} from './guard.js';
import {chatSettings} from './chat-settings.js';

export async function openEase(ctx,id){
 if(!ctx.connected)return notify('스푼 계정을 먼저 연결해 주세요.');
 const live=ctx.state.broadcast.state!=='idle';
 if(features.some(f=>f.id===id&&f.route==='guard'))return openGuard(ctx,id);
 if(id>=24&&id<=30){
   if(live){
     await ctx.navigate('studio');
     const b=$('#'+({24:'chatSaved',25:'chatMark',28:'chatGifts',30:'chatQuick'}[id]||'chatOptions'));
     if(b&&!b.disabled&&b.getClientRects().length)return b.click();
   }
   return chatSettings(owner(ctx));
 }
 if(id===12)return live?notify('방송모드는 방송을 마치고 바꿀 수 있어요.'):ctx.navigate('settings','1:mode');
 if([8,9,11,23].includes(id)){
   if(live&&[9,23].includes(id)){
     await ctx.navigate('studio');
     if($('#mixer')?.hidden||$('#mixer[data-single]'))$('#mixButton')?.click();
     const b=$(id===9?'#awayNow':'#pressMute');if(b&&!b.disabled){b.focus();return;}
   }
   return voiceOptions(ctx,id);
 }
 if([13,15,21].includes(id)){
   if(live)return id===13?voiceOptions(ctx,id):notify('방송을 마친 뒤 방송 준비에서 열 수 있어요.');
   return ctx.navigate('studio',({13:'listenFirst',15:'pack',21:'easeHistory'})[id]);
 }
 if(id===17||id===18){
   await ctx.navigate('find');
   $('.sFind[open] [data-group="'+(id===17?'pinned':'recent')+'"]')?.click();return;
 }
 return easeOptions(ctx,id);
}
