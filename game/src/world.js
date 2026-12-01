// Ringguard 世界规则：纯逻辑，不碰 DOM，可在 Node 里直接模拟整局。
// 玩法一句话：绕着核心转圈开火，击碎冲向核心的陨星，陨星撞上核心就扣一面护盾。
import {
  CENTER, COMBO_MAX, COMBO_STEP, COMBO_WINDOW, CORE, CORE_RADIUS, KINDS,
  METEOR, ORBIT_RADIUS, PLAYER, PLAYER_RADIUS, STEP, VIEW, WAVE_CLEAR_BONUS, WAVE_LULL,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const EVENT_OVER = 1;
export const EVENT_WAVE = 2;
export const EVENT_CORE_HIT = 4;

/** mulberry32：可复现的种子随机数，截图模式用固定种子，正常游玩用时间种子。 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed) {
  const world = {
    rng: mulberry32(seed >>> 0 || 1),
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    wave: 1,
    shields: CORE.shields,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    kills: 0,
    shots: 0,
    time: 0,
    waveLull: 0,
    toSpawn: 0,
    spawnTimer: 0,
    graceTimer: 0,
    rapidTimer: 0,
    shake: 0,
    banner: '',
    bannerTimer: 0,
    player: { angle: -Math.PI / 2, cooldown: 0 },
    bullets: [],
    meteors: [],
    particles: [],
    floaters: [],
    stars: [],
  };
  resetWorld(world, seed);
  return world;
}

export function resetWorld(world, seed) {
  world.rng = mulberry32(seed >>> 0 || 1);
  world.screen = SCREEN_TITLE;
  world.score = 0;
  world.wave = 1;
  world.shields = CORE.shields;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.kills = 0;
  world.shots = 0;
  world.time = 0;
  world.waveLull = 0;
  world.toSpawn = 0;
  world.spawnTimer = 0;
  world.graceTimer = 0;
  world.rapidTimer = 0;
  world.shake = 0;
  world.banner = '';
  world.bannerTimer = 0;
  world.player.angle = -Math.PI / 2;
  world.player.cooldown = 0;
  world.bullets.length = 0;
  world.meteors.length = 0;
  world.particles.length = 0;
  world.floaters.length = 0;
  world.stars.length = 0;
  // 背景星空：120 颗星，只做装饰，位置固定种子可复现。
  for (let i = 0; i < 120; i += 1) {
    world.stars.push({
      x: world.rng() * VIEW.width,
      y: world.rng() * VIEW.height,
      r: 0.6 + world.rng() * 1.8,
      tw: world.rng() * Math.PI * 2,
    });
  }
}

/** 开局：进游戏、刷第一波、立 WAVE 1 横幅。 */
export function startGame(world) {
  world.screen = SCREEN_PLAY;
  world.score = 0;
  world.wave = 1;
  world.shields = CORE.shields;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.kills = 0;
  world.shots = 0;
  world.time = 0;
  world.graceTimer = 0;
  world.rapidTimer = 0;
  world.bullets.length = 0;
  world.meteors.length = 0;
  world.particles.length = 0;
  world.floaters.length = 0;
  beginWave(world);
}

function beginWave(world) {
  world.toSpawn = METEOR.countBase + (world.wave - 1) * METEOR.countPerWave;
  world.spawnTimer = 0.4;
  world.banner = `WAVE ${world.wave}`;
  world.bannerTimer = 1.6;
}

/** 按波次配比挑一种陨星：波次越高，快的、会分裂的、会拐弯的越多。 */
function pickKind(world) {
  const roll = world.rng();
  const wave = world.wave;
  if (wave >= 4 && roll < 0.12) return 'comet';
  if (wave >= 3 && roll < 0.3) return 'splitter';
  if (wave >= 2 && roll < 0.52) return 'shard';
  if (world.rng() < 0.06) return 'star';
  return 'rock';
}

function spawnMeteor(world) {
  const kind = pickKind(world);
  const def = KINDS[kind];
  const angle = world.rng() * Math.PI * 2;
  const speed = (METEOR.baseSpeed + (world.wave - 1) * METEOR.speedPerWave) * def.speed;
  const drift = (world.rng() - 0.5) * 0.5;
  world.meteors.push({
    kind, angle, x: CENTER.x + Math.cos(angle) * METEOR.spawnRadius,
    y: CENTER.y + Math.sin(angle) * METEOR.spawnRadius,
    vx: 0, vy: 0, speed, drift, hp: def.hp, radius: def.radius,
    rot: world.rng() * Math.PI * 2, spin: (world.rng() - 0.5) * 2.4,
    wobble: world.rng() * Math.PI * 2, born: world.time,
  });
}

function explode(world, x, y, color, count, power) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = (40 + world.rng() * 160) * power;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.4 + world.rng() * 0.4, max: 0.8, color,
      r: 1.5 + world.rng() * 2.5,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 0.9 });
}

