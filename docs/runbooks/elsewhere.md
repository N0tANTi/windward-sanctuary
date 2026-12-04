# elsewhere

[源码](../../scene/elsewhere/) · [项目状态](../../CURRENT_STATE.md)

独立短片，40 秒，4:5 竖幅、576×720、24 fps。六张图只用于确定构图、色调和印刷质感。重建无需图片、外部音乐或在线服务。

## 镜头和声音

`page.frag` 编排眼睛、果枝、列车交会、车窗、河岸和花丛。红色虹膜和石榴的位置重合。纸层依次揭开，每个镜头占一或两小节。`rail.js` 按透视绘制每节车厢，两列白车反向行驶，红车远去。页边细字取自这段代码。`woodcut.js` 绘制树木、枝条、人物和城市。`travel.glsl` 计算沿途景物的视差与水面反光，`details.glsl` 绘制眼睑、地图和飞鸟。`ink.frag` 模拟套色偏移、纸纹和墨边扩散。花冠、噪声与字形采样复用 `scene/wildtype/` 中的工具。

`score.py` 合成电钢琴、弦乐、轻鼓、车轮、鸟声和水声。96 BPM，4/4 拍，16 小节，48 kHz 立体声。每拍 15 帧，每帧 2,000 个采样点。片中第 20 到 25 秒鼓声退去。切换以乐句起点为中心，不同区域稍早或稍晚进入新画面。

## 连续变形版

保留相同配乐、帧率和印刷处理。红白列车在同一弯道上相向而行，河岸提前到车窗之前。`travel.glsl` 反算轨道的透视投影，使轨道两边沿着河岸弯曲。水从枕木间漫开，第 420 帧（17.5 秒）浪尖亮起。`flow/window.glsl` 将地图展开成车窗，窗沿收成眼睑。月亮和瞳孔共用圆心，第 660 帧（27.5 秒）阴影盖住月亮，眼中反光亮起。片尾虹膜回到月亮的位置。`flow/flow.frag` 控制各段变形。`--flow` 将同名文件写到独立目录 `output/elsewhere/flow/`，不覆盖原版。

## 本地重建

需要 Python 3、NumPy、Pillow、Playwright、桌面 Edge、WebGL 2、FFmpeg（libx264、AAC）和 ffprobe。字形依赖 Courier New 和 Times New Roman。重新导出会替换本片同名文件，先备份需要保留的版本。保留 `scene/change/`、`scene/resonance/` 及 `scene/wildtype/` 的共用源码，在仓库根目录执行。

```powershell
python scene/elsewhere/build.py --film --poster
python scene/elsewhere/verify.py

# 连续变形版
python scene/elsewhere/build.py --flow --film --poster
python scene/elsewhere/verify.py --flow
```

`output/elsewhere/` 中的 `elsewhere.mp4` 为成片，`score.wav` 为独立配乐，`poster.jpg` 为九格海报。用桌面 Edge 打开 `elsewhere.html`，空格播放，左右键单步，Home 回到开头，M 静音，F 全屏。倍率按钮切换原速、半速及四分之一速。

构建检查画幅、帧率、帧数、音轨载荷与时间，并完整解码成片。验证脚本检查乐句、收尾、五段 AAC 波形与离线播放器，并在乱序重绘后比较十二帧的原始像素。目视检查车厢和细线、人物轮廓、过渡、片名。只同步脚本和说明。

连续版额外重绘十一帧。用 `python scene/elsewhere/build.py --flow --draft 360 375 391 420 621 639 659 660` 单独导出中间帧，检查铁轨边缘、水面、人影、窗沿、月面与瞳孔。帧号从零开始。
