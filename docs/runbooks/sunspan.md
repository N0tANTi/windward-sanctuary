# 巡日桥 · Sunspan

一名橙衣巡桥员要穿过盐峡，点亮对岸日塔。第一段本地参考片约 8–14 秒能看到手轮、半圆闸和桥面联动，约 28–33 秒出现光束与镜环。首版取这两个可读的侧视构图，另编一条可以实际走通的路线。蓝紫天空、珊瑚岩层、象牙白拱廊、紫色灌木与石面细线来自对第二段沙漠旅行画面的观察。

## 试玩

双击 `output/sunspan/sunspan.html`。A、D 或左右方向键移动，Space、W 或上方向键跳跃，E 操作，R 从头开始。桌面左下角显示 W、A、S、D、Space、E 六个键帽，按住时亮起，松开即恢复。S 保留在 WASD 布局中，仅显示按压。右上角可开启声音或观看自动演示。触屏布局在底角提供方向、跳跃和操作按钮。

1. 走到第一只手轮旁按 E。日扇上升，同时桥面从左岸伸出。桥的碰撞面随实际伸展长度变化。
2. 过桥后在第二只手轮旁按 E 转镜。观察出射光，再按一次，让光落到对岸圆盘上。三级石台随后升起。
3. 向右跑，在两处断口起跳，穿过拱门，抵达信标。升闸后存档点在闸轮，两次调镜对齐后移到镜轮。落水后回到当前存档点，机关保留进度。

## 实现

- [关卡模拟](../../scene/sunspan/level.js)以固定 60 Hz 更新加速、重力、落脚、机关与存档点。自动回放向同一模拟发送移动、跳跃与操作输入。
- JavaScript 与 Canvas 2D 绘制侧视场景。天空、远景、谷底、石构与近景分别画到离屏画布，镜头按各层距离平移。日扇、镜环、桥面、人物关节、布旗和飞行物实时绘制。关卡画面由几何路径与种子纹理生成。
- [角色动作](../../scene/sunspan/motion.js)按实际位移推进步态，支撑脚保持世界坐标，摆动脚沿曲线回收、送膝、落下。腾空姿势取决于上升速度和到下一台阶的距离，触地后髋部下沉再回弹。肩、肘、手和轮柄使用同一转角，围巾和行囊有各自的滞后。
- [盐湾](../../scene/sunspan/estuary.js)在绘制人物和机关后截取当前画面，翻转、压缩并分段扰动倒影。两层云以不同速度漂移，移动云影受石构轮廓遮挡。植被与旗布响应同一阵风。水鸟在机关启动后错时离岸，涟漪跟随升闸、升阶、踩台与坠水时刻。裤腿、袖口及外套下摆用贴合关节的色面塑形。试验重点是固定侧视中的剪影和动作反馈。
- [天光](../../scene/sunspan/daylight.js)随镜头从起点的蓝紫、桥心的晴蓝过渡到塔前的杏金。云带横过左侧日盘时，光晕、扇闸、岩壁和水面碎光随遮挡程度变弱。背景行星保留在右侧。[巡桥员](../../scene/sunspan/courier.js)站定时抬高髋部，握轮时再屈膝。披肩在领口固定，后摆随跑速和下落速度翻起，腰包绕背带摆动。脚边的投影随姿势和太阳高度变化，每一级踏面分别裁切。
- [原创配乐](../../scene/sunspan/score.js)由拨弦、柔和的低音与木管音色组成。80 BPM 的八小节正好覆盖 24 秒游玩，试玩中循环播放。渲染乐句时先奏一小节，使上一轮的余响自然跨过循环点。
- [动作音效](../../scene/sunspan/sound.js)按脚掌触地、转轮、落锁、跃阶、落水和到站等游戏事件合成。脚步左右交替，落水包含入水低响、两侧水花与水滴。开闸、对光、落水和到站时短暂降低音乐，结束后恢复。试玩和导出共用同一个混音器。