/** 击杀结算：连杀加成 + 近核险中求胜翻倍，飘字告诉玩家为什么值这个分。 */
function awardKill(world, meteor) {
  const def = KINDS[meteor.kind];
  const dist = Math.hypot(meteor.x - CENTER.x, meteor.y - CENTER.y);
  const danger = dist < METEOR.killRadius;
  world.combo += 1;
  world.comboTimer = COMBO_WINDOW;
  world.multiplier = Math.min(COMBO_MAX, 1 + (world.combo - 1) * COMBO_STEP);
  let points = Math.round(def.score * world.multiplier * (danger ? METEOR.dangerBonus : 1));
  world.score += points;
  world.kills += 1;
  addFloater(world, meteor.x, meteor.y,
    danger ? `+${points} DANGER!` : `+${points}`, danger ? '#ffd54f' : '#ffffff');
  explode(world, meteor.x, meteor.y, def.color, meteor.kind === 'splitter' ? 22 : 12, 1);
  if (meteor.kind === 'splitter') {
    for (let i = 0; i < 3; i += 1) {
      const a = meteor.angle + (i - 1) * 0.5;
      world.meteors.push({
        kind: 'shard', angle: a, x: meteor.x, y: meteor.y, vx: 0, vy: 0,
        speed: METEOR.baseSpeed * 1.6, drift: (i - 1) * 0.4, hp: 1,
        radius: KINDS.shard.radius, rot: 0, spin: 3, wobble: 0, born: world.time,
      });
    }
  }
  if (meteor.kind === 'star') {
    world.rapidTimer = PLAYER.rapidDuration;
    addFloater(world, meteor.x, meteor.y - 24, 'RAPID FIRE!', '#ffd54f');
  }
}

/** 陨星撞核心：掉一面盾、震屏、短暂无敌免连撞；盾归零则游戏结束。 */
function hitCore(world, meteor) {
  world.shields -= 1;
  world.shake = 14;
  world.graceTimer = CORE.hitGrace;
  world.combo = 0;
  world.multiplier = 1;
  explode(world, meteor.x, meteor.y, '#ff5e78', 18, 1.4);
  if (world.shields <= 0) {
    world.shields = 0;
    world.screen = SCREEN_OVER;
    world.best = Math.max(world.best, world.score);
    return EVENT_OVER;
  }
  return EVENT_CORE_HIT;
}

function fireBullet(world) {
  const p = world.player;
  const x = CENTER.x + Math.cos(p.angle) * ORBIT_RADIUS;
  const y = CENTER.y + Math.sin(p.angle) * ORBIT_RADIUS;
  world.bullets.push({
    x, y,
    vx: Math.cos(p.angle) * PLAYER.bulletSpeed,
    vy: Math.sin(p.angle) * PLAYER.bulletSpeed,
    life: 1.6,
  });
  world.shots += 1;
  p.cooldown = world.rapidTimer > 0 ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
}

/**
 * 推进一步（dt 秒）：输入 {rotate:-1|0|1, fire:boolean}。
 * 返回事件位掩码（EVENT_OVER / EVENT_WAVE / EVENT_CORE_HIT）。
 */
