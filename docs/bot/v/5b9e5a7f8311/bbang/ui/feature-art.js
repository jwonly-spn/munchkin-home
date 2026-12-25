export const replay = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 104" aria-hidden="true">
<defs>
<linearGradient id="rec-bg" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#f6f4ff"/><stop offset="1.000" stop-color="#e7e2ff"/></linearGradient>
<linearGradient id="rec-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0.000" stop-color="#716be2"/><stop offset="0.333" stop-color="#c6a7f4"/><stop offset="0.667" stop-color="#ffccad"/><stop offset="1.000" stop-color="#f9b59e"/></linearGradient>
<linearGradient id="rec-hill" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#6254b1"/><stop offset="1.000" stop-color="#362577"/></linearGradient>
<linearGradient id="rec-paper" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#ffffff"/><stop offset="1.000" stop-color="#f3f0ff"/></linearGradient>
<linearGradient id="rec-accent" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#a190ff"/><stop offset="1.000" stop-color="#6452dc"/></linearGradient>
<filter id="rec-shade" x="-60%" y="-60%" width="220%" height="240%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#352580" flood-opacity=".18"/><feDropShadow dx="0" dy="1.3" stdDeviation=".9" flood-color="#382790" flood-opacity=".12"/></filter>
</defs>
<rect width="136" height="104" rx="18" fill="url(#rec-bg)"/>
<defs><clipPath id="rec-in"><rect x="22" y="19" width="86" height="59" rx="10"/></clipPath></defs>
<g transform="rotate(-6 65 49)">
<rect x="19" y="16" width="92" height="65" rx="13" fill="white" filter="url(#rec-shade)"/>
<g clip-path="url(#rec-in)">
<rect x="22" y="19" width="86" height="59" fill="url(#rec-sky)"/>
<circle cx="89" cy="36" r="8" fill="#fff6dc"/>
<path fill="#aa8fd7" d="M22 47Q36 36 50 45T74 50C90 43 97 46 108 39V81H21Z"/>
<path fill="#7261bf" d="M21 43C44 41 53 64 73 56S98 49 110 54V80H21Z"/>
<path fill="url(#rec-hill)" d="M21 51C37 47 48 68 71 61S91 50 111 47V82H21Z"/>
<g fill="#fff" opacity=".8"><circle cx="39" cy="32" r="1.2"/><circle cx="45" cy="27" r=".7"/><circle cx="70" cy="33" r=".7"/></g>
<path d="M31 70H98" stroke="white" opacity=".43" stroke-width="2.2" stroke-linecap="round"/>
<path d="M31 70H53" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="53" cy="70" r="2.4" fill="white"/>
<circle cx="63" cy="46" r="14.5" fill="#443085" fill-opacity=".32" stroke="white" stroke-opacity=".6"/>
<path d="M59 39.7Q59 37.8 61 38.9L71 44.8Q72.8 46 71 47.2L61 53.1Q59 54.2 59 52.3Z" fill="white"/>
</g></g>
<g filter="url(#rec-shade)"><rect x="80" y="55" width="40" height="32" rx="10" fill="url(#rec-paper)" stroke="white" stroke-width="1.7"/>
<path d="M90 78V72M97 78V64M104 78V69M111 78V66" stroke="url(#rec-accent)" stroke-width="4.3" stroke-linecap="round"/></g>
</svg>`;
export const relive = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 104" aria-hidden="true">
<defs>
<linearGradient id="time-bg" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#f2f6ff"/><stop offset="1.000" stop-color="#e1e8ff"/></linearGradient>
<linearGradient id="time-rim" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#ffffff"/><stop offset="1.000" stop-color="#dddff5"/></linearGradient>
<linearGradient id="time-face" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#f3f5ff"/><stop offset="1.000" stop-color="#ffffff"/></linearGradient>
<linearGradient id="time-orbit" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#889dfb"/><stop offset="0.500" stop-color="#6554dd"/><stop offset="1.000" stop-color="#b4c5ff"/></linearGradient>
<linearGradient id="time-play" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#a697ff"/><stop offset="0.500" stop-color="#6958e7"/><stop offset="1.000" stop-color="#5245cf"/></linearGradient>
<filter id="time-shade" x="-60%" y="-60%" width="220%" height="240%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#352580" flood-opacity=".18"/><feDropShadow dx="0" dy="1.3" stdDeviation=".9" flood-color="#382790" flood-opacity=".12"/></filter>
</defs>
<rect width="136" height="104" rx="18" fill="url(#time-bg)"/>
<g filter="url(#time-shade)">
<circle cx="66" cy="51" r="33" fill="url(#time-rim)" stroke="white" stroke-width="1.4"/>
<circle cx="66" cy="51" r="28" fill="url(#time-face)" stroke="#e0e4fc"/>
</g>
<g stroke="#9a9fda" stroke-width="2.4" stroke-linecap="round"><path d="M66 27V30M66 72V75M42 51H45M87 51H90"/></g>
<path d="M66 36V51L77 57" fill="none" stroke="#3c386e" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="66" cy="51" r="3.5" fill="#7164ee"/><circle cx="66" cy="51" r="1.4" fill="white"/>
<path d="M44 84A40 40 0 1 1 101 31" stroke="url(#time-orbit)" stroke-width="6" stroke-linecap="round" fill="none"/>
<path d="M89.5 31.8L102 33.7L104.6 20.8" stroke="#604fda" stroke-width="5.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<g filter="url(#time-shade)">
<circle cx="94" cy="71" r="16.6" fill="url(#time-play)" stroke="#fff" stroke-width="2.2"/>
<path fill="white" d="M90 64.7Q90 62.9 92 64L102 70Q103.6 71 102 72L92 78Q90 79.1 90 77.3Z"/></g>
</svg>`;
export const pip = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 104" aria-hidden="true">
<defs>
<linearGradient id="game-bg" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#f6f5ff"/><stop offset="1.000" stop-color="#e4e2ff"/></linearGradient>
<linearGradient id="game-paper" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#ffffff"/><stop offset="1.000" stop-color="#f8f8ff"/></linearGradient>
<linearGradient id="game-music" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#c3bcff"/><stop offset="1.000" stop-color="#9187ef"/></linearGradient>
<linearGradient id="game-screen" x1="0" y1="0" x2="0.54" y2="1"><stop offset="0.000" stop-color="#7065c8"/><stop offset="0.500" stop-color="#383367"/><stop offset="1.000" stop-color="#262346"/></linearGradient>
<filter id="game-shade" x="-60%" y="-60%" width="220%" height="240%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#352580" flood-opacity=".18"/><feDropShadow dx="0" dy="1.3" stdDeviation=".9" flood-color="#382790" flood-opacity=".12"/></filter>
</defs>
<rect width="136" height="104" rx="18" fill="url(#game-bg)"/>
<g filter="url(#game-shade)">
<rect x="15" y="15" width="84" height="60" rx="11" fill="url(#game-paper)" stroke="white" stroke-width="1.6"/>
<path d="M16 30H98" stroke="#dfddf8"/>
<g fill="#a098e6"><circle cx="24" cy="23" r="2.1"/><circle cx="31" cy="23" r="2.1" opacity=".7"/><circle cx="38" cy="23" r="2.1" opacity=".45"/></g>
<rect x="22" y="37" width="26" height="30" rx="5" fill="url(#game-music)"/>
<path d="M27 50V54M31 46V58M35 42V62M39 47V57M43 49V55" stroke="white" stroke-width="2" stroke-linecap="round"/>
</g>
<g filter="url(#game-shade)">
<rect x="52" y="31" width="69" height="56" rx="11" fill="url(#game-screen)" stroke="white" stroke-width="2.2"/>
<g transform="translate(86.5 59.5)">
<circle r="20" fill="#fff" stroke="#a298fa" stroke-width="1"/>
<path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(0)" fill="#9180ff"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(45)" fill="#ece9ff"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(90)" fill="#ffa980"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(135)" fill="#fff1d1"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(180)" fill="#9180ff"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(225)" fill="#ece9ff"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(270)" fill="#ffad88"/><path d="M0 0L-7.1 -17.1A18.5 18.5 0 0 1 7.1 -17.1Z" transform="rotate(315)" fill="#fff1d1"/>
<circle r="5.3" fill="white"/><circle r="2.9" fill="#5444b9"/>
<path d="M-4 -23H4Q5.7 -23 4.8 -21L1 -14Q0 -12 -1 -14L-4.8 -21Q-5.7 -23 -4 -23" fill="white" stroke="#514693" stroke-width="1"/>
</g>
<path d="M59 44V39H64M114 74V79H109" fill="none" stroke="#d2ceff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
</g>
</svg>`;
export const mumu = `<svg class="mumu-scene" viewBox="87 0 526 526" xmlns="http://www.w3.org/2000/svg"><style>.mu-eyes,.mu-paws{display:none}</style><defs>
        <radialGradient id="mu-halo">
          <stop stop-color="#9496ff" stop-opacity=".75"/><stop offset=".55" stop-color="#7771f1" stop-opacity=".32"/>
          <stop offset="1" stop-color="#6463ec" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="mu-violet" x1="0" x2="1" y2=".12">
          <stop stop-color="#817fff" stop-opacity="0"/><stop offset=".26" stop-color="#786aff"/>
          <stop offset=".54" stop-color="#ad91ff"/><stop offset=".8" stop-color="#78abff"/>
          <stop offset="1" stop-color="#779fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="mu-ice" x1="0" y1=".2" x2="1" y2="0">
          <stop stop-color="#68dcff" stop-opacity="0"/><stop offset=".28" stop-color="#79bdff"/>
          <stop offset=".72" stop-color="#9574ff"/><stop offset="1" stop-color="#ce99ff" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="mu-white" cx=".42" cy=".28" r=".75">
          <stop stop-color="#fff"/><stop offset=".52" stop-color="#f6f7ff"/>
          <stop offset=".78" stop-color="#dfe1f8"/><stop offset=".92" stop-color="#adb1e0"/><stop offset="1" stop-color="#e1ddff"/>
        </radialGradient>
        <linearGradient id="mu-metal" x2=".28" y2="1">
          <stop stop-color="#fff"/><stop offset=".16" stop-color="#a9acce"/><stop offset=".43" stop-color="#4d5275"/>
          <stop offset=".63" stop-color="#c9ceff"/><stop offset=".84" stop-color="#6762ad"/><stop offset="1" stop-color="#e3deff"/>
        </linearGradient>
        <linearGradient id="mu-band" x2="0" y2="1">
          <stop stop-color="#46485f"/><stop offset=".15" stop-color="#191924"/><stop offset=".75" stop-color="#070710"/><stop offset="1" stop-color="#55548c"/>
        </linearGradient>
        <radialGradient id="mu-cup" cx=".38" cy=".06" r=".94">
          <stop stop-color="#545871"/><stop offset=".26" stop-color="#262837"/><stop offset=".7" stop-color="#0d0e19"/>
          <stop offset=".9" stop-color="#141329"/><stop offset="1" stop-color="#4c4a81"/>
        </radialGradient>
        <linearGradient id="mu-eye" x2="0" y2="1">
          <stop stop-color="#1d1e30"/><stop offset=".52" stop-color="#27273c"/><stop offset="1" stop-color="#555278"/>
        </linearGradient>
        <path id="mu-spark" d="M0-35Q3-4 33 0Q3 4 0 35Q-3 4-33 0Q-3-4 0-35Z"/>
        <path id="mu-arch" d="M86 260C86 57 426 57 426 260" fill="none"/>
        <path id="mu-face" d="M125 274 Q127 226 149 187 C158 170 194 196 224 225 Q256 219 289 225 C319 196 355 170 364 187 Q386 226 388 274 C400 359 369 421 256 425 C143 421 113 359 125 274Z"/>
        <g id="mu-ear">
          <rect x="72" y="235" width="75" height="163" rx="36" fill="url(#mu-band)" stroke="#121221" stroke-width="5"/>
          <path d="M131 258Q145 282 138 366" fill="none" stroke="#656588" stroke-width="2"/>
          <rect x="36" y="234" width="95" height="167" rx="46" fill="url(#mu-metal)" stroke="#d4d3ff" stroke-width="2"/>
          <rect x="41" y="238" width="86" height="158" rx="42" fill="url(#mu-band)" stroke="#080917" stroke-width="2"/>
          <rect x="42" y="240" width="77" height="151" rx="38" fill="url(#mu-cup)" stroke="url(#mu-metal)" stroke-width="1.4"/>
          <path d="M51 291V275Q53 256 68 251" fill="none" stroke="#dfebff" stroke-width="2" opacity=".55" stroke-linecap="round"/>
          <path d="M49 346Q50 375 75 382" fill="none" stroke="#a4a1ff" stroke-width="2" opacity=".65" stroke-linecap="round"/>
        </g>
        <g id="mu-lens">
          <ellipse cx="201" cy="320" rx="18" ry="22" fill="url(#mu-eye)"/>
          <circle cx="195" cy="311" r="5.5" fill="#fff"/>
          <circle cx="208" cy="329" r="3" fill="#dfdeff"/>
        </g>
      </defs><g class="mu-float">
        <g transform="translate(94 -10)">
          <g class="mu-headset">
            <use href="#mu-arch" stroke="url(#mu-metal)" stroke-width="53"/>
            <use href="#mu-arch" stroke="url(#mu-band)" stroke-width="45"/>
            <use href="#mu-arch" stroke="#8584a5" stroke-width="2" transform="translate(0 -15)" opacity=".63"/>
          </g>
          <use href="#mu-face" fill="url(#mu-white)" stroke="white" stroke-width="3"/>
          <path d="M154 235Q159 190 173 199Q190 206 205 224Q173 219 154 235 M358 235Q353 190 339 199Q322 206 307 224Q339 219 358 235" fill="#c1c3ea" opacity=".5"/>
          <g class="mu-eyes"><use href="#mu-lens"/><use href="#mu-lens" x="110"/></g>
          <path class="mu-happy" d="M182 325Q201 295 220 325 M292 325Q311 295 330 325" fill="none" stroke="#303046" stroke-width="11" stroke-linecap="round"/>
          <g class="mu-smile" fill="#ffb7cd">
            <ellipse cx="180" cy="346" rx="19" ry="9"/><ellipse cx="332" cy="346" rx="19" ry="9"/>
            <path d="M241 343Q256 362 271 343" fill="none" stroke="#38374f" stroke-width="7" stroke-linecap="round"/>
          </g>
          <g class="mu-headset">
            <use href="#mu-ear" transform="rotate(4 85 310)"/>
            <use href="#mu-ear" transform="translate(512 0) scale(-1 1) rotate(4 85 310)"/>
            <g transform="translate(431 311)">
              <use class="mu-star" href="#mu-spark" fill="white"/>
            </g>
            <g class="mu-paws" fill="url(#mu-white)" stroke="white" stroke-width="2">
              <ellipse cx="46" cy="338" rx="34" ry="39" transform="rotate(28 46 338)"/>
              <ellipse cx="466" cy="338" rx="34" ry="39" transform="rotate(-28 466 338)"/>
            </g>
          </g>
        </g>
      </g>
    </svg>`;
