// Ringguard 星环守卫 — 全部玩法数值集中在这里，调平衡只改这一处。

export const VIEW = {
  width: 960,
  height: 640,
};

export const CORE = {
  x: VIEW.width / 2,
  y: VIEW.height / 2,
  radius: 34,          // 核心本体半径
  hitRadius: 40,       // 陨星撞到这个距离算命中核心
  maxShields: 3,       // 护盾面数，耗尽即 GAME OVER
  dangerRadius: 120,   // 在这个半径内击杀算「贴近核心」，得分翻倍
};

export const SHIP = {
  orbitRadius: 92,     // 飞船绕核心的轨道半径
  turnSpeed: 3.4,      // 键盘转圈角速度（弧度/秒）
  radius: 11,          // 飞船判定半径
  fireInterval: 0.15,  // 普通射击间隔（秒）
  rapidInterval: 0.07, // 急速射击间隔（秒）
  rapidDuration: 6,    // 金色急速星给的急速时长（秒）
};

export const BULLET = {
  speed: 560,
  radius: 3,
  life: 1.4,           // 子弹存活秒数，超时消散
};

export const SCORE = {
  rock: 10,
  splitter: 25,
  shard: 5,
  comet: 30,
  gold: 40,
  waveClearBonus: 150, // 清完一波的奖励分基数，再乘波次
  dangerMultiplier: 2, // 贴近核心击杀倍率
  comboStep: 5,        // 每连杀这么多次，倍率 +1
  comboMax: 5,         // 连杀倍率上限
  comboWindow: 2.5,    // 连杀计数保鲜秒数，超时清零
};

// 每种陨星：半径、血量、基础速度（像素/秒，另乘波次系数）、颜色
export const ROCKS = {
  rock:     { radius: 17, hp: 1, speed: 34, fill: '#8d99ae', edge: '#edf2f4' },
  splitter: { radius: 24, hp: 2, speed: 26, fill: '#9d4edd', edge: '#e0aaff' },
  shard:    { radius: 9,  hp: 1, speed: 52, fill: '#c77dff', edge: '#f3e8ff' },
  comet:    { radius: 14, hp: 1, speed: 44, fill: '#48cae4', edge: '#caf0f8' },
  gold:     { radius: 13, hp: 1, speed: 74, fill: '#ffd60a', edge: '#fff3b0' },
};

export const WAVE = {
  baseCount: 6,        // 第一波陨星数
  countPerWave: 3,     // 每波递增
  spawnRadius: 430,    // 生成点离核心的距离
  speedGrowth: 0.10,   // 每波速度系数增幅
  splitterFromWave: 2, // 分裂体从第几波出现
  cometFromWave: 3,    // 蛇行彗星从第几波出现
  goldChance: 0.09,    // 每颗生成时变成金色急速星的概率
  restBetween: 2.2,    // 两波之间的休整秒数
};

export const COMET_WIGGLE = {
  amplitude: 46,       // 蛇行摆幅（像素）
  frequency: 2.6,      // 蛇行频率
};
