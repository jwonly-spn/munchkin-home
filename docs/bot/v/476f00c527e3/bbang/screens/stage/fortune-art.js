// 운세 화면의 그림. 종이 네 장의 무늬예요(120×116). 그림만 바꾸려면 여기만 고치면 돼요.
export const star=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const rays=n=>Array.from({length:n},(_,i)=>`<path d="M60 ${i%2?20:14}V28" transform="rotate(${i*360/n} 60 58)"/>`).join('');
export const art={
 day:`<g fill="none" stroke="currentColor" stroke-width="1.6">${rays(16)}<circle cx="60" cy="58" r="24"/></g><path fill="currentColor" d="M68 40a19 19 0 1 0 8 30 22 22 0 0 1-8-30Z"/>`,
 match:`<g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="45" cy="58" r="25"/><circle cx="75" cy="58" r="25"/></g><path fill="currentColor" d="M60 73c-9-7-13-12-13-17a7 7 0 0 1 13-4 7 7 0 0 1 13 4c0 5-4 10-13 17Z"/>`,
 air:`<g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="60" cy="58" r="33"/><path d="M42 53a18 18 0 0 0 36 0M60 71v12M50 83h20"/></g><rect x="51" y="34" width="18" height="30" rx="9" fill="currentColor"/>`,
 tarot:`<g fill="none" stroke="currentColor" stroke-width="1.6"><path d="M60 18 74 48l32 10-32 10-14 30-14-30-32-10 32-10Z"/><circle cx="60" cy="58" r="8"/></g>`
};
