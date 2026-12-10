# 风刻峡 · Vane Pass

《赤锈矿海 · 雨过矿湾》是 40 秒天气版。六个镜头从晴朗峡谷飞进矿湾阵雨，穿出雨带后以暖光下的采盐机收尾。画面、天气和立体声配乐均由代码生成，成品在 `output/vane_pass/rainbreak/`。此前高速穿越版为 `29f26ab`（`traverse/`），漫画追击版为 `1e90c5f`（`overdrive/`），振翼版为 `c4ded83`（`wingrun/`），15 秒采盐机版为 `0db2dae`（`ironreach/`），观象台首版为 `6c75d93`。

## 本机重建

使用 Node.js、桌面 Edge、FFmpeg 和 FFprobe。依赖版本沿用 `scene/cloud_pass/package-lock.json`。若该目录还没有安装依赖，先在项目根目录运行 `npm ci --prefix scene/cloud_pass`。以下命令仅重建本场景；重新导出前可另存手工改过的同名产物。

```powershell
node scene/vane_pass/build.mjs
node scene/vane_pass/verify.mjs
node scene/vane_pass/capture.mjs --movie
python scene/vane_pass/verify_movie.py
```

直接打开 `output/vane_pass/rainbreak/index.html` 可观看自动演示。方向键、WASD、拖动或射击会切回机尾视角，由玩家操纵。J 或底部「发射」支持单发和按住连发。空格暂停或继续，R 重飞并恢复自动演示，M 切换声音。

`capture.mjs` 使用断网桌面 Edge。省略 `--movie` 可抽帧并跑交互测试，`--stills` 跳过手动试玩测试。成片 `rainbreak.mp4` 为 1920×1080、60 fps，每帧在本镜头内取两个快门时刻合成。`verify_movie.py` 生成同帧率的轻量版 `rainbreak-720p.mp4`，逐帧检查时间戳、相邻帧缩图、音轨和解码。视频编码分别限为 18 和 6 Mbps 的 VBV 目标上限。可通过 `FFMPEG_PATH` 和 `FFPROBE_PATH` 指定可执行文件。

## 核验和修改

- `course.js` 将连续变化的推进速度映射到航线，按前后航向计算侧倾。相机随俯仰修正取景。`wingbeat.js` 的翼根与翼腕同时驱动布面、翼肋、发射口和尾迹。`verify.mjs` 每秒采样 60 次，检查银幕内的翼尖、跟拍相机与机体的场景净距，以及横移、升降和压翼组合。净距阈值为 0.35 个场景单位。
- `weather.js` 按飞行时间推进云层、雨量及放晴程度。天空和地表共享随风平移的云图，雨滴沿世界坐标下落。`sky.js` 从重叠体积生成远方积云并绘出高空云底，`ink.js` 给岩壁、机翼与湖面投下云影，湖面另有雨圈和碎光。`sound.js` 让立体声雨声和画面共用雨量曲线。
- 约 4.6 秒起云量增加，15 秒开始飘雨，19.8～23.3 秒雨量达到峰值，29.3 秒雨停。对照 `daylight.jpg`、`front.jpg`、`shower.jpg` 与 `finish.jpg` 检查色温、地标和湖面。截帧脚本从 36.8 秒跳回 20.6 秒，比较两次雨景的解码缩图，检查雨丝和云位能否正确复现。
- `encounters.js` 让第一架巡逻机从 6.15 秒出现至 8.05 秒离场。第二架在 30.45 秒出现，飞行员打出两发，约 32.22 秒击破。按首次出场到最后特效散尽计算，两段共占约 4.53 秒。`pulse.js` 和 `lettering.js` 分别绘制弹迹、碎片和漫画网点字。`sound.js` 在远景收起密集打击乐，掠过斗轮时加入移动的金属声。
- 切点为 8.50、14.50、23.75、29.50、35.50 秒。`verify.mjs` 检查快门不跨切点，并每 0.1 秒从外景相机向机身投射视线。对照 `arch.jpg`、`crest.jpg`、`wheel.jpg`、`conveyor.jpg`、`hit.jpg` 和 `finish.jpg` 检查各镜。离线交互检查覆盖手动开火、命中、停火、横移、升降、声音和重飞。执行 `node scene/vane_pass/pace.mjs output/vane_pass/rainbreak/rainbreak.mp4` 可测本机 Edge 整片播放丢帧数。
- 试玩 HTML、成片、配乐和检查图仅留在本机 `output/vane_pass/`。还原到某次提交后，可据该版本源码和锁文件重建。

2026-12-10 实测两支 40 秒片的航程分别为 572.23 和 1098.21 个场景单位，穿拱从 9.05 秒提前至 5.03 秒。漫画追击版进谷最大单帧侧倾变化 1.24° 以内，静态场景机体净距至少 0.67，跟拍相机净距至少 3.01。十个飞靶的二十次命中均落在轨迹中心 0.001 个单位内。

上版漫画追击片在转码和抽帧同时进行时播放高清版，Edge 报告丢 6 帧。单独顺序播放 1080p60、720p60，两档各 40 秒、2400 帧、0 丢帧。播放测试为每档新建视频元素，在设置片源前读取计数起点。

此前高速穿越版两档成片各完整解码 2400 帧，AAC 载荷相同。桌面 Edge 完整播放该版 1080p60 成片，报告 2400 帧、0 丢帧。断网试玩实测从矿湖全景拖动接管后切回近距跟拍，手动连发、停火、暂停和重飞均通过。

天气版两档成片各完整解码 2400 帧，相邻帧均有变化，AAC 载荷相同。本机 Edge 各播放 40 秒，1080p60 报告丢 1 帧，720p60 报告丢 0 帧。断网试玩通过手动接管、开火、暂停、声音与重飞检查。

## 赤锈矿海与参考片对照

40 秒高速穿越版使用相同镜头用途进行对照。参考片约 19～22 秒是低位穿廊，27.5～29 秒切盐湖大全景，37～40 秒掠过巨构，46.5 秒出现大字击破，片末回到峡谷飞行。重建本机对照图时运行 `python scene/vane_pass/compare.py "D:/path/to/reference.mp4" --traverse`，生成 `traverse/camera-study.jpg`。每格标明各自片源的时间。

`ironworks.js` 建造采盐机、输送带、吊运货斗和飞艇。`plume.js` 绘制随风散开的排气。`engraving.js` 为岩层、地面和机体分别绘制裂隙、风蚀与磨损。`contour.js` 随物距切换轮廓线宽；穿拱、跃出峡口时在画面边缘加入短暂速度线。飞行后段加速并拉宽视角。配乐沿用首版，以便比较运动和构图。

本地对照需要首版与改版的 MP4、用户提供的参考片、FFmpeg、Python/Pillow 和 Windows 微软雅黑字体。在项目根目录运行以下命令，将参数换成实际参考片路径。

```powershell
python scene/vane_pass/compare.py "D:/path/to/reference.mp4" --movie
```

输出 `ironreach/comparison.jpg` 和 `ironreach/comparison.mp4`。三栏从左至右为参考片、首版、改版。动态对照左栏依次取原片的 9.6–14.6、19–24、36.5–41.5 秒，对应低飞、穿越和空中地标。中、右栏从同一飞行时刻连续播放 15 秒，使用改版音轨。原片抽帧只用于本机对照。重建早期基线可使用首版提交单独检出，按该版本说明运行。
