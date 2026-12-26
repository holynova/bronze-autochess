# 构建与复测

## 启动游戏

本轮使用 Node.js 26.15.0 和 pnpm 10.33。测试脚本直接导入 TypeScript，建议使用 Node.js 24 或更高版本。生产包由 Vite 生成，运行时不调用生成模型。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm preview --host 0.0.0.0 --port 5177 --strictPort
```

本机访问 [试玩入口](http://localhost:5177/)。手机接入同一 Wi-Fi 后，用终端印出的 Network 地址打开。联调时可用 `pnpm dev`。静态包以 `dist` 为站点根目录，需通过 HTTP 访问。也可以解压 ZIP，在解压目录执行 `python3 -m http.server 5177`。同一端口只能启动一个服务。

## 验收

| 命令               | 覆盖范围                                                               |
| ------------------ | ---------------------------------------------------------------------- |
| `pnpm test`        | 战斗、合成、存档、题目、图鉴与拟音切片                                 |
| `pnpm build`       | TypeScript 类型检查和生产打包                                          |
| `pnpm qa`          | Google Chrome 的 390 × 844 触控模拟，含真实触摸事件拖动和长按          |
| `pnpm qa --webkit` | Playwright WebKit 的 375 × 667 触控模拟                                |
| `pnpm qa-art` | 三套试招阵容、实时排行切换与暂停、动画和存档隔离。可加 `--webkit` 或 `--reduce` |
| `pnpm qa-sfx`      | 录下第四回合原速、第十回合两倍速的浏览器游戏音轨，检查峰值和均方根     |
| `pnpm balance`     | 对七种第六人、三种强化、两种刷新策略分别运行 30 个种子，输出每回合胜场 |

先构建再跑浏览器测试。本机需安装 Google Chrome，首次可用 `pnpm exec playwright install webkit` 准备 WebKit。测试在临时端口运行，结束后关闭浏览器和临时服务。`qa-sfx` 只连接游戏本身的音频输出。

执行 `pnpm qa --webkit --quiet-quiz` 可单独检查静音。脚本把第五回合和选强化的过程静音，在听音题中手动播放一次。强化音 `snap` 应保持静音。常规通关测试则要求全部 32 个切片都触发。

两套浏览器脚本用固定种子走完十回合，再重新开局追三星鼎。它们检查静音和音量记忆、手动试听、受损音频重试、战斗音效、听音题、通关收藏和重复领奖。`.audit/qa` 保存截图、交战音效记录和结果。脚本会选择正确答案。模拟胜场只反映固定策略，不代表真人胜率。

## 音效

游戏里没有人声报幕、语音合成或背景音乐。GPT Sound 生成了 10 段素材。其中四组分别用于铜器碰撞、交战、炊煮盛水和商店操作，另六段是水流、谷物、蒸汽、火焰、锤击和钟声。原始 WAV 和提示保存在 `art/sound`。拟音用于强化用途和动作，不代表古器原声。

- `pnpm pack-sfx` 读取原始 WAV。脚本裁出 32 段音效，处理低频、响度和淡入淡出，写入 `src/bronze.wav` 与 `src/soundbank.ts`。这一步需要 FFmpeg。
- `src/cues.ts` 定义每次播放使用的片段、音量、音高和先后顺序。`src/audio.ts` 控制声像、压缩、试听中断和普通攻击间隔。`src/playback.ts` 只在实际战斗事件触发时播放对应音效。
- `pnpm demo-sfx` 用同一套混音代码生成 `release/bronze-arena-sfx.wav` 和 MP3。需要 Chrome、FFmpeg 和 ffprobe。11.6 秒试听依次为招募、二星合成、鼎、簋、匜与盘、戈、编钟、胜利。试听只做整段增益调整。
- `pnpm qa-sfx` 生成的实战录音在 `.audit/sound`，与试听串烧分开。真机试听时可比较扬声器和耳机，重点听远程攻击与匜的倒水声是否混淆。

## 图像与文字

- `pnpm pack-art` 从 `art/roles` 和 `art/game` 的原创卡通素材切出角色、图标和场景。`art/round-03` 保留 E 版概念稿。
- `public/museum` 有 43 张文物照片。`src/museum.ts` 保存来源、许可和 103 个部位标记。[署名清单](public/credits.txt)随生产包一起交付。署名和许可链接也可从图鉴打开。
- `src/learning.ts` 定义五组共 15 种入门器物。招募、识器题和图鉴共用这份名单。42 种器灵资料全部保留，兼容旧存档的队伍和收藏。归档的 27 种不计入当前图鉴进度。
- `src/history.ts` 提供图鉴底部可展开的六段简史和来源。用 [入门图鉴](http://localhost:5177/?demo=2&history) 或 [钟鸣鼎食](http://localhost:5177/?demo=2) 复测。
- `src/catalog.ts` 保存器名、拼音、类别、基础用途和技能。知识点参考[故宫博物院的簋](https://www.dpm.org.cn/lemmas/239448.html)、[故宫博物院的盘](https://www.dpm.org.cn/collection/bronze/228114.html)、[晋国博物馆的甗](https://www.jinguomuseum.com/newsinfo/7043763.html)、[中国国家博物馆的鸮尊](https://www.chnmuseum.cn/zp/zpml/kgfjp/202107/t20210728_250872.shtml)和[大都会艺术博物馆的方鼎](https://www.metmuseum.org/art/collection/search/61326)。
- 存档键是 `bronze-arena.run.v1`。静音、器名、倍速和音量分别使用 `bronze-arena.mute`、`bronze-arena.names`、`bronze-arena.speed` 和 `bronze-arena.volume`。

增补汉字后，按下面的命令重建字形子集。`Missing` 后无字符表示所需字形已覆盖。Nunito 与 Noto Sans SC 的许可保存在 `public/fonts`。

```sh
uv venv .audit/fonts-env --python 3.12
uv pip install --python .audit/fonts-env/bin/python fonttools brotli
.audit/fonts-env/bin/python scripts/fonts.py
pnpm build
```

## 本地交付与临时文件

- 保留 `art`、`src`、`public`、`scripts` 和 `tests`。`release` 里有静态 ZIP、试听和局域网二维码。网络地址改变后，按新地址重做二维码。
- `dist` 可由 `pnpm build` 重建。`.audit/art-v51` 可由 `pnpm qa-art`、`pnpm qa-art --webkit` 和 `pnpm qa-art --reduce` 重建。`.audit/qa` 可由常规、WebKit 与静音三条 `pnpm qa` 命令重建。`.audit/sound` 的实战录音可由 `pnpm qa-sfx` 重建，试听导出可由 `pnpm demo-sfx` 重建。
- `.audit/history` 是 v0.5.0 选图和试测缓存。原始图像可根据 `public/credits.txt` 对应的馆藏编号从克利夫兰艺术博物馆开放接口下载。构建只需已提交的 WebP。用 `pnpm test` 和 `pnpm balance 6` 重新检查战斗与招募。用 `pnpm build` 后在 `dist` 内执行 `zip -qr ../release/bronze-autochess-v0.5.1.zip .` 可重建本地静态包。
- `.audit/voice`、`.audit/tts`、`.audit/qa-voices` 为退役的报音实验与旧截图。`.audit/museum` 是选图时的本地缓存。它们不参与构建。旧实验及早期截图库保留到分组确认清理。
- `.audit/decisions.tsv` 记录本轮选择和验证材料。`.audit/preview-verified.txt` 记录试玩入口的文件核对结果。
