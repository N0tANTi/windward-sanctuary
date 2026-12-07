# Raster Relay

30.9 秒横屏动效习作。Blender 脚本搭建街口、风场、摩天轮、输电塔、桥廊和花丛，每组离线渲染两个机位。GLSL 对静帧做平移、裁切、双色印刷和变形，再叠加独立运动的前景图形。音轨由 NumPy 和 SciPy 合成立体声鼓、贝斯和短和弦。

## 重建

需要 Blender、OpenGL 3.3、含 libx264 和 AAC 的 FFmpeg、Consolas 或 DejaVu Sans Mono。本机使用 Windows、Blender 5.2.1、RTX 3060 和 Python 3.13。首次运行会启动独立的后台 Blender 进程。可用 `BLENDER` 环境变量指定可执行文件。

```powershell
python -m pip install moderngl numpy scipy pillow
python scene/raster_relay/build.py
```

主片在 `output/raster_relay/Raster Relay.mp4`。默认复用同目录的十二张场景底图。修改 `plates.py` 后加 `--rebuild-plates`。修改排版、节奏或配乐后直接运行构建命令。输出文件在编码成功后替换。仅抽查构图可运行以下命令，帧号按每秒 24 个设计帧计算。

```powershell
python scene/raster_relay/build.py --width 960 --stills 62 85 155 301 516
```

## 时间与对照

`timeline.py` 记录镜头顺序、色板、机位和鼓点吸附。`relay.frag` 负责构图和局部图层拖影，`finish.frag` 控制横向快门、断行与通道错位。742 个设计帧按 2、3 帧交替持帧，末尾裁到 1854 个交付帧。画面和新配乐共用 174 BPM 节拍。

对照命令使用本机 1920×1080、60 fps、30.9 秒的指定参考片。左侧参考，右侧复刻，声音来自复刻。原片只用于本机对照。

```powershell
python scene/raster_relay/build.py --compare "X:/local/reference.mp4"
ffmpeg -v error -xerror -i "output/raster_relay/Raster Relay.mp4" -f null NUL
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration,channels,sample_rate -of json "output/raster_relay/Raster Relay.mp4"
```

检查主片为 1920×1080、60 fps、H.264，音频为 48 kHz 双声道 AAC，音视频均为 30.9 秒。抽查约 2.5 秒的折纹、3.5 秒的缺口环、21.6 秒的摩天轮和最后半秒的扫描失真。主体为程序化景物，写实人物和实拍镜头仅见于参考片。底图、主片和对照均只留本机。

## 《FLIP SIDE》电锯人闪卡试剪

使用用户提供的《电锯人闪卡素材合集.zip》。从压缩包直接读取十张插画和海报。开场叠放电次、蕾塞，街头与咖啡馆用原色整卡配局部放大，手势接缺口圆环。第 22 和 26 拍分别切换蕾塞和电次的卡面，第 40 拍转入紫花收尾。窗口错位与拖影复用主片的 `finish.frag`，电子鼓来自主片的合成器，重新编排了音量、滤波与翻卡音。

在以上 Python 和 FFmpeg 环境运行，另需 Windows 字体 Impact、Consolas Bold、Microsoft YaHei Bold。输出为 `output/raster_relay/flip-side/Flip Side.mp4`。素材和视频仅存本机。

```powershell
python scene/raster_relay/cards/build_cards.py "X:/local/电锯人闪卡素材合集.zip"
```

验收为 1920×1080、60 fps、993 帧、16.55 秒，双声道 48 kHz。查看约 6 秒的手部构图、7.6 秒和 9 秒的翻面，以及 13.8 秒处鼓声减弱后的人物定格。

### 群像加长版 OVERDRIVE

同一素材包与依赖。独立入口使用 128 拍剪辑和新编曲，写入 `output/raster_relay/flip-side/overdrive/Flip Side - Overdrive.mp4`。

```powershell
python scene/raster_relay/cards/build_overdrive.py "X:/local/电锯人闪卡素材合集.zip"
```

第 16–36 拍依次给帕瓦、早川秋、天使恶魔、玛奇玛和波奇塔各留四拍。此后卡列穿场，接回蕾塞和电次的正反翻面。第 71 拍附近抽掉鼓和延迟尾音。第 72、104 拍分别打碎火花与紫色肖像，碎片根据源图坐标取色、旋转并显露背面的油墨。两次低频重音与画面共用 `overdrive_audio.py` 的节拍时钟。第 120 拍回到紫花尾声。

完整解码应为 2648 帧，1920×1080，60 fps，约 44.13 秒，48 kHz 双声道。检查 5.5–12.4 秒群像姓名和人物、24.8 秒停拍后的第一次重击、35.9 秒双人画面，以及片尾回翻。可用 `--width 960 --still 147 215 280 604 868 974` 按每秒 24 个设计帧抽查。

### 《FLIP SIDE · TYPHOON》

使用同一闪卡包和牛尾宪辅《eye of the typhoon》的 62.67 秒录音。构建入口为 `scene/raster_relay/cards/build_typhoon.py`。在前述环境安装 OpenCV，并确保系统有 Comic Sans MS Bold 字体。传入 NCM 时还需要同一环境的 `ncmdump` 命令在 PATH 中。也可直接传入同一录音的 MP3、WAV 或 FLAC。

```powershell
python -m pip install opencv-python-headless ncmdump==0.1.1
python scene/raster_relay/cards/build_typhoon.py "X:/local/电锯人闪卡素材合集.zip" "X:/local/kensuke ushio - eye of the typhoon.ncm"
```

