// Ringguard 星环守卫 — 键盘 + 鼠标输入。
// 暴露电平状态（按住）与边沿事件（刚按下）两套，main 按需取用。

import { CORE } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressedEdge = new Set();
  const mouse = { x: 0, y: 0, down: false, downEdge: false, inside: false };

  function canvasPoint(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (evt) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(evt.code)) {
      evt.preventDefault();
    }
    if (!evt.repeat) pressedEdge.add(evt.code);
    held.add(evt.code);
  });
  window.addEventListener('keyup', (evt) => held.delete(evt.code));

  // 窗口失焦时清掉全部输入状态：按住空格/方向键时切走（Alt+Tab、弹窗抢焦点），
  // 对应的 keyup 会在别的窗口发生而永远收不到，回来后飞船会自己转圈/开火停不下来；
  // 鼠标同理，失焦时漏掉的 mouseup 会让开火一直按住。
  window.addEventListener('blur', () => {
    held.clear();
    pressedEdge.clear();
    mouse.down = false;
    mouse.downEdge = false;
  });

  canvas.addEventListener('mousemove', (evt) => {
    const p = canvasPoint(evt);
    mouse.x = p.x; mouse.y = p.y; mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (evt) => {
    if (evt.button === 0) { mouse.down = true; mouse.downEdge = true; }
  });
  window.addEventListener('mouseup', (evt) => {
    if (evt.button === 0) mouse.down = false;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });

  return {
    // -1 左转 / +1 右转 / 0 不转
    turn() {
      let t = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) t -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) t += 1;
      return t;
    },
    firing() {
      return held.has('Space') || mouse.down;
    },
    // 鼠标在画布内时给出瞄准角（相对核心），否则 null 表示跟随船头
    aimAngle() {
      if (!mouse.inside) return null;
      return Math.atan2(mouse.y - CORE.y, mouse.x - CORE.x);
    },
    wasPressed(code) {
      return pressedEdge.has(code);
    },
    mousePressed() {
      return mouse.downEdge;
    },
    // 每帧末尾调用，清掉边沿状态
    endFrame() {
      pressedEdge.clear();
      mouse.downEdge = false;
    },
  };
}
