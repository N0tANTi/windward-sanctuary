# wildtype

[源码](../../scene/wildtype/) · [项目状态](../../CURRENT_STATE.md)

4:5 竖幅动效，30 秒。优先交付用户选定的 576×720、24 fps、720 帧版本。工程与离线播放器按 48 fps、1,440 帧编排。两张参考图仅用于确定色调、拼贴方式和印刷质感。重建无需图片、音源或在线服务。画面含密集字符、快速切换和旋转。

## 动作与音乐

`rose.vert` 用 8 层共 45 张可卷曲的三维曲面表示花瓣。每张曲面有 48×32 个网格单元。`petal.frag` 计算方向光和自阴影。`plates.js` 画枝叶并将绘制玫瑰的着色器代码排成活字。多朵花复用同一花冠的运动，通过旋转、缩放、着色组成花丛。`color.glsl` 模拟颜料沿涡流铺开，`panels.glsl` 按实时光照选择字符及墨色。`page.frag` 编排窗口、切片和镜头。

`score.py` 用 NumPy 合成 48 kHz 立体声，144 BPM，4/4 拍，18 小节。每帧 1,000 个采样点，每拍 20 帧。底鼓、军鼓、旋律和敲键各用一条逐帧信号驱动画面。时间线从 0 计数，播放器显示从 1 起。

| 起始帧 | 画面 |
| --- | --- |
| 0、160、320 | 字符玫瑰、错位色带、油彩旋涡 |
| 480 | 鼓声变稀，花冠逐层展开，变为金色活字 |
| 640、800、960 | 花束横竖切片，颜料拖痕，白色花朵与网点 |
| 1120、1280 | 片段交替，字符回流，玫瑰与片名收尾 |

## 本机重建

需要 Python 3、NumPy、Pillow、Playwright、桌面 Edge、WebGL 2，以及含 libx264 和 AAC 的 FFmpeg、ffprobe。字体使用 Courier New 和 Times New Roman。预留 2 GB 空间，重建前备份需要保留的同名产物。在仓库根目录运行。

```powershell
python scene/wildtype/build.py --width 640 --poster
python scene/wildtype/pocket.py
python scene/wildtype/pocket.py --soft
python scene/wildtype/verify.py
```

`output/wildtype/` 包含主版 `pocket.mp4`、红墨微晕版 `soft.mp4`、英文离线版 `wildtype.html`、`score.wav` 和九格海报 `poster.jpg`。两版视频每拍 10 帧。`ink.js` 对偏红的颜料做局部柔化及少量套印偏移，保留中性文字。播放器使用原始渲染，支持空格、左右方向键、Home、M 静音、F 全屏及慢放。

仅需较大存档时再运行 `python scene/wildtype/build.py --film`，输出 2048×2560 的 `wildtype.mp4` 和 864×1080 的 `preview.mp4`。检查静帧可运行 `python scene/wildtype/build.py --draft --width 960 129 327 480 540 622 640 828 1390`。

导出检查视频尺寸、帧率、时长、音轨载荷及完整解码。验证脚本检查两段停顿、每两小节的重拍、音频压缩前后时差、离线播放和乱序重画。在合成镜头之前读取花苞与花冠的像素覆盖面积，确认几何发生变化。另须目视抽查成片的字形与印刷细节。只同步源码和说明。
