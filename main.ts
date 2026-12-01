// Ringguard 星环守卫的交卷程序（Node 22，标准库 only）：
// 把本仓库的 game/ 与 screenshots/ 原样拷到 /output，再用 kit 的
// vendor/makefun-game.ts 写 /output/dossier.json（裁判读的那份摘要）。
// 本地演练：mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// 评分器在无网络容器里跑两遍，两遍写出的字节必须完全相同。
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// 先清出空的 /output：两遍跑下来字节相同，靠的就是只写这两样东西。
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// 与评分器同一套上限：截图最多 4 张、每张 256 KiB；game/ 最多 993 项、48 MiB；
// dossier 正文最多 160 KiB；超了 buildDossier 会直接拒绝，本地先看到。
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: wrote ${out}/dossier.json`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
