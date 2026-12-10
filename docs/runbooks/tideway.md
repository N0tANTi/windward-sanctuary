# 潮上来信

一条 15.25 秒的竖屏连续镜头。《掠浪》沿用《蓝潮》的水城、宝石蓝海面和原创配乐，重做滑手动作、追拍路线与日光调色。《蓝潮》源码位于提交 `eb9fa50`，本机成片在 `output/tideway/lapis/`。首版的脚本对应提交 `288ab60`，成片在 `output/tideway/`。

## 本机重建

在项目根目录运行。需要桌面 Edge、Node.js、Python（NumPy、Pillow）、FFmpeg 和 FFprobe。Three.js、esbuild、Playwright 复用 `scene/cloud_pass/package-lock.json`，首次安装运行 `npm ci --prefix scene/cloud_pass`。

```powershell
python scene/tideway/score.py
node scene/tideway/capture.mjs --stills
$env:FFMPEG_PATH = (Get-Command ffmpeg).Source
node scene/tideway/capture.mjs
python scene/tideway/verify.py
```

`output/tideway/sideslip/tideway.mp4` 为 720×1280、60 fps 的 H.264 成片，含 48 kHz 双声道 AAC。直接打开同目录的 `index.html`，点击画面或播放键观看，可拖动时间轴、切换声音与调色。仅重建离线页面时，在生成配乐后运行 `node scene/tideway/build.mjs`。成片在编码成功后替换同名文件。

如需本机对照片，运行 `python scene/tideway/verify.py --reference "D:/path/to/reference.mp4" --previous output/tideway/lapis/tideway.mp4`。从左到右依次是参考片、《蓝潮》和《掠浪》。三栏使用相同时间轴和新版音轨。省略 `--previous` 可生成双栏对照。核验脚本还会从最终 MP4 制作 `preview.jpg`，从断网抽帧制作 `grade-comparison.jpg`。原片与所有媒体仅存本机。

## 掠浪版动作与调色

- 两跳分别为 1.57–2.74 秒、4.93–6.30 秒。修改 `jumps.json` 后重新生成配乐，使入水音效跟随接触时刻。两腿在起跳时离板，落板时对齐；第二跳的滑板在双脚下方平转一周。角色、飞沫和相机都从绝对时间取样。
- `course.js` 用三次样条控制前进与侧切，镜头模拟跟拍滞后并沿视线采样浪高。`finish.js` 根据前一机位、深度和角色位移模拟 9.5 毫秒快门。播放器的“调色”开关控制暖高光、蓝绿阴影、高光辉光和细颗粒。对照固定在 5.41 秒，两边共用相同快门和动作。
- 断网抽帧逐帧检查画面边界、岸体遮挡和脚板间距。实测静态场景遮挡计数为零，贴板时的脚板高度误差为零。乱序跳转回 7.92 秒后，渲染缓冲逐通道一致。成片最小相邻缩图平均差为 2.127/255，AAC 解码峰值为 −5.47 dBFS。断网 Edge 播放完整 MP4 报告共 915 帧，丢 1 帧。
- 可选的速度对照依赖 Python 的 OpenCV 和 NumPy。运行 `python scene/tideway/measure_motion.py reference.mp4 output/tideway/lapis/tideway.mp4 output/tideway/sideslip/tideway.mp4`。统一缩至 216×384、30 fps，追踪画面两侧及中部上方的可辨认特征。逐对取位移的第 75 百分位，再跨片段取中位数。参考片、《蓝潮》、《掠浪》分别为 0.631、0.406、0.637 个画幅宽/秒。该指标描述画面运动，同时受机位、场景深度和物体运动影响。

## 蓝潮版的光影与水面

- `optics.js` 每帧使用随滑板所在浪面升降的平面镜像相机，并单独渲染水下颜色与深度。`ocean.js` 用波面法线扰动取样位置，按视线中的水层厚度衰减礁石颜色。反射平面在骑手附近近似波面，远处陡浪上的倒影会有位置偏差。
- `harbor.js` 建造有高差的海床、浅滩砾石、层状岬岸和廊窗。`roofs.js` 生成有瓦垄的四坡屋顶。建筑、角色、植被、水面共用太阳深度图；水雾沿相机视线采样受光程度。
- `breakers.js` 绘制滑板两侧抛起的水花薄片，在海豚穿过水面时生成抛物线飞沫。滑手根据起跳准备和落水缓冲调整胯高与膝盖位置。
- 抽查 3.72 秒的贴板倒影、7.92 秒的海豚擦镜、10.50 秒的浅滩白沫和 13.05 秒的桥影。断网抽帧还会从镜像相机的颜色缓冲读取角色标记，并检查跃浪、穿门附近的岬岸及新增廊体是否遮住滑手。
- 2026-12-10 核验新版全部 915 帧，最小相邻缩图平均差为 1.869/255。两次本机 Edge 整片播放均报告 915 帧、丢 1 帧。三栏对照完整解码 915 帧。首版、新版和对照的 AAC 压缩载荷 SHA-256 相同。

## 首版核验记录

- `course.js` 为海面、滑板和尾迹提供相同的浪高。1.52–2.62 秒和 4.84–6.15 秒离水。起跳时停止生成白沫，水面上已有的泡沫随浪消散。落水声按对应入水时刻触发。
- `travellers.js` 沿各自的游动弧线放置七只海豚，计算身体与水面相交的时刻，在交点处展开泡沫。抽查 7.92 秒前景海豚与骑手的相对位置。
- `sun.js` 从建筑和植物生成深度图，海面、角色和海豚共用同一太阳投影。检查 10 秒附近的浅滩与 13 秒附近的拱门内外。
- 断网抽帧会核验 915 个时刻的角色取景，对穿门段从相机到头部和板上方发射射线。还会检查非顺序跳转能重现同一帧，以及播放、暂停、静音和定位。
- 成片核验逐帧检查时间戳及相邻缩图，完整解码视频与音轨。2026-12-10 首版共 915 帧，最小相邻缩图平均差为 1.062/255，AAC 解码峰值为 −5.30 dBFS，断网 Edge 整片播放 0 丢帧。复测当前成片可运行 `node scene/vane_pass/pace.mjs output/tideway/sideslip/tideway.mp4`。
