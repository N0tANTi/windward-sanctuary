# 《第九只羊》

受菲利普·迪克《仿生人会梦见电子羊吗？》启发的原创中文短片。计数器记录羊的动作，牧场镜头先观察羊，随后从羊的眼睛高度看向栅栏。片长 46 秒。画面、中文排版和立体声配乐均由[本片源码](../../scene/ninth_sheep/)生成。

## 重建

需要 Python、OpenGL 3.3 显卡、含 libx264 和 AAC 的 FFmpeg 与同目录下的 ffprobe。中文字形使用 Windows 宋体，仪表铭牌与验证图使用黑体、微软雅黑。仪表复用 `scene/there_you_are/geometry.py` 与 `archive.py`。独立构建会替换本片同名 MP4，音轨与中间编码写在输出目录的临时子目录。

```powershell
python -m pip install moderngl numpy scipy pillow
python scene/ninth_sheep/build.py
python scene/ninth_sheep/verify.py
```

成片在 `output/ninth_sheep/第九只羊.mp4`。交付为 1440×1080、24 fps、H.264 与 48 kHz 双声道 AAC。底片在 480×360 绘制，中文字幕在 384×288 生成。羊毛由三维细胞纹理与卷曲纤维组成，GLSL 计算关节动作、头部转动和眼神。转录阶段分别采样亮度、延迟色差、扫描线及文字边缘的暖色余辉。

## 验收

`verify.py` 完整解码并检查 1104 帧和音视频时长，从压缩画面读取八盏计数灯的点亮帧，从解码音轨检查八个落地时刻的继电器起音，并抽取六帧生成 `preview.jpg`。手工查看 11.5–18.5 秒的越栏动作、28.5–35.5 秒的无字幕凝视，以及接在它后面的反打。

对照原片和《原来你在这儿》时，传入两个本地 MP4。三部片的文字均从 1440×1080 编码帧中取相同大小的区域，按两倍最近邻放大。下方保留电子显示镜头的画面上下文。对照只存在本机。

```powershell
python scene/ninth_sheep/verify.py --compare "X:/local/reference.mp4" "output/there_you_are/原来你在这儿.mp4"
```

## 独立抽象版《复写》

[抽象版源码](../../scene/ninth_sheep/carbon/)使用相同的 4:3 画幅和低分辨率字模。点阵散成粒子薄层，重复的文字逐行缺字，冲印色块、干涉条纹与余光反复换位。结尾两道光对三个声音作出相同反应。声源停止后，第二道光停留片刻，再自行折返。片名只出现在文件名和媒体元数据里。

```powershell
python scene/ninth_sheep/carbon/build.py
python scene/ninth_sheep/carbon/check.py
```

输出为 `output/ninth_sheep/carbon/复写.mp4` 和 `preview.jpg`。原版与抽象版各自在独立目录内重建。画面由点精灵、反应扩散纹理和光学转录着色器生成。声音是单独编写的立体声玻璃音、磁带底噪及机械触点。参考片只用于本机观察剪辑。

验证脚本完整解码，核对 46 秒画面、音轨和 1104 帧，逐次比对三个起音和两条光迹的亮度变化。第 40 秒撤去声源，脚本在 AAC 编码过渡后检查末段静默，在解码图像中跟踪暖色亮点的反向位移。人工抽查约 4.5–6.5 秒点阵松脱、17.5–23 秒文字重印以及最后的停顿。

## 原片配乐版《复写·雨声》

[本版源码](../../scene/ninth_sheep/carbon/rain/)沿用《复写》的光学转录和中文排字。磁带、表针、雨窗和雾面上的掌纹分别用 Python、Pillow 与 GLSL 绘制。剪辑对应用户提供的 55.42 秒参考 MP4。构建时 FFmpeg 直接复制第一条 AAC 音轨，只在驱动表针时解码为单声道测量值。参考文件、成片和预览图仅用于本机。

```powershell
python scene/ninth_sheep/carbon/rain/record.py "X:/local/reference.mp4"
python scene/ninth_sheep/carbon/rain/check_rain.py "X:/local/reference.mp4"
```

