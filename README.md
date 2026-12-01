[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ZhangHaozhi001/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ZhangHaozhi001/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Ringguard 星环守卫

一句话玩法：你是一艘绕着中央核心转圈的守卫舰，陨星从四面八方冲向核心，
你要赶在它们撞上核心之前把它们击碎。陨星撞上核心扣一面护盾，3 面护盾耗尽，
核心熄灭，GAME OVER。

## 玩法要点

- **计分**：击杀得分（普通星 10、分裂体 25、碎片 5、彗星 30、金星 40），
  连杀不断叠加倍率（每连杀 5 次倍率 +1，最高 ×5，断连 2.5 秒清零）。
- **冒险奖励**：陨星贴近核心时击杀得分翻倍，画面会亮起 DANGER! 提示——
  放它靠近再打更赚，但也更容易丢护盾。
- **清波奖励**：清完一波给 150 × 波次的奖励分。
- **波次递进**：波次越高，陨星越多、越快、刷得越密。
  - 第 2 波起出现紫色**分裂体**：打碎后裂成 3 块碎片继续冲向核心。
  - 第 3 波起出现蓝色**蛇行彗星**：走 S 形路线，尾巴拖着光痕。
  - **金色急速星**随机混入：击杀后 6 秒内射速翻倍（RAPID FIRE）。
- **画面信息**：左上 SCORE 与 WAVE、连杀倍率，右上护盾（命）与最佳分，
  护盾只剩 1 面时有 CORE CRITICAL 警告。

## 操作

| 按键 / 动作 | 作用 |
| --- | --- |
| ← → 或 A / D | 绕核心转圈 |
| 鼠标移动 | 瞄准（飞船自动跟到鼠标方位） |
| 空格 或 鼠标左键（按住） | 开火 |
| Enter 或 点击 | 标题画面开始 |
| R | 重开一局 |
| P | 暂停 / 继续 |
| M | 静音开关 |

## 本地试玩

需要 Node.js 22 以上：

```bash
node serve.ts
```

然后浏览器打开 http://localhost:8080 即可游玩。纯静态文件，
也可以用任何静态文件服务器托管 `game/` 目录。

## 文件结构

```
main.ts            交卷程序：把 game/ 与 screenshots/ 拷到输出目录并写 dossier.json
serve.ts           本地静态服务器（试玩用）
vendor/            make.fun kit 的 buildDossier 库（原件，未改动）
game/
  index.html       页面骨架，只挂一个 module 脚本
  src/
    config.js      全部玩法数值（速度、分数、波次）
    world.js       世界规则：生成、移动、碰撞、计分、波次（纯逻辑）
    render.js      Canvas 绘制：星空、核心、飞船、陨星、HUD
    input.js       键盘 + 鼠标输入
    audio.js       WebAudio 现场合成音效（零外部资源）
    shots.js       截图摆拍：自动驾驶推演定格，供 ?shot= 截图
    main.js        启动与帧循环、标题/游玩/结束状态切换
screenshots/       游戏真实渲染截图（见下）
```

游戏本体是纯 HTML5 Canvas + 原生 JavaScript：无框架、无构建步骤、
无任何外部网络引用，音效全部由 WebAudio 现场合成。

## 截图说明

`screenshots/` 里是无头 Chromium 对本游戏的真实渲染帧（1280×800），
由游戏自带的 `?shot=` 自动驾驶推演定格，不是合成图：

- `1-cover.jpg` — 实战高波次画面（封面）
- `2-start.jpg` — 标题画面
- `3-action.jpg` — 另一局实战画面
- `4-over.jpg` — GAME OVER 结算画面（含最终得分）

## License

MIT，见仓库根目录 LICENSE。
