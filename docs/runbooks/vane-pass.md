# 风刻峡 · Vane Pass

15 秒第三人称滑翔试玩和本地有声短片。航线从盐工坊贴地出发，经断拱出谷，在盐湖上空望见观象台。几何、线条、云、人物、音乐和风声都由源码生成。构建无需模型、图片或参考视频。

## 本机重建

使用 Node.js、桌面 Edge、FFmpeg 和 FFprobe。依赖版本沿用 `scene/cloud_pass/package-lock.json`。若该目录还没有安装依赖，先在项目根目录运行 `npm ci --prefix scene/cloud_pass`。以下命令仅重建本场景；重新导出前可另存手工改过的同名产物。

```powershell
node scene/vane_pass/build.mjs
node scene/vane_pass/verify.mjs
node scene/vane_pass/capture.mjs --movie
```

直接打开 `output/vane_pass/index.html` 即可离线试玩。方向键或 WASD 横移、升降，也可在画面上拖动。空格暂停或继续，R 重飞，M 切换声音。页面默认自动飞行，15 秒到站停住。玩家在航线附近微调位置，低空压翼时会自动保留离地空间。

`capture.mjs` 使用断网桌面 Edge，省略 `--movie` 可只抽五张静帧并检查操作。成片按固定时间步长直接取 WebGL 画布，原生分辨率 1920×1080，30 fps。试玩与成片共用同一份 48 kHz 双声道合成乐谱。可通过 `FFMPEG_PATH` 指定实际的编码器可执行文件。

## 核验和修改

- `course.js` 控制路线、侧倾与爬升，`kite.js` 生成分片布翼、尾舵与翼尖尾迹。改航线、机体尺寸或障碍物后运行 `verify.mjs`。它以每秒 30 次采样，在横移、升降与压翼的中间及极限位置，测量机体十个代表点到场景三角面的距离。阈值为 0.35 个场景单位。这属于离线采样检查。
- `canyon.js` 生成岩壁、工坊、风车、水渠与观象台。`ink.js` 和 `contour.js` 控制色阶、压线和深度轮廓，`sky.js` 绘制天空和云。`sound.js` 合成风声、拨弦、笛声和鼓点。
- 查看 `arch.jpg`、`underpass.jpg` 和 `basin.jpg`，核对断拱入口、穿拱侧倾和盐湖打开的位置。离线浏览器验收覆盖键盘、指针拖动、暂停、声音、到站与重飞。另用 FFprobe 检查 `vane-pass.mp4` 的视频帧数为 450，音视频各 15 秒，再用 FFmpeg 完整解码。
- 试玩 HTML、成片、配乐和检查图仅留在本机 `output/vane_pass/`。还原到某次提交后，可据该版本源码和锁文件重建。
