// Ringguard 截图摆拍：?shot=start|play|over 时，用自动驾驶把真实规则向前推一段，
// 再定格画一帧——画面是游戏自己跑出来的，不是拼出来的图。
// 玩法：船要转到陨星所在的角度才能打中它，所以自动驾驶永远瞄最近的陨星；
// 摆烂版（over）只管转、不开火，核心被连撞三次就进入 GAME OVER。
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startGame, stepWorld } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 70;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

function angleTo(from, to) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** 瞄最近陨星的角度；没有陨星就回正上方待命。 */
function nearestMeteorAngle(world) {
  let best = null;
  let bestDist = Infinity;
  for (const m of world.meteors) {
    const d = Math.hypot(m.x - 640, m.y - 400);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  if (!best) return -Math.PI / 2;
  return Math.atan2(best.y - 400, best.x - 640);
}

/** 好飞行员：永远瞄最近的陨星、一直开火。 */
function goodPilot(world) {
  const target = nearestMeteorAngle(world);
  const diff = angleTo(world.player.angle, target);
  const rotate = diff > 0.08 ? 1 : diff < -0.08 ? -1 : 0;
  return { rotate, fire: true, angle: undefined };
}

/** 糊涂飞行员：只转圈、不开火，迟早被撞碎核心。 */
function lazyPilot() {
  return { rotate: 1, fire: false, angle: undefined };
}

/**
 * 把 world 推到指定场景，返回要画的屏和展示用的最高分。
 * start：标题画面，背后已有陨星在飘；play：打了 30 秒的中盘；
 * over：糊涂飞行员打到核心碎掉，GAME OVER 定格。
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'over') {
    world.screen = SCREEN_TITLE;
    for (let t = 0; t < START_SECONDS; t += SAMPLE) {
      stepWorld(world, { rotate: 0, fire: false, angle: undefined }, SAMPLE);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  startGame(world);
  if (name === 'over') {
    // 先好好打 25 秒攒下真实分数，再摆烂：GAME OVER 定格时分数不是 0。
    for (let t = 0; t < 25; t += SAMPLE) {
      stepWorld(world, goodPilot(world), SAMPLE);
      if (world.screen === SCREEN_OVER) break;
    }
    for (let t = 0; t < END_LIMIT_SECONDS && world.screen !== SCREEN_OVER; t += SAMPLE) {
      stepWorld(world, lazyPilot(), SAMPLE);
    }
    return { screen: SCREEN_OVER, best: world.score };
  }
  // 中盘：打到第 4 波、场上至少 6 颗陨星时定格，画面要热闹；
  // 45 秒还没凑够就放宽到 4 颗，别拖到波次间歇的空场。
  for (let t = 0; t < PLAY_SECONDS; t += SAMPLE) {
    stepWorld(world, goodPilot(world), SAMPLE);
    if (world.wave >= 4 && world.meteors.length >= 6) break;
    if (t > 45 && world.meteors.length >= 4) break;
    if (world.screen === SCREEN_OVER) break;
  }
  const over = world.screen === SCREEN_OVER;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
