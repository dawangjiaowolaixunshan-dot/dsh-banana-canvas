# dsh-banana-canvas (v2.0.0)

DeepSeek Harness (DSH) 多引擎无限画布工作台插件，支持 **Nano Banana 3（GFlow）** / **Gemini 网页端** / **ChatGPT 网页端** / **OpenAI 兼容接口（GPT Image、火山豆包 Seedream、硅基流动 FLUX 及任意中转站）** / **本地 LocalAI** 五通道自由切换与智能接力，集**图生视频原地播放与定格抽帧**、**编号圈选局部改图与羽化像素锁**、**离线 BiRefNet 秒抠与自由摆位光影融合**、**画布内自由裁剪**、**画板分组框与九宫格审稿接触表**、**套图打包 ZIP** 及 **AI 原生画布工具集**于一体。

## 核心能力

- **五通道多引擎生图与画布内可视化配置**：
  - **OpenAI 兼容接口（开箱即用）**：点击右上角 `⚙ 通道` 即可配置接口地址、模型名与 API Key（密钥仅存本机 `0600` 权限，界面脱敏展示），支持文生图与参考图改图（`/images/generations` & `/images/edits`），默认内置 OpenAI GPT Image、火山豆包 Seedream、硅基流动 FLUX 三套预设并支持自由新增中转站。
  - **ChatGPT 网页端 & Gemini 网页端**：复用已登录的 `BrowserOS neo` 后台标签页直接生图并抓回原图落盘。
  - **GFlow & 本地 LocalAI**：支持 Nano Banana 3 原生 2K/4K 超分以及本地私有工作站生图。
- **🎬 一键图生视频 + 原地播放 + 定格抽帧回画布（v2.0）**：
  - 单选 1 张图（首帧）或双选 2 张图（首帧 + 尾帧）一键弹出极简视频浮条，支持 `Omni 1.2 Flash` / `Veo 3.1 Lite` / `Omni Flash`、`16:9` / `9:16` 与 `4s / 5s / 8s / 10s`；
  - 后端 `/file` 完整支持 HTTP `Range` 分片响应（206 Partial Content），视频卡片内置原生播放器流畅拖动进度条；
  - 选中视频节点一键 **`📸 定格抽帧`**，将任意暂停帧无损截取为高清 PNG 贴回画布并连出 `frame` 血缘线。
- **✂️ 离线秒抠透明底 + 自由摆位光影融合 + 羽化像素锁**：
  - 单图一键 `✂️ 抠图`（本地 BiRefNet 离线透明底 PNG，前景文字与 Logo 零重绘）；
  - 多图在画布自由摆位缩放后一键 `✨ 光影融合`，精准补齐接触阴影与环境融光；
  - 圈选局部改图支持 `🔒 像素保护`（未标注区域羽化回贴原图像素）并可一键切换对比原始生成版。
- **📐 画布内自由裁剪 + 🗂️ 画板分组框 + 🖼️ 审稿接触表 + 📦 导出 ZIP（v2.0）**：
  - 单图悬浮条新增 `📐 裁剪`，支持 `自由 / 1:1 / 3:4 / 4:3 / 16:9 / 9:16` 比例无损裁切并连出 `crop` 血缘线；
  - 多选节点一键 `🗂️ 建画板`（双击改名、拖标题栏带动框内所有素材一起移动）、`🖼️ 接触表`（毫秒级拼出带 `01 / 02` 编号的高清审稿网格大图）、`📦 导出 ZIP`（一键打包至下载目录并在访达显示）；
  - 右上角新增 `⊞ 整理` 按钮，一键网格对齐所有散落节点。
- **🧠 AI 原生画布工具集与增强 `/canvas` 命令（v2.0）**：
  - 后端提供 `/summary` 结构化画布摘要与 `/arrange` 自动网格排版，并在宿主支持时安全注册 `banana_canvas_inspect`、`banana_canvas_generate`、`banana_canvas_arrange` 三个原生工具；
  - 斜杠命令支持 `/canvas`、`/canvas gen <提示词>`、`/canvas batch [--aspects 1:1,3:4,16:9] <提示词>`、`/canvas list`、`/canvas arrange`、`/canvas status`。
- **点开图片即启画布 & 血缘卷帘对比**：注册 `documentPreviews` 与 `sidebar.right.tab.document` 接管常见图片格式，SVG 绘制全类型血缘连线，支持任意双图卷帘滑块对比。

## 维护脚本与测试

```bash
# 运行全部自动化测试
node --test ./test.mjs

# 只读检查本机 gflow-cli 的 Nano Banana 3 补丁状态
python3 ./scripts/apply-gflow-nano3-patch.py --check

# 若 gflow-cli 升级后补丁被覆盖，重新安全应用
python3 ./scripts/apply-gflow-nano3-patch.py --apply
```
