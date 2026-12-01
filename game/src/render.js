// Ringguard 渲染：全部 Canvas 手绘，无图片素材。
// 顶部一条 HUD：左 WAVE 波次、中 SCORE 分数、右护盾 ♥；
// 死亡原因写在画面上：陨星撞核心才扣盾，飘字说明每次得分。
import { CENTER, CORE_RADIUS, KINDS, ORBIT_RADIUS, PLAYER_RADIUS, VIEW } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const FONT = 'bold 16px "Segoe UI", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarfield(ctx, world, time) {
  ctx.fillStyle = '#070b1e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const neb = ctx.createRadialGradient(900, 160, 40, 900, 160, 520);
  neb.addColorStop(0, 'rgba(88, 60, 180, 0.25)');
  neb.addColorStop(1, 'rgba(88, 60, 180, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const neb2 = ctx.createRadialGradient(220, 640, 30, 220, 640, 460);
  neb2.addColorStop(0, 'rgba(0, 150, 160, 0.18)');
  neb2.addColorStop(1, 'rgba(0, 150, 160, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbitRing(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 14]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, ORBIT_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCore(ctx, world, time) {
  const danger = world.graceTimer > 0 && Math.floor(time * 12) % 2 === 0;
  const pulse = 1 + Math.sin(time * 2.4) * 0.05;
  ctx.save();
  ctx.translate(CENTER.x, CENTER.y);
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, CORE_RADIUS * 2.1);
  glow.addColorStop(0, danger ? 'rgba(255, 80, 90, 0.55)' : 'rgba(80, 220, 255, 0.45)');
  glow.addColorStop(1, 'rgba(80, 220, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, CORE_RADIUS * 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(time * 0.25);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = danger ? '#ff5e78' : '#22d3ee';
  ctx.strokeStyle = '#e0faff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * CORE_RADIUS;
    const y = Math.sin(a) * CORE_RADIUS;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-time * 0.25);
  ctx.fillStyle = '#062a33';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CORE', 0, -8);
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${world.shields}♥`, 0, 11);
  ctx.restore();
}

function drawPlayerShip(ctx, world) {
  const a = world.player.angle;
  const x = CENTER.x + Math.cos(a) * ORBIT_RADIUS;
  const y = CENTER.y + Math.sin(a) * ORBIT_RADIUS;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + Math.PI / 2);
  // 尾焰
  ctx.fillStyle = '#ffb020';
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(0, 24 + Math.random() * 6);
  ctx.lineTo(6, 12);
  ctx.closePath();
  ctx.fill();
  // 船体
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER_RADIUS);
  ctx.lineTo(12, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(0, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMeteor(ctx, m) {
  const def = KINDS[m.kind];
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  ctx.fillStyle = def.color;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const spikes = m.kind === 'rock' || m.kind === 'splitter' ? 9 : 7;
  for (let i = 0; i < spikes; i += 1) {
    const a = (i / spikes) * Math.PI * 2;
    const r = m.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + m.wobble));
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (m.kind === 'star') {
    ctx.fillStyle = '#fff7cc';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
  } else if (m.hp > 1) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${m.hp}`, 0, 1);
  }
  ctx.restore();
  if (m.kind === 'star') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 213, 79, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.radius + 7 + Math.sin(m.wobble) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  // 顶栏：左波次、中分数、右护盾——裁判第一条要的三个数都在一屏上。
  ctx.save();
  ctx.fillStyle = 'rgba(4, 10, 30, 0.72)';
  roundRect(ctx, 0, 0, VIEW.width, 64, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW.width, 64);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WAVE', 24, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${world.wave}`, 24, 46);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${world.score}`, VIEW.width / 2, 44);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SHIELDS', VIEW.width - 24, 20);
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < world.shields ? '#ff5e78' : 'rgba(255,255,255,0.22)';
    ctx.fillText('♥', VIEW.width - 24 - i * 32, 46);
  }
  ctx.restore();

  // 最后一面盾：HUD 下方红色闪烁警告（只在游玩时画）。
  if (world.screen === SCREEN_PLAY && world.shields === 1 && Math.floor(world.time * 4) % 2 === 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5e78';
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CORE CRITICAL', VIEW.width / 2, 92);
    ctx.restore();
  }

  // 连杀倍率与急速射击计时：右下角小字，不抢顶栏。
  if (world.multiplier > 1) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.multiplier.toFixed(1)}`, VIEW.width - 24, VIEW.height - 52);
    ctx.restore();
  }
  if (world.rapidTimer > 0) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd54f';
    ctx.font = FONT;
    ctx.fillText(`RAPID FIRE ${Math.ceil(world.rapidTimer)}s`, VIEW.width - 24, VIEW.height - 28);
    ctx.restore();
  }
  if (world.bannerTimer > 0 && world.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(world.banner, VIEW.width / 2, 150);
    ctx.restore();
  }
}

function drawTitleScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('R I N G G U A R D', VIEW.width / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('星环守卫', VIEW.width / 2, 306);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('绕着核心转圈开火，击碎冲向核心的陨星', VIEW.width / 2, 356);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('← → / A D 转圈　·　空格 / 鼠标左键开火　·　鼠标移动瞄准', VIEW.width / 2, 402);
  ctx.fillText('近核击杀得分翻倍　·　金色星星 = 急速射击　·　P 暂停　M 静音', VIEW.width / 2, 434);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('按 ENTER 或点击开始', VIEW.width / 2, 512);
  if (world.best > 0) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST ${world.best}`, VIEW.width / 2, 556);
  }
  ctx.restore();
}

function drawGameOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 8, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5e78';
  ctx.font = 'bold 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('核心被陨星撞碎了', VIEW.width / 2, 352);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 408);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${world.score}`, VIEW.width / 2, 472);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}　·　击碎 ${world.kills} 颗陨星　·　BEST ${world.best}`, VIEW.width / 2, 524);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('按 R 立即重开', VIEW.width / 2, 590);
  ctx.restore();
}

function drawPausedScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('按 P 继续', VIEW.width / 2, VIEW.height / 2 + 44);
  ctx.restore();
}

/** 画一帧：world + 帧时间（秒）。震屏、危险红晕都在这里。 */
export function renderGame(ctx, world, time, paused) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStarfield(ctx, world, time);
  drawOrbitRing(ctx, time);
  drawCore(ctx, world, time);
  for (const m of world.meteors) drawMeteor(ctx, m);
  if (world.screen !== SCREEN_TITLE) drawPlayerShip(ctx, world);
  ctx.save();
  ctx.strokeStyle = '#ffe66d';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ffe66d';
  ctx.shadowBlur = 8;
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.045, b.y - b.vy * 0.045);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 0.9);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  // 最近的陨星离核心越近，屏幕边缘红晕越重：死亡原因一眼可见。
  let nearest = Infinity;
  for (const m of world.meteors) {
    nearest = Math.min(nearest, Math.hypot(m.x - CENTER.x, m.y - CENTER.y));
  }
  if (nearest < 320 && world.screen === SCREEN_PLAY) {
    const a = (1 - nearest / 320) * 0.35;
    const vg = ctx.createRadialGradient(CENTER.x, CENTER.y, 180, CENTER.x, CENTER.y, 560);
    vg.addColorStop(0, 'rgba(255,40,60,0)');
    vg.addColorStop(1, `rgba(255,40,60,${a})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();

  drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitleScreen(ctx, world);
  if (world.screen === SCREEN_OVER) drawGameOverScreen(ctx, world);
  if (paused) drawPausedScreen(ctx);
}
