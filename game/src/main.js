// Ringguard 主循环：启动、帧循环、标题/游玩/结束三个状态的切换。
// ?shot=start|play|over 时只摆拍一帧（截图用），不进循环，画面完全确定。
import { VIEW, STEP } from './config.js';
import { createWorld, startGame, stepWorld, EVENT_CORE_HIT, EVENT_OVER, EVENT_WAVE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { renderGame } from './render.js';
import { attachInput, clearPressed, createInput, readInput, wasPressed } from './input.js';
import { sfxCoreHit, sfxExplode, sfxGameOver, sfxPickup, sfxShoot, sfxWave, toggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const world = createWorld(shotName ? 20261202 : seed);
const input = createInput();
attachInput(input, canvas);

function playEvents(events, before) {
  if (events & EVENT_WAVE) sfxWave();
  if (events & EVENT_CORE_HIT) sfxCoreHit();
  if (events & EVENT_OVER) sfxGameOver();
  if (world.kills > before.kills) sfxExplode(world.meteors.length > 0);
  if (world.rapidTimer > 0 && before.rapidTimer <= 0) sfxPickup();
}

if (shotName) {
  // 摆拍模式：推演真实规则后定格一帧，供截图使用。
  const staged = stageShot(shotName, world);
  world.best = staged.best;
  renderGame(ctx, world, world.time, false);
} else {
  let paused = false;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (wasPressed(input, 'm')) {
      const muted = toggleMute();
      document.getElementById('mute').textContent = muted ? 'MUTED (M)' : 'SOUND ON (M)';
    }
    if (wasPressed(input, 'p') && world.screen === SCREEN_PLAY) paused = !paused;
    if (!paused) {
      if (world.screen === SCREEN_TITLE) {
        if (wasPressed(input, 'enter') || input.mouseDown) {
          unlockAudio();
          startGame(world);
        }
        stepWorld(world, { rotate: 0, fire: false, angle: undefined }, STEP);
      } else if (world.screen === SCREEN_PLAY) {
        acc += dt;
        while (acc >= STEP) {
          const before = { kills: world.kills, rapidTimer: world.rapidTimer, shots: world.shots };
          const events = stepWorld(world, readInput(input), STEP);
          if (world.shots > before.shots) sfxShoot();
          playEvents(events, before);
          acc -= STEP;
        }
      } else if (world.screen === SCREEN_OVER) {
        // 注意：这里用 mousePressed 边沿而不用 mouseDown 电平——
        // 玩家按住鼠标开火时核心被撞碎，mouseDown 仍为真会立刻重开，结算画面一闪而过。
        if (wasPressed(input, 'r') || wasPressed(input, 'enter') || input.mousePressed) {
          unlockAudio();
          startGame(world);
        }
        stepWorld(world, { rotate: 0, fire: false, angle: undefined }, STEP);
      }
    }
    renderGame(ctx, world, now / 1000, paused);
    clearPressed(input);
  }
  requestAnimationFrame(frame);
}
