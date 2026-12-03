# 雾谷渡口

[制作思路与源码导读](../tutorials/ink-walks.md) · [当前全曲试玩](#循光全曲试玩与短片) · [越过青丘](greenway.md)

本地 WebGL 2 试玩与跟拍。源文件在 `scene/fogford/`。默认 40 秒版写入 `output/fogford/`，全曲慢行版写入 `output/fogford-bones/`。旧版《越过青丘》可独立运行。新场景借鉴用户视频中的山谷、苔原、溪流和过河路线。人物、地形和环境音由脚本生成，运行时无需视频或联网。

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

## 《独行》全曲慢行版

使用上方同一版 Ink Studio 和 `$ink` 变量，另需支持 WebCodecs H.264 硬件编码的桌面 Edge。预留至少 3 GB。将 `$song` 设置为用户提供的约 176 秒《Bones》MP3 的本机路径。音乐只用于本机，带内嵌音源的 HTML 和成片均不可随源码上传。

```powershell
New-Item -ItemType Directory -Force output/fogford-bones | Out-Null
node --permission "--allow-fs-read=$ink" "--allow-fs-read=$PWD/scene/fogford" "--allow-fs-write=$PWD/output/fogford-bones" scene/fogford/build.cjs "$ink" --bones
python scene/fogford/record.py --movie
python scene/fogford/score.py "$song"
```

- 默认脚本参数继续生成原来的 40 秒版本。慢行版使用延长路线，约第 80 秒停顿，第 100 秒涉溪，第 167 秒停步。第 5 至 25 秒显示曲名，临近渡口显示 C5 距离，装备图标在片尾渐隐。图标仅用于展示。
- `stage.html` 是录制中间文件。仅做试玩时可跳过录制，执行 `python scene/fogford/score.py "$song" --player-only`。最终单文件为 `solitude.html`。点击“播放 · Bones”开始，H 切换界面，操作与原版相同。自动跟拍使用播放器时钟，自由行走时配乐循环。
- 不加参数的 `record.py` 检查跟拍视线并保存 14 张静帧。`--probe` 试录 4 秒。`--movie` 按固定时间步输出 10560 帧。检查 `solitude.mp4` 的 176 秒画面、双声道音乐和淡出。网页在末尾保留画面，方便接管角色。
- 记录软件版本和保留原始音源。手改或保留旧版时先复制成品。同一目录的 `picture.mp4` 和 `valley.wav` 可重建，可在成片验收后按需移除。

## 《循光》短版

使用同一套依赖，另需 FFmpeg 的 FLAC 编码器。将 `$song` 改为第二份《Bones》MP3 的本机路径。选段从 2:16 到 2:54，原速，含淡入淡出。中间音频、试玩和成片仅存于本机 `output/fogford-signal/`。

```powershell
New-Item -ItemType Directory -Force output/fogford-signal | Out-Null
node --permission "--allow-fs-read=$ink" "--allow-fs-read=$PWD/scene/fogford" "--allow-fs-write=$PWD/output/fogford-signal" scene/fogford/build.cjs "$ink" --signal
python scene/fogford/record.py --signal --movie
python scene/fogford/score.py --signal "$song"
```

在 `signal.html` 中点击播放。G 切换虚线、光标、两岸标记和 C5 距离，H 切换全部界面。路线固定在地形和水面上，自由行走偏离时距离为估算值。片尾在到达 C5 前停步。验收 `signal.mp4` 的 38 秒、2280 帧及双声道音轨。重点检查 10 秒路线和曲名、17 秒涉溪、35 秒提示消失后的远景。

用户选用的前奏版改取同一音源的 0:00–0:38。保留 `stage.html` 和 `picture.mp4` 后执行 `python scene/fogford/score.py --signal --intro "$song"`。结果写入独立的 `intro/` 子目录，文件名为 `signal-intro.mp4` 和 `signal-intro.html`。无需重录画面。核对开头几秒的轻声、片尾淡出及两版视频流一致。

轻脚步版使用同一前奏和画面。先按上方 Node 命令重新生成 `stage.html`，保留 `picture.mp4`，执行 `python scene/fogford/score.py --signal --intro --soft-steps "$song"`。结果为 `soft/signal-soft.mp4` 和 `soft/signal-soft.html`。按每只靴子的位置估算水深、草地与岸边碎石的比例。第 12 秒检查碎石声，第 13–20 秒检查抬脚和落水声，第 34 秒后不再触发脚步。

在轻脚步命令中增加 `--step-db -30`，可再降低脚步与脚部引起的水声 30 dB，输出至 `soft-30/`。可用 `filmSound(true, true, -30)` 检查单独的脚步。要保留当前的全曲 HTML，请同时添加下节的 `--full-player`。

验收时可在录制页面分别调用 `filmSound(false, true)` 和 `filmSound(true, true)`，取出前后两版的纯脚步声。返回格式为 Base64 编码的 48 kHz 立体声 16 位 PCM。全长均方根电平应下降约 7.5 dB。独立试听截取 9.25–23.25 秒并增加 23 dB，该增益不用于成片或试玩。

## 循光全曲试玩与短片

当前推荐配置。按[青丘的说明](greenway.md)检出固定版本的 Ink Studio。安装 Python 的 Playwright 包，准备桌面 Edge。仅生成全曲 HTML 时无需 FFmpeg、录制中间片或 H.264 编码器。以下命令从仓库根目录运行，输入第二份《Bones》MP3 的完整路径，不带引号。

```powershell
$ink = (Resolve-Path .local/ink-greenway).Path
if ((git -C $ink rev-parse HEAD) -ne '8e4b878322fce7d377a208d7ca31574eac72cea9') { throw '检查 Ink Studio 版本' }
$song = (Resolve-Path -LiteralPath (Read-Host '本机 MP3 路径')).Path
New-Item -ItemType Directory -Force output/fogford-signal | Out-Null
node --permission "--allow-fs-read=$ink" "--allow-fs-read=$PWD/scene/fogford" "--allow-fs-write=$PWD/output/fogford-signal" scene/fogford/build.cjs "$ink" --signal
if ($LASTEXITCODE) { throw '构建失败' }
python scene/fogford/score.py --signal --intro --soft-steps --step-db -30 --full-player --player-only "$song"
```

打开 `output/fogford-signal/soft-30/signal-soft-30.html`，单击画面或按空格开始、暂停、继续。脚边的提示会淡出，按问号查看全部操作。前 38 秒跟拍，之后人物驻足，环境保持动态。曲终自动暂停。随时按 WASD 接管，音乐接着播，自由行走时循环。R 从头重播，M 切换声音，切到后台自动暂停。完整 MP3 以原始字节内嵌在 HTML 中，分享这个文件也会分享音乐。

若需同时重生成同名 38 秒 MP4，先备份现有成品，再执行以下两行。已有同版本 `picture.mp4` 时可省略第一行。

```powershell
python scene/fogford/record.py --signal --movie
python scene/fogford/score.py --signal --intro --soft-steps --step-db -30 --full-player "$song"
```

验收时检查第 38 秒后的音乐、摄像机环视和接管行走，中途暂停再继续，并检查曲终。当前原始 MP3 约 177.43 秒。短片只取前 38 秒并淡出。去掉 `--full-player` 可恢复带底栏的选段试玩，会覆盖同名 HTML。本次更新前的文件另存为 `signal-soft-30-clip.html`。
