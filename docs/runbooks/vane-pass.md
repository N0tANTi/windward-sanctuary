# 风刻峡 · Vane Pass

15 秒第三人称滑翔试玩和本地有声短片。当前版《赤锈矿海》从废轨和工坊间贴地穿拱，越过峡口后飞向露天矿场。斗轮、吊臂、履带、输送带、货斗、风尘和音乐都由代码生成。首版的观象台航线保存在提交 `6c75d93`，本机成品位于 `output/vane_pass/`。当前版只写入其 `ironreach/` 子目录。

## 本机重建

使用 Node.js、桌面 Edge、FFmpeg 和 FFprobe。依赖版本沿用 `scene/cloud_pass/package-lock.json`。若该目录还没有安装依赖，先在项目根目录运行 `npm ci --prefix scene/cloud_pass`。以下命令仅重建本场景；重新导出前可另存手工改过的同名产物。

```powershell
node scene/vane_pass/build.mjs
node scene/vane_pass/verify.mjs
node scene/vane_pass/capture.mjs --movie
```

直接打开 `output/vane_pass/ironreach/index.html` 即可离线试玩。方向键或 WASD 横移、升降，也可在画面上拖动。空格暂停或继续，R 重飞，M 切换声音。页面默认自动飞行，15 秒到站停住。玩家在航线附近微调位置，低空压翼时会自动保留离地空间。

`capture.mjs` 使用断网桌面 Edge，省略 `--movie` 可只抽五张静帧并检查操作。成片按固定时间步长直接取 WebGL 画布，原生分辨率 1920×1080，30 fps。试玩与成片共用同一份 48 kHz 双声道合成乐谱。可通过 `FFMPEG_PATH` 指定实际的编码器可执行文件。

## 核验和修改

- `course.js` 控制路线、侧倾与爬升，`kite.js` 生成分片布翼、尾舵与翼尖尾迹。改航线、机体尺寸或障碍物后运行 `verify.mjs`。它以每秒 30 次采样，在横移、升降与压翼的中间及极限位置，测量机体十个代表点到场景三角面的距离。阈值为 0.35 个场景单位。这属于离线采样检查。
- `canyon.js` 生成岩壁、工坊、风车、水渠与观象台。`ink.js` 和 `contour.js` 控制色阶、压线和深度轮廓，`sky.js` 绘制天空和云。`sound.js` 合成风声、拨弦、笛声和鼓点。
- 查看 `arch.jpg`、`underpass.jpg` 和 `basin.jpg`，核对断拱入口、穿拱侧倾和盐湖打开的位置。离线浏览器验收覆盖键盘、指针拖动、暂停、声音、到站与重飞。另用 FFprobe 检查 `vane-pass.mp4` 的视频帧数为 450，音视频各 15 秒，再用 FFmpeg 完整解码。
- 试玩 HTML、成片、配乐和检查图仅留在本机 `output/vane_pass/`。还原到某次提交后，可据该版本源码和锁文件重建。

## 赤锈矿海与参考片对照

`ironworks.js` 建造采盐机、输送带、吊运货斗和飞艇。`plume.js` 绘制随风散开的排气。`engraving.js` 为岩层、地面和机体分别绘制裂隙、风蚀与磨损。`contour.js` 随物距切换轮廓线宽；穿拱、跃出峡口时在画面边缘加入短暂速度线。飞行后段加速并拉宽视角。配乐沿用首版，以便比较运动和构图。

本地对照需要首版与改版的 MP4、用户提供的参考片、FFmpeg、Python/Pillow 和 Windows 微软雅黑字体。在项目根目录运行以下命令，将参数换成实际参考片路径。

```powershell
python scene/vane_pass/compare.py "D:/path/to/reference.mp4" --movie
```

输出 `ironreach/comparison.jpg` 和 `ironreach/comparison.mp4`。三栏从左至右为参考片、首版、改版。动态对照左栏依次取原片的 9.6–14.6、19–24、36.5–41.5 秒，对应低飞、穿越和空中地标。中、右栏从同一飞行时刻连续播放 15 秒，使用改版音轨。原片抽帧只用于本机对照。重建早期基线可使用首版提交单独检出，按该版本说明运行。