输出为 `output/raster_relay/flip-side/typhoon/Flip Side - Typhoon.mp4`。原画来自本机压缩包。OpenCV 根据九张海报的轮廓提取人物，Pillow 绘制旧手机和拉环，GLSL 负责光盘反射、贴纸景深、带背面油墨的卷页和碎片。参考片只供人工分析。中间音轨位于本次渲染的临时目录，随构建结束清理。音乐、素材、预览及成片仅存本机。

时间表以 0.197 秒为首拍，拍长 0.375 秒。人物和转场按拍排布，局部震动取自录音的频谱变化。抽查 4.8 秒手机、6.9 秒光盘、9.2–16.7 秒群像、29–35.8 秒画面收紧及眼神特写、35.8 秒电锯人破页、53.4 秒双人撕页和 61.5 秒曲名。构图预检使用 24 fps 设计帧，成片以 60 fps 封装。

```powershell
python scene/raster_relay/cards/build_typhoon.py "X:/local/电锯人闪卡素材合集.zip" "X:/local/eye of the typhoon.mp3" --width 960 --still 116 166 244 723 824 872 1292 1477
$movie = "output/raster_relay/flip-side/typhoon/Flip Side - Typhoon.mp4"
ffmpeg -v error -xerror -i $movie -map 0:v:0 -map 0:a:0 -f null NUL
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration,sample_rate,channels -of json $movie
```

预期 H.264、1920×1080、3760 个交付帧、约 62.67 秒，以及 AAC、48 kHz 双声道。复核配乐时可将成片音轨与相同录音解码为相同采样率，分段互相关核对片头、中段和片尾的同步。

#### 32.67 秒短剪和动作音效

使用同一素材包、原曲和依赖。以下命令在 `output/raster_relay/flip-side/typhoon/short/` 输出 `Flip Side - Typhoon Short.mp4` 和 `Flip Side - Typhoon Short - Music Only.mp4`。纯配乐对照直接复用同一个 H.264 视频流。两版均为 1960 帧、1080p60、48 kHz 双声道。

```powershell
python scene/raster_relay/cards/build_typhoon_short.py "X:/local/电锯人闪卡素材合集.zip" "X:/local/kensuke ushio - eye of the typhoon.ncm"
```

`build_typhoon_short.py` 编排 26 个镜头，6.2–9.9 秒的五张群像卡各停两拍。`typhoon_short_audio.py` 在短版第 16、32、60 拍接入原曲第 48、80、140 拍，接点前各交叉淡化 24 毫秒。原速播放并保留录音尾音。动作声均为程序合成。对照时使用相同的播放音量，检查 14.45 秒拉环脱手的金属声、17.82 秒电次破页的马达声和 23.45 秒第二次破页后向两侧散开的碎片声。可用 FFmpeg 的 `ebur128=peak=true` 复核响度和真峰值。本机 AAC 成片实测有音效版 −13.5 LUFS、−1.5 dBTP，纯配乐版 −13.4 LUFS、−1.6 dBTP。

#### EYELINE 修订版

```powershell
python scene/raster_relay/cards/build_typhoon_eyeline.py "X:/local/电锯人闪卡素材合集.zip" "X:/local/kensuke ushio - eye of the typhoon.ncm"
```

同一首歌、时长和导出规格。两种混音分别写入 `output/raster_relay/flip-side/typhoon/eyeline/Flip Side - Eyeline.mp4` 和同目录的 `Flip Side - Eyeline - Music Only.mp4`。

- 检查约 1.4 秒的盘孔和最后一秒的金属环。两处以画面宽度 61%、高度 45% 为圆心，均能透见蕾塞的绿眼睛。
- 6.2 秒起，帕瓦从左、秋从右入画。秋的卡角压在帕瓦上面，翻面经过天使与玛奇玛，波奇塔从镜头前掠过，露出底下的电次。
- 17.82 秒保留马达与迎面飞出的碎纸。23.45 秒紫色肖像沿眼睛横向开裂，半拍后两片纸分别向左右飞走。混音在裂口前 165 毫秒开始压低音乐，最大衰减 6.5 dB。14.45 秒仍是拉环脱手的金属声。

#### EYELINE 原片头版

先按上文生成 32.67 秒短剪和 EYELINE 的两种混音。用 PyAV 从两份本地母版复制压缩数据，前 373 帧取自短剪，第 374 帧（6.217 秒）起取自 EYELINE。手机扣响与翻页声来自短剪，AAC 音轨在两份录音内容一致的编码窗口后切换。

```powershell
python -m pip install av
python scene/raster_relay/cards/restore_typhoon_opening.py
```

两份成片位于 `output/raster_relay/flip-side/typhoon/original-opening/`。验收时比较两个输入和成片的 FFmpeg `framemd5`，按 373 帧片头和 1587 帧正片分别核对。时长均为 32.67 秒。

#### 咖啡馆片尾

在同一 Python 环境中使用上述渲染依赖和 PyAV。先生成原片头版的两份母版，再执行：

```powershell
python scene/raster_relay/cards/build_typhoon_cafe.py "X:/local/电锯人闪卡素材合集.zip" "X:/local/kensuke ushio - eye of the typhoon.ncm"
```

成片在 `output/raster_relay/flip-side/typhoon/cafe/`。每个版本复制对应母版的完整 AAC 音轨和前 1723 个视频帧，最后 237 帧单独渲染。最后一次双人对视后，约 30.97 秒切到素材包中的咖啡馆插画，约 31.6 秒蕾塞眨眼。眼睑变形取自原画，曲名及作者放在底边。完整解码应为 1960 帧、1080p60、32.67 秒，音频为 48 kHz 双声道。
