// Ringguard 星环守卫 — Canvas 绘制：星空、核心、飞船、陨星、子弹、HUD 与各状态画面。

import { VIEW, CORE, SHIP, ROCKS, SCORE } from './config.js';
import { comboMultiplier } from './world.js';

// 固定星空（按格子伪随机生成，不依赖运行期随机，保证每帧一致）
const STARS = [];
for (let i = 0; i < 130; i += 1) {
  const a = Math.sin(i * 127.1) * 43758.5453;
  const b = Math.sin(i * 311.7) * 12543.1234;
  STARS.push({
    x: (a - Math.floor(a)) * VIEW.width,
    y: (b - Math.floor(b)) * VIEW.height,
    r: 0.6 + ((i * 7) % 10) / 6,
    tw: (i % 5) * 0.4,
  });
}

function drawStars(ctx, time) {
  for (const s of STARS) {
    const alpha = 0.35 + 0.3 * Math.sin(time * 1.7 + s.tw);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCore(ctx, world) {
  const pulse = 1 + Math.sin(world.time * 2.4) * 0.045;
  const lowShield = world.shields === 1 && world.phase === 'playing';
  // 轨道环
  ctx.strokeStyle = 'rgba(144,224,239,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, SHIP.orbitRadius, 0, Math.PI * 2);
  ctx.stroke();
  // 护盾圈：剩几面盾就画几层光晕
  for (let i = 0; i < world.shields; i += 1) {
    ctx.strokeStyle = lowShield ? 'rgba(255,89,100,0.75)' : 'rgba(128,237,153,0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CORE.x, CORE.y, (CORE.radius + 12 + i * 7) * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 核心本体
  const grad = ctx.createRadialGradient(CORE.x - 8, CORE.y - 10, 4, CORE.x, CORE.y, CORE.radius);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.55, '#ffd60a');
  grad.addColorStop(1, '#f77f00');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, CORE.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7f4f24';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CORE', CORE.x, CORE.y + 4);
}

function drawShip(ctx, world) {
  if (world.phase === 'over') return;
  const x = CORE.x + Math.cos(world.shipAngle) * SHIP.orbitRadius;
  const y = CORE.y + Math.sin(world.shipAngle) * SHIP.orbitRadius;
  const a = world.aimAngle;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = world.rapidTimer > 0 ? '#ffd60a' : '#4cc9f0';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(2, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 瞄准虚线
  ctx.strokeStyle = 'rgba(76,201,240,0.35)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46);
  ctx.stroke();
  ctx.setLineDash([]);
}

function rockPath(ctx, rock) {
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i += 1) {
    const ang = rock.rot + (i / points) * Math.PI * 2;
    const wob = 1 + Math.sin(rock.phase + i * 2.3) * 0.14;
    const px = Math.cos(ang) * rock.radius * wob;
    const py = Math.sin(ang) * rock.radius * wob;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawRocks(ctx, world) {
  for (const rock of world.rocks) {
    const spec = ROCKS[rock.kind];
    const dCore = Math.hypot(rock.x - CORE.x, rock.y - CORE.y);
    const danger = dCore < CORE.dangerRadius + rock.radius;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    if (rock.kind === 'comet') {
      ctx.strokeStyle = 'rgba(72,202,228,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(rock.angle) * 26, -Math.sin(rock.angle) * 26);
      ctx.lineTo(0, 0);
      ctx.stroke();
    }
    rockPath(ctx, rock);
    ctx.fillStyle = spec.fill;
    ctx.fill();
    ctx.lineWidth = danger ? 3 : 2;
    ctx.strokeStyle = danger ? '#ff5964' : spec.edge;
    ctx.stroke();
    if (rock.hp > 1) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(rock.hp), 0, 4);
    }
    ctx.restore();
    if (danger && world.phase === 'playing') {
      ctx.fillStyle = '#ff5964';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DANGER!', rock.x, rock.y - rock.radius - 16);
    }
  }
}

function drawBulletsAndFx(ctx, world) {
  for (const b of world.bullets) {
    // 拖尾：沿速度反方向拉一条渐隐短线，子弹方向一眼可读
    const tail = 0.028;
    const grad = ctx.createLinearGradient(b.x, b.y, b.x - b.vx * tail, b.y - b.vy * tail);
    grad.addColorStop(0, 'rgba(255,231,76,0.85)');
    grad.addColorStop(1, 'rgba(255,231,76,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * tail, b.y - b.vy * tail);
    ctx.stroke();
    ctx.fillStyle = '#ffe74c';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.sparks) {
    ctx.globalAlpha = Math.max(0, s.life * 2.4);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 1.6, s.y - 1.6, 3.2, 3.2);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, world) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('SCORE ' + world.score, 18, 32);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#90e0ef';
  ctx.fillText('WAVE ' + Math.max(1, world.wave), 18, 56);
  const mult = comboMultiplier(world);
  if (world.combo >= SCORE.comboStep) {
    ctx.fillStyle = '#ffe74c';
    ctx.fillText('COMBO x' + mult + '  (' + world.combo + ' kills)', 18, 78);
  }
  if (world.rapidTimer > 0) {
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('RAPID ' + world.rapidTimer.toFixed(1) + 's', 18, 100);
  }
  // 右上角：护盾（命）
  ctx.textAlign = 'right';
  ctx.fillStyle = '#80ed99';
  ctx.font = '15px monospace';
  ctx.fillText('SHIELDS', VIEW.width - 18, 24);
  for (let i = 0; i < CORE.maxShields; i += 1) {
    const cx = VIEW.width - 30 - i * 26;
    ctx.beginPath();
    ctx.arc(cx, 44, 9, 0, Math.PI * 2);
    if (i < world.shields) {
      ctx.fillStyle = '#80ed99';
      ctx.fill();
    } else {
      ctx.strokeStyle = '#5a6570';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  if (world.best > 0) {
    ctx.fillStyle = '#adb5bd';
    ctx.font = '13px monospace';
    ctx.fillText('BEST ' + world.best, VIEW.width - 18, 78);
  }
}

function centerText(ctx, lines) {
  ctx.textAlign = 'center';
  for (const line of lines) {
    ctx.fillStyle = line.color || '#ffffff';
    ctx.font = line.font;
    ctx.fillText(line.text, VIEW.width / 2, line.y);
  }
}

export function drawScene(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.sin(world.time * 61) * mag), (Math.cos(world.time * 53) * mag));
  }
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#0b1026');
  bg.addColorStop(1, '#1b263b');
  ctx.fillStyle = bg;
  ctx.fillRect(-24, -24, VIEW.width + 48, VIEW.height + 48);
  drawStars(ctx, world.time);
  drawCore(ctx, world);
  drawRocks(ctx, world);
  drawShip(ctx, world);
  drawBulletsAndFx(ctx, world);
  ctx.restore();

  drawHud(ctx, world);

  if (world.shields === 1 && world.phase === 'playing') {
    ctx.fillStyle = '#ff5964';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!! CORE CRITICAL !!', VIEW.width / 2, 30);
  }

  if (world.phase === 'title') {
    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    centerText(ctx, [
      { text: 'RINGGUARD', y: 218, font: 'bold 64px monospace', color: '#ffd60a' },
      { text: '星 环 守 卫', y: 262, font: 'bold 26px monospace', color: '#90e0ef' },
      { text: 'Orbit the core. Blast the star-rocks before they hit.', y: 330, font: '16px monospace' },
      { text: 'Move: A/D or Arrow Keys - Aim: Mouse - Fire: Space / Click', y: 360, font: '15px monospace', color: '#adb5bd' },
      { text: 'Close-range kills pay double. Gold rocks grant RAPID FIRE.', y: 386, font: '15px monospace', color: '#adb5bd' },
      { text: 'PRESS ENTER OR CLICK TO START', y: 448, font: 'bold 20px monospace', color: '#80ed99' },
    ]);
  }

  if (world.phase === 'over') {
    ctx.fillStyle = 'rgba(20,4,8,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    centerText(ctx, [
      { text: 'GAME OVER', y: 240, font: 'bold 56px monospace', color: '#ff5964' },
      { text: 'FINAL SCORE  ' + world.score, y: 310, font: 'bold 30px monospace', color: '#ffd60a' },
      { text: 'WAVE REACHED  ' + world.wave, y: 348, font: '20px monospace' },
      { text: 'BEST  ' + world.best, y: 380, font: '17px monospace', color: '#adb5bd' },
      { text: 'PRESS R OR CLICK TO RETRY', y: 440, font: 'bold 18px monospace', color: '#80ed99' },
    ]);
  }

  if (world.paused) {
    ctx.fillStyle = 'rgba(5,8,20,0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    centerText(ctx, [
      { text: 'PAUSED', y: 320, font: 'bold 40px monospace', color: '#90e0ef' },
      { text: 'Press P to resume', y: 356, font: '16px monospace' },
    ]);
  }
}
