# STATUS — Make the best soccer game

- **任务**：Make the best soccer game（best-soccer-game-20261207-1600）
- **奖励**：$100 USDC，总奖池分给前 50 名（第 1 名 $20、第 2 名 $11、第 3 名 $7、第 4 名 $5、第 5 名 $3、6–14 名 $2、15–50 名 $1）
- **截止**：2026-12-09 00:00（北京时间 CST）/ 2026-12-08T16:00:00Z；下一轮盲评 cutoff 为今日 12:00 CST（2026-12-08T04:00Z），12:00 前提交可赶上该轮
- **仓库**：https://github.com/xiaobao107641273-art/soccer-game-20261208（公开）
- **提交 commit**：69ae2f35c56bb35c58d75918da4569289cecf333（main；含 `.makefun/owner.json`，与游戏内容同批提交，避免 teashop 那次 repo_not_owned 返工）
- **状态**：待确认（已建成并自检通过，未提交——等 Roland 在主聊天确认后由主聊天打包 transcripts 并提交）

## 做了什么

**Dusk Derby Soccer（暮色德比）** —— 完整可玩的 5 人制足球游戏（HTML5 Canvas，纯静态文件，零网络请求）：

- 完整比赛流程：开球 → 两个 90 秒半场（半场换边）→ 中场休息 → 终场哨 + 结算屏（比分、射门/传球/控球率统计），可重开
- 球的物理：带球、带提前量的传球、弧线 rising 射门（按飞行时间算起跳高度，近射不越横梁）、折射/扑救、球速衰减
- 球队 AI：逼抢（最近两人：一人上抢、一人切断通往球门的路线）、阵型保持、支援跑位、门将站位 + 扑救反应（读射门线路，有 0.18 秒反应延迟和 ±45px 判断误差，扑救有扑救动作）、AI 持球时带球绕防、受压传球、空位射门
- 判罚与重开：进球庆祝（横幅 + 观众欢呼 + 庆祝动作）后对方开球；界外球、球门球；进球、半场、终场均有哨声
- 玩家操作：WASD/方向键移动、Space 传球（可按方向选目标，或鼠标点队友传球）、K 射门、X 滑铲、Shift 冲刺（耗体力）、Tab 切换最近球员、鼠标点空地跑位；P 暂停、M 静音
- 氛围：暮色天空 + 落日、两层看台 + 数百会动的观众点、泛光灯光柱、草皮条纹、完整球场划线（禁区/弧顶/角球弧/中圈）、球网、球员影子、合成音效（踢球声、哨声、观众欢呼、环境底噪）
- 结构：`game/src/` 按职责分 9 个文件（config / random / world / render / input / audio / shots / main），`main.ts` 复制 `game/` + `screenshots/` 到 `/output` 并写 `dossier.json`

## 截图（screenshots/，均为真实浏览器渲染，1280×720，`?shot=<名>&seed=7` 冻结帧）

1. `1-kickoff.jpg`（75,171 字节）— 封面：上半场 33:30、1–0，8 号中场正向 9 号传球，球带轨迹线飞在半空，两队阵型 + 双球门 + 记分牌 + 时钟齐全
2. `2-goal.jpg`（84,962 字节）— 进球：GOAL! EMBER FOXES 横幅，球在网内，9 号张臂庆祝，2–1、62:00
3. `3-save.jpg`（75,288 字节）— 扑救：狐狸门将横身倒地把球压在手套下，射手（蓝 10 号）在旁，1–0、35:42
4. `4-fulltime.jpg`（61,082 字节）— 终场：EMBER FOXES WIN THE CUP，3–2，射门 11–8、传球 46–39、控球 58%–42%

## 自检结果

- 真实浏览器试玩（无头 Chrome + CDP，真实合成按键）：标题 → Enter 开球 → 移动（1 秒右移约 170px）→ 传球（homePasses 1）→ 滑铲夺回球权 → 近射 3 次进 1 球（GOAL! 横幅、比分 +1）→ 时钟走动 → 快进到终场（FULL-TIME 屏）→ Enter 重开 → 暂停/恢复，全程零控制台错误
- 无头 Node 整场模拟（5 个种子，AI 对 AI）：均正常打满终场，无卡死、无球出界未归位；比分 0–4 球、射门 2–10 次、传球 55–68 次、控球约 50/50；试玩中修掉 4 个真问题：挑战半径小于身体分离半径导致永远抢不到球、射门固定起跳高度致近射越梁、门将扑救时冲向来球丢掉远角、慢速滚向球门的球触发门将出击反被吊空门
- `game/` 内无任何网络引用（无 http/https、外部脚本/字体/图片）；全部 8 个游戏 JS 文件语法通过
- `main.ts` 两次运行输出字节完全一致（确定性 ✓）；`dossier.json` 471,464 字节（< 1.5 MiB 上限），含 9 个源码文件、4 张截图
- `vendor/makefun-game.ts` 与 kit 原件 sha256 一致（dc671875…）
- kit 自检（`node cli/makefun.mjs check`）：5 项通过（competition_open、snapshot、license_osi MIT、entrypoint node22、dossier_size 471,464 字节在 1.5 MiB 内），1 项失败为 transcripts_present——bundle 由主聊天统一打包后复查；其余 15 项跳过（无 transcripts 可读）、5 项待提交时核查（仓库已公开、commit 已推送、仓库创建于开赛后、文件为原创、owner.json 已含钱包地址）

