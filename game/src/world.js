// Ringguard 星环守卫 — 世界规则：生成、移动、碰撞、计分、波次。
// 纯逻辑，不碰 DOM / Canvas，Node 里也能直接跑冒烟测试。

import { CORE, SHIP, BULLET, SCORE, ROCKS, WAVE, COMET_WIGGLE } from './config.js';

// 可复现的随机源（mulberry32）：同样的种子跑出同样的局面，截图与测试都靠它。
export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed = 20261202) {
  return {
    rng: makeRng(seed),
    time: 0,
    phase: 'title', // title | playing | over
    score: 0,
    best: 0,
    wave: 0,
    shields: CORE.maxShields,
    shipAngle: -Math.PI / 2,
    aimAngle: -Math.PI / 2,
    fireCooldown: 0,
    rapidTimer: 0,
    combo: 0,
    comboTimer: 0,
    rocks: [],
    bullets: [],
    sparks: [],
    floaters: [],
    toSpawn: 0,
    spawnTimer: 0,
    restTimer: 0,
    bonusPaid: true,
    shake: 0,
    events: [], // 本帧发生的音效事件名，main 负责播
  };
}

export function startRun(world) {
  // 中途按 R 重开也要先把本局分数记进最佳分，否则一局好成绩会被直接抹掉
  // （此前 best 只在 GAME OVER 的 hitCore 里更新）。
  world.best = Math.max(world.best, world.score);
  world.phase = 'playing';
  world.score = 0;
  world.wave = 0;
  world.shields = CORE.maxShields;
  world.rocks.length = 0;
  world.bullets.length = 0;
  world.sparks.length = 0;
  world.floaters.length = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.rapidTimer = 0;
  world.fireCooldown = 0;
  world.restTimer = 0.6;
  world.shake = 0;
  // 波次状态必须一并清零：此前 toSpawn / spawnTimer / bonusPaid 没有重置，
  // 刷怪途中重开会带着上一局剩余的待刷数，在 wave=0 时先冒出一批「第 0 波」
  // 陨星，清波奖励的已发标记也会残留到新局。
  world.toSpawn = 0;
  world.spawnTimer = 0;
  world.bonusPaid = true;
  // 船头与瞄准回到初始朝上，暂停标记（main 挂在 world 上）也清掉：
  // 暂停中按 R 重开后新局不应仍冻在 PAUSED 画面下。
  world.shipAngle = -Math.PI / 2;
  world.aimAngle = -Math.PI / 2;
  world.paused = false;
}

export function comboMultiplier(world) {
  return Math.min(SCORE.comboMax, 1 + Math.floor(world.combo / SCORE.comboStep));
}

function pickKind(world) {
  const roll = world.rng();
  if (roll < WAVE.goldChance) return 'gold';
  if (world.wave >= WAVE.cometFromWave && roll < 0.30) return 'comet';
  if (world.wave >= WAVE.splitterFromWave && roll < 0.52) return 'splitter';
  return 'rock';
}

function spawnRock(world, kind, angle, dist, speedScale = 1) {
  const spec = ROCKS[kind];
  const speedFactor = (1 + (world.wave - 1) * WAVE.speedGrowth) * speedScale;
  world.rocks.push({
    kind,
    x: CORE.x + Math.cos(angle) * dist,
    y: CORE.y + Math.sin(angle) * dist,
    angle,
    dist,
    radius: spec.radius,
    hp: spec.hp,
    speed: spec.speed * speedFactor * (0.85 + world.rng() * 0.3),
    spin: (world.rng() - 0.5) * 1.6,
    rot: world.rng() * Math.PI * 2,
    phase: world.rng() * Math.PI * 2,
    wobble: kind === 'comet',
  });
}

function beginWave(world) {
  world.wave += 1;
  world.bonusPaid = false;
  world.toSpawn = WAVE.baseCount + (world.wave - 1) * WAVE.countPerWave;
  world.spawnTimer = 0;
  world.events.push('wave');
  addFloater(world, CORE.x, CORE.y - 90, 'WAVE ' + world.wave, '#90e0ef');
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.2 });
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = 40 + world.rng() * 130;
    world.sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.35 + world.rng() * 0.3,
      color,
    });
  }
}

