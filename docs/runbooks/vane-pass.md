# 风刻峡 · Vane Pass

《赤锈矿海》当前为 40 秒漫画追击版，程序生成画面、字形和立体声配乐。飞行器低空穿拱，在矿坑两岸加减速绕飞，掠过测风旗架和斗轮。输出到 `output/vane_pass/overdrive/`。观象台首版为 `6c75d93`，15 秒采盐机版为 `0db2dae`（`ironreach/`），前一支 40 秒振翼版为 `c4ded83`（`wingrun/`）。

## 本机重建

使用 Node.js、桌面 Edge、FFmpeg 和 FFprobe。依赖版本沿用 `scene/cloud_pass/package-lock.json`。若该目录还没有安装依赖，先在项目根目录运行 `npm ci --prefix scene/cloud_pass`。以下命令仅重建本场景；重新导出前可另存手工改过的同名产物。

```powershell
node scene/vane_pass/build.mjs
node scene/vane_pass/verify.mjs
node scene/vane_pass/capture.mjs --movie
python scene/vane_pass/verify_movie.py
```

直接打开 `output/vane_pass/overdrive/index.html` 即可离线试玩。默认自动飞行、振翼和射击。方向键、WASD 或拖动接管横移与升降，J 或画面底部的「发射」按钮支持单发和按住连发。接管后由玩家开火，目标在前方辅助瞄准范围内时可击中。空格暂停或继续，R 重飞并恢复自动演示，M 切换声音。

`capture.mjs` 使用断网桌面 Edge。省略 `--movie` 可抽帧并跑交互测试，`--stills` 跳过手动试玩测试。成片 `overdrive.mp4` 为 1920×1080、60 fps，每帧在两个快门时刻分别渲染后合成，最后印上漫画字效。`verify_movie.py` 生成同帧率的轻量版 `overdrive-720p.mp4`，逐帧检查时间戳、相邻帧缩图、音轨和解码。视频编码分别限为 18 和 6 Mbps 的 VBV 目标上限。可通过 `FFMPEG_PATH` 和 `FFPROBE_PATH` 指定可执行文件。

## 核验和修改

- `course.js` 将连续变化的推进速度映射到航线，按前后航向计算侧倾。相机随俯仰修正取景。`wingbeat.js` 的翼根与翼腕同时驱动布面、翼肋、发射口和尾迹。`verify.mjs` 每秒采样 60 次，检查银幕内的翼尖、跟拍相机与机体的场景净距，以及横移、升降和压翼组合。净距阈值为 0.35 个场景单位。
- `canyon.js` 生成岩壁、工坊、风车、水渠与观象台。`ink.js` 和 `contour.js` 控制色阶、压线和深度轮廓，`sky.js` 绘制天空和云。`sound.js` 合成风声、拨弦、笛声和鼓点。
- `encounters.js` 安排十组短点射。每组有一次偏射、一次破盾、一次击破，其中四个飞靶会抢先还击。`pulse.js` 绘制枪口、电浆、弹迹与携带原速度的碎片。`lettering.js` 用多边形字模和网点绘制 BOOM!、BAM!、KRAK!，字效紧跟击破点。`sound.js` 按同一时间表播放破盾、爆裂和擦身声，内嵌 Worker 合成 180 BPM 的配乐。
- 比较 `wing-up.jpg` 与 `wing-down.jpg`，再看 `pulse.jpg`、`hit.jpg`、`bam.jpg`、`krak.jpg` 与 `last-boom.jpg`。截帧脚本在十次击破前后分别验证字效的出现、可见位置与消失。离线交互检查覆盖开火、命中、停止连发、横移、升降、拖动、声音、暂停、到站与重飞。执行 `node scene/vane_pass/pace.mjs output/vane_pass/overdrive/overdrive.mp4` 可测本机 Edge 整片播放丢帧数。
- 试玩 HTML、成片、配乐和检查图仅留在本机 `output/vane_pass/`。还原到某次提交后，可据该版本源码和锁文件重建。

2026-12-10 实测两支 40 秒片的航程分别为 572.23 和 1098.21 个场景单位，穿拱从 9.05 秒提前至 5.03 秒。漫画追击版进谷最大单帧侧倾变化 1.24° 以内，静态场景机体净距至少 0.67，跟拍相机净距至少 3.01。十个飞靶的二十次命中均落在轨迹中心 0.001 个单位内。

本机 Edge 在转码和抽帧同时进行时播放高清版，报告丢 6 帧。单独顺序播放 1080p60、720p60，两档各 40 秒、2400 帧、0 丢帧。播放测试为每档新建视频元素，在设置片源前读取计数起点，避免遗漏浏览器原生媒体页自动解码的片头。

## 赤锈矿海与参考片对照

`ironworks.js` 建造采盐机、输送带、吊运货斗和飞艇。`plume.js` 绘制随风散开的排气。`engraving.js` 为岩层、地面和机体分别绘制裂隙、风蚀与磨损。`contour.js` 随物距切换轮廓线宽；穿拱、跃出峡口时在画面边缘加入短暂速度线。飞行后段加速并拉宽视角。配乐沿用首版，以便比较运动和构图。

本地对照需要首版与改版的 MP4、用户提供的参考片、FFmpeg、Python/Pillow 和 Windows 微软雅黑字体。在项目根目录运行以下命令，将参数换成实际参考片路径。

```powershell
python scene/vane_pass/compare.py "D:/path/to/reference.mp4" --movie
```

输出 `ironreach/comparison.jpg` 和 `ironreach/comparison.mp4`。三栏从左至右为参考片、首版、改版。动态对照左栏依次取原片的 9.6–14.6、19–24、36.5–41.5 秒，对应低飞、穿越和空中地标。中、右栏从同一飞行时刻连续播放 15 秒，使用改版音轨。原片抽帧只用于本机对照。重建早期基线可使用首版提交单独检出，按该版本说明运行。
