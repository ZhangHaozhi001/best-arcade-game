// Ringguard 星环守卫 — 交卷程序。
// 把 game/ 与 screenshots/ 原样拷到输出目录，再用 kit 的 buildDossier 写 dossier.json。
// 纯标准库、纯字节拷贝、无时间戳，同一仓库连跑两遍输出字节完全相同。

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

for (const part of ['game', 'screenshots']) {
  cpSync(join(repoRoot, part), join(outputDir, part), { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(
  'ringguard: wrote game/, screenshots/ and dossier.json (' +
  Buffer.byteLength(dossier) + ' bytes) to ' + outputDir,
);
