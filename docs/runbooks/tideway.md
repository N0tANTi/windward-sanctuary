# 潮上来信

一条 15.25 秒的竖屏连续镜头。滑手从海面起跳两次，镜头转到侧面让海豚经过前景，再随滑手穿过藤蔓拱门。Three.js 和 GLSL 生成画面，Python 合成配乐与水声。

## 本机重建

在项目根目录运行。需要桌面 Edge、Node.js、Python（NumPy、Pillow）、FFmpeg 和 FFprobe。Three.js、esbuild、Playwright 复用 `scene/cloud_pass/package-lock.json`，首次安装运行 `npm ci --prefix scene/cloud_pass`。

```powershell
python scene/tideway/score.py
node scene/tideway/capture.mjs --stills
$env:FFMPEG_PATH = (Get-Command ffmpeg).Source
node scene/tideway/capture.mjs
python scene/tideway/verify.py
```

`output/tideway/tideway.mp4` 为 720×1280、60 fps 的 H.264 成片，含 48 kHz 双声道 AAC。直接打开同目录的 `index.html`，点击画面或播放键观看，可拖动时间轴和切换声音。仅重建离线页面时，在生成配乐后运行 `node scene/tideway/build.mjs`。成片在编码成功后替换同名文件。

如需本机对照片，运行 `python scene/tideway/verify.py --reference "D:/path/to/reference.mp4"`。左侧是参考片，右侧是《潮上来信》，使用右侧音轨。核验脚本还会从最终 MP4 制作 `preview.jpg`。原片与所有媒体仅存本机。

## 核验要点

- `course.js` 为海面、滑板和尾迹提供相同的浪高。1.52–2.62 秒和 4.84–6.15 秒离水。起跳时停止生成白沫，水面上已有的泡沫随浪消散。落水声按对应入水时刻触发。
- `travellers.js` 沿各自的游动弧线放置七只海豚，计算身体与水面相交的时刻，在交点处展开泡沫。抽查 7.92 秒前景海豚与骑手的相对位置。
- `sun.js` 从建筑和植物生成深度图，海面、角色和海豚共用同一太阳投影。检查 10 秒附近的浅滩与 13 秒附近的拱门内外。
- 断网抽帧会核验 915 个时刻的角色取景，对穿门段从相机到头部和板上方发射射线。还会检查非顺序跳转能重现同一帧，以及播放、暂停、静音和定位。
- 成片核验逐帧检查时间戳及相邻缩图，完整解码视频与音轨。2026-12-10 的成片共 915 帧，最小相邻缩图平均差为 1.062/255，AAC 解码峰值为 −5.30 dBFS。
- 本机桌面 Edge 断网从头播放成片，报告 15.25 秒、915 帧、0 丢帧。复测可运行 `node scene/vane_pass/pace.mjs output/tideway/tideway.mp4`。
