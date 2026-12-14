# Windward Sanctuary · 创意编程与 3D 场景实验总库

这里是 **ANTi (N0tANTi)** 的 **Three.js / WebGL 2 / GLSL / Canvas 2D / Blender Python** 创意编程实验总仓。早期起步于 Blender MCP 场景《风之遗迹》，之后沉淀了 20+ 部交互场景、纯代码短片与动态图形实验。

- **在线展廊（本仓库留仓可玩场景）**：[https://n0tanti.github.io/windward-sanctuary/](https://n0tanti.github.io/windward-sanctuary/)
- **全部作品总档案馆**：[https://note.archein.site/](https://note.archein.site/)
- **各实验最新核验记录**：[CURRENT_STATE.md](CURRENT_STATE.md)

---

## 1. 已拆出独立公开仓库的代表作 · Featured Standalone Repos

最重磅的几部代表作均已拆分至独立 Public 仓库，配有完整 README、实机剧照与纯原创合成音效的 GitHub Pages 在线体验：

| 作品 | 简介与技术栈 | 独立仓库 | 在线试玩 / 观看 |
| :--- | :--- | :--- | :--- |
| **《贝光 · 珍珠湾》&《碧潭 · 溪石》&《潮生 · 寄居蟹》** | Three.js / WebGL 2 浅水生态三部曲 · 焦散折射、珠母虹彩与原创配乐 | [intertidal-waterscapes](https://github.com/N0tANTi/intertidal-waterscapes) | [在线体验 ↗](https://n0tanti.github.io/intertidal-waterscapes/) |
| **《巡日桥 · Sunspan》** | 盐峡沙漠天文台横向机关解谜游戏 · Canvas 2D + Web Audio 原创配乐 | [sunspan](https://github.com/N0tANTi/sunspan) | [在线试玩 ↗](https://n0tanti.github.io/sunspan/) |
| **《赤锈矿海 · 云隙》（风刻峡）** | 40s 漫画描边高速飞行短片 + 可接管驾驶/射击 · 远雷阵雨与云隙光 | [vane-pass](https://github.com/N0tANTi/vane-pass) | [在线试玩 ↗](https://n0tanti.github.io/vane-pass/) |
| **《负星海》肚皮大陆之旅** | 36s 1080p60 跨生态微缩大陆连续运镜 · Three.js / GLSL + 合成配乐 | [world-turtle](https://github.com/N0tANTi/world-turtle) | [在线观看 ↗](https://n0tanti.github.io/world-turtle/) |
| **《潮上来信 · 切浪》（Tideway）** | 15.25s 水城竖屏冲浪连续镜头 · 镜像水面与海豚同游 | [tideway](https://github.com/N0tANTi/tideway) | [在线观看 ↗](https://n0tanti.github.io/tideway/) |
| **《云隘山道 · Mist Pass》** | Three.js 高山石堤摩托骑行 · 56s 晴昼/夕照/风雨/月夜循环 | [cloud-pass-ride](https://github.com/N0tANTi/cloud-pass-ride) | [在线骑行 ↗](https://n0tanti.github.io/cloud-pass-ride/) |
| **《月沼白堡 · Moonmere》** | Three.js 月夜水园与平面镜像倒影（含四步制作提示词） | [moonmere-three](https://github.com/N0tANTi/moonmere-three) | [在线体验 ↗](https://n0tanti.github.io/moonmere-three/) |
| **《云上村落 · The Cloud Road》** | 19s Blender 水彩程序化短片与十轮建模教程 | [cloud-village-film](https://github.com/N0tANTi/cloud-village-film) | [查看仓库 ↗](https://github.com/N0tANTi/cloud-village-film) |

---

## 2. 本仓库在线可玩场景 · Playable Scenes in This Repo

以下交互场景保留在本仓库内，均已发布纯原创音效/无声版至 [GitHub Pages 展廊](https://n0tanti.github.io/windward-sanctuary/)，浏览器打开即可游玩：

| 作品 | 一句话介绍 | 源码 | 构建文档 | 在线试玩 |
| :--- | :--- | :--- | :--- | :--- |
| **《折光邮路 · Sunpost》** | 兔人邮差阿提调日镜、升石桥、搭渡台投递星信（Canvas 2D + Web Audio） | [scene/sunpost](scene/sunpost/) | [runbook](docs/runbooks/sunpost.md) | [立即试玩 ↗](https://n0tanti.github.io/windward-sanctuary/sunpost/) |
| **《越过青丘 · Greenway》** | 红围巾旅人走过手绘笔触丘陵田野，25.8s 跟拍 + WASD 自由漫步 | [scene/greenway](scene/greenway/) | [runbook](docs/runbooks/greenway.md) | [立即试玩 ↗](https://n0tanti.github.io/windward-sanctuary/greenway/) |
| **《雾谷渡口 · Fogford》** | 勘测员沿雾谷山溪涉水前行，内置纯代码合成风声/溪流/涉水脚步 | [scene/fogford](scene/fogford/) | [runbook](docs/runbooks/fogford.md) | [立即试玩 ↗](https://n0tanti.github.io/windward-sanctuary/fogford/) |
| **《狐与灵泉 · Fox Spring》** | 白狐四足步态探索青苔古迹与发光莲花灵泉 | [scene/fox_spring](scene/fox_spring/) | [README](scene/fox_spring/README.md) | [立即试玩 ↗](https://n0tanti.github.io/windward-sanctuary/fox-spring/) |

> 延伸阅读：[从参考片到可行走的三维场景 · 中文制作教程](docs/tutorials/ink-walks.md)

---

## 3. 动态图形与纯代码短片实验 · Motion Graphics & Procedural Films

本仓库还收录了以下动态图形、排版动画与叙事短片源码（音视频与离线媒体仅留本机，可按对应 Runbook 从源码重建）：

| 作品 | 规格与简介 | 源码 | 文档 |
| :--- | :--- | :--- | :--- |
| **《CHANGE》** | Canvas 2D + WebGL 2 动态文字与像素图标短片（柔焦/纸纹） | [scene/change](scene/change/) | [runbook](docs/runbooks/change.md) |
| **《留灯》** | 23s 原创中文手绘窗景与母女短片（代码合成配乐与拟音） | [scene/light](scene/light/) | [runbook](docs/runbooks/light.md) |
| **《共振 · Resonance》** | 32,768 粒子、参数曲面与中文字形抽象动效 | [scene/resonance](scene/resonance/) | [runbook](docs/runbooks/resonance.md) |
| **《THRESHOLD》** | 25.6s 英文原创几何动效与 150 BPM 立体声合成配乐 | [scene/threshold](scene/threshold/) | [runbook](docs/runbooks/threshold.md) |
| **《BLINK》 & 《echo》** | 剪纸动效与玻璃折射音叉几何动效习作 | [scene/cedar](scene/cedar/) · [scene/echo](scene/echo/) | [blink](docs/runbooks/blink.md) · [echo](docs/runbooks/echo.md) |
| **《wildtype》 & 《elsewhere》** | 30s / 40s 竖幅三维花冠、印刷纹理与连续变形动效 | [scene/wildtype](scene/wildtype/) · [scene/elsewhere](scene/elsewhere/) | [wildtype](docs/runbooks/wildtype.md) · [elsewhere](docs/runbooks/elsewhere.md) |
| **《GPT-6 非官方概念片》** | 20.5s 纯代码图鉴换页、花开与蝶群概念短片 | [scene/six](scene/six/) | [runbook](docs/runbooks/six.md) |
| **《第九只羊》** | 46s 受《仿生人会梦见电子羊吗？》启发的原创中文短片 | [scene/ninth_sheep](scene/ninth_sheep/) | [runbook](docs/runbooks/ninth-sheep.md) |
| **《原来你在这儿》** | 旧计算机打字叙事短片（1440×1080，24fps，合成配乐） | [scene/there_you_are](scene/there_you_are/) | [runbook](docs/runbooks/there-you-are.md) |
| **《Raster Relay》** | 30.9s Blender 静帧 + GLSL 双色印刷变形与合成器鼓点 | [scene/raster_relay](scene/raster_relay/) | [runbook](docs/runbooks/raster-relay.md) |
| **《Aftertide》 & 《圣诞贺卡》** | 18s 海岸光影研究与像素印刷风节日卡片 | [scene/aftertide](scene/aftertide/) · [scene/christmas](scene/christmas/) | [christmas README](scene/christmas/README.md) |
| **《放学以后》 & 《Blade Duet》** | Blender 分层换角客厅动画 & 机械双人剑舞 | [scene/after_school](scene/after_school/) · [scene/blade_duet](scene/blade_duet/) | [after-school](docs/runbooks/after-school.md) |

---

## 4. 早期 Blender 静态场景与本地 MCP 环境

### 风之遗迹 · Windward Sanctuary
用 Blender 5.2.1 LTS Python 脚本程序化生成的草地悬崖、符文石门、悬浮晶体、溪流与远山场景：

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python scene/build_scene.py
```

### 隱松觀 · Mistbound Gate
竖幅仰视古寺三维场景：飞檐山门、雕花石拱、湿石阶、盘曲古树与体积雾（Cycles 128 samples）：

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python scene/build_mist_temple.py
```

Blender 连接、重建和卸载步骤见 [docs/runbooks/blender.md](docs/runbooks/blender.md) 与 [docs/runbooks/mistbound-gate.md](docs/runbooks/mistbound-gate.md)。
