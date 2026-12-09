# dsh-banana-canvas

DeepSeek Harness (DSH) 多引擎无限画布插件，支持 **Nano Banana 3（GFlow）** / **Gemini 网页端** / **ChatGPT 网页端** / **OpenAI 兼容接口（GPT Image、火山豆包 Seedream、硅基流动 FLUX 及任意中转站）** / **本地 LocalAI** 五通道自由切换与智能接力，提供**右侧栏点开图片即刻启动画布**、编号圈选局部改图、血缘连线追踪、卷帘滑块对比与 2K/4K 超清放大。

## 核心能力

- **五通道多引擎生图与画布内可视化配置**：
  - **OpenAI 兼容接口（开箱即用）**：点击右上角 `⚙ 通道` 即可配置接口地址、模型名与 API Key（密钥仅存本机 `0600` 权限，界面脱敏展示），支持文生图与参考图改图（`/images/generations` & `/images/edits`），默认内置 OpenAI GPT Image、火山豆包 Seedream、硅基流动 FLUX 三套预设并支持自由新增中转站。
  - **ChatGPT 网页端 & Gemini 网页端**：复用已登录的 `BrowserOS neo` 后台标签页直接生图并抓回原图落盘。
  - **GFlow & 本地 LocalAI**：支持 Nano Banana 3 原生 2K/4K 超分以及本地私有工作站生图。

- **点开图片即启画布**：注册 `documentPreviews` 与 `sidebar.right.tab.document` 接管常见图片格式（`.png` / `.jpg` / `.jpeg` / `.webp` / `.gif` / `.bmp` / `.avif`），在右侧栏点开任意图片即可直接进入画布，自动定位已有节点或通过 `/upload` `localPath` 零拷贝直登并居中聚焦。
- **极简高级视觉布局**：取消厚重顶栏，改用左上/右上极简毛玻璃浮动胶囊，把 95% 空间留给画面；图片节点纯净圆角展示，选中后在正上方轻盈浮现工具胶囊（`✏️ 改图`、`⇄ 对比`、`✨ 超分`、`💬 对话`、`📂 访达`、`🗑️`）；底部悬浮 Gemini 风格创作胶囊，一行完成通道、模型、画幅、张数与思考强度配置。
- **聚焦圈选局部改图**：支持画笔、框选、箭头标注与自动 `①②③` 编号，右侧轻浮编号指令条，离屏合成像素对齐位置引导图并强约束严禁将红圈与编号绘制到成品图中。
- **血缘连线与卷帘对比**：SVG 绘制父子与参考图贝塞尔连线；支持子图对比父图或 Shift 多选任意双图卷帘滑块对比。
- **斜杠命令**：支持 `/canvas`、`/canvas gen <提示词>`、`/canvas status`。

## 维护脚本与测试

```bash
# 运行全部自动化测试
node --test ./test.mjs

# 只读检查本机 gflow-cli 的 Nano Banana 3 补丁状态
python3 ./scripts/apply-gflow-nano3-patch.py --check

# 若 gflow-cli 升级后补丁被覆盖，重新安全应用
python3 ./scripts/apply-gflow-nano3-patch.py --apply
```
