// Ringguard 星环守卫 — 截图摆拍：用自动驾驶把真实规则向前推演，再定格一帧。
// 用法：index.html?shot=start | play | action | over，配合无头浏览器截图。

import { CORE } from './config.js';
import { stepWorld, startRun } from './world.js';

// 自动驾驶：永远瞄准离核心最近的那颗陨星，船位也追着它走。
export function autopilotInput(world) {
  let target = null;
  let bestDist = Infinity;
  for (const rock of world.rocks) {
    const d = Math.hypot(rock.x - CORE.x, rock.y - CORE.y);
    if (d < bestDist) { bestDist = d; target = rock; }
  }
  if (!target) return { turn: 0, aimAngle: world.shipAngle, firing: false };
  const shipX = CORE.x + Math.cos(world.shipAngle) * 92;
  const shipY = CORE.y + Math.sin(world.shipAngle) * 92;
  // 预判弹道：按子弹速度估算提前量
  const distToShip = Math.hypot(target.x - shipX, target.y - shipY);
  const lead = distToShip / 560;
  const futureDist = Math.max(46, target.dist - target.speed * lead);
  const fx = CORE.x + Math.cos(target.angle) * futureDist;
  const fy = CORE.y + Math.sin(target.angle) * futureDist;
  const aim = Math.atan2(fy - shipY, fx - shipX);
  // 船转到目标方位附近
  let diff = target.angle - world.shipAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = diff > 0.06 ? 1 : diff < -0.06 ? -1 : 0;
  return { turn, aimAngle: aim, firing: true };
}

// 糊涂驾驶：不转圈、乱开火，专供 GAME OVER 摆拍与冒烟测试。
export function idleInput() {
  return { turn: 0, aimAngle: 0.7, firing: false };
}

const STEP = 1 / 60;

function runFor(world, seconds, pilot) {
  const frames = Math.floor(seconds / STEP);
  for (let i = 0; i < frames; i += 1) {
    stepWorld(world, STEP, pilot(world));
    if (world.phase === 'over') break;
  }
}

// 按 shot 名把世界推演到指定画面，返回后 main 直接渲染一帧即可。
export function stageShot(world, name) {
  if (name === 'start') {
    world.phase = 'title';
    return world;
  }
  startRun(world);
  if (name === 'play') {
    runFor(world, 46, autopilotInput);
  } else if (name === 'action') {
    runFor(world, 95, autopilotInput);
  } else if (name === 'over') {
    // 先认真打一段攒下分数，再撒手不管，让核心被撞碎结算
    runFor(world, 26, autopilotInput);
    runFor(world, 90, idleInput);
    if (world.phase !== 'over') {
      // 兜底：直接把护盾耗尽并结算，保证结束画面成立
      world.shields = 0;
      world.phase = 'over';
      world.best = Math.max(world.best, world.score);
    }
  }
  return world;
}
