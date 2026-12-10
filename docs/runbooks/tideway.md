# 潮上来信

一条 15.25 秒的竖屏连续镜头。当前《蓝潮》版沿用原创配乐，重建宝石蓝海面、浅滩、廊窗和水雾。滑手两次离水，镜头从后追转成侧拍，再随滑手穿过藤蔓拱门。首版的脚本对应提交 `288ab60`，播放器与成片仍在 `output/tideway/`。

## 本机重建

在项目根目录运行。需要桌面 Edge、Node.js、Python（NumPy、Pillow）、FFmpeg 和 FFprobe。Three.js、esbuild、Playwright 复用 `scene/cloud_pass/package-lock.json`，首次安装运行 `npm ci --prefix scene/cloud_pass`。

```powershell
python scene/tideway/score.py
node scene/tideway/capture.mjs --stills
$env:FFMPEG_PATH = (Get-Command ffmpeg).Source
node scene/tideway/capture.mjs
python scene/tideway/verify.py
```

`output/tideway/lapis/tideway.mp4` 为 720×1280、60 fps 的 H.264 成片，含 48 kHz 双声道 AAC。直接打开同目录的 `index.html`，点击画面或播放键观看，可拖动时间轴和切换声音。仅重建离线页面时，在生成配乐后运行 `node scene/tideway/build.mjs`。成片在编码成功后替换同名文件。

如需本机对照片，运行 `python scene/tideway/verify.py --reference "D:/path/to/reference.mp4" --previous output/tideway/tideway.mp4`。从左到右依次是参考片、首版与《蓝潮》。三栏使用相同时间轴和新版音轨。省略 `--previous` 可生成参考片和新版的双栏对照。核验脚本还会从最终 MP4 制作 `preview.jpg`。原片与所有媒体仅存本机。

## 蓝潮版的光影与水面

- `optics.js` 每帧使用随滑板所在浪面升降的平面镜像相机，并单独渲染水下颜色与深度。`ocean.js` 用波面法线扰动取样位置，按视线中的水层厚度衰减礁石颜色。反射平面在骑手附近近似波面，远处陡浪上的倒影会有位置偏差。
- `harbor.js` 建造有高差的海床、浅滩砾石、层状岬岸和廊窗。`roofs.js` 生成有瓦垄的四坡屋顶。建筑、角色、植被、水面共用太阳深度图；水雾沿相机视线采样受光程度。
- `breakers.js` 绘制滑板两侧抛起的水花薄片，在海豚穿过水面时生成抛物线飞沫。滑手根据起跳准备和落水缓冲调整胯高与膝盖位置。
- 抽查 3.72 秒的贴板倒影、7.92 秒的海豚擦镜、10.50 秒的浅滩白沫和 13.05 秒的桥影。断网抽帧还会从镜像相机的颜色缓冲读取角色标记，并检查跃浪、穿门附近的岬岸及新增廊体是否遮住滑手。
- 2026-12-10 核验新版全部 915 帧，最小相邻缩图平均差为 1.869/255。两次本机 Edge 整片播放均报告 915 帧、丢 1 帧。三栏对照完整解码 915 帧。首版、新版和对照的 AAC 压缩载荷 SHA-256 相同。

## 核验要点

- `course.js` 为海面、滑板和尾迹提供相同的浪高。1.52–2.62 秒和 4.84–6.15 秒离水。起跳时停止生成白沫，水面上已有的泡沫随浪消散。落水声按对应入水时刻触发。
- `travellers.js` 沿各自的游动弧线放置七只海豚，计算身体与水面相交的时刻，在交点处展开泡沫。抽查 7.92 秒前景海豚与骑手的相对位置。
- `sun.js` 从建筑和植物生成深度图，海面、角色和海豚共用同一太阳投影。检查 10 秒附近的浅滩与 13 秒附近的拱门内外。
- 断网抽帧会核验 915 个时刻的角色取景，对穿门段从相机到头部和板上方发射射线。还会检查非顺序跳转能重现同一帧，以及播放、暂停、静音和定位。
- 成片核验逐帧检查时间戳及相邻缩图，完整解码视频与音轨。2026-12-10 首版共 915 帧，最小相邻缩图平均差为 1.062/255，AAC 解码峰值为 −5.30 dBFS，断网 Edge 整片播放 0 丢帧。复测新版可运行 `node scene/vane_pass/pace.mjs output/tideway/lapis/tideway.mp4`。
