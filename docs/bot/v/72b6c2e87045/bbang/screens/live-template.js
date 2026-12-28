// 방송 중 화면의 뼈대 — live.js 에서 나눴다(2026-12-23, 화면 파일 5만 바이트 아래로). 글과 자리는 그대로예요.
import {avatar} from '../ui/common.js';
import {ico} from '../icons.js';

export const VIEWER_TIP='청취자 화면을 볼 계정 (내 방송 계정과 다른 계정)';
// 방송 중 화면 시안 B(2026-12-22 지원 님 "B로 해"): 단추마다 그림 + 글자, 오른쪽은 탭 없이 신청곡 + 바로 하기 3×3.
const tool=(id,name,glyph)=>`<button class="plain vTool" id="${id}" aria-label="${name}">${ico(glyph)}<span>${name}</span></button>`;
export const template=()=>`<header class="row liveInfo">
  <h1 class="cut"></h1><button id="editLive" class="liveEdit" title="방송 제목과 공지 바꾸기">${ico('Pencil')}제목·공지 바꾸기</button>
  <div class="row status"><i></i><span id="phase"></span><span id="time"></span></div>
  <div class="row stats"><span class="stat boost" id="boost" hidden title="스푼 순위 부스터가 켜져 있어요">부스터 중</span>
    <span class="stat aim" id="spoonAim" hidden role="group" aria-label="스푼 후원 목표">${ico('Gift')}<span class="aimText"><b class="cut"></b><small></small></span><span class="meter" role="meter" aria-valuemin="0" aria-valuemax="100"><i></i></span></span>
    <button class="stat" id="signal" title="방송 건강 상태와 PC 사양 설정" aria-haspopup="dialog">${ico('Signal')}<small></small></button>
    <button class="bigStat" id="showListeners" title="누르면 청취자 목록이 열려요"><small>${ico('Headphones')}청취자</small><b id="listeners">—</b></button>
    <span class="bigStat" title="좋아요"><small>${ico('Heart')}좋아요</small><b id="likes">—</b></span>
    <span class="bigStat spoonStat" title="이번 방송에서 받은 스푼"><small>${ico('Spoon')}이번 방송 받은 스푼</small><b id="spoons" aria-label="받은 스푼">—</b></span></div></header>
  <div id="warnings"><div id="trouble" hidden><span role="alert"></span>
    <button class="soft" id="checkMix" hidden>소리 확인</button>
    <button class="soft" id="muteIssue" hidden title="이 알림은 이 휴대폰에서 다시 띄우지 않아요. 설정에서 되돌릴 수 있어요.">다시 보지 않기</button>
    <button class="primary" id="resume">같은 방송 이어하기</button><button id="reconnect">스푼 다시 연결하기</button></div>
    <button id="pauseSave" hidden></button><div id="airReplay" hidden></div>
    <p id="recordingError" role="alert" hidden></p></div>
  <div class="liveGrid">
    <section id="v13" class="pane" aria-label="청취자 화면">
      <div class="row" id="vTools">${tool('reload','새로고침','Refresh13')}${tool('soundViewer','소리 켜기','VolumeX')}${tool('clean','채팅 보기','MessageCircle')}${tool('detach','따로 띄우기','Pop')}${tool('foldViewer','접기','ChevronLeft')}</div>
      <div id="vSpace"><div class="phone"><img class="cover" alt="" hidden>
        <div class="phoneTop"><div class="row">${avatar()}<span class="host cut"></span><span class="count">${ico("Headphones")}<span></span></span></div><div id="showTitle"></div><span class="scope"></span></div>
        <div class="phoneBottom"><div id="phoneChat"></div><div class="row phoneTools"><span>채팅 입력</span>${ico("Heart")}${ico("Gift")}</div></div>
        <div id="viewerSlot" data-viewer-box></div><small id="viewerNote"></small></div></div>
      <div class="row vActions"><button id="vSnap" class="primary">${ico('Camera')}지금 장면 찍기</button><button id="vAccount" title="${VIEWER_TIP}" aria-label="${VIEWER_TIP}">${ico('Smartphone')}<span>보는 계정</span></button></div>
      <button id="vFold">${ico('ChevronRight')}청취자 화면</button></section>
    <section class="pane" id="chat"></section>
    <section class="pane" id="progress"><div class="tabs row"><button data-tab="0">신청곡 · 바로 하기</button></div>
      <div id="side" tabindex="0"><section id="running">
        <section id="songs"><div class="row songHead"><h3>신청곡 <small></small></h3>
          <button type="button" id="songAccept" role="switch" aria-checked="false"><span>신청 받기</span><i class="sw" aria-hidden="true"></i></button></div>
          <div id="nowSong"></div><div id="songQueue"></div></section>
        <div id="game"></div>
        <div id="quick14" role="group" aria-labelledby="quickTitle">
          <div class="row quickHead"><strong id="quickTitle">바로 하기</strong><button id="gamePicker" class="plain" hidden>${ico('Gamepad2')}<span>놀이 시작</span></button>
          <button class="plain" id="editJobs" title="바로 하기 앞 여섯 칸을 바꿔요">${ico('SlidersHorizontal')}버튼 고르기</button>
          <button class="plain" id="favoriteJobs" title="바로 하기 버튼과 스티커·효과음을 한 번에 보여 줘요">${ico('Ellipsis')}더 보기</button></div>
          <div id="autoGames"></div>
          <div class="jobGrid"><div id="jobSlots"></div>
          <button id="quizBox" class="soft" data-official="quiz"><span class="st"></span><b></b>${ico('Star')}퀴즈 내기</button>
          <button id="luckyBox" class="soft" data-official="luckyBox"><span class="st"></span><b></b>${ico('Gift')}럭키박스</button>
          <button id="myItems" class="soft" data-official="items"><span class="st"></span>${ico('Package')}아이템 쓰기</button></div></div></section></div></section>
  </div>`;
