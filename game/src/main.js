// Ringguard 星环守卫 — 启动与帧循环：标题 / 游玩 / 结束三态切换。

import { VIEW, CORE } from './config.js';
import { createWorld, startRun, stepWorld } from './world.js';
import { drawScene } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = createWorld();
world.paused = false;
const input = createInput(canvas);
const audio = createAudio();

// 截图模式：?shot=start|play|action|over —— 推演定格后只渲染，不进帧循环。
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  stageShot(world, shotName);
  drawScene(ctx, world);
  document.title = 'ringguard-shot-' + shotName;
} else {
  bootLive();
}

function bootLive() {
  let last = performance.now();
  let mutedShown = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // 全局按键：静音与暂停在任何状态都响应
    if (input.wasPressed('KeyM')) {
      const muted = audio.toggleMute();
      if (muted !== mutedShown) mutedShown = muted;
    }
    if (input.wasPressed('KeyP') && world.phase === 'playing') {
      world.paused = !world.paused;
    }

    if (world.phase === 'title') {
      if (input.wasPressed('Enter') || input.mousePressed()) {
        audio.unlock();
        startRun(world);
      }
    } else if (world.phase === 'over') {
      // 用边沿事件重开：结算画面不会被「还按着的开火键」一闪跳过
      if (input.wasPressed('KeyR') || input.mousePressed()) {
        startRun(world);
      }
    } else if (world.phase === 'playing') {
      if (input.wasPressed('KeyR')) startRun(world);
      if (!world.paused) {
        // 鼠标瞄准时，飞船自动跟到鼠标方位，单手也能玩
        const aim = input.aimAngle();
        if (aim !== null && input.turn() === 0) {
          let diff = aim - world.shipAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          world.shipAngle += diff * Math.min(1, dt * 14);
        }
        stepWorld(world, dt, {
          turn: input.turn(),
          aimAngle: aim,
          firing: input.firing(),
        });
        for (const name of world.events) audio.play(name);
      }
    }

    drawScene(ctx, world);
    if (audio.isMuted()) {
      ctx.fillStyle = '#adb5bd';
      ctx.font = '13px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('MUTED (M)', VIEW.width - 18, VIEW.height - 14);
    }
    ctx.fillStyle = 'rgba(173,181,189,0.8)';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('A/D orbit - Mouse aim - Space/Click fire - P pause - R restart', 18, VIEW.height - 14);

    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

// 给截图与调试留一个只读句柄
window.__ringguard = { world, CORE };