## 本机重建和验收

在项目根目录执行。制作独立试玩只需 Python 标准库。录制和测试另需桌面 Edge、Python Playwright，以及带 libx264、AAC 和同目录 ffprobe 的 FFmpeg。

```powershell
python scene/sunspan/build.py
python scene/sunspan/verify.py
python scene/sunspan/film.py
python scene/sunspan/film.py --showcase
```

默认构建将乐谱与音效合成器嵌入 HTML，可以断网播放。重建旧盐湾混音时，给 `build.py` 或 `film.py` 加上 `--reference-audio`，使用本机缓存 `.local/sunspan-audio/reference.json`。如需重新生成缓存，运行 `python scene/sunspan/build.py --reference 'D:/download/XDown.app_wKxbcDKqZW2lziXj_1080p.mp4'`，需要 NumPy 和带 libopus 的 FFmpeg。旧版取该参考片的 4.15–36.15 秒作循环底乐，并截取十个声样。上一个 24 秒成片与试玩已保存在本机 `output/sunspan/archive/cad3018/`。

`verify.py` 在断网 Edge 中用真实键盘事件走完整关，覆盖坠落复位、连续跃阶、到站、重置、声音和演示切换。它还检查支撑脚的世界位移、持轮时手与摇柄的距离、空中收放腿幅度及乱序重画。`film.py` 按游戏的 60 Hz 步进逐帧导出，完成解码验收后更新同名成片与预览。正式输出为本机 `output/sunspan/sunspan.html`、`sunspan.mp4` 和 `preview.jpg`。短片为 25 秒、1920×1080、60 fps、48 kHz 立体声 AAC。

## 原速游玩与按键显示

`--showcase` 输出 24 秒的 `sunspan-showcase.mp4`、全景预览 `showcase-preview.jpg` 和供核对按键的四秒动图 `keyboard-preview.gif`。成片和试玩里的「看演示」使用同一组输入，在手动游玩的跟随镜头下全程原速播放。巡桥员开闸过桥，回一步站到镜轮边，分两次调镜。首次跃阶起跳过早，在 16.32 秒落水，16.67 秒回到镜轮。第二次助跑更靠近台阶边缘，连续两跳后在 22.07 秒抵达日塔。

左上角显示「阿提（ANTi）」署名，开场片名《巡日桥 / SUNSPAN》在第 2 至 2.8 秒淡出。左下角只绘制键帽和键名。键色直接读取当前模拟帧的输入，方向键与空格可同时亮起。按键回放和绘制在 [showcase.js](../../scene/sunspan/showcase.js)。`verify.py` 检查按键高亮、片名与水印、常规镜头、落水复位和通关，也单独检查配乐循环接点与动作间的音效静音。早期 37 秒猫爪版的源码与许可保存在提交 `fedc51c`。

## 场景对照

本机 `scene-comparison.mp4` 依次展示升闸、过桥与调镜。左栏为关卡参考，中栏为提交 `3107d84` 对应的动作版，右栏为盐湾版，声音来自右栏。对照长 9 秒，1920×404，60 fps。重建需要 Pillow、Windows 微软雅黑字体，以及参考片、动作版和盐湾版三份本地视频。

```powershell
python scene/sunspan/compare_scene.py 'D:/download/XDown.app_wKxbcDKqZW2lziXj_1080p.mp4' '.local/sunspan-tide/previous-sunspan.mp4' --current '.local/sunspan-light/saltbay-sunspan.mp4'
```

本机 `light-comparison.mp4` 并排显示盐湾版和天光版的同帧回放，含起点、转轮近景、桥面、跃阶近景和塔前。两栏的机位、裁切和速度一致。重建时传入保存的盐湾版，右栏默认使用当前成片。

```powershell
python scene/sunspan/compare_scene.py --light '.local/sunspan-light/saltbay-sunspan.mp4'
```
