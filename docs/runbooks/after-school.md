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

## 暮色换角版

使用用户给的 1000×663 角色设定图。左向侧脸、低发髻、颈圈、无袖衬衫和黑短裤重新画成矢量，按俯卧姿势绘制手臂、长袜和乐福鞋。源图只在本机取色。手柄位置和两条小腿的摆动来自原人物轨，眨眼与呼吸在新角色上绘制。客厅降低了红色饱和度，阴影偏灰蓝，右侧留暖。电视边框、底板和前景猫按各自在全片中的位置调色。

成片是 `output/after_school/dusk/dusk.mp4`，可编辑工程是同目录的 `after-school.blend`。移动工程时带上同目录素材。调整动作和鞋型用 `dusk/drawing.py`，侧脸和服装在 `dusk/head.svg` 与 `dusk/costume.svg`，房间色调在 `dusk/light.py`。

```powershell
python -m pip install resvg-py numpy opencv-python-headless pillow
$dusk = 'output/after_school/dusk'
$sheet = '.local/after-school-dusk-reference/turnaround.png'
$blenderExe = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
python scene/after_school/dusk/build.py $sheet
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- $dusk
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- $dusk --check
python scene/after_school/dusk/check.py $dusk
```

先建好上一节的原版分层素材。只看新造型可以给换角构建命令传入 `--still` 和单独的 `--out` 目录。检查脚本从编码成片中取出 `preview.jpg`，核对 401 帧的显示时刻、原声、发色、服装、地毯色调和工程中的角色替换。

## 高清人像版

本机 `output/after_school/portrait/portrait.mp4` 沿用暮色客厅。人物的五官和斜刘海取自 3840×1600 的雨伞图，直接保留两眼、鼻尖与笑线的相对位置。发顶按轮廓补齐，用 600×375 暖光图调反光。下颌被花遮住的部分单独绘制。244×408 的透明全身图提供上臂与地毯上的鞋。手柄和手指逐帧取自原人物轨，长袜沿实际腿脚轮廓生成。三张用户原图与所有合成媒体留在本机。

先生成原版和暮色版的分层素材，然后运行以下命令。要预览三个姿势，在人物生成命令末尾加 `--still --out .local/after-school-portrait-check`。

```powershell
$art = '.local/after-school-dusk-reference'
$cut = 'output/after_school/portrait'
$blenderExe = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
$sourceFilm = 'D:/download/XDown.app_bEnwNJyluXTnhE-U_1440p.mp4'
python scene/after_school/portrait/render.py "$art/portrait.png" "$art/warm.png" "$art/rain.png"
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- $cut
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- $cut --check
python scene/after_school/portrait/review.py $cut $sourceFilm
```

检查脚本从编码成片的第 118 帧导出 `closeup.jpg`，并与上一版的同一帧拼成 `comparison.jpg`。它检查眨眼前后可见的虹膜，比较游戏画面闪光时两只手腕接缝两侧的颜色，还核对全部显示时刻、原声和工程人物轨的替换效果。

## 侧身看电视版

本机 `output/after_school/watching/watching.mp4` 使用 2720×1530 三视图中间的左侧脸。按行采样纸色，保留眼形、头发边缘与颈圈。人物按原片的握柄位移依次带动肩、头与发梢，衣领和上臂共用肩部形变，腰和肘逐渐固定。蓝色游戏盒移到地毯前方，使鼻尖与盒沿之间留出空隙。侧视图的本机副本为 `.local/after-school-dusk-reference/side-sheet.png`。

```powershell
$art = '.local/after-school-dusk-reference'
$cut = 'output/after_school/watching'
$blenderExe = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
$sourceFilm = 'D:/download/XDown.app_bEnwNJyluXTnhE-U_1440p.mp4'
python scene/after_school/portrait/render.py "$art/portrait.png" "$art/warm.png" "$art/rain.png" --side-sheet "$art/side-sheet.png"
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- $cut
& $blenderExe -b --factory-startup --python-exit-code 1 --python scene/after_school/timeline.py -- $cut --check
python scene/after_school/portrait/watch_review.py $cut $sourceFilm
```

检查脚本跟踪成片中的手柄、肩线、耳朵和后颈发梢，并验证眨眼、时间戳、原声与换角。输出的 `motion.mp4` 是末段五秒的原速近景，`closeup.jpg` 为同一版成片的第 118 帧。
