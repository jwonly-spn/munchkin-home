// 송출이 없는 봇의 홈(look.has.air=false — 2026-12-23). 화면은 먼치킨 폴더(munchkin/home/home.js)에 있고 봇일 때만 읽어요.
import {has} from '../look-name.js';
const own=has.air?null:await import('/bot/v/5b9e5a7f8311/munchkin/home/home.js');
export const readyBot=ctx=>own.homeScreen(ctx);
