# Windward Sanctuary

- 《潮上来信》使用 `scene/tideway/` 的 Three.js、GLSL 和程序化立体声。按 `docs/runbooks/tideway.md` 重建《切浪》版的落水缓冲、连续换刃与离线播放器。成片与动作近景在本机 `output/tideway/railflow/`，上一版《掠浪》在 `output/tideway/sideslip/`。

- 《放学以后》使用 `scene/after_school/` 从用户提供的客厅动画重建可换人物的二维分层工程。按 `docs/runbooks/after-school.md` 生成和检查 Blender 剪辑时间线。原片像素、声音、透明人物、底板、工程与导出仅存本机。

- 《风刻峡》使用 `scene/vane_pass/` 的 Three.js 和 GLSL，按 `docs/runbooks/vane-pass.md` 重建。40 秒《云隙》雷光版试玩和成片在本机 `output/vane_pass/cloudrift/`。此前天气版《雨过矿湾》在 `rainbreak/`，高速穿越版和参考片运镜对照在 `traverse/`，更早的改版在 `ironreach/`、`wingrun/` 和 `overdrive/`。

- 《负星海》36 秒风过双瀑版使用 `--voyage` 并输出到 `output/world_turtle/nursery/voyage/windfall/`。同航线的林隙与星河版在相邻的 `starlight/`。10 秒奶娃样片默认输出到 `output/world_turtle/nursery/`，世界龟版使用 `--turtle`。各版使用 `scene/world_turtle/` 的 Three.js 和程序化材质。按 `docs/runbooks/world-turtle.md` 生成离线播放器、原创配乐和成片，媒体只存本机 `output/world_turtle/`。

- 《巡日桥》使用 `scene/sunspan/` 的 Canvas 2D 与 Web Audio，按 `docs/runbooks/sunspan.md` 重建。当前本机试玩和成片沿用 Antigravity 的声音包，构建与导出传 `--reference-audio`。该包从 1080p 关卡片制作，留在 `.local/sunspan-audio/`。试玩、成片及参考片并排对照只存本机 `output/sunspan/`。

- 《折光邮路》是独立的阿提兔人横版关卡。源码在 `scene/sunpost/`，按 `docs/runbooks/sunpost.md` 重建和实跑。离线试玩、短片和抽帧仅存本机 `output/sunpost/`。

- 《第九只羊》使用 `scene/ninth_sheep/`，按 `docs/runbooks/ninth-sheep.md` 重建纯代码短片、核对计数灯和配乐。成片、抽帧及参考片质感对照只存本机 `output/ninth_sheep/`。

- 《原来你在这儿》用 `scene/there_you_are/` 的 Python 与 OpenGL 直接绘制场景并合成配乐。按 `docs/runbooks/there-you-are.md` 离线重建与验收，媒体只留在 `output/there_you_are/`。

- 《elsewhere》使用 `scene/elsewhere/`，按 `docs/runbooks/elsewhere.md` 重建独立短片和配乐。保持 `scene/wildtype/` 的共用花冠和印刷代码。画面不用 ImageGen 或参考图裁片。媒体与播放器只留在 `output/elsewhere/`。

- GPT-6 非官方概念片使用 `scene/six/`，按 `docs/runbooks/six.md` 重建和验收。画面只用代码绘制，不使用 ImageGen 或参考片裁片。参考片只参与本机对照，音轨与渲染结果只留在 `output/six/`。

- 《wildtype》使用 `scene/wildtype/`，按 `docs/runbooks/wildtype.md` 验证花冠运动、配乐和成片。图像只作风格参考，不用 ImageGen 或图片裁片。媒体和生成数据仅存本机 `output/wildtype/`。

- 《echo》使用 `scene/echo/`，按 `docs/runbooks/echo.md` 验证离线播放器、换场点与成片。参考视频、Koloto《Cedar Shed》、剪接音轨、音乐特征数据、播放器和所有渲染产物仅存本机。

