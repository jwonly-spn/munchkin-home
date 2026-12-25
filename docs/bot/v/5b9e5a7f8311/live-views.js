// 확정한 LIVE 화면의 구조와 아이콘. 계정·방송 값은 화면을 열 때 채운다.
const icons = [
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:30rem" viewBox="0 0 24 24"><circle cx="8" cy="18" r="4"></circle><path d="M12 18V2l7 4"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:25rem" viewBox="0 0 24 24"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:31rem" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><rect height="14" rx="2" width="20" x="2" y="3"></rect><line x1="8" x2="16" y1="21" y2="21"></line><line x1="12" x2="12" y1="17" y2="21"></line></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M16.247 7.761a6 6 0 0 1 0 8.478"></path><path d="M19.075 4.933a10 10 0 0 1 0 14.134"></path><path d="M4.925 19.067a10 10 0 0 1 0-14.134"></path><path d="M7.753 16.239a6 6 0 0 1 0-8.478"></path><circle cx="12" cy="12" r="2"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M12 8V4H8"></path><rect height="12" rx="2" width="16" x="4" y="8"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:20rem" viewBox="0 0 24 24"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"></path></svg>`,
`<svg viewBox="0 0 24 24"><path d="M12 3.6c-5.3 0-9.6 3.4-9.6 7.6 0 2.7 1.8 5.1 4.5 6.4l-.95 3.45c-.08.3.26.55.52.38l4.08-2.7c.47.05.96.08 1.45.08 5.3 0 9.6-3.4 9.6-7.6S17.3 3.6 12 3.6z" fill="currentColor"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:14rem" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M12 19v3"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><rect height="13" rx="3" width="6" x="9" y="2"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"></path><path d="M20 2v4"></path><path d="M22 4h-4"></path><circle cx="4" cy="20" r="2"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"></path><path d="M14 2v5a1 1 0 0 0 1 1h5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"></path><path d="M2 13h10"></path><path d="m9 16 3-3-3-3"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M12 8V4H8"></path><rect height="12" rx="2" width="16" x="4" y="8"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="m21 21-4.34-4.34"></path><circle cx="11" cy="11" r="8"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M16.247 7.761a6 6 0 0 1 0 8.478"></path><path d="M19.075 4.933a10 10 0 0 1 0 14.134"></path><path d="M4.925 19.067a10 10 0 0 1 0-14.134"></path><path d="M7.753 16.239a6 6 0 0 1 0-8.478"></path><circle cx="12" cy="12" r="2"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M12 8V4H8"></path><rect height="12" rx="2" width="16" x="4" y="8"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2"></path><rect height="8" rx="1" width="8" x="14" y="2"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><path d="M16 3.128a4 4 0 0 1 0 7.744"></path><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><circle cx="9" cy="7" r="4"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M5 21v-6"></path><path d="M12 21V3"></path><path d="M19 21V9"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="m7 15 5 5 5-5"></path><path d="m7 9 5-5 5 5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M8 2v4"></path><path d="M16 2v4"></path><rect height="18" rx="2" width="18" x="3" y="4"></rect><path d="M3 10h18"></path><path d="M8 14h.01"></path><path d="M12 14h.01"></path><path d="M16 14h.01"></path><path d="M8 18h.01"></path><path d="M12 18h.01"></path><path d="M16 18h.01"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M13 21h8"></path><path d="m15 5 4 4"></path><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:15rem" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"></path><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"></path><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"></path><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M12 7v14"></path><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"></path><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"></path><rect height="4" rx="1" width="18" x="3" y="7"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><line x1="6" x2="10" y1="11" y2="11"></line><line x1="8" x2="8" y1="9" y2="13"></line><line x1="15" x2="15.01" y1="12" y2="12"></line><line x1="18" x2="18.01" y1="10" y2="10"></line><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><rect height="20" rx="2" ry="2" width="14" x="5" y="2"></rect><path d="M12 18h.01"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:14rem" viewBox="0 0 24 24"><path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"></path><path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"></path><path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"></path><circle cx="12" cy="12" r="10"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M12 13V2l8 4-8 4"></path><path d="M20.561 10.222a9 9 0 1 1-12.55-5.29"></path><path d="M8.002 9.997a5 5 0 1 0 8.9 2.02"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:20rem" viewBox="0 0 24 24"><path d="M16.247 7.761a6 6 0 0 1 0 8.478"></path><path d="M19.075 4.933a10 10 0 0 1 0 14.134"></path><path d="M4.925 19.067a10 10 0 0 1 0-14.134"></path><path d="M7.753 16.239a6 6 0 0 1 0-8.478"></path><circle cx="12" cy="12" r="2"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:14rem" viewBox="0 0 24 24"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:15rem" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"></path><path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"></path><path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"></path><circle cx="12" cy="12" r="10"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M12 19v3"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><rect height="13" rx="3" width="6" x="9" y="2"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><rect height="14" rx="2" width="20" x="2" y="3"></rect><line x1="8" x2="16" y1="21" y2="21"></line><line x1="12" x2="12" y1="17" y2="21"></line></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M2 10v3"></path><path d="M6 6v11"></path><path d="M10 3v18"></path><path d="M14 8v7"></path><path d="M18 5v13"></path><path d="M22 10v3"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:14rem" viewBox="0 0 24 24"><rect height="18" rx="2" width="18" x="3" y="3"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M10 5H3"></path><path d="M12 19H3"></path><path d="M14 3v4"></path><path d="M16 17v4"></path><path d="M21 12h-9"></path><path d="M21 19h-5"></path><path d="M21 5h-7"></path><path d="M8 10v4"></path><path d="M8 12H3"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"></path><path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"></path><path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"></path><circle cx="12" cy="12" r="10"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M12 8V4H8"></path><rect height="12" rx="2" width="16" x="4" y="8"></rect><path d="M2 14h2"></path><path d="M20 14h2"></path><path d="M15 13v2"></path><path d="M9 13v2"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"></path><path d="M2 6h4"></path><path d="M2 10h4"></path><path d="M2 14h4"></path><path d="M2 18h4"></path><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:17rem" viewBox="0 0 24 24"><path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"></path><circle cx="12" cy="13" r="3"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="M15 3h6v6"></path><path d="m21 3-7 7"></path><path d="m3 21 7-7"></path><path d="M9 21H3v-6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:15rem" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><path d="M16 3.128a4 4 0 0 1 0 7.744"></path><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><circle cx="9" cy="7" r="4"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:15rem" viewBox="0 0 24 24"><path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"></path><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"></path><path d="M8 6v8"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M12 7v14"></path><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"></path><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"></path><rect height="4" rx="1" width="18" x="3" y="7"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:20rem" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:21rem" viewBox="0 0 24 24"><path d="M18 5h4"></path><path d="M20 3v4"></path><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" x2="9.01" y1="9" y2="9"></line><line x1="15" x2="15.01" y1="9" y2="9"></line></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M5 12h14"></path><path d="M12 5v14"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="m5 12 7-7 7 7"></path><path d="M12 19V5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:16rem" viewBox="0 0 24 24"><path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:14rem" viewBox="0 0 24 24"><path d="M5 12h14"></path><path d="M12 5v14"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6h4"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><path d="M16 3.128a4 4 0 0 1 0 7.744"></path><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><circle cx="9" cy="7" r="4"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M12 7v14"></path><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"></path><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"></path><rect height="4" rx="1" width="18" x="3" y="7"></rect></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="m18 15-6-6-6 6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M12 4v16"></path><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"></path><path d="M9 20h6"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><rect height="18" rx="2" ry="2" width="18" x="3" y="3"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:18rem" viewBox="0 0 24 24"><path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"></path><path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"></path><path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"></path><circle cx="12" cy="12" r="10"></circle></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:19rem" viewBox="0 0 24 24"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`,
`<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" style="--sz:23rem" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6h4"></path></svg>`,
`<svg fill="none" preserveAspectRatio="none" viewBox="0 0 640 78">
<path d="M2 7H638 M2 35H638 M2 64H638 M4 3V65 M63 3V65 M122 3V65 M181 3V65 M240 3V65 M299 3V65 M358 3V65 M417 3V65 M476 3V65 M535 3V65 M594 3V65" opacity=".22" stroke="currentColor"></path>
<g stroke-linecap="round" stroke-linejoin="round" stroke-width="3">
<path d="M4 55L23 49 42 51 62 36 82 38 103 44 123 33 143 30 163 36 183 24 203 32 223 21 243 26 265 20 288 16 315 21 340 11 380 24 416 19 457 14 489 21 530 12 559 23 590 14 637 9" stroke="var(--accent)"></path>
<path d="M4 59L23 55 42 42 62 49 82 46 103 53 123 47 143 38 163 43 183 39 203 42 223 34 243 38 265 26 288 32 315 25 340 36 380 41 416 30 457 41 489 36 530 32 559 38 590 28 637 26" stroke="var(--ok)"></path>
</g></svg>`
];
export const screens = {
2:`<header class="intro"><div><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row steps"><span class="current"><em>1</em>먼치킨 로그인</span><i></i><span class=""><em>2</em>스푼 연결</span><i></i><span class=""><em>3</em>기능 선택</span></div>
<div class="row end"><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button></div></header><main class="introarea">
<section class="onboard">
<div class="art stage"><img alt="" class="" src="../desktop/launcher/art/live.webp"/>
<div class="caption">먼치킨 LIVE 시작하기<small>로그인하고 스푼 계정을 연결한 다음 쓸 기능을 골라요.</small></div></div>
<div class="stack pane login"><h1>먼치킨 로그인</h1><p>먼치킨 회원 정보와 이용권을 확인해요.</p><div class="login-path"><b>먼치킨 로그인</b><span>스푼 연결</span></div>
<button class="btn big kakao" type="button">${icons[12]}카카오로 로그인</button>
<div class="or">또는 먼치킨 아이디로</div><input aria-label="먼치킨 아이디" aria-describedby="login-status" class="field" placeholder="먼치킨 아이디" type="text"></input><input aria-label="비밀번호" aria-describedby="login-status" class="field" placeholder="비밀번호" type="password"></input>
<label class="row auto"><input type="checkbox" checked>자동 로그인</label>
<p id="login-status" role="status"></p>
<div class="footbtn">
<button class="btn big primary fill" type="button">로그인${icons[10]}</button></div></div></section></main>`,
3:`<header class="intro"><div><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row steps"><span class="done"><em>${icons[11]}</em>먼치킨 로그인</span><i></i><span class="current"><em>2</em>스푼 연결</span><i></i><span class=""><em>3</em>기능 선택</span></div>
<div class="row end"><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button></div></header><main class="introarea">
<section class="onboard">
<div class="art"><span class="decor" style="left:14%;top:26%;--r:-20deg">${icons[2]}</span><span class="decor" style="left:77%;top:22%;--r:12deg">${icons[3]}</span><span class="decor" style="left:15%;top:64%;--r:-5deg">${icons[4]}</span><span class="decor" style="left:81%;top:61%;--r:15deg">${icons[5]}</span><span class="decor" style="left:70%;top:76%;--r:0deg">${icons[6]}</span><img alt="" class="cat" src="feel/art/cat-cheer.webp"/></div>
<div class="stack pane">
<div class="eyebrow">${icons[15]}스푼 웹 로그인 완료</div><h1>이 계정으로 방송할까요?</h1><p>이 계정으로 방송하고 필요한 기능을 골라요.</p>
<div class="row account"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span>
<div class="fill"><strong></strong><small></small></div>
<button class="btn sm" data-other="" type="button">다른 계정</button></div>
<div class="stack conf">
<div class="row">${icons[16]}<b>방송</b><span></span></div>
<div class="row">${icons[17]}<b>자동 기능</b><span></span></div></div>
<div class="footbtn">
<button class="btn big" data-resume type="button">쓰던 대로 시작</button>
<button class="btn big primary fill" type="button">이 계정 사용${icons[10]}</button></div><small class="resume-note">쓰던 방송 설정은 그대로 있어요</small></div></section></main>`,
4:`<header class="intro"><div><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row steps"><span class="done"><em>${icons[11]}</em>먼치킨 로그인</span><i></i><span class="done"><em>${icons[11]}</em>스푼 연결</span><i></i><span class="current"><em>3</em>기능 선택</span></div>
<div class="row end"><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button></div></header><main class="introarea">
<section class="onboard setup">
<div class="row between setuphead"><div><h1>어떤 기능을 켤까요?</h1><p>추천 기능 중 필요한 것만 골라서 시작해 보세요.</p></div><img alt="" class="" src="mascot/peek-happy.webp"/></div>
<div class="setupbody">
<div class="stack options"><button aria-pressed="true" class="option active" data-mode="0" type="button"><span class="tile">${icons[18]}</span><span>추천 설정으로 시작<small>오른쪽에서 하나씩 바꿀 수 있어요.</small></span><span class="radio"></span></button><button aria-pressed="false" class="option" data-mode="1" type="button"><span class="tile">${icons[19]}</span><span>백지로 시작<small>모든 기능을 끄고 직접 설정해요.</small></span><span class="radio"></span></button></div>
<div class="stack features">
<div class="row between feature"><div><b>입장 인사</b><small>처음 온 청취자를 반겨요.</small></div><button aria-checked="true" aria-label="입장 인사" class="switch" role="switch" type="button"></button></div>
<div class="greet"><b>청취자A</b>님, 첫 방문 반가워요!</div>
<div class="row between feature"><div><b>후원 감사</b><small>보낸 스푼 수에 맞춰 인사해요.</small></div><button aria-checked="true" aria-label="후원 감사" class="switch" role="switch" type="button"></button></div>
<div class="row between feature"><div><b>신청곡</b><small>채팅으로 받은 곡을 순서대로 틀어요.</small></div><button aria-checked="true" aria-label="신청곡" class="switch" role="switch" type="button"></button></div>
<div class="row between feature"><div><b>미니게임</b><small>초성퀴즈를 채팅에서 즐겨요.</small></div><button aria-checked="true" aria-label="미니게임" class="switch" role="switch" type="button"></button></div></div></div>
<div class="footbtn">
<button class="btn big" type="button">${icons[14]}이전</button>
<button class="btn big primary" type="button">선택한 기능으로 시작${icons[10]}</button></div></section></main>`,
5:`<main class="shell"><header>
<div class="brand"><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row status"><b></b><i class="vline"></i>
<div class="row"><i class="dot"></i>스푼 연결됨</div>
<div class="row">${icons[21]}봇 대기 중</div></div>
<div class="row end">
<button class="row search" type="button">${icons[22]}찾기<span class="end"></span></button><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button></div></header><aside class="rail">
<button class="railitem active" type="button">${icons[23]}홈</button>
<button class="railitem" type="button">${icons[24]}라이브 스튜디오</button>
<button class="railitem" type="button">${icons[25]}봇 반응</button>
<button class="railitem" type="button">${icons[26]}확장·콘텐츠</button>
<button class="railitem" type="button">${icons[27]}청취자</button>
<button class="railitem" type="button">${icons[28]}통계</button>
<button class="railitem" type="button">${icons[29]}설정</button>
<div class="row profile"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span>
<div class="fill"><b></b><small>스푼 연결됨</small></div>${icons[30]}</div></aside>
<div class="workspace">
<div class="row between pagetop"><h1>홈</h1>
<div class="row mut">${icons[31]}12월 15일 화요일</div></div>
<div class="grid">
<div class="stack">
<section class="panel todo">
<div class="row between"><div>
<div class="count">방송 준비　4 / 5</div><h2>제목을 정하면 준비가 끝나요.</h2></div>
<button class="btn primary" type="button">${icons[32]}제목 적기</button></div>
<div class="progress"><span></span><span></span><span></span><span></span><span class="empty"></span></div>
<div class="row trow"><span class="check">${icons[13]}</span><b>방송 계정</b><span class="mut"></span></div>
<div class="row trow"><span class="check">${icons[13]}</span><b>소리</b><span class="mut"></span></div>
<div class="row trow"><span class="check">${icons[13]}</span><b>방송 주제(토픽)</b><span class="mut"></span></div>
<div class="row trow accent"><i class="ring"></i><b>방송 제목</b><span class="mut accent"></span></div>
<div class="row trow"><span class="check">${icons[13]}</span><b>공개 범위와 목표</b><span class="mut"></span></div></section>
<section class="panel box">
<div class="row between"><h3>자동 기능</h3>
<button class="accent small" type="button">반응 미리 보기${icons[33]}</button></div>
<div class="row tools">
<div class="tool"><span class="tile">${icons[34]}</span>입장 인사</div>
<div class="tool"><span class="tile">${icons[35]}</span>후원 감사</div>
<div class="tool"><span class="tile">${icons[36]}</span>신청곡</div>
<div class="tool"><span class="tile">${icons[37]}</span>미니게임</div></div></section>
<div class="row panel box recent"><img alt="" class=""/>
<div class="fill"><small></small><h3></h3></div>
<button class="listen" title="PLUS · 월 3,000원" type="button">녹화 다시 듣기 · PLUS</button>
<button class="btn sm" type="button">요약 보기${icons[38]}</button></div></div>
<div class="stack panel preview">
<div class="row between"><h2>청취자에게 보일 모습</h2>${icons[39]}</div>
<div class="cover"><img alt="" class=""/>
<div class="between"><span class="pill">${icons[40]}전체 공개</span><span class="pill">플리</span></div><div>
<div class="row"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span><b></b></div><h2 class="muted"></h2></div></div>
<div class="row between previewfoot">
<div class="row">${icons[41]}하트 목표</div><b>1,000개</b></div></div></div></div></main>`,
6:`<main class="shell"><header>
<div class="brand"><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row status"><b></b><i class="vline"></i>
<div class="row"><i class="dot"></i>스푼 연결됨</div>
<div class="row">${icons[21]}봇 대기 중</div></div>
<div class="row end">
<button class="row search" type="button">${icons[22]}찾기<span class="end"></span></button><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button></div></header><aside class="rail">
<button class="railitem" type="button">${icons[23]}홈</button>
<button class="railitem active" type="button">${icons[24]}라이브 스튜디오</button>
<button class="railitem" type="button">${icons[25]}봇 반응</button>
<button class="railitem" type="button">${icons[26]}확장·콘텐츠</button>
<button class="railitem" type="button">${icons[27]}청취자</button>
<button class="railitem" type="button">${icons[28]}통계</button>
<button class="railitem" type="button">${icons[29]}설정</button>
<div class="row profile"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span>
<div class="fill"><b></b><small>스푼 연결됨</small></div>${icons[30]}</div></aside>
<div class="workspace">
<div class="row between pagetop"><h1>라이브 스튜디오</h1>
<button class="btn primary start" type="button">${icons[42]}방송 시작</button></div>
<div class="grid">
<div class="stack prep">
<section class="panel">
<div class="row between"><h2>방송 정보</h2>
<div class="row ready"><span class="check">${icons[13]}</span>방송 준비 5 / 5</div></div>
<div class="stack inputs"><div><label>방송 제목</label>
<div class="field"><span class="dim">7자</span></div></div><div><label>방송 주제(토픽)</label>
<div class="row topics"><span>${icons[43]}플리</span><span>그냥수다</span><span>일상</span><span>목소리</span><span>연기</span>
<div class="row end small mut">더 보기${icons[44]}</div></div></div>
<div class="double"><div><label>공개 범위</label>
<div class="field">
<div class="row">${icons[45]}전체 공개</div>${icons[46]}</div></div><div><label>방송 목표</label>
<div class="field">
<div class="row">${icons[47]}하트 1,000개</div>${icons[46]}</div></div></div>
<div class="row bgfield"><img alt="" class="thumb"/>
<div class="fill"><b>방송 배경</b><small></small></div>
<button class="btn sm" type="button">배경 변경</button></div></div></section>
<div class="stack panel mixer">
<div class="row between"><h2>소리 확인</h2>
<div class="row small">${icons[48]}내 소리 듣기<button aria-checked="false" aria-label="내 소리 듣기" class="switch off" role="switch" type="button"></button></div></div>
<div class="mixgrid">
<div class="stack channel">
<div class="row between">
<div class="row">${icons[49]}<b>마이크</b></div><b class="small">82%</b></div>
<div class="row between"><small>기본 마이크</small>${icons[44]}</div>
<div class="track mic" style="--vol:77%"></div>
<div class="scale" style="--pos:82%"></div></div>
<div class="stack channel">
<div class="row between">
<div class="row">${icons[50]}<b>PC 소리</b></div><b class="small">56%</b></div>
<div class="row between"><small>기본 출력 장치</small>${icons[44]}</div>
<div class="track" style="--vol:49%"></div>
<div class="scale" style="--pos:56%"></div></div></div></div></div>
<div class="stack panel preview">
<div class="row between"><h2>청취자에게 보일 모습</h2>${icons[39]}</div>
<div class="cover"><img alt="" class=""/>
<div class="between"><span class="pill">${icons[40]}전체 공개</span><span class="pill">플리</span></div><div>
<div class="row"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span><b></b></div><h2></h2></div></div>
<div class="row between previewfoot">
<div class="row">${icons[41]}하트 목표</div><b>1,000개</b></div></div></div></div></main>`,
7:`<main class="shell live"><header>
<div class="brand"><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row status"><span class="on"><i class="dot"></i>방송 중</span><b></b><i class="vline"></i>
<div class="row">${icons[49]}마이크 켜짐</div>
<div class="row"><span class="ok">${icons[51]}</span>송출 정상</div><i class="vline"></i><button aria-label="봇 담당 확인" class="botstatus" data-status="" type="button">${icons[21]}<span></span>${icons[44]}</button></div>
<div class="row end"><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button>
<button class="btn stop" type="button">${icons[52]}종료</button></div></header><aside class="rail">
<button class="railitem" type="button">${icons[23]}방송 정보</button>
<button class="railitem active" type="button">${icons[24]}스튜디오</button>
<button class="railitem" type="button">${icons[25]}봇 반응</button>
<button class="railitem" type="button">${icons[26]}콘텐츠</button>
<button class="railitem" type="button">${icons[27]}청취자</button>
<button class="railitem" type="button">${icons[28]}통계</button>
<button class="railitem" type="button">${icons[29]}설정</button>
<button type="button" class="row profile" aria-label="내 계정 설정"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span></button></aside>
<div class="studio">
<div class="stack panel sidebox">
<div class="row between subhead"><h2>방송 정보</h2>${icons[53]}</div>
<div class="stack sidebody"><div><label>방송 제목</label>
<div class="field">${icons[54]}</div></div><div><label>공지</label>
<div class="field note">${icons[54]}</div></div><div><label>방송 배경</label>
<div class="row bgfield"><img alt="" class="thumb"/><b class="small fill"></b>
<button class="btn sm" type="button">변경</button></div></div>
<div class="row topic">${icons[55]}전체 공개　·　플리</div>
<button class="btn wide" type="button">방송 정보 수정</button>
<div class="stack goal">
<div class="row between">
<div class="row">${icons[47]}하트 목표</div><span class="mut"></span></div>
<div class="goalline"></div></div></div>
<div class="stack quick"><h3>빠른 실행</h3>
<div class="double">
<button class="btn" type="button">${icons[56]}인사 편집</button>
<button class="btn" type="button">${icons[57]}신청곡 2</button>
<button class="btn" type="button">${icons[58]}라이브콜</button>
<button class="btn" type="button">${icons[59]}메모</button></div></div></div>
<div class="stack panel watch">
<div class="row between head"><h2>시청 화면</h2>
<div class="row watch-actions"><button type="button" class="row small mut capture">${icons[60]}박제</button>
<button type="button" class="flat expand" aria-label="시청 화면 확대" aria-pressed="false">${icons[61]}</button></div></div>
<div class="cover phone"><img alt="" class=""/><div>
<div class="row"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span>
<div class="stack title fill"><b></b><small></small></div><span class="pill">${icons[62]}24</span></div>
<div class="row ticker">${icons[63]}</div></div>
<div class="stack">
<div class="row phfoot"><span class="fill">채팅 입력</span>${icons[64]}<span class="hearts">${icons[65]}</span></div></div></div>
<div class="soundbar">
<div class="stack channel">
<div class="row between">
<div class="row">${icons[49]}<b>마이크</b></div><b class="small">82%</b></div>
<div class="track mic" style="--vol:77%"></div></div>
<div class="stack channel">
<div class="row between">
<div class="row">${icons[50]}<b>PC 소리</b></div><b class="small">56%</b></div>
<div class="track" style="--vol:49%"></div></div></div></div>
<div class="stack panel chat">
<div class="row between chathead"><h2>DJ 채팅</h2>${icons[66]}</div>
<div class="tabs"><span class="selected">채팅</span><span>청취자 24</span><span>후원 1</span><span>공지</span></div>
<div class="stack messages">
<div class="row say"><span class="avatar b">${icons[1]}</span>
<div class="fill">
<div class="row between"><b></b><time></time></div></div></div>
<div class="row say"><span class="avatar a">${icons[67]}</span>
<div class="fill">
<div class="row between"><b></b><time></time></div></div></div>
<div class="row say"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span>
<div class="fill">
<div class="row between"><b><span class="badge">자동 답장</span></b><time></time></div></div></div>
<div class="row gift"><span class="tile">${icons[35]}</span>
<div class="fill"><b></b></div></div></div>
<div class="stack chatfoot"><span class="mut"></span>
<div class="row between">
<button type="button" class="row mut" aria-label="채팅 도구 열기">${icons[68]}${icons[69]}</button><button type="button" class="send" aria-label="채팅 보내기">${icons[70]}</button></div></div></div></div></main>`,
8:`<div class="stack panel sidebox">
<div class="row between subhead"><h2>봇 반응</h2>
<button class="small accent" type="button">${icons[71]}방송으로</button></div>
<div class="stack sidebody edit">
<div class="row between"><b>입장 인사</b><button aria-checked="true" aria-label="입장 인사" class="switch" role="switch" type="button"></button></div>
<div class="pick"><span class="selected">첫 입장</span><span>재방문</span><span>단골</span></div><div>
<div class="row between"><label>인사말</label>
<button class="insert accent" data-insert="" type="button">${icons[72]}이름 넣기</button></div>
<div class="editor" contenteditable="true" spellcheck="false"><b>이름</b>님, 첫 방문 반가워요!</div></div>
<div class="stack example"><small>미리 보기</small>
<div class="row"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span><div><b></b><span id="sample"></span></div></div></div>
<div class="stack save">
<button class="btn primary wide" data-save="" type="button">저장</button><small class="center savehint">저장하면 다음 입장부터 적용돼요.</small></div></div>
<div class="stack quick"><h3>빠른 실행</h3>
<div class="double">
<button class="btn" type="button">${icons[56]}인사 편집</button>
<button class="btn" type="button">${icons[57]}신청곡 2</button>
<button class="btn" type="button">${icons[58]}라이브콜</button>
<button class="btn" type="button">${icons[59]}메모</button></div></div></div>`,
9:`<main class="shell"><header>
<div class="brand"><img alt="" class="logo day" src="brand/lockup-live-light.png"/><img alt="" class="logo night" src="brand/lockup-live-dark.png"/></div>
<div class="row status"><b></b><i class="vline"></i>
<div class="row"><i class="dot"></i>스푼 연결됨</div>
<div class="row">${icons[21]}봇 대기 중</div></div>
<div class="row end">
<button class="row search" type="button">${icons[22]}찾기<span class="end"></span></button><button aria-label="밝게 또는 어둡게" class="flat" data-theme="" type="button"><span class="day">${icons[0]}</span><span class="night">${icons[1]}</span></button></div></header><aside class="rail">
<button class="railitem" type="button">${icons[23]}홈</button>
<button class="railitem" type="button">${icons[24]}라이브 스튜디오</button>
<button class="railitem" type="button">${icons[25]}봇 반응</button>
<button class="railitem" type="button">${icons[26]}확장·콘텐츠</button>
<button class="railitem" type="button">${icons[27]}청취자</button>
<button class="railitem active" type="button">${icons[28]}통계</button>
<button class="railitem" type="button">${icons[29]}설정</button>
<div class="row profile"><span class="avatar"><img alt="" class="" src="feel/art/cat-wave.webp"/></span>
<div class="fill"><b></b><small>스푼 연결됨</small></div>${icons[30]}</div></aside>
<div class="stack workspace report">
<div class="row between pagetop"><h1>이번 방송 요약</h1>
<button class="btn" type="button">${icons[73]}홈으로</button></div>
<section class="panel summary">
<div class="row"><img alt="" class="thumb"/>
<div class="fill"><h2></h2><small></small></div>
<div class="row mut small">${icons[74]}1시간 방송</div></div>
<div class="metrics">
<div class="metric">
<div class="row mut">${icons[75]}참여한 청취자</div><strong><span>명</span></strong></div>
<div class="metric">
<div class="row mut">${icons[17]}채팅</div><strong><span>개</span></strong></div>
<div class="metric">
<div class="row mut">${icons[76]}하트</div><strong><span>개</span></strong></div>
<div class="metric">
<div class="row mut">${icons[77]}후원</div><strong><span>스푼</span></strong></div></div></section>
<div class="reportgrid">
<div class="stack panel receipt">
<div class="row between"><h2>후원 내역</h2><span class="badge"></span></div>
<div class="row giftrow"><span class="avatar b">${icons[1]}</span>
<div class="fill"><b></b><small></small></div><b class="end accent"></b>${icons[78]}</div>
<div class="row detail"><span class="check">${icons[13]}</span><div><b></b><small></small></div></div>
<div class="row detail"><span class="check">${icons[13]}</span><div><b></b><small></small></div></div></div>
<div class="stack panel reuse"><h2>다음에도 쓸 설정</h2>
<div class="row trow">${icons[79]}제목<b class="end"></b></div>
<div class="row trow">${icons[80]}배경<b class="end"></b></div>
<div class="row trow">${icons[81]}공개 범위<b class="end"></b></div>
<div class="row trow">${icons[56]}봇 기능<b class="end"></b></div>
<button class="btn big primary" type="button">다음 방송 준비${icons[82]}</button></div></div>
<div class="report-end">
<div class="row between panel range">
<div class="row"><span class="tile">${icons[83]}</span><div><b>집계 구간</b><small></small></div></div>
<div class="row ok"><span class="check">${icons[13]}</span>기록 저장됨</div></div><section aria-labelledby="compare-title" class="panel comparison">
<div aria-hidden="true" class="plot">
${icons[84]}</div>
<h3 id="compare-title">지난 방송과 비교하기 · PLUS</h3>
<div class="compare-copy"><p>PLUS 면 지난 방송과 같은 시간까지 비교해요</p>
<div class="row"><button aria-expanded="false" class="btn sm pass" type="button">이용권 보기</button>
<button class="later" type="button">나중에</button></div></div>
</section></div></div></main>`,
};
/*Copyright (c) 2021, Kil Hyung-jin (https://github.com/orioncactus/pretendard),
with Reserved Font Name Pretendard.

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/