成片位于 `output/ninth_sheep/carbon/rain/复写·雨声.mp4`。默认 1440×1080，24 fps，共 1329 帧。验收脚本完整解码成片，逐包比较 AAC 的数据、大小和时间戳，比较音轨起点、总时长与解码后的立体声样本，并从成片中抽六帧生成同目录的 `preview.jpg`。人工查看 47.50 秒后卷盘减速停下，以及 49.75 秒切回雨窗后从指尖到掌心出现的印迹。

### 静物版

在两条命令末尾加 `--still-life` 即可重建和核验 `output/ninth_sheep/carbon/rain/still-life/复写·雨声（静物版）.mp4`。录音机及卷盘特写的剪辑位换成窗台上的玻璃杯和柳枝。[静物着色器](../../scene/ninth_sheep/carbon/rain/still_life.frag)计算玻璃、水面与枝条的折射，再经同一套低分辨率冲印。验收时查看约 7 秒的全景、约 27 秒的水线特写，以及 47.5 秒后逐渐平息的水纹。成片、全景剧照和六帧预览均保存在本机。

### 回忆版

用 `--memories` 运行同一对命令。此版以静物版为底，从第 864 帧（36 秒）至第 1139 帧穿插六次回忆。巷口共伞、指尖牵衣袖、夜车靠肩三个动作各出现两次。[分镜与人物底片](../../scene/ninth_sheep/carbon/rain/memories.py)定义每次切入的帧号和动作进度，[合成着色器](../../scene/ninth_sheep/carbon/rain/memories.frag)控制雨丝、车窗反光、重心和镜头距离。第 1140 帧回到窗边静物，接回掌印。文案和排字时序来自静物版。验收命令在 `output/ninth_sheep/carbon/rain/memories/` 下核验全片，从成片导出 36 秒至片尾的带声选段，并抽取三帧生成剧照。

### 雨痕版

用 `--traces` 运行相同的重建与验收命令。第 864 至 1139 帧是一镜到底的雨窗微距。[着色器](../../scene/ninth_sheep/carbon/rain/water_traces.frag)在玻璃表面计算两条水路，按水滴曲面的法线折射前段用过的夜景。约 41 秒两滴水相触，合并后短暂停住，再从画面下方滑走。47.5 秒切回柳枝。验收命令在 `output/ninth_sheep/carbon/rain/traces/` 下核对成片音轨，导出从 36 秒开始的带声选段与一张微距剧照。

### 交错版

用 `--intercut` 运行同一对命令。36–47.5 秒的[剪辑表](../../scene/ninth_sheep/carbon/rain/edit_rain.py)让雨滴、水线、窗外夜景与蓝色光纹轮流出现。雨滴在镜头切走时继续移动。第 980–1039 帧保留靠近、合并和短暂停留的完整近景，第 1040 帧随音乐重音切回杯沿。验收从编码画面检出这段内部的九个切点，核对全长音轨，并在 `output/ninth_sheep/carbon/rain/intercut/` 导出从 36 秒开始的带声选段。

### 花印版

用 `--flower-print` 运行同一对命令可重建花印修订版。35.958 秒（从零计的第 863 帧）沿用雨窗，第 864 帧切入雨滴。36–47.5 秒的七个镜头在雨滴与平放的干花间交替。第一镜由虚到实，第二镜贴近花脉，第三镜固定俯拍，在相同位置把花的颜色叠化为纸上的压印。第 980–1039 帧连续保留雨滴合并。[标本脚本](../../scene/ninth_sheep/carbon/rain/pressed_flower.py)分别生成色素与转印浓度，[信纸着色器](../../scene/ninth_sheep/carbon/rain/flower_letter.frag)让两次曝光对位。

验收检查编码画面中雨窗末帧的连续性、35–36.5 秒的亮红面积、六个内部切点和原音轨。本次成片、从 34 秒开始的带声选段与花印剧照写入 `output/ninth_sheep/carbon/rain/flower-print/flat/`。上一版成片保存在其上级目录。