- 《BLINK》使用 `scene/cedar/`，按 `docs/runbooks/blink.md` 验证踩点、离线 Edge 和成片。用户提供的 Koloto《Cedar Shed》音源、选段、特征数据、含音乐的 HTML、截图与成片仅留本机，不提交或部署。

- 《THRESHOLD》使用 `scene/threshold/`。按 `docs/runbooks/threshold.md` 重建原创立体声配乐、英文动效和离线播放器。产物仅留在本机 `output/threshold/`。

- 《共振》使用 `scene/resonance/`，按 `docs/runbooks/resonance.md` 验证离线 Edge、成片与踩点。参考片、音轨、音量数据、播放器、截图、成片与同步对照只存本机，不提交或部署。

- 《留灯》使用 `scene/light/`，与《CHANGE》共用画笔、后期着色器和播放器。按 `docs/runbooks/light.md` 验证本地成片，改共用代码时复验《CHANGE》。产物只保存在 `output/light/`。

- 《CHANGE》使用 `scene/change/`，按 `docs/runbooks/change.md` 验证离线 Edge 与成片。原片、音轨、含音轨的 HTML、抽帧、成片与对照仅存本机，不提交或部署。

- 《岩岸潮池》使用 `scene/intertidal/`，按 `docs/runbooks/intertidal.md` 验证离线 Edge 与成片。参考原片、音轨、抽帧、含音轨的 HTML、成片和同步对照仅存本机，不提交或部署。

- 本项目是 Blender 程序化场景，与其他项目的运行数据无关。
- 当前状态：`CURRENT_STATE.md`；后续事项：`ROADMAP.md`；操作说明：`docs/runbooks/blender.md`；安装历史：`docs/history/2026-09-07.md`。
- 生成源文件位于 `scene/`，产物位于 `output/`。不得提交模型、渲染图片、用户配置、密钥、缓存或运行数据。
- 用户已于 2026-09-07 授权创建 GitHub 私有仓库 `windward-sanctuary` 并同步脚本与说明。
- 修改场景后用 Blender 运行脚本，查看渲染图片；改变 MCP 配置后验证真实 MCP 初始化、场景读取和代码执行。
- 重新构建会覆盖 `output/windward_sanctuary.blend`；先备份任何手工编辑。不要覆盖其他已打开的 Blender 项目。
- 隱松觀场景源代码：`scene/build_mist_temple.py`，验证：`scene/verify_mist_temple.py`，产物：`output/mistbound_gate/`，专用说明：`docs/runbooks/mistbound-gate.md`。保持不同场景的输出独立，不提交用户参考图。
- 用户于 2026-11-23 授权公开云上村落短片。该片单独发布在 `N0tANTi/cloud-village-film`，公开仓库收录六个云上村落生成脚本和专用说明，工程与成片作为 Release 附件发布。此处的多场景仓库继续按私有项目维护。
- 用户于 2026-11-23 授权将月沼白堡单独发布到 `N0tANTi/moonmere-three`。公开范围为本场景源码、精简流程、提示词和静态参考图。成片与动态对比视频仅存本地，本次公开配图使用项目自制渲染。
- 用户于 2026-11-26 授权将云隘山道单独公开到 `N0tANTi/cloud-pass-ride`，以 GitHub Pages 发布实时试玩。公开范围为该 Demo 源码、素材清单和构建、发布说明。用户参考片与本地实录不入 Git。
- 云隘山道本次选用的用户音乐仅用于本地成片及选段。公开试玩可播放访客主动选择的本机音频。
- 《雾谷渡口》及其《独行》《循光》版使用 `scene/fogford/`，按 `docs/runbooks/fogford.md` 在桌面 Edge 验证 WebGL 场景和音画。用户提供的《Bones》音源、选段、含内嵌音乐的离线 HTML 和成片只保存在本机，不提交或部署。
