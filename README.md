# ORBIT ARCADE · 61 款网页小游戏

61 个独立游戏入口，全部使用统一的 ORBIT ARCADE 浏览器游戏壳和实际可交互游戏规则。无需第三方模型/付费 API。

## 2026-11-02 v3 · 统一质量改版

- 原有 **26 款**重制作品继续保留其各自玩法、目标与规则；
- 对另外 **31 款**早期作品引入三套新的、统一视觉和交互的玩法引擎：`arcade-cortex.js`（12 款）、`arcade-kinetic.js`（13 款）、`arcade-strategy.js`（6 款）；
- 新增本地双人同屏对战 **双轨对决**（`arcade-duel.js`）：坦克对决、相扑推挤、空气曲棍球三模式，三局两胜，双人键盘与左右分区触控；
- 新增轻 Roguelite 生存 **星火协议**（`arcade-survivor.js`）：5 分钟单局、三选一起始武器、三类敌群与一个 Boss，局内升级三选一；
- 新引擎包括可求解的 3×3/4×4 数字滑块、真实 9×9 扫雷与唯一解数独、带真实棋规的星盘跳棋、五子棋电脑落子、经典俄罗斯方块、反应测试、节奏判定、动作/弹幕与经营系统；
- 全部 61 个游戏可在大厅搜索、分类、收藏与最近游玩；游戏页面支持暂停、重新开始、最佳分记录和跨设备操作提示；
- 共用静态页面，无服务端、登录或在线数据收集。最佳成绩仅保存于当前浏览器。

### 使用

```bash
python3 -m http.server 8000
# 进入 http://localhost:8000/
```

所有资源由同一个静态 HTTP 服务提供。下载整个仓库后也可通过本地 HTTP 服务离线使用。

### 验证

```bash
node --check arcade-play.js
node --check arcade-cortex.js
node --check arcade-kinetic.js
node --check arcade-strategy.js
node --test tests/arcade-health.test.cjs
node --test tests/content-packs.test.cjs
node --test tests/word-chain-relations.test.cjs

# 安装 Playwright/Chromium 后运行
python3 -m http.server 4173
node tests/browser-smoke.cjs
node tests/rules-audit.cjs
node tests/legacy-audit.cjs
```

CI 对 57 个 2D 入口逐个执行桌面、横屏与竖屏启动/暂停/重置/触控回归，并用 `rules-audit` 为每个入口执行一条题材相关的真实规则断言（候选作品另含胜负路径）；内容包数量、唯一性与可解性由 `content-packs` 校验。**自动测试可以证明基础运行、内容规模与规则动作，不等于经过长期真人游戏体验测试、所有关卡手感验证或商业发行质量。**

### 已知边界

- 部分作品选择精简规则、有限关卡和非联网 AI；不是商业游戏的完整替代品。
- 无账号联机、在线排行榜、音效资源许可问题或外部云存档。
- 成绩存储在本机 localStorage；不同设备不会自动同步。
- 问题反馈： https://github.com/guo6x/mini-games/issues

### 自研原创卡片视觉

首页 61 张游戏封面由 `arcade-home.js` 中的 Canvas 原生矢量图形实时生成，按品类生成不同的画面，不请求图片 CDN、素材站或外部字体。

### 沉浸模式

每款游戏上方的「沉浸游玩」可请求浏览器全屏，并在允许时尝试横屏。全屏内有退出/暂停按钮，需要方向输入的游戏还提供屏内触控键。若浏览器不支持横屏锁定，可手动旋转设备。

## 精选候选与实验室
当前全部 61 个入口均可执行，但**不代表 61 款精品**。本次按玩法和操作情况初步分成：
- 15 款优先体验候选
- 34 款基础可玩
- 12 款公开实验作品（原始链接保留、可继续试玩）
完整分析、晋级标准与未来 2D/3D/4D 游戏规划见 [docs/QUALITY_ROADMAP.md](docs/QUALITY_ROADMAP.md)。CI 测试只证明基础可运行，不能代替真人完成一局或长期耐玩性评价。

### NEBULA STRIKE（第一款旗舰候选）
`space-shooter.html` 独立使用 `orbit-nebula-core.js` 与 `orbit-nebula-strike.js`，实现三波战斗、武装升级、相位冲刺、Boss 和明确终局。不调用外部媒体接口。运行 `node --test tests/nebula-strike.test.cjs` 执行确定性玩法测试。此项目仍处于编辑候选阶段，尚无真人试玩结论。

### VECTOR RUN 3D 航线实验版
直接打开 `vector-run.html`。这是首个使用独立 `orbit-vector-core.js`、WebGL 透视投影与真正三维空间碰撞的小游戏，不依赖 Three.js/CDN。支持电脑方向键/WASD、移动端拖动、12 道星门、三段渐进难度、护盾冷却、游戏胜负与本地最佳分。无法启动 WebGL 的设备自动降级为软件透视显示，但玩法的 3D 物理状态保持一致。项目暂在“公开实验室”，尚未完成玩家和中低端 Android 真机体验验证。执行 `node --test tests/vector-run.test.cjs` 运行核心规则测试。

#### VECTOR RUN V1.1 质量修正（2026-11-03）
- 修复“撞到星门也累计为已通过”的错误，区分遭遇、安全通过、护盾通过与撞击；最终必须有至少 8/12 道安全穿越且船体未损毁才成功。
- 校正侧墙渲染范围与真实三维碰撞边界；新增星门指向辅助、训练/标准两档难度和相应通关反馈。
- 测试不再止步于页面启动：`node tests/vector-playthrough.cjs` 使用浏览器交互和虚拟时间真实完成 12 道星门，验证结果面板与图像实际生成。真人试玩和真机 FPS 仍待验证。

### HYPERFOLD · 四维空间折叠（实验版，2026-11-03）
打开 `hyperfold.html`。五关独立 X/Y/Z/W 离散四维迷宫；同一 XY 坐标可在不同 Z/W 切片拥有不同障碍、钥匙或终点状态。四轴移动、撤回、提示（BFS 最短路径）、晶体门槛、步数挑战、浏览器本地最佳纪录。`node --test tests/hyperfold.test.cjs` 验证五关算法可解与 4D 规则，`node tests/hyperfold-browser.cjs` 验证桌面/手机与第一关完整 UI 通关。**它不是四维连续物理模拟，也不是四维物体的真实视觉感知；尚未进行真人玩家测试。**

#### HYPERFOLD 空间雷达交互修正
雷达现在显示所有 Z/W 截面的真实 5×5 墙体/晶体/出口缩略图，可点击预览；预览只改变显示，不改变玩家四维坐标。预览中用虚线标示玩家的 XY 投影，移动或撤回后自动回到玩家截面。桌面浏览器测试验证预览不会瞬移。

#### HYPERFOLD V2 体验打磨
第一关提供分阶段、可跳过/重新打开的新手引导；大地图支持点击相邻格移动；提示高亮 XY 下一步；跨 Z/W 轴有轻量视觉转场（尊重 prefers-reduced-motion）。新增浏览器验证教学状态与地图点选。依然保留实验室标签，未声称真人耐玩性已通过。

#### 自主验收：规则随机探索与失败恢复
使用固定种子的 1500 次跨关卡随机操作（移动/撤回/重开）持续检查位置、墙体、历史栈、钥匙位图、可解性；所有关卡通关后测试撤回及重新完成。修复首关教学中在 X2 墙内尝试 W− 的误导，并允许胜利界面直接撤回。此测试替代不了真实用户的审美和主观乐趣评价。
