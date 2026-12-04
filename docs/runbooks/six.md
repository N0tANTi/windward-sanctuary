# GPT-6 非官方概念片

[源码](../../scene/six/) · [当前状态](../../CURRENT_STATE.md)

保留参考片从图鉴局部拉远、围绕一个数字加速换场、飞蝶掠过片名的结构。主片的插画、运动和声音均由代码生成。地图、乐谱、二进制与微观图案是视觉设计。片尾注明非官方概念，未涉及产品功能、性能或发布日期。

## 首版实现

Python 在同一帧时钟上调度 Skia、ModernGL 和立体声合成。以弧长重采样的贝塞尔曲线定位标本，用到曲线的距离生成海岸线、星云、纹理等图案。Skia 排字和画版画，NumPy 画翅脉、鳞粉、叶脉和花瓣。GPU 网格模拟翼根转动、翼尖滞后、花瓣收放。镜头内分时采样生成运动模糊，跨切点不混帧。图鉴纸页是平面的，景深与振翅为美术近似。

| 起始帧（从 0 起） | 画面和声音 |
| --- | --- |
| 0 | 蓝蝶特写、图鉴局部，零散琴音 |
| 102 | 乐谱与几何体，低音进入，换页加速 |
| 174 | 完整的 6，逐渐从纸面转向蓝晒、电路和星云 |
| 304 | 玻璃皿，节奏骤减 |
| 330、354 | 花开、落瓣、蝶群起飞 |
| 384、444 | 蓝底 GPT-6、纸面 OpenAI 和非官方标注 |
| 486 | 蝶翼特写衔接循环开头 |

切点、镜头与振翅参数在 `motion.py`。调色和纹理在 `page.frag`、`finish.frag`。改切点后检查 `score.py` 的乐句与重拍，更新 `verify.py` 的抽查位置。

## 本机构建

需要 Windows 的 Times New Roman、Segoe UI、Consolas，OpenGL 3.3+，Python 3 和包含 libx264、AAC 的 FFmpeg、ffprobe。已在 Python 3.13 和 RTX 3060 验证。将 FFmpeg 的实际 bin 目录放入 PATH，并用 `ffprobe -version` 检查。建议独立虚拟环境和至少 2 GB 空间。输出固定在 `output/six/`，覆盖同名文件前先保留需要的版本。无需网络素材或外部模型。

```powershell
python -m pip install numpy scipy pillow moderngl skia-python
python scene/six/build.py
python scene/six/verify.py
```

主片为 `GPT-6.mp4`，轻量版为 `preview.mp4`，验证后会生成 `poster.jpg`。可用 `--size 720 --still 31 345 383 396` 只导出指定帧。用 `--picture` 单独生成无声中间文件，`--mux` 重建配乐和两个成片。

只在本机使用指定的 490 帧、24 fps 方屏参考片生成对照。左侧参考片末帧多保留两帧，右侧及声音来自新片。

```powershell
python scene/six/build.py --compare "X:/local/reference.mp4"
python scene/six/verify.py --compare
```

验证包括完整解码、音视频时长和规格、AAC 载荷、六处波形时间偏移、切点与关键动作变化。查看九格、加速段、飞蝶遮挡和末帧。保留高码率主片供剪辑，移动播放优先用轻量版。参考片、音轨、抽帧、成片和对照不入 Git，不发布。

## 老图鉴版

当前选用蓝底片名版。使用下列命令重建，写入 `output/six/folio-blue/`。第 384–443 帧使用首版的蓝色，保留老图鉴版的布纹、飞蝶和白字。验证脚本额外检查第 430 帧片名底色。

```powershell
python scene/six/build.py --folio blue
python scene/six/verify.py --folio blue
```

蓝底与陶红版的依赖、时序和声音相同。主片构建无需参考片或首版。下列命令保留原有行为，单独使用 `--folio` 选择陶红版 `output/six/folio/`，省略该选项则选择首版目录。

```powershell
python scene/six/build.py --folio
python scene/six/verify.py --folio
```

以下两份并排对照均使用新版声音。左侧分别为参考片和首版，右侧均为老图鉴版。制作 `editions.mp4` 需要首版高清文件。

```powershell
python scene/six/build.py --folio --compare "X:/local/reference.mp4"
python scene/six/build.py --folio --editions
python scene/six/verify.py --folio --compare --editions
```

`moths.py` 定义九组翅形和斑纹。`botany.py` 定义分枝、叶脉、花冠、果实和落瓣。`wash.py` 将颜料颗粒与轮廓偏移固定在标本表面。`antique.frag` 添加纸纹、套色偏差和褪色效果。`cabinet.py` 绘制鸟卵、贝壳和月相。这些图案借鉴自然史插画，不作为物种鉴定依据。

位置和时序在 `folio.py`。第 166–201 帧每页 4 帧，第 202–303 帧每页 3 帧，同一段从首版 19 页变为 34 页。浅色页和暗色页分组，翻页声与切点同步。第 330 帧起保留花开与群蝶起飞的时长，第 384 帧切陶红片名。抽查第 26、90、338、357、394 帧。修改共用渲染或配乐代码时，将默认版的四处静帧和完整 WAV 与首版提交 `e4497fe` 的重建结果比较，使用独立目录，避免覆盖已保留的媒体。
