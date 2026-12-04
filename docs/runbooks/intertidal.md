# 岩岸潮池 · INTERTIDAL

[给另一个 agent 的提示词](../../scene/intertidal/prompt.txt) · [场景源码](../../scene/intertidal/) · [项目状态](../../CURRENT_STATE.md)

单文件试玩和 21 秒视频共用同一个三维场景。播放无需联网。参考画面只用于人工标定和本地对照，运行时不读取原片或抽帧。可选的参考音轨仅供本地使用。本场景不依赖 Blender。

## 重建

在仓库根目录运行。需要 Node 24、桌面 Edge、Python 3、Playwright、Pillow 和支持 libx264 的 FFmpeg。依赖复用本仓库月沼白堡锁文件中的 Three.js 0.187.0 和 esbuild 0.28.2。若尚未安装，先运行 `npm ci --prefix scene/moonmere_three` 和 `python -m pip install playwright Pillow`。无需另下 Chromium。浏览器需要 WebGL 2、浮点渲染与浮点纹理线性过滤。

原版产物位于 `output/intertidal/`。运行前备份手改过的同名文件，预留约 1 GB 本机空间。无音轨版可独立重建。

```powershell
node scene/intertidal/build.mjs
python scene/intertidal/verify.py --bench
python scene/intertidal/capture.py --film
```

### 使用本地参考片

在 PowerShell 提供自己的参考文件路径。对照脚本要求 1440×900、30 fps、630 帧，配音步骤要求原音轨为 AAC。片头到片尾对齐帧号 0 至 629。音轨按 AAC 包边界截取，尾部可能与视频差一小部分音频帧。

```powershell
$ref = (Resolve-Path (Read-Host "本地参考片路径")).Path
New-Item -Type Directory -Force output/intertidal | Out-Null
ffmpeg -i "$ref" -vn -c:a copy output/intertidal/reference.m4a
node scene/intertidal/build.mjs output/intertidal/reference.m4a
python scene/intertidal/verify.py --bench
python scene/intertidal/capture.py --film --audio output/intertidal/reference.m4a
python scene/intertidal/compare.py "$ref"
```

成片与并排对照分别通过完整解码后替换原 MP4。失败时可从之前保留的同名成片恢复，或使用已同步的源码重新构建。不要提交或公开参考片、截图、音源、内嵌音轨的 HTML 或视频。

## 潮生 · 寄居蟹

以 `--hermit` 选择中文场景，产物独立写入 `output/chaosheng/`。与原版共用相机轨迹、光照时间轴、焦散和水面渲染。低机位焦点稍微靠前，斜向沙沟的高度固定，便于步足和海星贴地。第 12.8 至 15.3 秒可看到寄居蟹从壳口探出、抬螯、迈步。在蟹附近点击水面可让它短暂回缩。自由观察模式下的鱼群避障和动物接触均为近似动画。

```powershell
node scene/intertidal/build.mjs --hermit output/intertidal/reference.m4a
python scene/intertidal/verify.py --hermit --bench
python scene/intertidal/capture.py --hermit --film --audio output/intertidal/reference.m4a 0 60 245 300 388 410 425 450 465 540 575 629
```

无声重建时去掉构建命令中的音频路径及录制命令的 `--audio` 和其路径。打开 `chaosheng.html` 或查看 `chaosheng.mp4`。检查左上角中文标题、鱼群穿过沙沟、壳口先遮住再露出眼柄，以及末段的冷暖光变化。验证脚本还会比较点击前后的蟹身可见区域，确认重置有效。

新布局、海星和扇贝见 `chaosheng.js`，螺壳、关节和动作见 `hermit.js`，表面材质见 `marine.js`。鱼群见 `silversides.js`，海藻和贻贝见 `wrack.js`。原版构建和对照命令无需修改。

## 操作与验收

- 双击 `intertidal.html`，移动鼠标显示时间条。空格暂停，左右方向键逐帧查看，R 重播，M 切换声音。默认静音。
- 拖动环视，右键或 Shift 拖动平移，滚轮缩放，Esc 返回自动镜头。点水面产生水花和涟漪，附近海葵会收拢。暂停时点水面会以当前视角恢复动画。
- `verify.py --bench` 检查离线控制与指定帧的重复性，并分别记录一个循环的浏览器回调间隔及 210 个采样帧的同步 GPU 读回耗时。后者不包含视频编码或屏幕显示时间。
- `capture.py` 不带 `--film` 时只输出静帧。使用 `python scene/intertidal/capture.py 195 220 245` 检查三次水花。
- 查看 `comparison.mp4` 和 `comparison.jpg`，左侧原片，右侧复刻。对照图另存为 `pair-帧号.jpg`。重点检查第 0、60、300、450、540、575 帧及 480 至 510 帧的快速绕拍。

## 调整画面

- `staging.js` 定义 23 个标志物、焦距和相机关键帧。按参考画面手工标注后联合拟合。每行依次为帧号、水平焦点 X 和 Z、距离、方位角、仰角。角度单位为弧度。插值、光照时间轴和渲染顺序见 `scene.js`。
- `land.js` 控制岸线、地形、物体布局和收拢时间，`life.js` 生成触手、海胆和贝壳，`shoal.js` 生成鱼群、藤壶和海藻，`impact.js` 负责落石与水花。
- `light.js` 用同一组波纹投射水底焦散，生成岩石与沙面。另有针对特写和沙坑的局部补光。阴影贴图跟随模型动画。水面折射、近似倒影、景深和字幕见 `lens.js`。
- 水面、鱼游、沙脊和光纹为程序化近似。相机标定只约束物体投影中心。任意角度下可能看到穿插或岸边遮挡，自由视角的效果需另行检查。