function awardKill(world, rock) {
  const distToCore = Math.hypot(rock.x - CORE.x, rock.y - CORE.y);
  const danger = distToCore < CORE.dangerRadius + rock.radius;
  let points = SCORE[rock.kind] * comboMultiplier(world);
  if (danger) points *= SCORE.dangerMultiplier;
  world.score += points;
  world.combo += 1;
  world.comboTimer = SCORE.comboWindow;
  addFloater(
    world, rock.x, rock.y - rock.radius - 6,
    (danger ? 'DANGER! +' : '+') + points,
    danger ? '#ff5964' : '#ffe74c',
  );
  return danger;
}

function destroyRock(world, rock, deferredShards) {
  const spec = ROCKS[rock.kind];
  burst(world, rock.x, rock.y, spec.edge, rock.kind === 'splitter' ? 16 : 10);
  awardKill(world, rock);
  world.events.push('boom');
  if (rock.kind === 'splitter') {
    // 碎片先攒进 deferredShards，等本帧子弹碰撞结算完再生成（见 stepWorld）：
    // 此前当场 push 进 world.rocks，同一帧后面的子弹会立刻命中刚裂出、
    // 还没移动过一帧的碎片，等于碎片凭空被连带打掉。
    for (let i = 0; i < 3; i += 1) {
      const a = rock.angle + (i - 1) * 0.55 + (world.rng() - 0.5) * 0.2;
      deferredShards.push({ angle: a, dist: rock.dist + 14, slot: i - 1, x: rock.x, y: rock.y });
    }
  }
  if (rock.kind === 'gold') {
    world.rapidTimer = SHIP.rapidDuration;
    world.events.push('power');
    addFloater(world, rock.x, rock.y - 26, 'RAPID FIRE!', '#ffd60a');
  }
}

function hitCore(world, rock) {
  world.shields -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.shake = 0.45;
  burst(world, CORE.x, CORE.y, '#ff5964', 22);
  world.events.push('corehit');
  addFloater(world, CORE.x, CORE.y + CORE.radius + 26, 'SHIELD DOWN!', '#ff5964');
  if (world.shields <= 0) {
    world.phase = 'over';
    world.best = Math.max(world.best, world.score);
    world.events.push('gameover');
  }
}

