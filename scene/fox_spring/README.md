# 狐与灵泉

独立的 WebGL 2 三维画风试作。几何、颜色、光斑、笔触和动作全部由代码生成。参考视频只用于观察和本地对照，制作和试玩均不依赖原始素材或图像生成服务。

## 构建与验收

项目根目录下运行以下命令。构建仅需 Python 3，检查需要 Python Playwright 和桌面 Edge。加上 `--movie` 还需要带 libx264 的 FFmpeg。重跑会覆盖同名产物。

```powershell
python scene/fox_spring/build.py
python scene/fox_spring/check.py --movie
ffmpeg -v error -xerror -i output/fox_spring/spring.mp4 -f null -
```

用开启硬件加速的浏览器打开 `output/fox_spring/spring.html`。自动演示中，白狐登阶，镜头后撤，林间转暗，泉灵浮起，莲花开放，显示中文对白。无声录像为 1280×720，30 fps，共 372 帧。检查脚掌与石阶、池面遮挡、泉灵出场和侧视轮廓。

WASD 或方向键接管白狐，拖动环视，滚轮缩放，空格暂停，R 重播。自动唤醒前接管时，需要走近水边按 E。出场后 E 可收起或重读对白。活动范围限于入口和石环。没有后续剧情。

## 场景结构

- `grove.js` 和 `mesh.js` 构建石阶、遗迹、树木及草叶。
- `actors.js` 用行进距离计算白狐的四足步态，根据地面高度估算关节位置。泉灵、莲花和火焰单独建模。
- `paint.js` 和 `render.js` 绘制正交视图、分层阴影、沿石面分布的笔触、旋涡和深度描边。
- `play.js` 编排自动镜头、交互和对白。

外围高物体在靠近镜头的一侧下移让出视线，静态阴影保持原位。脚掌和身体碰撞是近似计算，侧走或急转可能穿过石边。美术和镜头均为近似重建。生成物与对比视频只保存在本机。