export function stepWorld(world, input, dt) {
  let events = 0;
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.graceTimer > 0) world.graceTimer -= dt;
  if (world.rapidTimer > 0) world.rapidTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }

  // 标题画面：陨星照常飘进来当背景，船不打、核心不掉盾。
  if (world.screen === SCREEN_TITLE) {
    if (world.toSpawn === 0 && world.meteors.length === 0) {
      world.toSpawn = 5;
      world.spawnTimer = 0.5;
    }
  }

  if (world.screen === SCREEN_PLAY) {
    // 转圈：键盘左右 / A D；鼠标会直接把船拽到指针角度（input.js 换算）。
    if (input.rotate !== 0) {
      world.player.angle += input.rotate * PLAYER.angularSpeed * dt;
    } else if (typeof input.angle === 'number') {
      let diff = input.angle - world.player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const maxStep = PLAYER.angularSpeed * 1.6 * dt;
      world.player.angle += Math.max(-maxStep, Math.min(maxStep, diff));
    }
    world.player.cooldown -= dt;
    if (input.fire && world.player.cooldown <= 0) fireBullet(world);
  }

  // 波次产怪：标题画面也刷怪当背景；清波进下一波只在游玩时计。
  if (world.toSpawn > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnMeteor(world);
      world.toSpawn -= 1;
      world.spawnTimer = Math.max(0.4, 1.05 - world.wave * 0.05);
    }
  } else if (world.screen === SCREEN_PLAY && world.meteors.length === 0) {
    if (world.waveLull <= 0) world.waveLull = WAVE_LULL;
    world.waveLull -= dt;
    if (world.waveLull <= 0) {
      world.score += WAVE_CLEAR_BONUS;
      addFloater(world, CENTER.x, CENTER.y - CORE_RADIUS - 34, `+${WAVE_CLEAR_BONUS} WAVE CLEAR`, '#ffd54f');
      world.wave += 1;
      beginWave(world);
      events |= EVENT_WAVE;
    }
  }

  // 子弹：直线飞，出界即灭。
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > VIEW.width + 20 || b.y < -20 || b.y > VIEW.height + 20) {
      world.bullets.splice(i, 1);
    }
  }

  // 陨星：向心飞行；彗星左右蛇行；分裂体出生自带切向速度。
  for (let i = world.meteors.length - 1; i >= 0; i -= 1) {
    const m = world.meteors[i];
    const dx = CENTER.x - m.x;
    const dy = CENTER.y - m.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    let px = -ny;
    let py = nx;
    if (m.kind === 'comet') {
      const wob = Math.sin((world.time - m.born) * 3 + m.wobble) * 0.7;
      px *= wob;
      py *= wob;
    } else {
      px *= m.drift;
      py *= m.drift;
    }
    m.x += (nx * m.speed + px * m.speed * 0.4) * dt;
    m.y += (ny * m.speed + py * m.speed * 0.4) * dt;
    m.rot += m.spin * dt;
    const d = Math.hypot(m.x - CENTER.x, m.y - CENTER.y);
    if (d < CORE_RADIUS + m.radius) {
      world.meteors.splice(i, 1);
      if (world.screen === SCREEN_PLAY && world.graceTimer <= 0) {
        events |= hitCore(world, m);
        if (world.screen === SCREEN_OVER) return events | EVENT_OVER;
      }
    }
  }

  // 子弹命中：最近的一颗陨星吃一发，血清零才结算击杀。
  for (let bi = world.bullets.length - 1; bi >= 0; bi -= 1) {
    const b = world.bullets[bi];
    for (let mi = world.meteors.length - 1; mi >= 0; mi -= 1) {
      const m = world.meteors[mi];
      const d = Math.hypot(b.x - m.x, b.y - m.y);
      if (d < m.radius + PLAYER.bulletRadius + 7) {
        world.bullets.splice(bi, 1);
        m.hp -= 1;
        explode(world, b.x, b.y, '#ffffff', 3, 0.5);
        if (m.hp <= 0) {
          world.meteors.splice(mi, 1);
          if (world.screen === SCREEN_PLAY) awardKill(world, m);
        }
        break;
      }
    }
  }

  // 粒子与飘字：只做视觉衰减。
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  return events;
}

export { STEP };
