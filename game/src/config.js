// Ringguard （星环守卫）调参表：所有玩法数值只在这里改，逻辑文件只读这些常量。
export const VIEW = { width: 1280, height: 800 };
export const CENTER = { x: 640, y: 400 };
export const CORE_RADIUS = 46;
export const ORBIT_RADIUS = 215;
export const PLAYER_RADIUS = 16;

export const PLAYER = {
  angularSpeed: 3.4, // 绕环角速度（弧度/秒）
  fireCooldown: 0.13, // 正常开火间隔（秒）
  rapidCooldown: 0.06, // 急速射击间隔（秒）
  rapidDuration: 6, // 急速射击持续（秒）
  bulletSpeed: 780,
  bulletRadius: 5,
};

export const CORE = { shields: 3, hitGrace: 0.9 };

export const METEOR = {
  spawnRadius: 560, // 出生点到核心的距离（贴近画面边缘，进场即入镜）
  baseSpeed: 50, // 基础向心速度（像素/秒）
  speedPerWave: 5.5, // 每波加速
  countBase: 6, // 第 1 波数量
  countPerWave: 3, // 每波递增数量
  killRadius: 300, // 核心 300px 内击杀算险中求胜
  dangerBonus: 2, // 险中求胜得分倍数
};

// 每种陨星：半径、血量、基础分、速度倍率、颜色。
export const KINDS = {
  rock: { radius: 22, hp: 1, score: 10, speed: 1.0, color: '#ff9f43' },
  shard: { radius: 11, hp: 1, score: 15, speed: 1.85, color: '#ff5e78' },
  splitter: { radius: 30, hp: 3, score: 30, speed: 0.8, color: '#b388ff' },
  comet: { radius: 16, hp: 2, score: 25, speed: 1.35, color: '#4dd0e1' },
  star: { radius: 14, hp: 1, score: 50, speed: 0.55, color: '#ffd54f' },
};

export const COMBO_WINDOW = 2.0; // 连杀窗口（秒）
export const COMBO_STEP = 0.1; // 每次连杀加 10% 分
export const COMBO_MAX = 3.0; // 连杀倍率上限
export const WAVE_CLEAR_BONUS = 250;
export const WAVE_LULL = 1.4; // 波次间歇（秒）
export const STEP = 1 / 60;
