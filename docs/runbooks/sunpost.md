# 折光邮路

阿提是一只替河岸邮局递送星信的兔人。关卡先用两个断口教跳跃，第一座日镜教玩家观察出射光的落点。光线对准接收器，前方的桥才升起来。第二座日镜把同一个动作与移动渡台联系起来。抵达对岸，在挂旗的邮筒前投递即通关。

## 试玩

直接用浏览器打开 `output/sunpost/sunpost.html`。键盘用 A、D 或左右方向键横移，空格跳跃，E 调镜或投递，R 重走，M 切换声音。触屏使用底角的方向、上箭头和菱形按钮。第一次按键或触屏启动音乐。落水后回到最近校准的日镜，已完成的机关继续工作。

## 角色与场景

- `build.cjs` 用 Ink Studio 将手绘轮廓膨胀成 17 个局部体积，采样表面位置与法线，写入自包含 HTML。沿用《越过青丘》的分件建模思路。此作采用固定侧视，浏览器启动时把表面预绘成分层图像。
- `actor.js` 以髋、膝、跗、踝和肩肘为转轴。着地和回收阶段分别计算足的位置，用两段逆运动学求膝盖位置。前后耳有不同角度和纹样，跑动、跳跃、呼吸和待机抖耳分别影响姿态。
- `vista.js` 用 Canvas 2D 分层画天空、赤色台地、铜绿圆顶、拱券和前景植物。水面反射建筑和角色，远近图层用不同速度移动。两段参考视频分别用于研究光路机关与线描配色。
- `game.js` 以固定 60 Hz 处理移动、跳跃缓冲、桥面碰撞、渡台搭乘、日镜、落水与终点。`sound.js` 以 Web Audio 合成原创配乐、轻脚步和机关提示音。离线导出使用同一套乐句与实际游玩事件。

## 重建与录制

在项目根目录使用 Node 24。首次构建需要 Ink Studio 指定版本，可复用《越过青丘》的同版本检出。录制另需 Python、Playwright、桌面 Edge 和支持 H.264/AAC 的 FFmpeg。构建与录制会更新本地同名产物。

```powershell
git clone https://github.com/siliconjungle/shapeshift-labs-ink-studio.git .local/ink-sunpost
git -C .local/ink-sunpost checkout --detach 8e4b878322fce7d377a208d7ca31574eac72cea9
$inkPath = (Resolve-Path .local/ink-sunpost).Path
$outPath = (New-Item -ItemType Directory -Force output/sunpost).FullName
node --permission "--allow-fs-read=$inkPath" "--allow-fs-read=$PWD/scene/sunpost" "--allow-fs-write=$outPath" scene/sunpost/build.cjs "$inkPath"
python scene/sunpost/capture.py --check
python scene/sunpost/capture.py
ffmpeg -v error -xerror -i output/sunpost/sunpost.mp4 -f null -
```

`--check` 验证断网启动、键盘操作、重开、初始和日镜存档点的落水恢复，以及窄屏模拟器中的屏幕按钮。完整通关检查覆盖三次跳跃、日镜错误朝向、桥面支撑、渡台载人和投递。录制脚本读取角色位置以决定何时按键，使用试玩本身的物理步进。成片为 1280×720、30 fps，时长 32 秒。HTML、MP4、配乐输出及预览仅在本机保存。