// input: { turn: -1|0|1, aimAngle: number|null, firing: bool }
export function stepWorld(world, dt, input) {
  world.time += dt;
  world.events.length = 0;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);

  // 粒子与飘字永远推进，标题/结束画面也好看
  for (const s of world.sparks) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
  }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  for (const f of world.floaters) { f.y -= 26 * dt; f.life -= dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);

  if (world.phase !== 'playing') return;

  // 飞船：键盘转圈，鼠标给瞄准方向
  if (input.turn !== 0) world.shipAngle += input.turn * SHIP.turnSpeed * dt;
  if (input.aimAngle !== null && input.aimAngle !== undefined) {
    world.aimAngle = input.aimAngle;
  } else {
    world.aimAngle = world.shipAngle;
  }
  const shipX = CORE.x + Math.cos(world.shipAngle) * SHIP.orbitRadius;
  const shipY = CORE.y + Math.sin(world.shipAngle) * SHIP.orbitRadius;

  // 开火
  world.fireCooldown -= dt;
  if (world.rapidTimer > 0) world.rapidTimer -= dt;
  if (input.firing && world.fireCooldown <= 0) {
    const interval = world.rapidTimer > 0 ? SHIP.rapidInterval : SHIP.fireInterval;
    world.fireCooldown = interval;
    world.bullets.push({
      x: shipX, y: shipY,
      vx: Math.cos(world.aimAngle) * BULLET.speed,
      vy: Math.sin(world.aimAngle) * BULLET.speed,
      life: BULLET.life,
    });
    world.events.push('shoot');
  }

  // 连杀保鲜
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // 波次：休整 -> 刷怪 -> 清完结算
  if (world.toSpawn > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = Math.max(0.35, 0.9 - world.wave * 0.05);
      spawnRock(world, pickKind(world), world.rng() * Math.PI * 2, WAVE.spawnRadius);
      world.toSpawn -= 1;
    }
  } else if (world.rocks.length === 0) {
    if (world.wave > 0 && !world.bonusPaid) {
      world.bonusPaid = true;
      const bonus = SCORE.waveClearBonus * world.wave;
      world.score += bonus;
      addFloater(world, CORE.x, CORE.y - 60, 'WAVE CLEAR +' + bonus, '#80ed99');
      world.events.push('clear');
    }
    world.restTimer -= dt;
    if (world.restTimer <= 0) {
      beginWave(world);
      world.restTimer = WAVE.restBetween;
    }
  }

  // 陨星向核心推进；彗星走蛇行
  for (const rock of world.rocks) {
    rock.dist -= rock.speed * dt;
    rock.rot += rock.spin * dt;
    let x = CORE.x + Math.cos(rock.angle) * rock.dist;
    let y = CORE.y + Math.sin(rock.angle) * rock.dist;
    if (rock.wobble) {
      const off = Math.sin(world.time * COMET_WIGGLE.frequency + rock.phase) * COMET_WIGGLE.amplitude;
      const px = Math.cos(rock.angle + Math.PI / 2);
      const py = Math.sin(rock.angle + Math.PI / 2);
      const fade = Math.min(1, Math.max(0, (rock.dist - 60) / 220));
      x += px * off * fade;
      y += py * off * fade;
    }
    rock.x = x; rock.y = y;
  }

  // 子弹推进
  for (const b of world.bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
  }
  world.bullets = world.bullets.filter((b) => b.life > 0);

  // 子弹打陨星
  const deadRocks = new Set();
  const deadBullets = new Set();
  const deferredShards = [];
  world.bullets.forEach((b, bi) => {
    world.rocks.forEach((rock, ri) => {
      if (deadRocks.has(ri) || deadBullets.has(bi)) return;
      const d = Math.hypot(b.x - rock.x, b.y - rock.y);
      if (d < rock.radius + BULLET.radius + 2) {
        deadBullets.add(bi);
        rock.hp -= 1;
        burst(world, b.x, b.y, '#ffffff', 3);
        if (rock.hp <= 0) {
          deadRocks.add(ri);
          destroyRock(world, rock, deferredShards);
        } else {
          world.events.push('hit');
        }
      }
    });
  });
  world.bullets = world.bullets.filter((_, i) => !deadBullets.has(i));
  world.rocks = world.rocks.filter((_, i) => !deadRocks.has(i));

  // 分裂体碎片在本帧碰撞结算后才入场，下一帧起才移动、才可被击中；
  // 位置仍按母体爆点横向错开，与原来的摆位一致。
  for (const s of deferredShards) {
    spawnRock(world, 'shard', s.angle, s.dist, 1.05);
    const shard = world.rocks[world.rocks.length - 1];
    shard.x = s.x + Math.cos(s.angle + Math.PI / 2) * s.slot * 10;
    shard.y = s.y + Math.sin(s.angle + Math.PI / 2) * s.slot * 10;
    shard.dist = Math.hypot(shard.x - CORE.x, shard.y - CORE.y);
    shard.angle = Math.atan2(shard.y - CORE.y, shard.x - CORE.x);
  }

  // 陨星撞核心
  const survivors = [];
  for (const rock of world.rocks) {
    const d = Math.hypot(rock.x - CORE.x, rock.y - CORE.y);
    if (d < CORE.hitRadius + rock.radius * 0.4) {
      hitCore(world, rock);
      if (world.phase !== 'playing') { survivors.push(...world.rocks.slice(world.rocks.indexOf(rock) + 1)); break; }
    } else {
      survivors.push(rock);
    }
  }
  world.rocks = survivors;
}
