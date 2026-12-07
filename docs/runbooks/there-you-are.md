# 《原来你在这儿》

一封在旧计算机上越打越急的信。中文独白沿用参考片的叙事次序，画面和立体声配乐从代码生成。完整画幅为 1440×1080，24 fps，共 1329 帧。

## 本地重建

需要支持 OpenGL 3.3 的显卡、Python、包含 libx264 和 AAC 编码器的 FFmpeg，以及 Windows 的宋体、黑体和等线 Light。输入是本目录对应的[场景源码](../../scene/there_you_are/)。构建独立创建 OpenGL 上下文，在内存生成图像。安装 Python 依赖后可离线运行。

```powershell
python -m pip install moderngl numpy scipy pillow
python scene/there_you_are/build.py
```

成片写入 `output/there_you_are/原来你在这儿.mp4`，编码成功后替换同名文件。临时空间须能容纳一次新编码和约 11 MB 的 PCM 配乐。改画面时可用下面的命令导出指定帧，从 0 开始计数。

```powershell
python scene/there_you_are/build.py --width 960 --stills 107 287 389 412 637 896 1166 1282
```

## 镜头与声音

| 帧 | 画面 | 实现 |
| --- | --- | --- |
| 0–235 | 指示灯、字词闪现，落入黑场独白 | `edit.py` 安排切点和中文排字，Pillow 绘出字形，GLSL 合成暖色晕光 |
| 236–422 | 侧视星系、空椅与带盘、蓝色吸积盘 | `sky.py` 投影星点、旋臂与尘带，`archive.py` 和 `geometry.py` 直接绘制设备，`film.frag` 计算光环 |
| 423–858 | “我得告诉你”逐行加密，机器影像打断独白 | 行数与换字共用帧时钟，`score.py` 将触点声落在文字变化处 |
| 859–1139 | “要有光”，接机房、计数器、示波图与天体快切 | `scopes.py` 投影运动曲线，立体声琶音与剪辑同时进入高潮 |
| 1140–1328 | 地平线日出，回到黑场的最后一句 | 同帧收起节拍，保留尾音与文字淡出 |

## 验收

对 MP4 做完整解码，再用 ffprobe 检查 H.264 画面与 48 kHz 双声道 AAC 均为 55.375 秒。在成片查看 11–12 秒的中文、15–17 秒的机房和吸积盘、35.79 秒的起光、47.5 秒的日出和约 53 秒的结句。

```powershell
$film = 'output/there_you_are/原来你在这儿.mp4'
ffmpeg -v error -xerror -i $film -f null NUL
$probe = Join-Path (Split-Path (Get-Command ffmpeg).Source) 'ffprobe.exe'
& $probe -v error -count_frames -show_entries 'stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration,channels,sample_rate' -of json $film
```
