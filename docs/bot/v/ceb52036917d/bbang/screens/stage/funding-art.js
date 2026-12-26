// 같은 화면을 두 번 열어도 금고마다 다른 빛을 참조해요.
let serial=0;
export const vaultKey=()=>'vault'+(++serial);
export function vault(share,id){
 const metal=(key,colors)=>`<linearGradient id="${id+key}" x2=".65" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
 const paint=k=>'url(#'+id+k+')';
 const coins=[0,1,2].map(i=>Array.from({length:i+4},(_,j)=>`<g transform="translate(${109+i*76} ${294-j*14})"><ellipse cy="6" rx="35" ry="11" fill="#9a541f"/><ellipse rx="35" ry="11" fill="${paint('gold')}" stroke="#ffe3a2" stroke-width="2"/><ellipse rx="26" ry="7" fill="none" stroke="#b37431"/></g>`).join('')).join('');
 return `<svg class="vault" viewBox="0 0 380 380" aria-hidden="true"><defs>
 ${metal('rim',['#d7f2ed','#68898f','#38515b','#8db2b2','#2d4652'])}
 ${metal('door',['#829da6','#485f69','#344955','#21323e'])}
 ${metal('gold',['#fff6c2','#ffc566','#ffe6a0','#d78832'])}
 <radialGradient id="${id}hub" cx=".32" cy=".24" r=".8"><stop stop-color="white"/><stop offset=".32" stop-color="#94f5d2"/><stop offset=".78" stop-color="#377e79"/><stop offset="1" stop-color="#183738"/></radialGradient>
 </defs><rect x="17" y="22" width="346" height="346" rx="32" fill="#08191f"/>
 <rect x="17" y="14" width="346" height="346" rx="32" fill="${paint('rim')}" stroke="#b0cdcd"/>
 <rect x="28" y="25" width="324" height="324" rx="24" fill="#091d21" stroke="#162b32" stroke-width="6"/>
 ${share>=1?coins+`<path fill="${paint('gold')}" d="M190 110l10 29 28 10-28 10-10 29-10-29-28-10 28-10Z"/>`:''}
 <g class="door"><rect x="34" y="31" width="312" height="312" rx="21" fill="${paint('door')}" stroke="#abc3c4" stroke-width="5"/>
 ${[61,319].flatMap(x=>[60,314].map(y=>`<circle cx="${x}" cy="${y}" r="8" fill="${paint('rim')}" stroke="#172f39" stroke-width="2"/>`)).join('')}
 <g class="wheel" transform="translate(190 187)">
 <circle r="101" fill="#152934" stroke="${paint('rim')}" stroke-width="9"/><circle r="88" fill="none" stroke="#89a7a8" stroke-width="6" stroke-dasharray="2 9.06"/>
 ${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0V-71" stroke="#87e9cd" stroke-linecap="round" stroke-width="11"/>`).join('')}
 <circle r="34" fill="${paint('hub')}" stroke="#a3d7ca" stroke-width="3"/></g></g></svg>`;
}
