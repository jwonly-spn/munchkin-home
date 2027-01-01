// 설정 화면의 단추와 한 줄 — settings.js 와 settings-keys.js 가 같이 쓴다.
export const button=(op,name,cls='soft')=>'<button class="'+cls+'" data-op="'+op+'">'+name+'</button>';
export const row=(name,desc='',action='')=>'<div class="between sRow"><div class="grow"><b>'+name+'</b>'+(desc?'<small>'+desc+'</small>':'')+'</div>'+action+'</div>';
