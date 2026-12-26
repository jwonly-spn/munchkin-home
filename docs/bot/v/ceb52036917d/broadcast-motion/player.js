/* 방송 알림 모션 1.1 · 앱 연결 예제는 옆 폴더의 README.md를 참고하세요. */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const night = matchMedia('(prefers-color-scheme: dark)');
  const art = {
  "mumu": "<svg class=\"mumu-scene\" viewBox=\"87 0 526 526\" xmlns=\"http://www.w3.org/2000/svg\"><defs>\n        <radialGradient id=\"mu-halo\">\n          <stop stop-color=\"#9496ff\" stop-opacity=\".75\"/><stop offset=\".55\" stop-color=\"#7771f1\" stop-opacity=\".32\"/>\n          <stop offset=\"1\" stop-color=\"#6463ec\" stop-opacity=\"0\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-violet\" x1=\"0\" x2=\"1\" y2=\".12\">\n          <stop stop-color=\"#817fff\" stop-opacity=\"0\"/><stop offset=\".26\" stop-color=\"#786aff\"/>\n          <stop offset=\".54\" stop-color=\"#ad91ff\"/><stop offset=\".8\" stop-color=\"#78abff\"/>\n          <stop offset=\"1\" stop-color=\"#779fff\" stop-opacity=\"0\"/>\n        </linearGradient>\n        <linearGradient id=\"mu-ice\" x1=\"0\" y1=\".2\" x2=\"1\" y2=\"0\">\n          <stop stop-color=\"#68dcff\" stop-opacity=\"0\"/><stop offset=\".28\" stop-color=\"#79bdff\"/>\n          <stop offset=\".72\" stop-color=\"#9574ff\"/><stop offset=\"1\" stop-color=\"#ce99ff\" stop-opacity=\"0\"/>\n        </linearGradient>\n        <radialGradient id=\"mu-white\" cx=\".42\" cy=\".28\" r=\".75\">\n          <stop stop-color=\"#fff\"/><stop offset=\".52\" stop-color=\"#f6f7ff\"/>\n          <stop offset=\".78\" stop-color=\"#dfe1f8\"/><stop offset=\".92\" stop-color=\"#adb1e0\"/><stop offset=\"1\" stop-color=\"#e1ddff\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-metal\" x2=\".28\" y2=\"1\">\n          <stop stop-color=\"#fff\"/><stop offset=\".16\" stop-color=\"#a9acce\"/><stop offset=\".43\" stop-color=\"#4d5275\"/>\n          <stop offset=\".63\" stop-color=\"#c9ceff\"/><stop offset=\".84\" stop-color=\"#6762ad\"/><stop offset=\"1\" stop-color=\"#e3deff\"/>\n        </linearGradient>\n        <linearGradient id=\"mu-band\" x2=\"0\" y2=\"1\">\n          <stop stop-color=\"#46485f\"/><stop offset=\".15\" stop-color=\"#191924\"/><stop offset=\".75\" stop-color=\"#070710\"/><stop offset=\"1\" stop-color=\"#55548c\"/>\n        </linearGradient>\n        <radialGradient id=\"mu-cup\" cx=\".38\" cy=\".06\" r=\".94\">\n          <stop stop-color=\"#545871\"/><stop offset=\".26\" stop-color=\"#262837\"/><stop offset=\".7\" stop-color=\"#0d0e19\"/>\n          <stop offset=\".9\" stop-color=\"#141329\"/><stop offset=\"1\" stop-color=\"#4c4a81\"/>\n        </radialGradient>\n        <linearGradient id=\"mu-eye\" x2=\"0\" y2=\"1\">\n          <stop stop-color=\"#1d1e30\"/><stop offset=\".52\" stop-color=\"#27273c\"/><stop offset=\"1\" stop-color=\"#555278\"/>\n        </linearGradient>\n        <path id=\"mu-spark\" d=\"M0-35Q3-4 33 0Q3 4 0 35Q-3 4-33 0Q-3-4 0-35Z\"/>\n        <path id=\"mu-arch\" d=\"M86 260C86 57 426 57 426 260\" fill=\"none\"/>\n        <path id=\"mu-face\" d=\"M125 274 Q127 226 149 187 C158 170 194 196 224 225 Q256 219 289 225 C319 196 355 170 364 187 Q386 226 388 274 C400 359 369 421 256 425 C143 421 113 359 125 274Z\"/>\n        <g id=\"mu-ear\">\n          <rect x=\"72\" y=\"235\" width=\"75\" height=\"163\" rx=\"36\" fill=\"url(#mu-band)\" stroke=\"#121221\" stroke-width=\"5\"/>\n          <path d=\"M131 258Q145 282 138 366\" fill=\"none\" stroke=\"#656588\" stroke-width=\"2\"/>\n          <rect x=\"36\" y=\"234\" width=\"95\" height=\"167\" rx=\"46\" fill=\"url(#mu-metal)\" stroke=\"#d4d3ff\" stroke-width=\"2\"/>\n          <rect x=\"41\" y=\"238\" width=\"86\" height=\"158\" rx=\"42\" fill=\"url(#mu-band)\" stroke=\"#080917\" stroke-width=\"2\"/>\n          <rect x=\"42\" y=\"240\" width=\"77\" height=\"151\" rx=\"38\" fill=\"url(#mu-cup)\" stroke=\"url(#mu-metal)\" stroke-width=\"1.4\"/>\n          <path d=\"M51 291V275Q53 256 68 251\" fill=\"none\" stroke=\"#dfebff\" stroke-width=\"2\" opacity=\".55\" stroke-linecap=\"round\"/>\n          <path d=\"M49 346Q50 375 75 382\" fill=\"none\" stroke=\"#a4a1ff\" stroke-width=\"2\" opacity=\".65\" stroke-linecap=\"round\"/>\n        </g>\n        <g id=\"mu-lens\">\n          <ellipse cx=\"201\" cy=\"320\" rx=\"18\" ry=\"22\" fill=\"url(#mu-eye)\"/>\n          <circle cx=\"195\" cy=\"311\" r=\"5.5\" fill=\"#fff\"/>\n          <circle cx=\"208\" cy=\"329\" r=\"3\" fill=\"#dfdeff\"/>\n        </g>\n      </defs><g class=\"mu-float\">\n        <g transform=\"translate(94 -10)\">\n          <g class=\"mu-headset\">\n            <use href=\"#mu-arch\" stroke=\"url(#mu-metal)\" stroke-width=\"53\"/>\n            <use href=\"#mu-arch\" stroke=\"url(#mu-band)\" stroke-width=\"45\"/>\n            <use href=\"#mu-arch\" stroke=\"#8584a5\" stroke-width=\"2\" transform=\"translate(0 -15)\" opacity=\".63\"/>\n          </g>\n          <use href=\"#mu-face\" fill=\"url(#mu-white)\" stroke=\"white\" stroke-width=\"3\"/>\n          <path d=\"M154 235Q159 190 173 199Q190 206 205 224Q173 219 154 235 M358 235Q353 190 339 199Q322 206 307 224Q339 219 358 235\" fill=\"#c1c3ea\" opacity=\".5\"/>\n          <g class=\"mu-eyes\"><use href=\"#mu-lens\"/><use href=\"#mu-lens\" x=\"110\"/></g>\n          <path class=\"mu-happy\" d=\"M182 325Q201 295 220 325 M292 325Q311 295 330 325\" fill=\"none\" stroke=\"#303046\" stroke-width=\"11\" stroke-linecap=\"round\"/>\n          <g class=\"mu-smile\" fill=\"#ffb7cd\">\n            <ellipse cx=\"180\" cy=\"346\" rx=\"19\" ry=\"9\"/><ellipse cx=\"332\" cy=\"346\" rx=\"19\" ry=\"9\"/>\n            <path d=\"M241 343Q256 362 271 343\" fill=\"none\" stroke=\"#38374f\" stroke-width=\"7\" stroke-linecap=\"round\"/>\n          </g>\n          <g class=\"mu-headset\">\n            <use href=\"#mu-ear\" transform=\"rotate(4 85 310)\"/>\n            <use href=\"#mu-ear\" transform=\"translate(512 0) scale(-1 1) rotate(4 85 310)\"/>\n            <g transform=\"translate(431 311)\">\n              <use class=\"mu-star\" href=\"#mu-spark\" fill=\"white\"/>\n            </g>\n            <g class=\"mu-paws\" fill=\"url(#mu-white)\" stroke=\"white\" stroke-width=\"2\">\n              <ellipse cx=\"46\" cy=\"338\" rx=\"34\" ry=\"39\" transform=\"rotate(28 46 338)\"/>\n              <ellipse cx=\"466\" cy=\"338\" rx=\"34\" ry=\"39\" transform=\"rotate(-28 466 338)\"/>\n            </g>\n          </g>\n        </g>\n      </g>\n    </svg>",
  "env": "<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"env\" viewBox=\"0 0 48 38\"><rect x=\"2\" y=\"3\" width=\"44\" height=\"32\" rx=\"5\" fill=\"#f8f5ff\" stroke=\"#8571d8\" stroke-width=\"2\"/><path d=\"M4 33L21 19Q24 17 27 19L44 33\" stroke=\"#bcacee\" stroke-width=\"2\" fill=\"#ede6ff\"/><path d=\"M3 6L21 20Q24 23 27 20L45 6\" stroke=\"#8970db\" stroke-width=\"2\" fill=\"#e2dafa\"/><path d=\"M24 25C9 17 21 11 24 17C27 11 39 17 24 25\" fill=\"#f17b9f\"/></svg>",
  "spark": "<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"spark\" viewBox=\"0 0 36 36\"><path d=\"M15 1Q17 15 30 16Q17 18 15 32Q13 18 0 16Q13 15 15 1M29 20Q30 26 36 27Q30 28 29 35Q28 28 22 27Q28 26 29 20\" fill=\"#ffc34e\" stroke=\"#fff\" stroke-width=\"1.4\"/></svg>"
};
  const extra = ["munchkin/gauge-done", "munchkin/auction-won", "mumu/reward-failed", "munchkin/reminder"];
  const segments = new Intl.Segmenter('ko',{granularity:'grapheme'});
  function shorten(value, limit) {
    if (typeof value !== 'string') return '';
    const list=[];
    for (const {segment} of segments.segment(value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').trim())) {
      if (list.length===limit) return list.slice(0,-1).join('')+'…';
      list.push(segment);
    }
    return list.join('');
  }
  function newNotice(input,kind) {
    const {motion,count}=input;
    const s={motion,kind,bot:kind!==3,duration:5000};
    if (kind===1 || kind===3) {
      if (!valid(count) && count!==0) throw new TypeError('사람 수를 확인해 주세요.');
      s.count=count;
      if (kind===3) s.text=shorten(input.text,40); // 새 봇은 볼 곳이 달라 글을 따로 준다
    } else if (kind===2) {
      s.name=shorten(input.name,12)||'청취자';
      s.item=shorten(input.item,20)||'물건';
    } else {
      s.text=shorten(input.text,40);
      if (!s.text) throw new TypeError('알림 글을 입력해 주세요.');
      s.duration+=150*Math.max(0,[...segments.segment(s.text)].length-20);
    }
    return s;
  }
  const paths = [...extra,'mumu/letter', 'mumu/gift', 'munchkin/gift'];
  const ease = n => { n = Math.min(1, Math.max(0, n)); return n*n*(3-2*n); };
  const valid = n => Number.isSafeInteger(n) && n > 0;
  const check = (value, list) => {
    if (!list.includes(value)) throw new TypeError('지원하지 않는 설정이에요.');
    return value;
  };
  function normalize(input) {
    const {motion, count, name} = input;
    check(motion, paths);
    const kind=extra.indexOf(motion)+1;
    if (kind) return newNotice(input,kind);
    const mail = motion === 'mumu/letter';
    if (!(mail && count == null) && !valid(count)) throw new TypeError('수량을 확인해 주세요.');
    const nick = typeof name === 'string'
      ? name.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ').trim().slice(0,256)
      : '';
    return {motion, mail, bot: motion === 'munchkin/gift', name: mail ? '' : nick, count};
  }
  async function mount(host, options = {}) {
    if (!(host instanceof HTMLElement) || !host.isConnected) throw new TypeError('화면에 연결된 빈 칸이 필요해요.');
    let theme = check(options.theme ?? 'auto', ['auto','light','dark']);
    let reduced = check(options.reducedMotion ?? 'auto', ['auto',true,false]);
    const wrapper = document.createElement('div');
    wrapper.hidden = true;
    wrapper.style.pointerEvents = 'none';
    const root = wrapper.attachShadow({mode:'open'});
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    const loaded = new Promise((ok,fail) => {
      css.onload = ok;
      css.onerror = () => fail(new Error('player.css를 읽지 못했어요.'));
    });
    css.href = new URL('player.css',base).href;
    root.append(css);
    host.append(wrapper);
    const el = (tag, parent, id) => {
      const child = document.createElement(tag);
      if (id) child.id = id;
      parent.append(child);
      return child;
    };
    const scene = el('div',root,'scene');
    const pet = el('div',scene,'pet');
    pet.setAttribute('aria-hidden','true');
    // SVG는 패키지에 들어 있는 고정 원본만 사용해요. 외부 알림은 글자로만 넣어요.
    const svg = source => {
      const doc = new DOMParser().parseFromString(source,'image/svg+xml');
      if (doc.documentElement.localName !== 'svg') throw new Error('그림을 읽지 못했어요.');
      const node = document.importNode(doc.documentElement,true);
      pet.append(node);
      return node;
    };
    let mu, envelope, spark, cat, wow, happy;
    try {
      mu = svg(art.mumu);
      cat = el('div',pet,'cat');
      wow = el('img',cat,'wow');
      happy = el('img',cat,'happy');
      envelope = svg(art.env);
      spark = svg(art.spark);
      wow.src = new URL('/bot/broadcast-motion/art/peek-wow.webp',base).href;
      happy.src = new URL('/bot/broadcast-motion/art/peek-happy.webp',base).href;
      await Promise.all([loaded,wow.decode(),happy.decode()]);
    } catch (error) { wrapper.remove(); throw error; }
    const prop=(id,body)=>svg('<svg xmlns="http://www.w3.org/2000/svg" id="'+id+'" viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>');
    const heart='<path d="M32 57C27 52 3 38 3 21C3 5 23 1 32 15C41 1 61 5 61 21C61 38 37 52 32 57Z" fill="#ff719e" stroke="#fff2fb" stroke-width="4"/><path d="M12 22Q13 15 20 15" stroke="white" stroke-width="6" fill="none"/>';
    const hearts=[0,1,2,3,4].map(i=>prop('heart'+i,heart));
    const block=prop('block','<rect x="1" y="53" width="42" height="9" rx="4" fill="#89503d" stroke="#ffe1ab" stroke-width="2"/><rect x="6" y="49" width="32" height="6" rx="3" fill="#f2ad61"/>');
    const hammer=prop('hammer','<g stroke="#733c37" stroke-width="2.8"><rect x="23" y="27" width="39" height="10" rx="5" fill="#d98a4f"/><rect x="10" y="17" width="24" height="30" rx="5" fill="#cc7946"/><rect x="7" y="15" width="30" height="8" rx="3" fill="#ffd77e"/><rect x="7" y="41" width="30" height="8" rx="3" fill="#ffd77e"/></g><path d="M16 27V36" stroke="#ffcd89" stroke-width="4"/>');
    const clock=prop('clock','<g stroke="#57469d" stroke-width="4" fill="#bfaaff"><path d="M16 49L11 59M48 49L53 59"/><path d="M5 20Q3 1 22 6L5 20M59 20Q61 1 42 6Z"/><circle cx="32" cy="33" r="25"/></g><circle cx="32" cy="33" r="20" fill="#fffaf0"/><path d="M32 18V33L43 39" fill="none" stroke="#514280" stroke-width="5"/><circle cx="32" cy="33" r="3.5" fill="#f09857"/>');
    const rays=prop('rays','<path d="M7 22L1 17M16 13L14 5M48 13L51 5M57 22L63 17" stroke="#ffbd48" stroke-width="5"/>');
    const worry=prop('worry','<path d="M4 17Q13 17 19 11M45 11Q51 17 60 17M27 47Q32 42 37 47" fill="none" stroke="#53516d" stroke-width="3.5"/>');
    function animate(kind,still,f,pulse) {
      const beat=still?0:pulse(285,420,565)+pulse(580,705,880);
      if(kind===1) {
        const burst=still?1:f(370,780);
        hearts.forEach((h,i)=>{
          const [x,y,size]=[[-15,21,16],[1,4,21],[52,-9,13],[83,2,24],[96,32,14]][i];
          h.style.width=size+'%';
          h.style.left=45+(x-45)*burst+'%';
          h.style.top=40+(y-40)*burst+'%';
          h.style.transform='rotate('+(i-2)*12+'deg) scale('+(burst+(still?0:.28*pulse(460,680,970)))+')';
        });
      } else if(kind===2) {
        hammer.style.transform='rotate('+(still?0:52*pulse(220,445,575)+16*pulse(575,665,820))+'deg)';
        rays.style.opacity=still?1:pulse(540,600,820);
      } else if(kind===4) {
        clock.style.transform='rotate('+(13*beat)+'deg) translateY('+(-8*beat)+'%)';
        rays.style.opacity=still?1:beat;
      }
    }
    const eyes = mu.querySelector('.mu-eyes'), star = mu.querySelector('.mu-star');
    const smile = mu.querySelectorAll('.mu-happy,.mu-smile');
    const bubble = el('div',scene,'bubble');
    bubble.setAttribute('role','status');
    bubble.setAttribute('aria-atomic','true');
    const line = el('div',bubble,'line');
    const nick = el('bdi',line,'nick');
    const suffix = el('span',line);
    const detail = el('div',bubble,'detail');
    const before = el('span',detail);
    const amount = el('strong',detail);
    const after = el('span',detail);
    const message=el('div',bubble,'message');
    let current = null, disposed = false, raf = 0, timer = 0;
    function guard() {
      if (disposed) throw new Error('이미 닫은 모션이에요.');
    }
    function words(s) {
      const {mail,name,count,total} = s;
      message.hidden=!s.kind;
      line.style.display=s.kind?'none':'';
      detail.hidden=!!s.kind;
      if (s.kind) {
        message.replaceChildren();
        const put=(value,tag='span')=>{el(tag,message).textContent=value;};
        if(s.kind===1) {
          put('하트 게이지 달성!','strong'); put('','br');
          put('보상 받을 사람 '+count+'명이에요.');
        } else if(s.kind===2) {
          put(name,'bdi'); put(' · '); put(s.item,'bdi'); put(' 낙찰!','strong'); put('','br');
          put('직접 전달 목록에 넣었어요.');
        } else if(s.kind===3) {
          put(count+'명에게 보상을 못 보냈어요.'); put('','br');
          put(s.text||'봇 연결 창을 확인해 주세요.');
        } else put(s.text,'bdi');
        return;
      }
      nick.textContent = mail ? '추억앨범에' : name || '청취자';
      suffix.textContent = mail ? '' : ' 님이';
      before.textContent = mail ? '새 편지' + (count ? ' ' : '') : '스푼 ';
      amount.textContent = count ? (total ? '총 ' : '') + count + (mail ? '통' : '개') : '';
      after.textContent = mail ? (count ? '이 왔어요.' : '가 왔어요.') : '를 보냈어요.';
    }
    function render(s,t) {
      const {mail,bot,end,change} = s;
      const still = reduced === 'auto' ? reduce.matches : reduced;
      const f = (a,b) => ease((t-a)/(b-a));
      const pulse = (a,b,c) => f(a,b)-f(b,c);
      const visible = still ? Number(t<end) : f(0,250)-f(end-300,end);
      const look = still ? 0 : pulse(245,490,850);
      const grin = s.kind!==3 && !mail && (still || t>=580);
      pet.style.opacity = visible;
      pet.style.transform = 'translateY('+((1-visible)*12+(mail?0:look*4))+'px) rotate('+(mail?-6:4)*look+'deg)';
      if(s.kind) {
        animate(s.kind,still,f,pulse);
        const jump=still?0:pulse(350,565,810);
        if(s.kind===1) pet.style.transform='translateY('+((1-visible)*12+5*look-18*jump)+'%) rotate('+(-6*jump)+'deg)';
        if(s.kind===3) pet.style.transform='translateY('+((1-visible)*12+3*look)+'px) rotate('+(-7*look)+'deg)';
      }
      if (bot) {
        happy.style.opacity = grin ? 1 : 0;
        wow.style.opacity = grin ? 0 : 1;
      } else {
        eyes.style.display = grin ? 'none' : 'block';
        for(const node of smile) node.style.display = grin ? 'block' : 'none';
        eyes.setAttribute('transform', mail
          ? 'translate(0 '+(320+look*13)+') scale(1 '+(1-(still?0:.94*pulse(660,728,810)))+') translate(0 -320)'
          : 'translate(256 320) scale('+(1+.17*look)+') translate(-256 -320)');
        star.setAttribute('transform','scale('+(mail||still ? 1 : 1+.55*pulse(260,500,830))+')');
      }
      if (mail) {
        envelope.style.opacity = still ? 1 : f(275,510);
        envelope.style.transform = 'translateY('+(still ? 0 : 12*(1-f(275,570)))+'px)';
      } else {
        spark.style.transform = 'scale('+(still ? .85 : f(250,510)*1.22-.42*f(510,910))+')';
      }
      bubble.style.opacity = still ? visible : f(240,360)-f(end-300,end);
      const factor = change!=null && !still ? 1+.08*pulse(change,change+120,change+270) : 1;
      amount.style.transform = 'scale('+factor+')';
    }
    function unschedule() {
      cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0;
    }
    function finish(reason) {
      unschedule();
      const last = current;
      current = null;
      wrapper.hidden = true;
      message.replaceChildren();
      nick.textContent = suffix.textContent = before.textContent = amount.textContent = after.textContent = '';
      if (last?.resolve) last.resolve(reason);
    }
    function tick() {
      unschedule();
      const s = current;
      if (!s || s.manual) return;
      const t = performance.now()-s.start;
      if (t >= s.end) { finish('ended'); return; }
      render(s,t);
      // 읽는 동안에는 매 프레임 그리지 않아요.
      const still = reduced === 'auto' ? reduce.matches : reduced;
      const resting = t>=1000 && (s.change==null || t>=s.change+270);
      if (still || (resting && t<s.end-300)) {
        timer = setTimeout(tick, Math.ceil(s.end-t-(still ? 0 : 300)));
      } else {
        raf = requestAnimationFrame(tick);
        timer = setTimeout(tick, Math.ceil(s.end-t));
      }
    }
    function appearance() {
      scene.classList.toggle('dark',theme==='auto' ? night.matches : theme==='dark');
      if (current?.manual) render(current,current.t); else tick();
    }
    function prepare(s) {
      const {mail,bot} = s;
      cat.style.display = bot ? 'block' : 'none';
      mu.style.display = bot ? 'none' : 'block';
      envelope.style.display = mail ? 'block' : 'none';
      hearts.forEach(h=>h.style.display=s.kind===1?'block':'none');
      block.style.display=hammer.style.display=s.kind===2?'block':'none';
      worry.style.display=s.kind===3?'block':'none';
      clock.style.display=s.kind===4?'block':'none';
      rays.style.display=s.kind===2||s.kind===4?'block':'none';
      spark.style.display = s.kind || mail ? 'none' : 'block';
      spark.style.right = bot ? '0' : '-6%';
      words(s);
      current = s;
      wrapper.hidden = false;
    }
    function play(input) {
      guard();
      const s = normalize(input);
      finish('replaced');
      const finished = new Promise(resolve => { s.resolve=resolve; });
      s.start = performance.now(); s.end = s.duration || 5000;
      prepare(s);
      tick();
      return Object.freeze({
        finished,
        updateTotal(count) {
          if (current!==s || s.kind || s.mail || !valid(count) || count<=s.count) return false;
          const t = performance.now()-s.start;
          if (t>=s.end-300) return false;
          s.count=count; s.total=true; s.change=t; s.end=t+5000;
          words(s); tick(); return true;
        },
        cancel() { if (current===s) finish('cancelled'); }
      });
    }
    // 미리보기·정지 그림용. 자동 재생과 동시에 쓰지 않아요.
    function frame(input, ms, changedAt = null) {
      guard();
      if (!Number.isFinite(ms) || ms<0 || (changedAt!=null &&
        (!Number.isFinite(changedAt) || changedAt<0 || changedAt>ms))) throw new RangeError('시간을 확인해 주세요.');
      const s = normalize(input);
      if ((s.kind || s.mail) && changedAt!=null) throw new TypeError('연속 갱신은 후원용이에요.');
      if (!current?.manual) finish('replaced');
      Object.assign(s,{manual:true,t:ms,total:changedAt!=null,change:changedAt,end:s.duration || (changedAt??0)+5000});
      if (ms>=s.end) { finish('ended'); return; }
      const prev=current;
      if (prev && prev.text===s.text && prev.item===s.item && prev.motion===s.motion && prev.count===s.count && prev.name===s.name && prev.total===s.total) current=s;
      else prepare(s);
      render(s,ms);
    }
    reduce.addEventListener('change',appearance);
    night.addEventListener('change',appearance);
    appearance();
    return Object.freeze({
      play, frame,
      setTheme(value) { guard(); theme=check(value,['auto','light','dark']); appearance(); },
      setReducedMotion(value) { guard(); reduced=check(value,['auto',true,false]); appearance(); },
      stop() { finish('cancelled'); },
      destroy() {
        if (disposed) return;
        disposed=true; finish('destroyed');
        reduce.removeEventListener('change',appearance);
        night.removeEventListener('change',appearance);
        wrapper.remove();
      }
    });
  }
  window.BroadcastMotion = Object.freeze({mount,version:'1.1.0'});
})();
