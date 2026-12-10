# 风刻峡 · Vane Pass

《赤锈矿海》当前为 40 秒振翼飞行版。从废轨与工坊间穿拱，越过吊斗后沿西侧矿台绕飞，交替发射脉冲击中五个双充能飞靶。场景、动作、声音均由代码生成。成品在 `output/vane_pass/wingrun/`。观象台首版对应 `6c75d93` 和 `output/vane_pass/`；15 秒采盐机版对应 `0db2dae` 和其 `ironreach/` 子目录。

## 本机重建

使用 Node.js、桌面 Edge、FFmpeg 和 FFprobe。依赖版本沿用 `scene/cloud_pass/package-lock.json`。若该目录还没有安装依赖，先在项目根目录运行 `npm ci --prefix scene/cloud_pass`。以下命令仅重建本场景；重新导出前可另存手工改过的同名产物。

```powershell
node scene/vane_pass/build.mjs
node scene/vane_pass/verify.mjs
node scene/vane_pass/capture.mjs --movie
python scene/vane_pass/verify_movie.py
```

直接打开 `output/vane_pass/wingrun/index.html` 即可离线试玩。默认自动飞行、振翼和射击。方向键、WASD 或拖动接管横移与升降，J 或画面底部的「发射」按钮支持单发和按住连发。接管后由玩家开火，目标在前方辅助瞄准范围内时可击中。空格暂停或继续，R 重飞并恢复自动演示，M 切换声音。

`capture.mjs` 使用断网桌面 Edge。省略 `--movie` 可抽帧并跑交互测试，`--stills` 只检查画面和事件。成片 `wingrun.mp4` 为 1920×1080、60 fps，每帧在两个快门时刻分别渲染后合成。`verify_movie.py` 会生成同帧率的轻量版 `wingrun-720p.mp4`，逐帧检查时间戳、相邻帧缩图、音轨和解码。视频编码分别限为 18 和 6 Mbps 的 VBV 目标上限。可通过 `FFMPEG_PATH` 和 `FFPROBE_PATH` 指定可执行文件。

## 核验和修改

- `course.js` 控制路线与侧倾。转弯使用前后各半秒的航向变化计算倾角，镜头采样同一条连续路径。`wingbeat.js` 的翼根与翼腕变形同时驱动布面、翼肋、发射口、尾迹和净距检查。`verify.mjs` 每秒采样 60 次，在横移、升降和压翼的中间及极限位置检查机身和活动翼面代表点。阈值为 0.35 个场景单位。
- `canyon.js` 生成岩壁、工坊、风车、水渠与观象台。`ink.js` 和 `contour.js` 控制色阶、压线和深度轮廓，`sky.js` 绘制天空和云。`sound.js` 合成风声、拨弦、笛声和鼓点。
- `encounters.js` 控制飞靶航迹、脉冲飞行时间和命中事件。`pulse.js` 按事件绘制发射闪光、弹迹、盾环和碎片，音效用相同事件时间合成。未接管的试玩与成片共享 15 次发射的演示时间表。开声时由内嵌 Worker 计算乐谱。
- 比较 `wing-up.jpg` 与 `wing-down.jpg`，再看 `pulse.jpg`、`hit.jpg` 与 `sweep.jpg`。离线交互检查覆盖开火、命中、停止连发、横移、升降、拖动、开关声音、暂停、到站与重飞。使用 `node scene/vane_pass/pace.mjs --sound output/vane_pass/ironreach/index.html output/vane_pass/wingrun/index.html` 可在 1080p 视口测量两版的动画回调间隔。此项结果随设备与系统负载变化。
- 试玩 HTML、成片、配乐和检查图仅留在本机 `output/vane_pass/`。还原到某次提交后，可据该版本源码和锁文件重建。

2026-12-10 本机 1080p 视口测试中，播放动画时首次开声，旧版回调最长间隔 329.9 毫秒，新版 20.2 毫秒，两版中位数均为 10 毫秒。旧片 450 帧时间戳均匀，但进谷时约第 5 秒出现单帧 18.12° 的侧倾变化。新版进谷最大单帧变化为 0.53°，五个飞靶的十次命中与飞靶中心的最大数值偏差低于 0.001 个场景单位。本机 Edge 实际播放整支高清 MP4，报告 40 秒、2400 帧、0 丢帧。可向 `pace.mjs` 传入本地 MP4 路径复验。

## 赤锈矿海与参考片对照

`ironworks.js` 建造采盐机、输送带、吊运货斗和飞艇。`plume.js` 绘制随风散开的排气。`engraving.js` 为岩层、地面和机体分别绘制裂隙、风蚀与磨损。`contour.js` 随物距切换轮廓线宽；穿拱、跃出峡口时在画面边缘加入短暂速度线。飞行后段加速并拉宽视角。配乐沿用首版，以便比较运动和构图。

本地对照需要首版与改版的 MP4、用户提供的参考片、FFmpeg、Python/Pillow 和 Windows 微软雅黑字体。在项目根目录运行以下命令，将参数换成实际参考片路径。

```powershell
python scene/vane_pass/compare.py "D:/path/to/reference.mp4" --movie
```

输出 `ironreach/comparison.jpg` 和 `ironreach/comparison.mp4`。三栏从左至右为参考片、首版、改版。动态对照左栏依次取原片的 9.6–14.6、19–24、36.5–41.5 秒，对应低飞、穿越和空中地标。中、右栏从同一飞行时刻连续播放 15 秒，使用改版音轨。原片抽帧只用于本机对照。重建早期基线可使用首版提交单独检出，按该版本说明运行。
