# 越过青丘

[制作思路与源码导读](../tutorials/ink-walks.md) · [雾谷渡口的构建方法](fogford.md)

本地离线 WebGL 2 场景。源码位于 `scene/greenway/`，输出到 `output/greenway/`。只同步源码和说明，参考视频、截帧、生成的 HTML 和 MP4 留在本机。

## 复现

在项目根目录执行。需要 Node 24 和 Git。仅录制或测试时需要 Python、Playwright、Edge、支持 libx264 的 FFmpeg。已有手改产物时先复制到其他位置，构建会重写同名文件。首次使用在空目录检出依赖。

```powershell
git clone https://github.com/siliconjungle/shapeshift-labs-ink-studio.git .local/ink-greenway
git -C .local/ink-greenway checkout --detach 8e4b878322fce7d377a208d7ca31574eac72cea9
$ink = (Resolve-Path .local/ink-greenway).Path
New-Item -ItemType Directory -Force output/greenway | Out-Null
node --permission "--allow-fs-read=$ink" "--allow-fs-read=$PWD/scene/greenway" "--allow-fs-write=$PWD/output/greenway" scene/greenway/build.cjs "$ink"
python scene/greenway/capture.py --movie --fps 60
ffmpeg -v error -xerror -i output/greenway/greenway.mp4 -f null -
```

Ink Studio 用来烘焙旅人的分段几何与颜色。`land.js` 定义丘陵高度、田块边界、树篱和路线，`player.js` 绘制地表笔触和树冠，计算步态、围巾和相机。地形和动画均为重新编写，不读取参考影像。试玩无需服务器和外部资源。

## 验收

用桌面浏览器打开 `greenway.html`。相机从背后绕到侧后方，末段拉近。WASD 或方向键可接管行走，拖动环视，滚轮缩放，R 恢复自动跟拍。自由行走限于中央区域，没有树木碰撞。影子是简化投影。

不加 `--movie` 只重采六张静帧并测试操作。检查开头、中段及末尾的构图与脚步。成片应为无音轨 H.264，1920×1080，60 fps，共 1548 帧。还原时可用保存的上一版离线 HTML，或从对应 Git 提交重新构建。
