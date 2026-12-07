# 狐与灵泉

独立的 WebGL 2 三维画风试作。几何、颜色、光斑、笔触和动作全部由代码生成。参考视频只用于观察和本地对照，制作和试玩均不依赖原始素材或图像生成服务。

## 快速试玩

Windows 下双击 `play.cmd`。本机副本附带离线 HTML，试玩无需安装依赖。只从 Git 克隆源码时，启动脚本会调用 Python 3 生成缺少的 HTML。修改源码后请手动重新构建。

此分支单独维护《狐与灵泉》，初始场景源码来自原项目的 `8d8c9f2`。如需在其他机器恢复源码，可执行以下命令。

```powershell
git clone --single-branch --branch codex/fox-spring-standalone https://github.com/N0tANTi/windward-sanctuary.git fox-spring
```

## 构建与验收

项目根目录下运行以下命令。构建仅需 Python 3，检查需要 Python Playwright 和桌面 Edge。加上 `--movie` 还需要带 libx264 的 FFmpeg。重跑会覆盖同名产物。

```powershell
python scene/fox_spring/build.py
python scene/fox_spring/check.py --movie
ffmpeg -v error -xerror -i output/fox_spring/spring.mp4 -f null -
```

用开启硬件加速的浏览器打开 `output/fox_spring/spring.html`。自动演示约 36 秒，只有三句台词：深秋的林间，白狐登阶，镜头后撤，林间转暗，泉灵升起，莲花开放并发问；镜头推近，白狐回头看自己的尾巴，尾尖燃起火苗，鞠躬把火苗献给莲花；莲花合拢，火苗压在花苞上；三道水环在石环上升起，白狐绕石环奔跑，一一跃过，每过一道，季节就从泉边向外转一段，秋天变成春天；莲花盛放，一瓣莲花落在尾尖化作泉火；泉灵化成光点消散，白狐助跑跃入泉水，水柱和水花散开，它的泉火留在水面上游动，片名浮现。无声录像为 1280×720，30 fps，共 1095 帧。检查脚掌与石阶、池面遮挡、泉灵出场和侧视轮廓。

WASD 或方向键接管白狐，拖动环视，滚轮缩放，空格暂停，R 重播。自动唤醒前接管时，需要走近水边按 E。剧情进行中接管时，镜头改为跟随，狐狸的表演在行走时让位。出场后 E 可收起或重读对白。活动范围限于入口和石环。剧情结束后没有后续。

`python scene/fox_spring/shot.py 0 13.5 29.5 --sheet` 可把任意时刻渲染成图片或拼图，用于核对画面，产物在 `output/fox_spring/shots`。

## 有声成片

运行 `python scene/fox_spring/film.py` 可从 WebGL 场景逐帧导出 39 秒的 1920×1080、60 fps 成片，含立体声配乐和音效。沿用上面的环境，另需 NumPy。新版输出为 `output/fox_spring/film_refined/fox-spring-m4.mp4`，上一版 30 fps 本机成片位于 `output/fox_spring/film/fox-spring-m4.mp4`。加 `--stills` 只渲染用于看构图和文字的静帧。游戏实录使用 `check.py --movie` 导出。

`gait.js` 根据路径上的行进距离计算各爪的落点、离地和承重。时间线可以直接跳转到任意帧。`film.js` 从同一套步态读取触地事件，再用成片机位投影声源位置。`film_sound.py` 据此合成石阶脚步、水环破裂、前爪触水与落水回声。可重点回看第 19～24 秒的三次跃环和第 32～33 秒的入水。`film.js` 同时控制机位、字幕和片尾署名。故事与动作由 MiniMax M4 在既有 WebGL 小样上迭代，本版在此基础上细化步态、材质和声音。

## 场景结构

- `grove.js` 和 `mesh.js` 构建石阶、遗迹、树木、草叶、落叶和花朵，配色是深秋；春天的花是单独建模的五瓣花，由着色器随季节波逐朵开放。
- `fox.js` 是白狐的参数化骨架：按行进距离计算四足步态和奔跑的袭步，按地面高度估算关节位置，回头、鞠躬、奔跑、腾空收腿、落地和尾尖火焰由剧情参数驱动。
- `actors.js` 建模泉灵、莲花、石灯火焰和萤火，`story.js` 负责献出的火苗、三道水环与迸溅、奔跑的火星、泉灵消散的光点、入水的水柱与水花、留在水面上的泉火、花瓣与石环花开。
- `paint.js` 和 `render.js` 绘制正交视图、分层阴影、沿石面分布的笔触、旋涡、锦鲤、符文、深度描边，以及由秋入春的颜色和光线变化、泉灵的溶解和入水的涟漪。
- `play.js` 编排自动镜头、交互、对白和片名。`window.FIX` 可在录制时固定机位。

外围高物体在靠近镜头的一侧下移让出视线，静态阴影保持原位。脚掌和身体碰撞是近似计算，侧走或急转可能穿过石边。美术和镜头均为近似重建。生成物与对比视频只保存在本机。