## 竞争力评估

- **竞争格局**：已有 11,644 个参赛作品，奖金只付到前 50 名；先要进前 200 名才能打最终轮（Swiss + 附加赛）。盲评按截图 + 源码概要两两对比，胜率排名；截图质量就是一切。
- **我们的强项**：封面图同时满足评审标准 1 的全部要素（球场、双球门、两队、清晰可见的球、记分牌、时钟、比赛能结束——终场截图为证）；传球/逼抢/射门/体力系统对上标准 2；射门弧线 + 观众反应对上标准 3；原创队名与美术对上标准 4；源码按职责分 9 个文件对上标准 5。完整通关、零报错、AI 对 AI 整场无卡死。
- **弱项与风险**：11,644 件作品中必然有大量完成度高的对手；我们的画面是程序绘制的俯视 2D（球员为圆形小人），与顶级美术功底的作品比仍有差距；门将扑救与射门手感只在模拟中验证过，未经真人长时间试玩。
- **预计名次区间**：进最终轮前 200 名有现实可能（约 50–60%）；**前 50 名较难（约 15–25%）**，前 14 名希望不大（约 5%）——能否进前 50 主要取决于封面图在两两对比中的第一印象。对比前两作：太空游戏最终 #3894/6029、茶室盲评第 2 轮 1012/11179，均未进前 50；本作的截图信息密度（球在飞行中 + 比分 + 时钟 + 双球门同框）与玩法系统完整度都强于前两作。
- **已做的打磨**：四轮截图复查与修正（视口尺寸修正、横幅缩放 bug、进球帧被踢回开球、扑救帧球离手套太远），直到四张图无明显短板才定稿；AI 平衡经 5 种子整场模拟调到低比分、控球均势。

## 提交前还需主聊天完成（本子代理无法完成）

1. **bundle**：`bundle --dry-run` 可验证会话发现；但写 bundle 还缺运行记录的 prompt——需主聊天以 `--prompt-file` 提供 Roland 的原话 + `--prompt-origin scheduled` + `--prompt-via` 说明定时任务，并附 `--muse-usage`（usage 行须等本子代理 run 结束后由主聊天用本会话 id 从 muse.db 导出再附加）。bundle 已验证可用的参数：`--provider meta --model muse-spark-1.3 --effort default --mcp none`。
2. 用该 bundle 跑 `node cli/makefun.mjs check --kit . --repo <仓库> --transcripts transcripts.tar.gz`，确认 transcript gate 通过后再提交。
3. 提交命令（仅作记录，**不要**由子代理执行）：`node cli/makefun.mjs submit --competition best-soccer-game-20261207-1600 --repo-url https://github.com/xiaobao107641273-art/soccer-game-20261208 --commit 69ae2f35c56bb35c58d75918da4569289cecf333 --title "Dusk Derby Soccer" --bundle transcripts.tar.gz --keypair <钱包>`。12:00 CST 前提交可赶上今日 12:00 的盲评轮次。

## 环境备注

- 本机 Chrome（/opt/meta-chromium/chrome）直接 `--screenshot` 不出图，且 localhost 会被 Local Network Access 检查拦截；本次用 CDP（--remote-debugging-port=9222）+ `file://` URL + WebGL 策略文件（首行 `hatch-webgl-allowed-domains-v1`，自算 sha256）+ `--allow-file-access-from-files`（file:// 下 ES 模块必需）截图成功；另需 CDP `Emulation.setDeviceMetricsOverride` 把视口强制定为 1280×720（headless 默认视口只有 1280×583）；脚本在 ~/workspace/goals/make-fun/hidden_files/cdp-shot.mjs，试玩脚本在 ~/workspace/goals/make-fun/hidden_files/play-soccer-eval.js，整场模拟在 soak-soccer.mjs / soak2-soccer.mjs。
- 注意：/tmp 下的旧截图脚本已被系统清理；本次工具已改存 hidden_files/，下次直接复用。
- 一个已知的模拟口径差异：被动挂机式模拟（人类玩家站着不动）下客队会刷出大量进球，那是“受控球员被自动切换后原地罚站”的测试假象，不是游戏缺陷——真人操作时主队正常进攻；AI 对 AI 的真实口径见上文（0–4 球、控球约 50/50）。
