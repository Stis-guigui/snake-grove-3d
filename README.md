# 森林贪吃蛇 3D

在漂浮的森林小岛上收集苹果，用一条小蛇填满 15 × 11 的草地。

**[下载单文件游戏](https://github.com/Stis-guigui/snake-grove-3d/raw/refs/heads/main/index.html)** · 保存后双击 `index.html` 即可离线游玩。也可以在 GitHub 选择 **Code → Download ZIP**，解压后打开 `index.html`。

![森林贪吃蛇 3D 游戏画面](preview.png)

## 玩法

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 转向 | 方向键或 WASD | 在棋盘上滑动 |
| 开始、暂停或继续 | 空格键或下方按钮 | 点击下方按钮 |
| 切换斜视与俯视 | C 或右上角立方体 | 点击右上角立方体 |
| 返回准备画面 | 结算时按 Esc | 刷新页面 |

吃到一个苹果得 10 分，身体长一格。每吃三个苹果加速一次，直到达到速度上限。不能直接掉头，撞到草地边缘或自己的身体就会结束本局。最高分和音效偏好保存在浏览器本地。

游戏使用 WebGL 2，建议开启浏览器图形加速。游戏画面、音效和依赖均随 HTML 一起提供，无需账号或外部资源。

## 本地开发

使用 Node.js 22 或更高版本。

```sh
npm ci
npm test
npm run build
npm run test:browser
```

Windows 测试默认使用已安装的 Microsoft Edge。其他平台先执行 `npx playwright install chromium`。浏览器测试离线打开打包产物，检查渲染、得分、键盘、触屏和多种窗口尺寸。

- `game.js` 包含移动、转向缓冲、食物和碰撞规则。
- `scene.js`、`island.js` 和 `sky.js` 负责 Three.js 场景、岛屿和远景。
- `main.js`、`template.html` 和 `style.css` 负责交互、音效和界面。
- `build.mjs` 使用 esbuild 生成 `index.html`，并保留 Three.js 的 MIT 许可声明。修改源码后请重新构建。
