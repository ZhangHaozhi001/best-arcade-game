// Ringguard 输入：键盘左右/A D 转圈，空格/鼠标左键开火，鼠标移动直接瞄角度。
// R 立即重开，P 暂停，M 静音，Enter 开始。输入只产出纯数据，逻辑在 world.js。
import { CENTER } from './config.js';

export function createInput() {
  return {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mousePressed: false, // 本帧新按下的鼠标左键（用后由 main.js 清空）
    mouseMoved: false,
    pressed: new Set(), // 本帧新按下的键（用后由 main.js 清空）
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseMoved = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseDown = true;
      input.mousePressed = true;
    }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** 每帧交给 world.js 的输入：rotate -1/0/1，fire 是否开火，angle 鼠标瞄准角。 */
export function readInput(input) {
  let rotate = 0;
  if (input.keys.has('arrowleft') || input.keys.has('a')) rotate -= 1;
  if (input.keys.has('arrowright') || input.keys.has('d')) rotate += 1;
  const fire = input.keys.has(' ') || input.mouseDown;
  const out = { rotate, fire, angle: undefined };
  if (input.mouseMoved && rotate === 0) {
    out.angle = Math.atan2(input.mouseY - CENTER.y, input.mouseX - CENTER.x);
  }
  return out;
}

export function wasPressed(input, key) {
  return input.pressed.has(key);
}

export function clearPressed(input) {
  input.pressed.clear();
  input.mousePressed = false;
}
