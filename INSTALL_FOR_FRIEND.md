# Banana 画布插件（dsh-banana-canvas）一键安装与使用指南

> **给朋友的省心用法**：你不需要自己敲任何命令！直接把这个文件夹（或解压后的路径）发给你电脑里的 **DeepSeek Harness / Gemini / 编程助手**，对它说一句：
> **“请严格按照 `INSTALL_FOR_FRIEND.md` 里的步骤，帮我把这套 Banana 画布插件装好并检查通过。”**

---

## 插件简介

`dsh-banana-canvas`（v2.0.2）是面向 **DeepSeek Harness (DSH)** 桌面端的极简无限画布工作台插件，主打：
- **点图即启画布**：在 DSH 右侧栏点开任意图片（PNG / JPG / WebP / GIF / AVIF 等），直接以画布启动并居中聚焦，零拖拽；
- **编号圈选局部改图 + 羽化像素锁**：在图上直接画笔涂抹、框选、拉箭头，自动标出 ①②③ 编号并逐条写中文指令，未标注区域可开启像素保护锁死原图细节；
- **离线秒抠 + 自由摆位光影融合**：一键离线抠出透明底 PNG，画布内自由缩放摆位后一键补齐接触阴影与真实环境光影；
- **一键图生视频 + 原地播放 + 定格抽帧**：单选首帧或双选首尾两帧即可直接生成 AI 视频，画布原地拖动进度条播放，暂停后一键定格抽帧回画布继续改图；
- **自由裁剪 + 画板分组框 + 接触表 + ZIP 导出**：支持画布内多比例无损裁剪、多图建画板整体拖动、一键拼高清编号审稿接触表、打包套图 ZIP 至下载目录；
- **多通道智能接力 + AI 批量套图**：优先走 `GFlow`（支持 Nano Banana 3 原生 2K 与 2K/4K 超分），支持自动接力 Gemini / ChatGPT 网页端、OpenAI 兼容接口（豆包/硅基流动/自定义密钥）与本地引擎；支持 `/canvas batch` 一键并发多比例出图并自动网格整理。

---

## 给 AI 助手执行的标准安装步骤

> 请按以下顺序逐项执行，每步核验退出码后再进入下一步；如遇需要用户登录 Google 账号或手动重启 DSH，请停下提示用户完成。

### 第 1 步：将插件目录放到固定本地位置
如果当前压缩包被解压在临时目录或下载目录，请先将其完整移动到用户稳定的插件目录（例如 `~/dsh-plugins/dsh-banana-canvas`），避免后续被清理导致链接失效。

### 第 2 步：安装本机 `gflow-cli` 并打通 Nano Banana 3（主力免费 2K 通道）
1. 检查是否已安装 `gflow`：
   ```bash
   which gflow || ls -la ~/.local/bin/gflow
   ```
2. 若未安装，使用 `uv`（或 `pipx`）安装 `gflow-cli`：
   ```bash
   uv tool install gflow-cli
   ```
3. 运行本插件自带的幂等补丁脚本，让 `gflow-cli` 支持最新 **Nano Banana 3**（`--model nano3`）：
   ```bash
   python3 "<插件目录>/scripts/apply-gflow-nano3-patch.py" --apply
   python3 "<插件目录>/scripts/apply-gflow-nano3-patch.py" --check
   ```
4. 检查 Google Flow 登录状态：
   ```bash
   gflow auth status
   ```
   - 如果尚未登录，提示用户在终端运行 `gflow auth login` 登录自己的 Google 账号（具备 Google Flow 访问权限）。

### 第 3 步：挂载插件到 DeepSeek Harness 桌面端
1. 先备份桌面端配置文件：
   ```bash
   cp ~/.dsh/profiles/desktop/package.json ~/.dsh/profiles/desktop/package.json.bak-before-banana-canvas
   ```
2. 使用官方命令挂载本插件（桌面端使用 `--profile desktop`，纯网页端使用 `--profile web`）：
   ```bash
   dsh plugin --profile desktop add "<插件目录>"
   ```
3. 核验 `~/.dsh/profiles/desktop/package.json` 的 `dependencies` 与 `dsh.profile.bundles` 中均已包含 `dsh-banana-canvas`。

### 第 4 步：运行插件自检测试
```bash
cd "<插件目录>" && node --test ./test.mjs
```
确认所有测试用例 100% 通过。

### 第 5 步：可选通道说明（按需开启，不装也不影响主力使用）
- **Gemini 网页端 / ChatGPT 网页端自动接力**：如果本机已安装并运行 `BrowserOS neo`（默认本地端口 `http://127.0.0.1:9010/mcp`）且已登录账号，插件会自动识别在线状态，GFlow 满 60 张或限流时自动接力。
- **自定义接口密钥（OpenAI / 豆包 Seedream / 硅基流动 / 中转 API）**：无需改配置文件，打开画布点击左下角通道设置图标即可直接填写密钥并保存。

### 第 6 步：重启 DSH 桌面端生效
提示用户按 **`Cmd + Q` 彻底退出并重新打开 DeepSeek Harness 桌面端**。

---

## 日常上手 3 招

1. **直接点图**：在 DSH 聊天或文件树里点开任意图片，右侧栏会自动进入 Banana 画布并居中显示；
2. **圈选改图**：点击图片选中后，点上方 `✏️ 改图` 画圈/涂抹并填 ①②③ 要求，点生成自动贴在原图右侧；
3. **快捷命令与批量套图**：在聊天框输入 `/canvas gen 一只戴墨镜的橘猫` 直接出图进画布，`/canvas batch --aspects 1:1,3:4,16:9 赛博橘猫` 一键并发出套图并自动排版，`/canvas list` / `/canvas arrange` / `/canvas status` 查看清单与整理画布。

---

## 常见问题排查
- **以后升级了 `gflow update` 后提示不认识 `nano3`**：重新跑一次 `python3 "<插件目录>/scripts/apply-gflow-nano3-patch.py" --apply` 即可恢复。
- **想卸载插件**：运行 `dsh plugin --profile desktop remove dsh-banana-canvas` 后重启 DSH 即可干净移除。
