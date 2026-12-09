# dsh-banana-canvas

DeepSeek Harness (DSH) 极简无限画布插件，面向 **Nano Banana 3** / **Gemini 网页端** / **本地 LocalAI** 三通道智能接力生图，提供**右侧栏点开图片即刻启动画布**、编号圈选局部改图、血缘连线追踪、卷帘滑块对比与 2K/4K 超清放大。

## 核心能力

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
