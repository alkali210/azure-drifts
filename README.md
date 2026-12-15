# Azure Drifts · 碧空云海

一段用 Three.js 和透明画稿搭建的 60 秒晴空航程。为开启 WebGL 2 的桌面浏览器设计，建议使用 16∶9 或 16∶10 横屏。

![云海与浮岛](screenshots/arrival.jpg)

## 运行

双击构建好的 `Azure-Drifts.html` 即可离线演示。首次从仓库运行时，在项目目录执行 `npm ci` 和 `npm run dev`。执行 `npm run build` 可生成静态站点 `dist/` 和独立 HTML。开发与打包使用 Node.js 22.12 或更新的兼容版本。

| 按键 | 操作 |
| --- | --- |
| 空格、R | 播放或暂停、回到起点。拖动进度条可定位时间 |
| M | 切换航行与固定机位。固定时仍会播放风和鸟群 |
| D、←、→ | 冻结航程并进入拆解，逐层组装或剥离。再次按 D 返回 |
| Esc | 依次收起帮助、单张画稿或拆解面板 |
| F、H、? | 全屏、隐藏界面、操作指南 |

播放中静置约 6 秒，界面自动淡出。移动鼠标会唤回控件。按 H 手动隐藏后再按 H 恢复。系统设置为减少动态效果时，页面以暂停和固定机位启动。

## 素材与实现

`public/art/` 包含 42 种云画稿和 3 张浮岛。素材用本机 ComfyUI、Krea 2 Turbo、两份 Krea 2 LoRA 和 Anima 生成。原画预先处理为透明 WebP，保留云心不透明的阴影，软化薄雾边缘。播放时无需模型或在线服务。飞鸟由 `birds.js` 中的铰接翼网格绘制。

`scenery.js` 负责布置云群，`sky.js` 负责透视、着色和绘制顺序，`main.js` 管理时间和分层。拆解面板按所选步骤累计统计场景内的云片，含视野两侧。点选画稿即可放大并定位它在场景中的用法。

构图与技法参考 [Cygames 的制作记事](https://magazine.cygames.co.jp/chs/archives/41937337/)、[Granblue Fantasy 的世界观美术](https://granbluefantasy.com/ja/world/) 和 [Relink 的世界观美术](https://relink.granbluefantasy.jp/world/)。未提取游戏文件，页面不包含官方原图。