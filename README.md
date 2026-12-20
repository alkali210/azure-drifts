# Azure Drifts · 碧空云海

基于 Three.js 的实时云海渲染演示。镜头沿 60 秒循环航线穿过云谷与三座浮岛，支持 360° 水平环顾、实时日光方向调节、分层彩框与空间拆解。

- 展示视频：[Bilibili](https://www.bilibili.com/video/BV1UsUHzLEVG/)

![航线起点](screenshots/arrival.jpg)

## 本地运行

需要 Node.js 22.12+ 和支持 WebGL 2 的浏览器。

```bash
npm ci
npm run dev
```

执行 `npm run build` 可生成静态站点 `dist/` 以及可双击离线打开的单文件 `Azure-Drifts.html`。

## 操作说明

| 操作 | 说明 |
| --- | --- |
| 左键拖动 / `←` `→` | 水平环顾 360° |
| `C` / 点击航向标 | 回到正前方 |
| 右键拖动 | 临时探看，松手返回 |
| `Space` / `R` | 播放与暂停 / 回到起点并回正 |
| `M` | 切换沿线航行与固定机位 |
| `L` | 开关日光面板，调节太阳方位角与高度角 |
| `B` | 开关分层彩框，点击图例可按分类筛选 |
| `D`（配合 `←` `→`） | 云层拆解，支持点选查看单张云稿与沿途分布 |
| `V` | 空间查看，独立检视云岸与浮岛（拖动旋转、滚轮缩放、展开云片） |
| `F` / `H` / `?` / `Esc` | 全屏 / 隐藏界面 / 操作指南 / 收起面板或退出模式 |

URL 参数支持 `?t=<秒>&yaw=<角度>`（`t` 为 `0`–`60`，`yaw` 可选），可直接定位到指定时刻与朝向。

## 实现简介

场景包含 50 种云稿、695 张云片、16 个封闭云体、3 座浮岛与两群飞鸟：

- **空间与几何**：高空卷云与远景云墙分布在球面上，云谷底部为起伏曲面；近景云片围绕封闭云体弯折交叉，并根据画稿的透明度与亮度估算表面起伏。
- **边缘与遮挡**：载入时筛除云稿透明度中的孤立碎点，着色器中抑制亮云边缘的异常深色残边，并在云片侧对视角时衰减背面笔触。支持浮点颜色缓冲时，分别累积前方薄雾与后方厚云的光学厚度并按透光率合成，浮岛单独写入深度以保证穿插遮挡；否则回退至深度排序透明混合。
- **光照与大气**：通过透明度加权模糊分离画稿的大面明暗与局部笔触，结合曲面法线与 224 × 80 × 128 三维光照网格实时计算受光与阴影。天空、云层、浮岛与飞鸟共用同一太阳方向，并按视线经过的雾量叠加空气透视。

![空间结构拆解](screenshots/space.jpg)

## 文件结构

- `public/art/`：云稿、浮岛与表面材质（WebP）
- `scenery.js`：场景布置与航线配置
- `forms.js`、`islands.js`：云体、云片与浮岛几何构造
- `sunlight.js`：三维光照网格与阴影数据生成
- `light.js`：自定义着色器
- `sky.js`：天空、相机与渲染管线
- `birds.js`：飞鸟动画
- `main.js`：交互、播放与拆解模式控制
- `bundle.mjs`：单文件离线 HTML 打包脚本

## 参考与素材

- 构图与云片堆叠思路参考 [Cygames 制作记事](https://magazine.cygames.co.jp/ja/archives/41937337/)（[云片堆叠示意](https://cms-assets.nilto.com/spaces/1471520280/media/1930511505/_/6895ed173e70.png)）以及 [Granblue Fantasy](https://granbluefantasy.com/ja/world/) / [Relink](https://relink.granbluefantasy.jp/world/)。
- 云层与贴图素材由本地 ComfyUI 生成（Krea 2 Turbo、Anima，搭配 [heathcliff01](https://civitai.com/models/22800?modelVersionId=3090945)、[Azriaelis](https://civitai.com/models/2743862?modelVersionId=3340864) LoRA）。
- 展示视频配乐使用了 [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/)（CC0）采样。

## License

[MIT](LICENSE)
