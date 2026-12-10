# 《负星海》世界龟样片

10 秒，1920×1080，60 fps。画面使用 Three.js、WebGL2 和 GLSL，Python 合成立体声。重建完全使用[场景代码](../../scene/world_turtle/)，无需输入视频、模型或贴图。

## 本机重建

需要 Node.js、支持 WebGL2 的 Edge、含 NumPy 的 Python，以及带 libx264 和 AAC 编码器的 FFmpeg。构建复用 `scene/moonmere_three/package-lock.json` 中的工具版本。新检出先运行 `npm ci --prefix scene/moonmere_three` 安装依赖。可通过 `PYTHON`、`CHROME_PATH` 和 `FFMPEG_PATH` 指定可执行文件。

在项目根目录运行以下命令。第一条生成单文件播放器、配乐和 11 张核对帧，并在断网浏览器里验证播放控件。第二条用固定时间步长导出 MP4，编码成功后才替换同名成片。

```powershell
node scene/world_turtle/capture.mjs --stills
node scene/world_turtle/capture.mjs
```

成片和播放器分别位于 `output/world_turtle/world-turtle.mp4` 和 `output/world_turtle/world-turtle.html`。双击 HTML 即可从头播放。移入画面可暂停、拖动或开启声音。MP4 默认带配乐和环境声。

## 镜头验收

- 开场看鸟群与河岸的视差。2.8 秒处河湾水面应连续，龟壳的上表面应位于河床之下。
- 4.35 秒看河水在壳沿转成瀑布。5.8 秒进入龟眼近景，约 6 秒眨眼。7 秒后拉远时，应能沿着瀑布回找到河谷和火山。
- 用 `ffprobe -v error -count_frames -show_streams output/world_turtle/world-turtle.mp4` 核对 H.264、600 帧、60 fps、48 kHz 双声道 AAC。用 `ffmpeg -v error -xerror -i output/world_turtle/world-turtle.mp4 -f null NUL` 全片解码。

## 质感对照

精修版沿河谷上方跟随 20 只鸟。河面混合两个从场景生成的环境反射探针。鳞甲独立生成色彩、法线、粗糙度和微位移，角膜绘制虹膜纤维及随视角移动的环形高光。眼睑外缘和喙线通过与头部网格求交定位。成片和播放器共用深度缓冲、前一快门时刻的相机姿态与高光扩散。验收脚本从全景跳回 5.8 秒，并与第一次渲染的该帧逐字节对比。

第一版源码对应 `5a7623c`，本机旧片保存在 `output/world_turtle/quality/first-cut.mp4`。下面的命令用 Pillow 和 FFmpeg 从三支成片取帧，并生成新旧同步对照视频。参考片仅用于这些本机对照。参考片取 3.10、29.90、34.10 秒，新旧版各取 1.25、5.80、9.80 秒。

```powershell
python scene/world_turtle/compare.py $referenceVideo output/world_turtle/quality/first-cut.mp4 output/world_turtle/world-turtle.mp4 output/world_turtle/quality
```
