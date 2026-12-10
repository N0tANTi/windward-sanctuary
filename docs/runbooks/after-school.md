# 放学以后

固定机位的客厅动画，2560×1440、30 fps、401 帧。工程使用用户提供的原片像素与声音。在本机 `output/after_school/` 内保留整套素材，Blender 工程以相对路径引用同目录文件。将工程移到别处时复制整个目录。

## 换人物

打开 `after-school.blend`，第 4 轨「人物 · 替换此轨」包含手柄、贴地投影和原人物动作。静音这条轨道后，把带透明度的新人物放在电视轨上方、前景猫遮挡轨下方。原人物素材是逐帧抠出的二维表演，手绘新角色时可将它用作姿势底稿。

全画幅新素材用 2560×1440。若沿用局部人物画布，尺寸为 1464×860，左上角对应全片的 (880, 432)。`pose-000.png` 和 `pose-117.png` 是这个画布中的两张透明姿势。分层坐标和文件名在 `layers.json`。

也可在其他剪辑软件里将新角色叠加在 `room-only.mp4` 上，再在最上方放置 `foreground-cat.png`。底片已经包含猫，最上层遮罩用于挡住经过猫身的新角色。电视与原声在底片中照常播放。

## 重建

需要 Python、NumPy、OpenCV、Pillow、FFmpeg 和与其同目录的 FFprobe。生成时间线使用 Blender 5.2。本机实测的源视频文件名是 `XDown.app_bEnwNJyluXTnhE-U_1440p.mp4`。参考片及其衍生素材只存本机。重新构建会更新同名媒体，生成时间线会重建同名工程，手工修改过的工程请先另存。

```powershell
$sourceFilm = 'D:/download/XDown.app_bEnwNJyluXTnhE-U_1440p.mp4'
$blenderExe = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
python -m pip install numpy opencv-python-headless pillow
python scene/after_school/build.py $sourceFilm
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- output/after_school
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- output/after_school --check
python scene/after_school/verify.py $sourceFilm output/after_school
python scene/after_school/compose.py output/after_school output/after_school/room-only.mp4 --hide-actor
```

命令行也支持换角。下例接收全画幅的透明 MOV。使用两张姿势图尺寸的素材时，省略 `--full-canvas`。每次导出指定一个新文件名。

```powershell
python scene/after_school/compose.py output/after_school output/after_school/new-cast.mp4 --actor D:/art/new-character.mov --full-canvas
```

## 画面与验收

`layers.py` 从不同帧回收脚后方的原画，跟踪头部轮廓，补齐一直被人物挡住的地毯、沙发下沿、桌脚和游戏盒。人物的透明边缘来自色块、原画差异和连通轮廓。抽查细发、手柄线、合并的投影及前景猫耳。若新角色轮廓差异很大，可在 `empty-room.png` 继续修整露出的补绘区域。

`verify.py` 解码全部帧、比较原片 AAC 压缩包、逐帧测量 SSIM，并输出同帧左右对照。`timeline.py --check` 重新打开已保存的工程，渲染第 118 帧、隐藏人物的同帧及换入首帧姿势的同帧。验证脚本比较三者的电视和前景区域。整段平均 SSIM 为 0.989682，最低单帧为 0.980082。
