# Ringguard 星环守卫

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ZhangHaozhi001/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ZhangHaozhi001/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

一款原创街机小游戏，为 [make.fun「Make the best arcade game」悬赏](https://make.fun/bounty/best-arcade-game-20261201-2000)而作。

## 玩法（一句话）

**绕着核心转圈开火，击碎冲向核心的陨星——陨星撞上核心就扣一面护盾。**

- ← → / A D 转圈，空格 / 鼠标左键开火，鼠标移动直接瞄准
- 近核击杀得分翻倍（DANGER!），连杀叠加倍率，波次清完有奖励分
- 金色星星 = 6 秒急速射击；紫色分裂体打碎后裂成 3 块碎片；彗星会蛇行
- 3 面护盾，撞碎即 GAME OVER，显示最终得分，按 R 立即重开
- P 暂停，M 静音；音效全部 WebAudio 现场合成，无任何外部资源

## 本地试玩

```sh
node serve.ts
# 打开 http://localhost:8080
```

## 结构

| 文件 | 作用 |
| --- | --- |
| `game/index.html` | 页面骨架，只挂一个 module 脚本 |
| `game/src/config.js` | 全部玩法数值（速度、分数、波次） |
| `game/src/world.js` | 世界规则：生成、移动、碰撞、计分、波次 |
| `game/src/render.js` | Canvas 手绘：星空、核心、飞船、陨星、HUD |
| `game/src/input.js` | 键盘 + 鼠标输入 |
| `game/src/audio.js` | WebAudio 合成音效 |
| `game/src/shots.js` | 截图摆拍：自动驾驶把真实规则向前推一段再定格 |
| `game/src/main.js` | 启动与帧循环、标题 / 游玩 / 结束切换 |
| `main.ts` | 交卷程序：拷 game/ 与 screenshots/，写 dossier.json |

截图说明：`screenshots/1-cover.jpg` 为封面（第 4 波实战），`2-start.jpg` 标题画面，
`3-action.jpg` 另一局实战，`4-over.jpg` GAME OVER 结算——全部是游戏自己在浏览器里
跑出来的渲染帧（`?shot=start|play|over` 由 `shots.js` 的自动驾驶推演）。

## License

MIT
