# 雾谷渡口

独立的本地 WebGL 2 试玩与 40 秒跟拍。源文件在 `scene/fogford/`，生成物只写入 `output/fogford/`。旧版《越过青丘》可独立运行。新场景借鉴用户视频中的山谷、苔原、溪流和过河路线。人物、地形和音效由脚本生成，运行时无需视频或联网。

## 重新构建

先备份手改的同名产物。使用 Node 24，并按[青丘的说明](greenway.md)准备 Ink Studio 检出目录。以下命令在项目根目录运行。测试与录制需 Python、Playwright、桌面 Edge、支持 libx264 和 AAC 的 FFmpeg。录制时预留至少 1 GB 的本机空间。

```powershell
$ink = (Resolve-Path .local/ink-greenway).Path
if ((git -C $ink rev-parse HEAD) -ne '8e4b878322fce7d377a208d7ca31574eac72cea9') { throw '检查 Ink Studio 版本' }
New-Item -ItemType Directory -Force output/fogford | Out-Null
node --permission "--allow-fs-read=$ink" "--allow-fs-read=$PWD/scene/fogford" "--allow-fs-write=$PWD/output/fogford" scene/fogford/build.cjs "$ink"
python scene/fogford/capture.py --movie --fps 60
python scene/fogford/mix.py
```

构建将勘测员各关节的 Ink Studio 采样写入单文件 `fogford.html`。调整角色看 `build.cjs`、`porter.js`，地形与路线看 `land.js`，材质与相机看 `render.js`、`player.js`。`audio.js` 在试玩和成片中合成风、水、脚步与飞溅声。可从原 Git 版本重建或恢复已保存的 HTML。

## 验收

- 单独运行 `python scene/fogford/capture.py` 可生成九张静帧和角色正背面对照，并检查沿途视线、入水深度和网页操作。
- 直接打开 `fogford.html`，点“开声音”。拖动环视、滚轮缩放。WASD 或方向键接管行走，R 重播。仅支持中央河谷行走，大石头采用简化的碰撞范围。
- `picture.mp4` 是无声中间片。`mix.py` 导出双声道音效，合成并完整解码检查后才替换 `fogford.mp4`。最终规格是 1920×1080、60 fps、2400 帧和 48 kHz AAC。另检查第 18 秒的水面反馈和末段坡顶停步。
- 不提交用户参考片、静帧、HTML 成品、音频和视频。只同步源码及说明到私有仓库。
