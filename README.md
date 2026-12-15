# Azure Drifts · 碧空云海

用 Three.js 和透明画稿搭建的 60 秒晴空航程。镜头从两片云岸之间穿过，掠过低处的云谷，再从浮岛旁经过。适合开启 WebGL 2 的桌面浏览器，建议 16∶9 或 16∶10 横屏。

![航线起点](screenshots/arrival.jpg)

## 观看与拆解

本机可直接打开 `Azure-Drifts.html` 离线播放。另附无界面、无声的 `Azure-Drifts.mp4`，时长 60 秒，1920 × 1080，60 fps。两个成品均为本地导出文件，未纳入 Git。

| 按键 | 操作 |
| --- | --- |
| 空格、R | 播放或暂停、回到起点。拖动进度条可定位时间 |
| M | 切换沿线航行与固定机位。固定时风和鸟群继续运动 |
| D、←、→ | 进入拆解，逐层组装或剥离。再次按 D 回到成片 |
| Esc | 依次收起帮助、单张画稿或拆解面板 |
| F、H、? | 全屏、隐藏界面、操作指南 |

想看视差，可以在航程开头按 **D**，切到第六步「近景云岸」，选中 `undertow`，再拖动时间轴或按空格。左侧云墙会随镜头靠近而放大，越过画幅边缘。取消选中，勾选「显示当前层云片边界」可对照其他云片的运动。[查看拆解面板](screenshots/inspection.jpg)

播放中静置约 6 秒，界面自动淡出，移动鼠标即可唤回。按 H 手动隐藏后再按 H 恢复。系统启用「减少动态效果」时以暂停和固定机位启动，按 M 再按空格开始航行。

## 空间与笔触

- 一圈布置了 **334 张云片**，来自 42 种透明画稿。另有 3 座浮岛和两小群飞鸟。拆解面板统计整圈放置数量，含当前视野之外的云片。
- 镜头沿浅 S 形航线前行，保持朝向、地平线和视角稳定，不随鼠标旋转。远方的天际线作为背景，中近景云岸、碎云和浮岛沿航线错开放置。掠过时的遮挡、位移与放大来自透视投影。
- 云冠、云底、飘絮分处不同深度。大的云片有浅起伏，脚下的云海沿水平面铺开，边缘通过薄雾衔接。航行中没有按时间交替淡入淡出的云图，逐层显隐只用于拆解演示。
- [航程中段](screenshots/cloudbank.jpg) 与 [返航前的云谷](screenshots/sunlight.jpg) 可以对照同一片天空中的远近关系。

### 画稿来源

使用本机 ComfyUI 制作画稿，保留云心的厚重阴影和边缘的透明笔触，预处理为 WebP。两份 LoRA 贡献了 17 种云稿和 2 座浮岛。[同提示词、同种子的三组原始试绘](screenshots/studies.jpg) 可对照积云、浮岛和卷云的笔触。

| 生成方式 | 云稿 | 浮岛 |
| --- | ---: | ---: |
| Krea 2 Turbo | 22 | 1 |
| Krea 2 Turbo + [heathcliff01](https://civitai.com/models/22800?modelVersionId=3090945) | 10 | 2 |
| Krea 2 Turbo + [Azriaelis](https://civitai.com/models/2743862?modelVersionId=3340864) | 7 | 0 |
| Anima | 3 | 0 |

构图与技法参考 [Cygames 的制作记事](https://magazine.cygames.co.jp/chs/archives/41937337/)、[Granblue Fantasy 的世界观美术](https://granbluefantasy.com/ja/world/) 和 [Relink 的世界观美术](https://relink.granbluefantasy.jp/world/)。未提取游戏文件，页面不包含官方原图。

## 本地开发

使用 Node.js 22.12 或更新的兼容版本。首次运行执行 `npm ci`，再用 `npm run dev` 启动。执行 `npm run build` 生成静态站点 `dist/` 和独立 HTML。视频单独录制。运行和打包均无需 ComfyUI 或模型权重。

`public/art/` 存放透明素材，`scenery.js` 负责沿线布置，`sky.js` 处理相机、着色和绘制顺序，`birds.js` 绘制飞鸟及双段翼，`main.js` 控制播放和分层。