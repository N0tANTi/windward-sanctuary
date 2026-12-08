# 巡日桥 · Sunspan

一名橙衣巡桥员要穿过盐峡，点亮对岸日塔。第一段本地参考片约 8–14 秒能看到手轮、半圆闸和桥面联动，约 28–33 秒出现光束与镜环。首版取这两个可读的侧视构图，另编一条可以实际走通的路线。蓝紫天空、珊瑚岩层、象牙白拱廊、紫色灌木与石面细线来自对第二段沙漠旅行画面的观察。

## 试玩

双击 `output/sunspan/sunspan.html`。A、D 或左右方向键移动，Space、W 或上方向键跳跃，E 操作，R 从头开始。桌面左下角的猫爪键盘会显示实际操作，S 只显示按键。右上角可开启声音或观看自动演示。触屏布局在底角提供方向、跳跃和操作按钮。

1. 走到第一只手轮旁按 E。日扇上升，同时桥面从左岸伸出。桥的碰撞面随实际伸展长度变化。
2. 过桥后在第二只手轮旁按 E 转镜。观察出射光，再按一次，让光落到对岸圆盘上。三级石台随后升起。
3. 向右跑，在两处断口起跳，穿过拱门，抵达信标。升闸后存档点在闸轮，两次调镜对齐后移到镜轮。落水后回到当前存档点，机关保留进度。

## 实现

- [关卡模拟](../../scene/sunspan/level.js)以固定 60 Hz 更新加速、重力、落脚、机关与存档点。自动回放向同一模拟发送移动、跳跃与操作输入。
- JavaScript 与 Canvas 2D 绘制侧视场景。天空、远景、谷底、石构与近景分别画到离屏画布，镜头按各层距离平移。日扇、镜环、桥面、人物关节、布旗和飞行物实时绘制。关卡画面由几何路径与种子纹理生成。
- [角色动作](../../scene/sunspan/motion.js)按实际位移推进步态，支撑脚保持世界坐标，摆动脚沿曲线回收、送膝、落下。腾空姿势取决于上升速度和到下一台阶的距离，触地后髋部下沉再回弹。肩、肘、手和轮柄使用同一转角，围巾和行囊有各自的滞后。
- [盐湾](../../scene/sunspan/estuary.js)在绘制人物和机关后截取当前画面，翻转、压缩并分段扰动倒影。两层云以不同速度漂移，移动云影受石构轮廓遮挡。植被与旗布响应同一阵风。水鸟在机关启动后错时离岸，涟漪跟随升闸、升阶、踩台与坠水时刻。裤腿、袖口及外套下摆用贴合关节的色面塑形。试验重点是固定侧视中的剪影和动作反馈。
- [天光](../../scene/sunspan/daylight.js)随镜头从起点的蓝紫、桥心的晴蓝过渡到塔前的杏金。云带横过左侧日盘时，光晕、扇闸、岩壁和水面碎光随遮挡程度变弱。背景行星保留在右侧。[巡桥员](../../scene/sunspan/courier.js)站定时抬高髋部，握轮时再屈膝。披肩在领口固定，后摆随跑速和下落速度翻起，腰包绕背带摆动。脚边的投影随姿势和太阳高度变化，每一级踏面分别裁切。
- 盐湾版以 1080p 关卡片的 4.15–36.15 秒制作 32 秒循环底乐，成片使用其中的 4.15–29.15 秒。原片为成品混音，先衰减突出的瞬态，再按本关的脚步、落地和机关事件触发从该片截取的十个短声样。音乐循环在末秒与开头交叉淡化。上一动作版的底乐来自 1440p 沙漠片。

## 本机重建和验收

在项目根目录执行。首次制作本机参考音轨需要 NumPy 和 FFmpeg（含 libopus）。录制和测试另需桌面 Edge、Python Playwright，以及带 libx264、AAC 和同目录 ffprobe 的 FFmpeg。

```powershell
python scene/sunspan/build.py --reference 'D:/download/XDown.app_wKxbcDKqZW2lziXj_1080p.mp4'
python scene/sunspan/verify.py
python scene/sunspan/film.py
python scene/sunspan/film.py --showcase
```

`build.py` 后续默认复用 `.local/sunspan-audio/reference.json`，把声音嵌入 HTML。在全新检出中不传参考片时，标准库打包器使用首版的程序合成配乐和音效。两种模式均可离线试玩。

`verify.py` 在断网 Edge 中用真实键盘事件走完整关，覆盖坠落复位、连续跃阶、到站、重置、声音和演示切换。它还检查支撑脚的世界位移、持轮时手与摇柄的距离、空中收放腿幅度及乱序重画。`film.py` 按游戏的 60 Hz 步进逐帧导出，完成解码验收后更新同名成片与预览。正式输出为本机 `output/sunspan/sunspan.html`、`sunspan.mp4` 和 `preview.jpg`。短片为 25 秒、1920×1080、60 fps、48 kHz 立体声 AAC。

## 操作演示与猫爪键盘

`--showcase` 输出独立的 37 秒 `sunspan-showcase.mp4`、`showcase-preview.jpg` 和四秒键盘近景 `keyboard-preview.gif`。开场两跳分别按 Space 和 W 起跳，在空中反向。对齐镜环后，巡桥员在台阶之间松开方向键，落水、回到镜轮，再连续跃阶通关。成片给开场折返和入水分别用三分之二速和半速，按键、猫爪、游戏事件、动作音效共用剪辑时间，背景音乐正常播放。试玩里的「看演示」按原速走同一条路线。

黑白键盘取自 ayangweb/BongoCat 的 standard 模型。离线 HTML 内嵌原版 `resources/cover.png` 及 `resources/left-keys/` 下的六个对应按键姿势。Canvas 保留封面的猫、鼠标和桌面，从原键帽取字，仅排出 W、A、S、D、Space、E 六键，字面朝向猫；击键时按下的键变为浅青色，原模型的对应猫爪伸向键位。播放器中已附上游许可及改编说明。见[固定版本的标准模型](https://github.com/ayangweb/BongoCat/tree/47a73ed1765b13fdd674ec356d51b5b16a6b5a5b/resources/models/standard/resources)与[随附许可](../../scene/sunspan/vendor/bongocat/LICENSE)。

## 场景对照

本机 `scene-comparison.mp4` 依次展示升闸、过桥与调镜。左栏为关卡参考，中栏为提交 `3107d84` 对应的动作版，右栏为盐湾版，声音来自右栏。对照长 9 秒，1920×404，60 fps。重建需要 Pillow、Windows 微软雅黑字体，以及参考片、动作版和盐湾版三份本地视频。

```powershell
python scene/sunspan/compare_scene.py 'D:/download/XDown.app_wKxbcDKqZW2lziXj_1080p.mp4' '.local/sunspan-tide/previous-sunspan.mp4' --current '.local/sunspan-light/saltbay-sunspan.mp4'
```

本机 `light-comparison.mp4` 并排显示盐湾版和天光版的同帧回放，含起点、转轮近景、桥面、跃阶近景和塔前。两栏的机位、裁切和速度一致。重建时传入保存的盐湾版，右栏默认使用当前成片。

```powershell
python scene/sunspan/compare_scene.py --light '.local/sunspan-light/saltbay-sunspan.mp4'
```
