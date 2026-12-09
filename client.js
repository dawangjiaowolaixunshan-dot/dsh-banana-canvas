window.__ModuleLoader__.load({
  id: "dsh-banana-canvas",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const name = "dsh-banana-canvas";
    const inject = ["slots"];

    const STYLE_ID = "dsh-banana-canvas-style";
    const OVERLAY_ROOT_ID = "dsh-banana-canvas-overlay-root";
    const BETTER_SIDEBAR_TAB_ID = "banana-canvas";
    const NATIVE_TAB_ID = "dsh-banana-canvas-tab";
    const NATIVE_TAB_KIND = "banana-canvas";

    const CIRCLED_NUMS = [
      "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩",
      "⑪", "⑫", "⑬", "⑭", "⑮", "⑯", "⑰", "⑱", "⑲", "⑳",
    ];

    const DEFAULT_MODELS = [
      { id: "nano3", label: "🍌 Banana 3 (原生 2K)", shortLabel: "Banana 3", maxRefs: 14 },
      { id: "nano2.1", label: "Banana 2.1", shortLabel: "Banana 2.1", maxRefs: 10 },
      { id: "nano-pro", label: "Banana Pro", shortLabel: "Banana Pro", maxRefs: 10 },
      { id: "nano2-lite", label: "Banana 2 Lite", shortLabel: "Banana 2 Lite", maxRefs: 3 },
    ];

    const ASPECT_OPTIONS = ["1:1", "16:9", "9:16", "4:3", "3:4"];
    const THINKING_OPTIONS = [
      { id: "", label: "思考: 默认" },
      { id: "low", label: "思考: 低" },
      { id: "medium", label: "思考: 中" },
      { id: "high", label: "思考: 高" },
    ];

    const PROVIDER_OPTIONS = [
      { id: "auto", label: "⚡ 智能接力", shortLabel: "智能接力", title: "GFlow 优先，满 60 张或限流自动无缝切换 Gemini 网页端" },
      { id: "gflow", label: "🍌 GFlow", shortLabel: "GFlow", title: "强制使用本机 GFlow 通道" },
      { id: "gemini-web", label: "🌐 Gemini 网页", shortLabel: "Gemini 网页", title: "经 BrowserOS neo 后台标签页使用 Gemini 网页端生图" },
      { id: "localai", label: "🖥️ 本地 LocalAI", shortLabel: "本地 LocalAI", title: "使用本机 LocalAI（Qwen 2.1 / NoctQ V4）离线生图" },
    ];

    const LOCALAI_PRESET_OPTIONS = [
      { id: "qwen21", label: "Qwen 2.1" },
      { id: "noctq", label: "NoctQ V4" },
    ];

    function formatProviderBadge(provider, model) {
      const p = String(provider || "").toLowerCase();
      const m = String(model || "").toLowerCase();
      if (p === "gemini-web") return "🌐 Gemini 网页";
      if (p === "localai") {
        if (m === "noctq" || m === "noctq-edit") return "🖥️ 本地 NoctQ V4";
        return "🖥️ 本地 Qwen2.1";
      }
      if (p === "gflow") {
        const spec = DEFAULT_MODELS.find((item) => item.id === m);
        return spec ? `${spec.shortLabel} · GFlow` : "Banana 3 · GFlow";
      }
      return "";
    }

    const QUICK_RECIPES = [
      { label: "棚拍质感", text: "商业影棚柔光箱布光，高级细腻材质纹理，干净纯色无缝背景，8K 细节锐利" },
      { label: "电影分镜", text: "电影级宽银幕构图，冷暖对比体积光，浅景深胶片质感，叙事氛围浓厚" },
      { label: "电商主图", text: "电商旗舰店产品主图，主体居中突出，自然桌面倒影与柔和投影，高端商业视觉" },
      { label: "去背景透明感", text: "纯白干净无杂物背景，产品边缘清晰锐利，无多余阴影，适合直接抠图排版" },
      { label: "局部换物", text: "保持画面构图、人物表情、光线和背景完全不变，仅自然替换指定物体" },
      { label: "赛博夜景", text: "雨夜霓虹反射，赛博朋克都市光影，青橙色调碰撞，高对比电影质感" },
    ];

    const ANNOT_COLORS = [
      { id: "#ef4444", label: "醒目红" },
      { id: "#facc15", label: "荧光黄" },
      { id: "#3b82f6", label: "电光蓝" },
      { id: "#22c55e", label: "翠绿" },
    ];

    function formatCircled(index) {
      if (index >= 1 && index <= CIRCLED_NUMS.length) return CIRCLED_NUMS[index - 1];
      return `(${index})`;
    }

    function getApiOrigin() {
      try {
        const boot = window.__DSH_BOOT__;
        if (boot && typeof boot.apiOrigin === "string" && boot.apiOrigin) return boot.apiOrigin.replace(/\/$/, "");
        if (boot && typeof boot.origin === "string" && boot.origin) return boot.origin.replace(/\/$/, "");
      } catch {}
      return typeof window !== "undefined" && window.location ? window.location.origin : "http://127.0.0.1";
    }

    function apiUrl(path) {
      return `${getApiOrigin()}${path}`;
    }

    function buildFileUrl(filePath) {
      if (!filePath) return "";
      if (/^(?:https?:|data:|blob:)/i.test(filePath)) return filePath;
      if (filePath.startsWith("/plugins/banana-canvas/file")) return apiUrl(filePath);
      return apiUrl(`/plugins/banana-canvas/file?path=${encodeURIComponent(filePath)}`);
    }

    function buildBezierPath(fromNode, toNode) {
      const fx = (Number(fromNode.x) || 0) + (Number(fromNode.cardWidth) || 280);
      const fy = (Number(fromNode.y) || 0) + (Number(fromNode.cardHeight) || 320) * 0.5;
      const tx = Number(toNode.x) || 0;
      const ty = (Number(toNode.y) || 0) + (Number(toNode.cardHeight) || 320) * 0.5;
      const dx = Math.max(64, Math.abs(tx - fx) * 0.45);
      return `M ${fx} ${fy} C ${fx + dx} ${fy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
    }

    function resolveReact() {
      try {
        const r = require("react");
        if (r && typeof r.createElement === "function") return r;
      } catch {}
      if (typeof window !== "undefined" && window.React && typeof window.React.createElement === "function") {
        return window.React;
      }
      return null;
    }

    let runtimeCtx = null;
    let runtimeBetterSidebar = null;
    let latestHeaderSessionId = "";
    let openOverlayHandler = null;

    function safeGetService(ctx, key) {
      try {
        return ctx?.[key] ?? ctx?.get?.(key) ?? null;
      } catch {
        return null;
      }
    }

    function detectCurrentSessionId() {
      try {
        const bsSid = runtimeBetterSidebar?.getSnapshot?.()?.sessionId;
        if (typeof bsSid === "string" && bsSid.trim()) return bsSid.trim();
      } catch {}
      try {
        const sr = safeGetService(runtimeCtx, "sidebarRight");
        const mounted = sr?.mounted;
        if (typeof mounted === "string" && mounted.trim()) return mounted.trim();
        if (typeof mounted?.getSnapshot === "function") {
          const snap = mounted.getSnapshot();
          if (typeof snap === "string" && snap.trim()) return snap.trim();
          if (typeof snap?.sessionId === "string" && snap.sessionId.trim()) return snap.sessionId.trim();
          if (typeof snap?.id === "string" && snap.id.trim()) return snap.id.trim();
        }
      } catch {}
      if (latestHeaderSessionId) return latestHeaderSessionId;
      if (typeof window !== "undefined") {
        try {
          const href = `${window.location.pathname || ""} ${window.location.search || ""} ${window.location.hash || ""}`;
          const m = href.match(/session-[0-9a-f]{8}-[0-9a-f-]{12,}/i) || href.match(/session-[a-z0-9_-]{8,}/i);
          if (m && m[0]) return m[0];
          const params = new URLSearchParams(window.location.search || "");
          const q = params.get("sessionId") || params.get("session");
          if (q && q.trim()) return q.trim();
        } catch {}
        try {
          const el = document.querySelector("[data-session-id]");
          const attr = el?.getAttribute?.("data-session-id");
          if (attr && attr.trim()) return attr.trim();
        } catch {}
      }
      return "default";
    }

    function openBananaCanvasEntry(preferredSessionId) {
      const sid = preferredSessionId || detectCurrentSessionId();
      // 1. 优先打开 dsh-better-sidebar 页签
      try {
        if (runtimeBetterSidebar && typeof runtimeBetterSidebar.openTab === "function") {
          runtimeBetterSidebar.openTab(BETTER_SIDEBAR_TAB_ID);
          return true;
        }
        if (runtimeBetterSidebar && typeof runtimeBetterSidebar.selectTab === "function") {
          runtimeBetterSidebar.selectTab(BETTER_SIDEBAR_TAB_ID);
          return true;
        }
      } catch {}
      // 2. 尝试打开原生 sidebarRight 页签
      try {
        const sr = safeGetService(runtimeCtx, "sidebarRight");
        if (sr && typeof sr.openTab === "function") {
          sr.openTab(NATIVE_TAB_KIND);
          return true;
        }
        if (sr && sid && typeof sr.openTabIn === "function") {
          sr.openTabIn(sid, NATIVE_TAB_KIND);
          return true;
        }
      } catch {}
      // 3. 兜底直接展开全屏画布浮层
      if (typeof openOverlayHandler === "function") {
        openOverlayHandler(sid);
        return true;
      }
      return false;
    }

    function insertTextIntoDshComposer(text) {
      if (typeof document === "undefined") return false;
      const candidates = [
        ...Array.from(document.querySelectorAll("textarea")),
        ...Array.from(document.querySelectorAll('[contenteditable="true"]')),
      ].filter((el) => {
        if (!el || el.closest(".dbc-root")) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 80 && rect.height > 20;
      });
      // 取页面最下方可见的输入区域（通常是主对话输入框）
      candidates.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
      const target = candidates[0];
      if (!target) return false;

      if (target.tagName === "TEXTAREA") {
        const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
        const prev = target.value || "";
        const next = prev ? `${prev}\n${text}` : text;
        if (proto && typeof proto.set === "function") {
          proto.set.call(target, next);
        } else {
          target.value = next;
        }
        target.focus();
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }

      target.focus();
      const prevText = target.innerText || "";
      const nextText = prevText ? `${prevText}\n${text}` : text;
      target.innerText = nextText;
      target.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
      return true;
    }

    async function copyImageToClipboard(imageUrl, fallbackPath) {
      try {
        if (navigator.clipboard && typeof window.ClipboardItem === "function") {
          const resp = await fetch(imageUrl);
          const blob = await resp.blob();
          const pngBlob = blob.type === "image/png" ? blob : await convertBlobToPng(blob);
          await navigator.clipboard.write([new window.ClipboardItem({ "image/png": pngBlob })]);
          return { ok: true, mode: "image" };
        }
      } catch {}
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && fallbackPath) {
          await navigator.clipboard.writeText(fallbackPath);
          return { ok: true, mode: "path" };
        }
      } catch {}
      return { ok: false };
    }

    function convertBlobToPng(blob) {
      return new Promise((resolvePromise, rejectPromise) => {
        const img = new Image();
        const url = URL.createObjectURL(blob);
        img.onload = () => {
          try {
            const c = document.createElement("canvas");
            c.width = img.naturalWidth || img.width;
            c.height = img.naturalHeight || img.height;
            c.getContext("2d").drawImage(img, 0, 0);
            c.toBlob((out) => {
              URL.revokeObjectURL(url);
              if (out) resolvePromise(out);
              else rejectPromise(new Error("转换 PNG 失败"));
            }, "image/png");
          } catch (e) {
            URL.revokeObjectURL(url);
            rejectPromise(e);
          }
        };
        img.onerror = (e) => {
          URL.revokeObjectURL(url);
          rejectPromise(e);
        };
        img.src = url;
      });
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolvePromise, rejectPromise) => {
        const reader = new FileReader();
        reader.onload = () => resolvePromise(String(reader.result || ""));
        reader.onerror = () => rejectPromise(new Error("读取图片文件失败"));
        reader.readAsDataURL(file);
      });
    }

    const CSS = `
.dbc-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 420px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--dsw-alias-bg-base, #11131a);
  color: var(--dsw-alias-label-primary, var(--dsw-alias-text-primary, #eef2f7));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
  font-size: 12.5px;
  user-select: none;
}
.dbc-root--fullscreen {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483640 !important;
  width: 100vw !important;
  height: 100vh !important;
}
.dbc-topbar {
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, #181b25) 86%, transparent);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(148, 163, 184, 0.16));
}
.dbc-topbar-left, .dbc-topbar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dbc-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}
.dbc-pill-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  background: rgba(250, 204, 21, 0.14);
  color: #eab308;
  border: 1px solid rgba(250, 204, 21, 0.34);
  white-space: nowrap;
}
.dbc-status-capsule {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.24));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-3, #202432) 86%, transparent);
  color: var(--dsw-alias-label-primary, #e2e8f0);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dbc-status-capsule:hover {
  border-color: rgba(250, 204, 21, 0.55);
  background: rgba(250, 204, 21, 0.1);
}
.dbc-status-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dbc-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
  flex: none;
}
.dbc-dot--on {
  background: #22c55e;
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.75);
}
.dbc-dot--off {
  background: #64748b;
  opacity: 0.75;
}
.dbc-quota-pill {
  padding: 1px 6px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  font-weight: 700;
  background: rgba(250, 204, 21, 0.16);
  color: #facc15;
}
.dbc-quota-pill--warn {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}
.dbc-provider-bar {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #0e1017) 72%, transparent);
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.22));
}
.dbc-provider-btn {
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #cbd5e1);
  border-radius: 7px;
  padding: 3px 8px;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;
}
.dbc-provider-btn:hover {
  background: rgba(148, 163, 184, 0.16);
  color: #f8fafc;
}
.dbc-provider-btn--active {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.28), rgba(250, 204, 21, 0.24));
  color: #facc15;
  box-shadow: inset 0 0 0 1px rgba(250, 204, 21, 0.48);
}
.dbc-node-badges-bottom {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 8px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  pointer-events: none;
}
.dbc-node-provider-badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(15, 18, 26, 0.82);
  color: #e2e8f0;
  border: 1px solid rgba(148, 163, 184, 0.34);
  font-size: 10px;
  font-weight: 600;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  white-space: nowrap;
}
.dbc-node-fallback-badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.94), rgba(234, 179, 8, 0.94));
  color: #18140a;
  font-size: 10px;
  font-weight: 800;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.32);
  white-space: nowrap;
  pointer-events: auto;
}
.dbc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.24));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-3, #202432) 84%, transparent);
  color: var(--dsw-alias-label-primary, inherit);
  border-radius: 8px;
  padding: 4px 9px;
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
}
.dbc-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(148, 163, 184, 0.2));
}
.dbc-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.dbc-btn--primary {
  background: linear-gradient(135deg, #f59e0b, #eab308);
  color: #18140a;
  border-color: rgba(250, 204, 21, 0.6);
  font-weight: 700;
}
.dbc-btn--primary:hover {
  background: linear-gradient(135deg, #fbbf24, #facc15);
}
.dbc-btn--danger {
  color: #f87171;
  border-color: rgba(248, 113, 113, 0.38);
  background: rgba(239, 68, 68, 0.12);
}
.dbc-btn--active {
  border-color: rgba(250, 204, 21, 0.65);
  background: rgba(250, 204, 21, 0.16);
  color: #facc15;
}
.dbc-header-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.26));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.1)) 90%, transparent);
  color: var(--dsw-alias-label-primary, inherit);
  border-radius: 8px;
  padding: 3px 9px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.dbc-header-trigger:hover {
  background: rgba(250, 204, 21, 0.16);
  border-color: rgba(250, 204, 21, 0.5);
}
.dbc-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  cursor: grab;
  background-image: radial-gradient(circle, rgba(148, 163, 184, 0.24) 1.2px, transparent 1.2px);
}
.dbc-stage--panning {
  cursor: grabbing;
}
.dbc-stage--dragover {
  outline: 2px dashed #facc15;
  outline-offset: -8px;
}
.dbc-world {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.dbc-edges-svg {
  position: absolute;
  left: -4000px;
  top: -4000px;
  width: 12000px;
  height: 12000px;
  overflow: visible;
  pointer-events: none;
}
.dbc-edge-path {
  fill: none;
  stroke-width: 2.4;
  pointer-events: stroke;
  cursor: pointer;
  transition: stroke-width 0.15s ease, opacity 0.15s ease;
}
.dbc-edge-path:hover {
  stroke-width: 4;
  opacity: 1 !important;
}
.dbc-edge-tooltip {
  position: absolute;
  z-index: 35;
  max-width: 280px;
  padding: 7px 10px;
  border-radius: 9px;
  background: rgba(17, 20, 28, 0.94);
  color: #f8fafc;
  border: 1px solid rgba(250, 204, 21, 0.35);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
  font-size: 11.5px;
  line-height: 1.45;
  pointer-events: none;
}
.dbc-node {
  position: absolute;
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-2, #1a1d28);
  border: 1.5px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.22));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.26);
  overflow: visible;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.dbc-node--selected {
  border-color: #facc15;
  box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.28), 0 16px 36px rgba(0, 0, 0, 0.35);
}
.dbc-node-img-wrap {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: 12.5px 12.5px 0 0;
  background: #0d0f15;
}
.dbc-node-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}
.dbc-node-ref-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 3;
  padding: 2px 8px;
  border-radius: 999px;
  background: linear-gradient(135deg, #f59e0b, #facc15);
  color: #18140a;
  font-size: 11px;
  font-weight: 800;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.32);
}
.dbc-node-scale-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 3;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.9);
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 700;
}
.dbc-node-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 46px;
  padding: 6px 10px;
  box-sizing: border-box;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(148, 163, 184, 0.14));
}
.dbc-node-title {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dbc-node-sub {
  font-size: 10.5px;
  opacity: 0.65;
  white-space: nowrap;
}
.dbc-node-toolbar {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 30;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 7px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-bg-elevated, #181b25) 94%, transparent);
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.28));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  white-space: nowrap;
}
.dbc-node-toolbar button {
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary, #f1f5f9);
  border-radius: 7px;
  padding: 4px 7px;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.dbc-node-toolbar button:hover {
  background: rgba(250, 204, 21, 0.18);
  color: #facc15;
}
.dbc-node-toolbar button.dbc-tb-danger:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}
.dbc-placeholder {
  position: absolute;
  border-radius: 14px;
  border: 1.5px dashed rgba(250, 204, 21, 0.65);
  background: linear-gradient(135deg, rgba(250, 204, 21, 0.08), rgba(59, 130, 246, 0.08));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 18px;
  box-sizing: border-box;
  text-align: center;
  animation: dbcBreath 1.8s ease-in-out infinite;
}
@keyframes dbcBreath {
  0%, 100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.18); }
  50% { box-shadow: 0 0 0 10px rgba(250, 204, 21, 0.04); }
}
.dbc-spinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2.5px solid rgba(250, 204, 21, 0.24);
  border-top-color: #facc15;
  animation: dbcSpin 0.85s linear infinite;
}
@keyframes dbcSpin {
  to { transform: rotate(360deg); }
}
.dbc-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  pointer-events: none;
  opacity: 0.72;
  text-align: center;
  padding: 24px;
}
.dbc-empty-title {
  font-size: 16px;
  font-weight: 700;
}
.dbc-empty-sub {
  font-size: 12px;
  max-width: 360px;
  line-height: 1.6;
}
.dbc-composer-wrap {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  z-index: 25;
  width: min(760px, calc(100% - 24px));
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--dsw-alias-bg-elevated, #161922) 90%, transparent);
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.26));
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}
.dbc-recipes {
  display: flex;
  align-items: center;
  gap: 5px;
  overflow-x: auto;
  padding-bottom: 1px;
}
.dbc-recipe-chip {
  flex: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.22));
  background: rgba(148, 163, 184, 0.08);
  color: inherit;
  border-radius: 999px;
  padding: 2px 9px;
  font-size: 11px;
  cursor: pointer;
}
.dbc-recipe-chip:hover {
  border-color: rgba(250, 204, 21, 0.55);
  background: rgba(250, 204, 21, 0.14);
  color: #facc15;
}
.dbc-composer-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.dbc-textarea {
  flex: 1 1 auto;
  min-height: 38px;
  max-height: 110px;
  resize: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.24));
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #0e1017) 75%, transparent);
  color: var(--dsw-alias-label-primary, #f8fafc);
  padding: 8px 10px;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.45;
  outline: none;
}
.dbc-textarea:focus {
  border-color: rgba(250, 204, 21, 0.65);
}
.dbc-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dbc-select {
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.24));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-3, #202432);
  color: var(--dsw-alias-label-primary, #f8fafc);
  padding: 4px 8px;
  font: inherit;
  font-size: 11.5px;
  outline: none;
  cursor: pointer;
}
.dbc-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483645;
  background: rgba(6, 8, 14, 0.76);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
}
.dbc-modal {
  width: min(1160px, 95vw);
  height: min(840px, 92vh);
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-layer-2, #161923);
  color: var(--dsw-alias-label-primary, #f8fafc);
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.28));
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.55);
}
.dbc-modal--compact {
  width: min(520px, 94vw);
  height: auto;
  max-height: 86vh;
}
.dbc-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(148, 163, 184, 0.16));
}
.dbc-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.dbc-annot-canvas-area {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0c0e14;
  padding: 16px;
  overflow: auto;
}
.dbc-annot-canvas-box {
  position: relative;
  display: inline-block;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.48);
  border-radius: 10px;
  overflow: hidden;
}
.dbc-annot-side {
  width: 310px;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-left: 1px solid var(--dsw-alias-border-l1, rgba(148, 163, 184, 0.16));
  overflow-y: auto;
  background: var(--dsw-alias-bg-layer-1, #131620);
}
.dbc-annot-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid rgba(148, 163, 184, 0.18);
}
.dbc-annot-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 700;
  font-size: 12px;
}
.dbc-input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.24));
  border-radius: 8px;
  background: rgba(10, 12, 18, 0.65);
  color: inherit;
  padding: 6px 8px;
  font: inherit;
  font-size: 12px;
  outline: none;
}
.dbc-input:focus {
  border-color: rgba(250, 204, 21, 0.65);
}
.dbc-compare-stage {
  position: relative;
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a0c12;
  padding: 16px;
  overflow: hidden;
}
.dbc-compare-frame {
  position: relative;
  max-width: 100%;
  max-height: 100%;
  border-radius: 12px;
  overflow: hidden;
  user-select: none;
  cursor: ew-resize;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.5);
}
.dbc-compare-frame img {
  display: block;
  max-width: min(960px, 86vw);
  max-height: 74vh;
  object-fit: contain;
  pointer-events: none;
}
.dbc-compare-after {
  position: absolute;
  inset: 0;
}
.dbc-compare-after img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.dbc-compare-divider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #facc15;
  box-shadow: 0 0 12px rgba(250, 204, 21, 0.8);
  pointer-events: none;
}
.dbc-compare-knob {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #facc15;
  color: #18140a;
  font-weight: 800;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}
.dbc-compare-tag {
  position: absolute;
  top: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(15, 18, 26, 0.82);
  color: #f8fafc;
  font-size: 11.5px;
  font-weight: 600;
  pointer-events: none;
}
.dbc-toast {
  position: absolute;
  top: 54px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(18, 21, 30, 0.94);
  color: #f8fafc;
  border: 1px solid rgba(250, 204, 21, 0.45);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
  font-size: 12px;
  font-weight: 500;
  pointer-events: none;
}
`;

    function ensureStyles() {
      if (typeof document === "undefined") return;
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    function drawArrow(ctx2d, x1, y1, x2, y2, width) {
      const headLen = Math.max(14, width * 3.5);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx2d.beginPath();
      ctx2d.moveTo(x1, y1);
      ctx2d.lineTo(x2, y2);
      ctx2d.stroke();
      ctx2d.beginPath();
      ctx2d.moveTo(x2, y2);
      ctx2d.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx2d.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx2d.closePath();
      ctx2d.fill();
    }

    function drawCircledBadge(ctx2d, x, y, index, radius = 16) {
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.arc(x, y, radius, 0, Math.PI * 2);
      ctx2d.fillStyle = "#ef4444";
      ctx2d.fill();
      ctx2d.lineWidth = Math.max(2, radius * 0.16);
      ctx2d.strokeStyle = "#ffffff";
      ctx2d.stroke();
      ctx2d.fillStyle = "#ffffff";
      ctx2d.font = `700 ${Math.round(radius * 1.1)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx2d.textAlign = "center";
      ctx2d.textBaseline = "middle";
      ctx2d.fillText(String(index), x, y + 1);
      ctx2d.restore();
    }

    function renderAnnotationsOnCanvas(ctx2d, annotations, scaleFactor = 1) {
      for (const item of annotations) {
        ctx2d.save();
        ctx2d.strokeStyle = item.color || "#ef4444";
        ctx2d.fillStyle = item.color || "#ef4444";
        ctx2d.lineWidth = (item.strokeWidth || 6) * scaleFactor;
        ctx2d.lineCap = "round";
        ctx2d.lineJoin = "round";

        if (item.tool === "brush" && Array.isArray(item.points) && item.points.length > 0) {
          ctx2d.globalAlpha = 0.58;
          ctx2d.beginPath();
          ctx2d.moveTo(item.points[0].x * scaleFactor, item.points[0].y * scaleFactor);
          for (let i = 1; i < item.points.length; i++) {
            ctx2d.lineTo(item.points[i].x * scaleFactor, item.points[i].y * scaleFactor);
          }
          ctx2d.stroke();
          ctx2d.globalAlpha = 1;
          drawCircledBadge(
            ctx2d,
            item.points[0].x * scaleFactor,
            item.points[0].y * scaleFactor,
            item.index,
            15 * scaleFactor,
          );
        } else if (item.tool === "rect" && item.box) {
          const rx = item.box.x * scaleFactor;
          const ry = item.box.y * scaleFactor;
          const rw = item.box.w * scaleFactor;
          const rh = item.box.h * scaleFactor;
          ctx2d.fillStyle = `${item.color || "#ef4444"}26`;
          ctx2d.fillRect(rx, ry, rw, rh);
          ctx2d.strokeRect(rx, ry, rw, rh);
          drawCircledBadge(ctx2d, rx, ry, item.index, 15 * scaleFactor);
        } else if (item.tool === "arrow" && item.start && item.end) {
          drawArrow(
            ctx2d,
            item.start.x * scaleFactor,
            item.start.y * scaleFactor,
            item.end.x * scaleFactor,
            item.end.y * scaleFactor,
            (item.strokeWidth || 6) * scaleFactor,
          );
          drawCircledBadge(
            ctx2d,
            item.start.x * scaleFactor,
            item.start.y * scaleFactor,
            item.index,
            15 * scaleFactor,
          );
        } else if (item.tool === "text" && item.pos) {
          const tx = item.pos.x * scaleFactor;
          const ty = item.pos.y * scaleFactor;
          drawCircledBadge(ctx2d, tx, ty, item.index, 15 * scaleFactor);
          if (item.label) {
            ctx2d.font = `700 ${Math.round(15 * scaleFactor)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
            const pad = 6 * scaleFactor;
            const tw = ctx2d.measureText(item.label).width;
            ctx2d.fillStyle = "rgba(15, 18, 28, 0.86)";
            ctx2d.fillRect(tx + 18 * scaleFactor, ty - 12 * scaleFactor, tw + pad * 2, 24 * scaleFactor);
            ctx2d.fillStyle = "#ffffff";
            ctx2d.textAlign = "left";
            ctx2d.textBaseline = "middle";
            ctx2d.fillText(item.label, tx + 18 * scaleFactor + pad, ty);
          }
        }
        ctx2d.restore();
      }
    }

    function createBananaCanvasComponent() {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function") return null;
      const { useState, useEffect, useRef, useMemo, useCallback } = React;
      const h = React.createElement;

      function AnnotationStudioModal({ node, extraRefNodes, onClose, onSubmit }) {
        const [tool, setTool] = useState("brush");
        const [color, setColor] = useState("#ef4444");
        const [strokeWidth, setStrokeWidth] = useState(14);
        const [annotations, setAnnotations] = useState([]);
        const [globalPrompt, setGlobalPrompt] = useState("");
        const [includeExtraRefs, setIncludeExtraRefs] = useState(extraRefNodes.length > 0);
        const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
        const [displaySize, setDisplaySize] = useState({ w: 640, h: 640 });
        const [submitting, setSubmitting] = useState(false);

        const imgRef = useRef(null);
        const canvasRef = useRef(null);
        const draftRef = useRef(null);

        const imageSrc = buildFileUrl(node.imagePath || node.url);

        const redraw = useCallback(
          (list, draft) => {
            const cvs = canvasRef.current;
            if (!cvs) return;
            const ctx2d = cvs.getContext("2d");
            ctx2d.clearRect(0, 0, cvs.width, cvs.height);
            const all = draft ? [...list, draft] : list;
            renderAnnotationsOnCanvas(ctx2d, all, 1);
          },
          [],
        );

        useEffect(() => {
          redraw(annotations, draftRef.current);
        }, [annotations, displaySize, redraw]);

        useEffect(() => {
          const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
              e.preventDefault();
              setAnnotations((prev) => prev.slice(0, -1).map((a, idx) => ({ ...a, index: idx + 1 })));
            } else if (e.key === "Escape") {
              onClose();
            }
          };
          window.addEventListener("keydown", onKey);
          return () => window.removeEventListener("keydown", onKey);
        }, [onClose]);

        const handleImageLoad = (e) => {
          const el = e.currentTarget;
          const nw = el.naturalWidth || 1024;
          const nh = el.naturalHeight || 1024;
          setImgSize({ w: nw, h: nh });
          const maxW = Math.min(740, window.innerWidth * 0.56);
          const maxH = Math.min(640, window.innerHeight * 0.68);
          const scale = Math.min(maxW / nw, maxH / nh, 1);
          setDisplaySize({
            w: Math.max(220, Math.round(nw * scale)),
            h: Math.max(220, Math.round(nh * scale)),
          });
        };

        const getPoint = (e) => {
          const rect = canvasRef.current.getBoundingClientRect();
          return {
            x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
            y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
          };
        };

        const onPointerDown = (e) => {
          if (e.button !== 0) return;
          const pt = getPoint(e);
          const nextIndex = annotations.length + 1;
          if (tool === "text") {
            const label = window.prompt(`输入 ${formatCircled(nextIndex)} 位置标注文字（也可留空后在右侧填写指令）：`, "");
            if (label === null) return;
            setAnnotations((prev) => [
              ...prev,
              {
                id: `ann-${Date.now()}`,
                index: prev.length + 1,
                tool: "text",
                color,
                strokeWidth,
                pos: pt,
                label: label.trim(),
                instruction: label.trim(),
              },
            ]);
            return;
          }
          e.currentTarget.setPointerCapture?.(e.pointerId);
          if (tool === "brush") {
            draftRef.current = {
              id: `ann-${Date.now()}`,
              index: nextIndex,
              tool: "brush",
              color,
              strokeWidth,
              points: [pt],
              instruction: "",
            };
          } else if (tool === "rect") {
            draftRef.current = {
              id: `ann-${Date.now()}`,
              index: nextIndex,
              tool: "rect",
              color,
              strokeWidth: Math.max(3, Math.round(strokeWidth * 0.35)),
              start: pt,
              box: { x: pt.x, y: pt.y, w: 0, h: 0 },
              instruction: "",
            };
          } else if (tool === "arrow") {
            draftRef.current = {
              id: `ann-${Date.now()}`,
              index: nextIndex,
              tool: "arrow",
              color,
              strokeWidth: Math.max(4, Math.round(strokeWidth * 0.45)),
              start: pt,
              end: pt,
              instruction: "",
            };
          }
          redraw(annotations, draftRef.current);
        };

        const onPointerMove = (e) => {
          if (!draftRef.current) return;
          const pt = getPoint(e);
          const d = draftRef.current;
          if (d.tool === "brush") {
            d.points.push(pt);
          } else if (d.tool === "rect") {
            d.box = {
              x: Math.min(d.start.x, pt.x),
              y: Math.min(d.start.y, pt.y),
              w: Math.abs(pt.x - d.start.x),
              h: Math.abs(pt.y - d.start.y),
            };
          } else if (d.tool === "arrow") {
            d.end = pt;
          }
          redraw(annotations, d);
        };

        const onPointerUp = () => {
          if (!draftRef.current) return;
          const finished = draftRef.current;
          draftRef.current = null;
          const valid =
            (finished.tool === "brush" && finished.points.length >= 2) ||
            (finished.tool === "rect" && finished.box.w >= 6 && finished.box.h >= 6) ||
            (finished.tool === "arrow" &&
              Math.hypot(finished.end.x - finished.start.x, finished.end.y - finished.start.y) >= 8);
          if (valid) {
            setAnnotations((prev) => [...prev, { ...finished, index: prev.length + 1 }]);
          } else {
            redraw(annotations, null);
          }
        };

        const handleConfirm = async () => {
          if (annotations.length === 0 && !globalPrompt.trim()) {
            window.alert("请先在图上圈选标注至少一处修改位置，或填写整体改图说明。");
            return;
          }
          setSubmitting(true);
          try {
            const imgEl = imgRef.current;
            const outW = imgSize.w || displaySize.w;
            const outH = imgSize.h || displaySize.h;
            const off = document.createElement("canvas");
            off.width = outW;
            off.height = outH;
            const octx = off.getContext("2d");
            octx.drawImage(imgEl, 0, 0, outW, outH);
            const scaleFactor = outW / displaySize.w;
            renderAnnotationsOnCanvas(octx, annotations, scaleFactor);
            const annotatedImageDataUrl = off.toDataURL("image/png");
            await onSubmit({
              annotatedImageDataUrl,
              annotations: annotations.map((a) => ({
                index: a.index,
                tool: a.tool,
                label: a.label || "",
                instruction: a.instruction || a.label || "",
              })),
              prompt: globalPrompt.trim(),
              includeExtraRefs,
            });
            onClose();
          } finally {
            setSubmitting(false);
          }
        };

        return h(
          "div",
          { className: "dbc-modal-backdrop", onClick: (e) => e.target === e.currentTarget && onClose() },
          h(
            "div",
            { className: "dbc-modal" },
            h(
              "div",
              { className: "dbc-modal-head" },
              h(
                "div",
                { className: "dbc-topbar-left" },
                h("span", { style: { fontWeight: 700, fontSize: "13.5px" } }, "✏️ 编号圈选局部改图工作台"),
                h("button", { className: `dbc-btn ${tool === "brush" ? "dbc-btn--active" : ""}`, onClick: () => setTool("brush") }, "🖌 画笔涂抹"),
                h("button", { className: `dbc-btn ${tool === "rect" ? "dbc-btn--active" : ""}`, onClick: () => setTool("rect") }, "▢ 矩形框选"),
                h("button", { className: `dbc-btn ${tool === "arrow" ? "dbc-btn--active" : ""}`, onClick: () => setTool("arrow") }, "↗ 箭头指向"),
                h("button", { className: `dbc-btn ${tool === "text" ? "dbc-btn--active" : ""}`, onClick: () => setTool("text") }, "T 文字标注"),
                h(
                  "div",
                  { style: { display: "inline-flex", gap: "4px", marginLeft: "4px" } },
                  ANNOT_COLORS.map((c) =>
                    h("button", {
                      key: c.id,
                      title: c.label,
                      onClick: () => setColor(c.id),
                      style: {
                        width: "18px",
                        height: "18px",
                        borderRadius: "50%",
                        background: c.id,
                        border: color === c.id ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.3)",
                        cursor: "pointer",
                      },
                    }),
                  ),
                ),
                h("input", {
                  type: "range",
                  min: 4,
                  max: 36,
                  value: strokeWidth,
                  title: "画笔粗细",
                  onChange: (e) => setStrokeWidth(Number(e.target.value)),
                  style: { width: "74px" },
                }),
              ),
              h(
                "div",
                { className: "dbc-topbar-right" },
                h(
                  "button",
                  {
                    className: "dbc-btn",
                    disabled: annotations.length === 0,
                    onClick: () =>
                      setAnnotations((prev) => prev.slice(0, -1).map((a, idx) => ({ ...a, index: idx + 1 }))),
                  },
                  "↩ 撤销",
                ),
                h(
                  "button",
                  {
                    className: "dbc-btn",
                    disabled: annotations.length === 0,
                    onClick: () => setAnnotations([]),
                  },
                  "清空",
                ),
                h("button", { className: "dbc-btn", onClick: onClose }, "✕ 关闭"),
              ),
            ),
            h(
              "div",
              { className: "dbc-modal-body" },
              h(
                "div",
                { className: "dbc-annot-canvas-area" },
                h(
                  "div",
                  {
                    className: "dbc-annot-canvas-box",
                    style: { width: `${displaySize.w}px`, height: `${displaySize.h}px` },
                  },
                  h("img", {
                    ref: imgRef,
                    src: imageSrc,
                    crossOrigin: "anonymous",
                    onLoad: handleImageLoad,
                    style: {
                      width: `${displaySize.w}px`,
                      height: `${displaySize.h}px`,
                      display: "block",
                      pointerEvents: "none",
                    },
                  }),
                  h("canvas", {
                    ref: canvasRef,
                    width: displaySize.w,
                    height: displaySize.h,
                    onPointerDown,
                    onPointerMove,
                    onPointerUp,
                    style: {
                      position: "absolute",
                      inset: 0,
                      width: `${displaySize.w}px`,
                      height: `${displaySize.h}px`,
                      cursor: "crosshair",
                    },
                  }),
                ),
              ),
              h(
                "div",
                { className: "dbc-annot-side" },
                h(
                  "div",
                  { style: { fontSize: "12px", opacity: 0.78, lineHeight: 1.5 } },
                  "在左侧原图上直接涂抹、框选或画箭头，系统会自动生成 ①②③ 编号；所有红圈与编号仅作位置引导，不会出现在成品图中。",
                ),
                annotations.length === 0
                  ? h(
                      "div",
                      {
                        style: {
                          padding: "16px 10px",
                          textAlign: "center",
                          opacity: 0.6,
                          border: "1px dashed rgba(148,163,184,0.28)",
                          borderRadius: "10px",
                        },
                      },
                      "尚未添加标注，请在左侧图面圈出需要修改的部位",
                    )
                  : annotations.map((ann) =>
                      h(
                        "div",
                        { key: ann.id, className: "dbc-annot-item" },
                        h(
                          "div",
                          { className: "dbc-annot-item-head" },
                          h("span", null, `${formatCircled(ann.index)} 局部修改要求`),
                          h(
                            "button",
                            {
                              className: "dbc-btn dbc-btn--danger",
                              style: { padding: "1px 6px", fontSize: "10.5px" },
                              onClick: () =>
                                setAnnotations((prev) =>
                                  prev.filter((x) => x.id !== ann.id).map((x, idx) => ({ ...x, index: idx + 1 })),
                                ),
                            },
                            "删除",
                          ),
                        ),
                        h("input", {
                          className: "dbc-input",
                          placeholder: `例如：${formatCircled(ann.index)} 换成手拿冰美式咖啡`,
                          value: ann.instruction,
                          onChange: (e) => {
                            const val = e.target.value;
                            setAnnotations((prev) =>
                              prev.map((x) => (x.id === ann.id ? { ...x, instruction: val } : x)),
                            );
                          },
                        }),
                      ),
                    ),
                h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "6px", marginTop: "auto" } },
                  h("div", { style: { fontWeight: 600, fontSize: "12px" } }, "整体补充要求（可选）"),
                  h("textarea", {
                    className: "dbc-textarea",
                    rows: 3,
                    placeholder: "例如：保持原有棚拍光影和肤色质感，细节自然融合",
                    value: globalPrompt,
                    onChange: (e) => setGlobalPrompt(e.target.value),
                  }),
                  extraRefNodes.length > 0
                    ? h(
                        "label",
                        { style: { display: "flex", alignItems: "center", gap: "6px", fontSize: "11.5px", cursor: "pointer" } },
                        h("input", {
                          type: "checkbox",
                          checked: includeExtraRefs,
                          onChange: (e) => setIncludeExtraRefs(e.target.checked),
                        }),
                        `同时附带画布中另外 ${extraRefNodes.length} 张参考图`,
                      )
                    : null,
                  h(
                    "button",
                    {
                      className: "dbc-btn dbc-btn--primary",
                      style: { padding: "9px 14px", fontSize: "13px" },
                      disabled: submitting,
                      onClick: handleConfirm,
                    },
                    submitting ? "正在合成引导图…" : "🍌 立即精准改图",
                  ),
                ),
              ),
            ),
          ),
        );
      }

      function CompareModal({ beforeNode, afterNode, onClose }) {
        const [split, setSplit] = useState(50);
        const frameRef = useRef(null);
        const draggingRef = useRef(false);

        const updateFromEvent = (clientX) => {
          const rect = frameRef.current?.getBoundingClientRect();
          if (!rect || rect.width <= 0) return;
          const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
          setSplit(pct);
        };

        useEffect(() => {
          const onMove = (e) => {
            if (draggingRef.current) updateFromEvent(e.clientX);
          };
          const onUp = () => {
            draggingRef.current = false;
          };
          const onKey = (e) => {
            if (e.key === "Escape") onClose();
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("keydown", onKey);
          return () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("keydown", onKey);
          };
        }, [onClose]);

        return h(
          "div",
          { className: "dbc-modal-backdrop", onClick: (e) => e.target === e.currentTarget && onClose() },
          h(
            "div",
            { className: "dbc-modal" },
            h(
              "div",
              { className: "dbc-modal-head" },
              h("span", { style: { fontWeight: 700 } }, "⇄ 卷帘滑块对比（拖动中线实时查看前后变化）"),
              h("button", { className: "dbc-btn", onClick: onClose }, "✕ 关闭"),
            ),
            h(
              "div",
              { className: "dbc-compare-stage" },
              h(
                "div",
                {
                  ref: frameRef,
                  className: "dbc-compare-frame",
                  onPointerDown: (e) => {
                    draggingRef.current = true;
                    updateFromEvent(e.clientX);
                  },
                },
                h("img", { src: buildFileUrl(beforeNode.imagePath || beforeNode.url), alt: "改图前" }),
                h(
                  "div",
                  {
                    className: "dbc-compare-after",
                    style: { clipPath: `inset(0 0 0 ${split}%)` },
                  },
                  h("img", { src: buildFileUrl(afterNode.imagePath || afterNode.url), alt: "改图后" }),
                ),
                h("div", { className: "dbc-compare-tag", style: { left: "12px" } }, `原图 · ${beforeNode.title || "Before"}`),
                h("div", { className: "dbc-compare-tag", style: { right: "12px" } }, `成品 · ${afterNode.title || "After"}`),
                h(
                  "div",
                  { className: "dbc-compare-divider", style: { left: `${split}%` } },
                  h("div", { className: "dbc-compare-knob" }, "⇄"),
                ),
              ),
            ),
          ),
        );
      }

      function SettingsModal({ settings, health, onSave, onClose }) {
        const [projectId, setProjectId] = useState(settings.projectId ?? "");
        const [workspaceDir, setWorkspaceDir] = useState(settings.workspaceDir ?? "");
        return h(
          "div",
          { className: "dbc-modal-backdrop", onClick: (e) => e.target === e.currentTarget && onClose() },
          h(
            "div",
            { className: "dbc-modal dbc-modal--compact" },
            h(
              "div",
              { className: "dbc-modal-head" },
              h("span", { style: { fontWeight: 700 } }, "⚙️ Banana 画布设置"),
              h("button", { className: "dbc-btn", onClick: onClose }, "✕"),
            ),
            h(
              "div",
              { style: { padding: "14px", display: "flex", flexDirection: "column", gap: "12px" } },
              h(
                "div",
                {
                  style: {
                    padding: "10px 12px",
                    borderRadius: "10px",
                    background: "rgba(148,163,184,0.08)",
                    border: "1px solid rgba(148,163,184,0.18)",
                    lineHeight: 1.6,
                  },
                },
                h("div", { style: { fontWeight: 700 } }, `GFlow 引擎：${health?.providers?.gflow?.ok ?? health?.ok ? "✅ 已就绪" : "⚠️ 未就绪"}（今日 ${health?.providers?.gflow?.dailyCount ?? health?.usage?.gflow ?? 0}/${health?.providers?.gflow?.dailyLimit ?? health?.usage?.gflowLimit ?? 60}）`),
                h("div", { style: { fontSize: "11.5px", opacity: 0.78 } }, `Gemini 网页端：${health?.providers?.geminiWeb?.ok ? `✅ 在线（${health.providers.geminiWeb.latencyMs || 0}ms）` : "⚠️ 离线"} · 今日 ${health?.providers?.geminiWeb?.dailyCount ?? 0} 张`),
                h("div", { style: { fontSize: "11.5px", opacity: 0.78 } }, `本地 LocalAI：${health?.providers?.localai?.ok ? "✅ 已就绪" : "⚠️ 未就绪"} · 今日 ${health?.providers?.localai?.dailyCount ?? 0} 张`),
                h("div", { style: { fontSize: "11.5px", opacity: 0.72 } }, `GFlow 路径：${health?.gflowPath || "/Users/leidai/.local/bin/gflow"}${health?.version ? `（${health.version}）` : ""}`),
              ),
              h(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "5px" } },
                h("label", { style: { fontWeight: 600 } }, "Google Flow 项目 ID（留空则自动新建临时项目）"),
                h("input", {
                  className: "dbc-input",
                  value: projectId,
                  placeholder: "395f0fb0-0109-4e07-9d58-7fa40c07099d",
                  onChange: (e) => setProjectId(e.target.value),
                }),
              ),
              h(
                "div",
                { style: { display: "flex", flexDirection: "column", gap: "5px" } },
                h("label", { style: { fontWeight: 600 } }, "一键保存到工作区的目标目录（可选绝对路径）"),
                h("input", {
                  className: "dbc-input",
                  value: workspaceDir,
                  placeholder: "/Users/leidai/Documents/你的项目目录/assets",
                  onChange: (e) => setWorkspaceDir(e.target.value),
                }),
              ),
              h(
                "div",
                { style: { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" } },
                h("button", { className: "dbc-btn", onClick: onClose }, "取消"),
                h(
                  "button",
                  {
                    className: "dbc-btn dbc-btn--primary",
                    onClick: () => {
                      onSave({ projectId: projectId.trim(), workspaceDir: workspaceDir.trim() });
                      onClose();
                    },
                  },
                  "保存设置",
                ),
              ),
            ),
          ),
        );
      }

      return function BananaCanvasPanel(props) {
        const propSessionId = props?.scope?.sessionId || props?.sessionId || "";
        const [sessionId, setSessionId] = useState(() => propSessionId || detectCurrentSessionId());
        const [viewport, setViewport] = useState({ x: 48, y: 48, zoom: 1 });
        const [nodes, setNodes] = useState([]);
        const [edges, setEdges] = useState([]);
        const [settings, setSettings] = useState({
          provider: "auto",
          localaiPreset: "qwen21",
          model: "nano3",
          aspect: "1:1",
          count: 1,
          thinkingLevel: "",
          projectId: "395f0fb0-0109-4e07-9d58-7fa40c07099d",
          workspaceDir: "",
        });
        const [health, setHealth] = useState(null);
        const [selectedIds, setSelectedIds] = useState([]);
        const [promptText, setPromptText] = useState("");
        const [activeJobs, setActiveJobs] = useState([]);
        const [nowTick, setNowTick] = useState(() => Date.now());
        const [fullscreen, setFullscreen] = useState(Boolean(props?.initialFullscreen));
        const [dragOver, setDragOver] = useState(false);
        const [panning, setPanning] = useState(false);
        const [annotatingNodeId, setAnnotatingNodeId] = useState("");
        const [comparePair, setComparePair] = useState(null);
        const [lightboxNode, setLightboxNode] = useState(null);
        const [showSettings, setShowSettings] = useState(false);
        const [hoveredEdge, setHoveredEdge] = useState(null);
        const [toast, setToast] = useState("");

        const stageRef = useRef(null);
        const fileInputRef = useRef(null);
        const panStateRef = useRef(null);
        const dragNodeRef = useRef(null);
        const saveTimerRef = useRef(null);
        const toastTimerRef = useRef(null);
        const spacePressedRef = useRef(false);

        const models = health?.models?.length ? health.models : DEFAULT_MODELS;
        const currentModelSpec = useMemo(
          () => models.find((m) => m.id === settings.model) || models[0],
          [models, settings.model],
        );

        const showToast = useCallback((msg) => {
          setToast(msg);
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          toastTimerRef.current = setTimeout(() => setToast(""), 2800);
        }, []);

        useEffect(() => {
          ensureStyles();
        }, []);

        useEffect(() => {
          if (propSessionId && propSessionId !== sessionId) {
            setSessionId(propSessionId);
          }
        }, [propSessionId, sessionId]);

        const loadState = useCallback(async (sid) => {
          try {
            const resp = await fetch(apiUrl(`/plugins/banana-canvas/state?sessionId=${encodeURIComponent(sid)}`));
            const data = await resp.json();
            if (data?.ok && data.state) {
              setViewport(data.state.viewport || { x: 48, y: 48, zoom: 1 });
              setNodes(Array.isArray(data.state.nodes) ? data.state.nodes : []);
              setEdges(Array.isArray(data.state.edges) ? data.state.edges : []);
              if (data.state.settings) {
                setSettings((prev) => ({ ...prev, ...data.state.settings }));
              }
            }
          } catch {}
        }, []);

        const scheduleSaveState = useCallback(
          (nextViewport, nextNodes, nextEdges, nextSettings) => {
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
            saveTimerRef.current = setTimeout(() => {
              fetch(apiUrl("/plugins/banana-canvas/state"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  sessionId,
                  viewport: nextViewport,
                  nodes: nextNodes,
                  edges: nextEdges,
                  settings: nextSettings,
                }),
              }).catch(() => {});
            }, 350);
          },
          [sessionId],
        );

        const refreshHealth = useCallback(async (notify = false) => {
          try {
            const resp = await fetch(apiUrl("/plugins/banana-canvas/health"));
            const data = await resp.json();
            setHealth(data);
            if (notify) showToast("已刷新多通道在线状态与今日额度");
          } catch {
            if (notify) showToast("刷新通道状态失败");
          }
        }, [showToast]);

        useEffect(() => {
          void loadState(sessionId);
          void refreshHealth(false);
          fetch(apiUrl(`/plugins/banana-canvas/jobs?sessionId=${encodeURIComponent(sessionId)}`))
            .then((r) => r.json())
            .then((d) => {
              if (d?.ok && Array.isArray(d.jobs)) {
                setActiveJobs(d.jobs.filter((j) => j.status === "queued" || j.status === "running"));
              }
            })
            .catch(() => {});
        }, [sessionId, loadState, refreshHealth]);

        // 轮询运行中任务
        useEffect(() => {
          if (activeJobs.length === 0) return undefined;
          const timer = setInterval(async () => {
            setNowTick(Date.now());
            let anyFinished = false;
            const remaining = [];
            for (const job of activeJobs) {
              try {
                const resp = await fetch(apiUrl(`/plugins/banana-canvas/job?id=${encodeURIComponent(job.id)}`));
                const data = await resp.json();
                const latest = data?.job;
                if (!latest) continue;
                if (latest.status === "completed") {
                  anyFinished = true;
                  const fallbackTag = latest.fallbackFrom ? "（⚡ 已自动接力）" : "";
                  showToast(`已完成生成${fallbackTag}（耗时 ${(latest.elapsedMs / 1000).toFixed(1)} 秒）`);
                } else if (latest.status === "failed") {
                  anyFinished = true;
                  showToast(latest.error || "生图任务失败");
                } else if (latest.status === "cancelled") {
                  anyFinished = true;
                  showToast("已取消生图任务");
                } else {
                  remaining.push(latest);
                }
              } catch {
                remaining.push(job);
              }
            }
            if (anyFinished) {
              setActiveJobs(remaining);
              void loadState(sessionId);
              void refreshHealth(false);
            }
          }, 1200);
          return () => clearInterval(timer);
        }, [activeJobs, loadState, refreshHealth, sessionId, showToast]);

        const uploadAndAddImage = useCallback(
          async (dataUrl, title = "导入图片") => {
            const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, dataUrl }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "上传图片失败");
              return;
            }
            setNodes((prev) => {
              const ratio = data.width && data.height ? data.height / data.width : 1;
              const cardWidth = 280;
              const cardHeight = Math.max(140, Math.min(440, Math.round(cardWidth * ratio))) + 46;
              let x = 120;
              let y = 120;
              if (prev.length > 0) {
                const last = prev[prev.length - 1];
                x = (Number(last.x) || 120) + (Number(last.cardWidth) || 280) + 90;
                y = Number(last.y) || 120;
              }
              const newNode = {
                id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                kind: "image",
                title,
                imagePath: data.path,
                url: data.url,
                width: data.width || 0,
                height: data.height || 0,
                x,
                y,
                cardWidth,
                cardHeight,
                createdAt: Date.now(),
              };
              const next = [...prev, newNode];
              scheduleSaveState(viewport, next, edges, settings);
              return next;
            });
            showToast("图片已添加到画布");
          },
          [edges, scheduleSaveState, sessionId, settings, showToast, viewport],
        );

        // Cmd+V 粘贴剪贴板图片 & Space 平移快捷键
        useEffect(() => {
          const onPaste = async (e) => {
            const active = document.activeElement;
            if (active && (active.tagName === "TEXTAREA" || active.tagName === "INPUT")) return;
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
              if (item.type && item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (!file) continue;
                e.preventDefault();
                const dataUrl = await readFileAsDataUrl(file);
                await uploadAndAddImage(dataUrl, "剪贴板图片");
                break;
              }
            }
          };
          const onKeyDown = (e) => {
            if (e.code === "Space" && document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "INPUT") {
              spacePressedRef.current = true;
            }
          };
          const onKeyUp = (e) => {
            if (e.code === "Space") spacePressedRef.current = false;
          };
          window.addEventListener("paste", onPaste);
          window.addEventListener("keydown", onKeyDown);
          window.addEventListener("keyup", onKeyUp);
          return () => {
            window.removeEventListener("paste", onPaste);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
          };
        }, [uploadAndAddImage]);

        const handleWheel = (e) => {
          e.preventDefault();
          const rect = stageRef.current?.getBoundingClientRect();
          if (!rect) return;
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          const factor = e.deltaY < 0 ? 1.1 : 0.9;
          setViewport((prev) => {
            const nextZoom = Math.max(0.2, Math.min(3, Number((prev.zoom * factor).toFixed(3))));
            const ratio = nextZoom / prev.zoom;
            const next = {
              x: mx - (mx - prev.x) * ratio,
              y: my - (my - prev.y) * ratio,
              zoom: nextZoom,
            };
            scheduleSaveState(next, nodes, edges, settings);
            return next;
          });
        };

        const handleStagePointerDown = (e) => {
          if (e.button !== 0 && e.button !== 1) return;
          if (!spacePressedRef.current && e.target.closest(".dbc-node, .dbc-node-toolbar, .dbc-composer-wrap")) return;
          if (!e.shiftKey) setSelectedIds([]);
          setPanning(true);
          panStateRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: viewport.x,
            origY: viewport.y,
          };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        };

        const handleStagePointerMove = (e) => {
          if (panStateRef.current) {
            const dx = e.clientX - panStateRef.current.startX;
            const dy = e.clientY - panStateRef.current.startY;
            setViewport((prev) => ({
              ...prev,
              x: panStateRef.current.origX + dx,
              y: panStateRef.current.origY + dy,
            }));
            return;
          }
          if (dragNodeRef.current) {
            const d = dragNodeRef.current;
            const dx = (e.clientX - d.startX) / viewport.zoom;
            const dy = (e.clientY - d.startY) / viewport.zoom;
            setNodes((prev) =>
              prev.map((n) => (n.id === d.nodeId ? { ...n, x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) } : n)),
            );
          }
        };

        const handleStagePointerUp = () => {
          if (panStateRef.current) {
            panStateRef.current = null;
            setPanning(false);
            scheduleSaveState(viewport, nodes, edges, settings);
          }
          if (dragNodeRef.current) {
            dragNodeRef.current = null;
            scheduleSaveState(viewport, nodes, edges, settings);
          }
        };

        const handleFitView = () => {
          const rect = stageRef.current?.getBoundingClientRect();
          if (!rect || nodes.length === 0) {
            const reset = { x: 48, y: 48, zoom: 1 };
            setViewport(reset);
            scheduleSaveState(reset, nodes, edges, settings);
            return;
          }
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const n of nodes) {
            minX = Math.min(minX, n.x);
            minY = Math.min(minY, n.y);
            maxX = Math.max(maxX, n.x + (n.cardWidth || 280));
            maxY = Math.max(maxY, n.y + (n.cardHeight || 320));
          }
          const pad = 80;
          const bw = Math.max(200, maxX - minX + pad * 2);
          const bh = Math.max(200, maxY - minY + pad * 2);
          const zoom = Math.max(0.25, Math.min(1.2, Math.min(rect.width / bw, (rect.height - 130) / bh)));
          const next = {
            x: Math.round((rect.width - (maxX - minX) * zoom) / 2 - minX * zoom),
            y: Math.round((rect.height - 110 - (maxY - minY) * zoom) / 2 - minY * zoom),
            zoom: Number(zoom.toFixed(3)),
          };
          setViewport(next);
          scheduleSaveState(next, nodes, edges, settings);
        };

        const handleSelectNode = (nodeId, e) => {
          e.stopPropagation();
          if (e.shiftKey) {
            setSelectedIds((prev) => {
              if (prev.includes(nodeId)) return prev.filter((id) => id !== nodeId);
              if (prev.length >= currentModelSpec.maxRefs) {
                showToast(`当前模型最多支持 ${currentModelSpec.maxRefs} 张参考图`);
                return prev;
              }
              return [...prev, nodeId];
            });
          } else {
            setSelectedIds([nodeId]);
          }
        };

        const handleGenerate = async () => {
          const clean = promptText.trim();
          if (!clean) {
            showToast("请先输入中文或英文创作提示词");
            return;
          }
          const refNodes = selectedIds
            .map((id) => nodes.find((n) => n.id === id))
            .filter((n) => n && n.imagePath);
          const primaryNode = refNodes[0] || null;
          const extraRefNodes = refNodes.slice(1);
          const resp = await fetch(apiUrl("/plugins/banana-canvas/generate"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId,
              mode: refNodes.length > 0 ? "i2i" : "t2i",
              provider: settings.provider || "auto",
              localaiPreset: settings.localaiPreset || "qwen21",
              prompt: clean,
              model: settings.model,
              aspect: settings.aspect,
              count: settings.count,
              thinkingLevel: settings.thinkingLevel,
              projectId: settings.projectId,
              sourceNodeId: primaryNode?.id || "",
              sourceImagePath: primaryNode?.imagePath || "",
              extraRefPaths: extraRefNodes.map((n) => n.imagePath),
              extraRefNodeIds: extraRefNodes.map((n) => n.id),
            }),
          });
          const data = await resp.json();
          if (!data?.ok) {
            showToast(data?.error || "发起生图失败");
            return;
          }
          setActiveJobs((prev) => [data.job, ...prev]);
          setPromptText("");
          const pOpt = PROVIDER_OPTIONS.find((p) => p.id === (settings.provider || "auto")) || PROVIDER_OPTIONS[0];
          showToast(`已通过「${pOpt.shortLabel}」通道提交生图，正在静默生成…`);
        };

        const handleAnnotatedSubmit = async ({ annotatedImageDataUrl, annotations, prompt, includeExtraRefs }) => {
          const sourceNode = nodes.find((n) => n.id === annotatingNodeId);
          if (!sourceNode) return;
          const extraNodes = includeExtraRefs
            ? selectedIds
                .filter((id) => id !== sourceNode.id)
                .map((id) => nodes.find((n) => n.id === id))
                .filter((n) => n && n.imagePath)
            : [];
          const resp = await fetch(apiUrl("/plugins/banana-canvas/generate"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId,
              mode: "i2i",
              provider: settings.provider || "auto",
              localaiPreset: settings.localaiPreset || "qwen21",
              prompt,
              model: settings.model,
              aspect: settings.aspect,
              count: settings.count,
              thinkingLevel: settings.thinkingLevel,
              projectId: settings.projectId,
              sourceNodeId: sourceNode.id,
              sourceImagePath: sourceNode.imagePath,
              annotatedImageDataUrl,
              annotations,
              extraRefPaths: extraNodes.map((n) => n.imagePath),
              extraRefNodeIds: extraNodes.map((n) => n.id),
            }),
          });
          const data = await resp.json();
          if (!data?.ok) {
            showToast(data?.error || "发起圈选改图失败");
            return;
          }
          setActiveJobs((prev) => [data.job, ...prev]);
          showToast("已合成位置引导图并提交精准改图…");
        };

        const handleUpscale = async (node, scale) => {
          const resp = await fetch(apiUrl("/plugins/banana-canvas/upscale"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId,
              sourceNodeId: node.id,
              mediaName: node.mediaName,
              projectId: node.projectId || settings.projectId,
              scale,
            }),
          });
          const data = await resp.json();
          if (!data?.ok) {
            showToast(data?.error || "发起超分失败");
            return;
          }
          setActiveJobs((prev) => [data.job, ...prev]);
          showToast(`正在执行 ${scale.toUpperCase()} 超清放大…`);
        };

        const handleCancelJob = async (jobId) => {
          await fetch(apiUrl("/plugins/banana-canvas/job/cancel"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: jobId }),
          });
          setActiveJobs((prev) => prev.filter((j) => j.id !== jobId));
          showToast("已取消生图任务");
        };

        const handleDeleteNode = (nodeId) => {
          const nextNodes = nodes.filter((n) => n.id !== nodeId);
          const nextEdges = edges.filter((ed) => ed.from !== nodeId && ed.to !== nodeId);
          setNodes(nextNodes);
          setEdges(nextEdges);
          setSelectedIds((prev) => prev.filter((id) => id !== nodeId));
          scheduleSaveState(viewport, nextNodes, nextEdges, settings);
        };

        const handleOpenCompare = (node) => {
          if (selectedIds.length === 2) {
            const a = nodes.find((n) => n.id === selectedIds[0]);
            const b = nodes.find((n) => n.id === selectedIds[1]);
            if (a && b) {
              setComparePair({ before: a, after: b });
              return;
            }
          }
          if (node?.parentNodeId) {
            const parent = nodes.find((n) => n.id === node.parentNodeId);
            if (parent) {
              setComparePair({ before: parent, after: node });
              return;
            }
          }
          showToast("请选中一张带有父图的子图，或按住 Shift 选中任意 2 张图再点击卷帘对比");
        };

        const handleSendToChat = (node) => {
          const snippet = `参考画布图片：\`${node.imagePath}\`${node.prompt ? `\n创作提示词：${node.prompt}` : ""}`;
          const ok = insertTextIntoDshComposer(snippet);
          if (ok) {
            showToast("已将图片路径与上下文填入对话输入框");
          } else {
            navigator.clipboard?.writeText?.(node.imagePath).catch(() => {});
            showToast("未定位到对话输入框，已自动复制图片路径到剪贴板");
          }
        };

        const handleRevealNode = async (node) => {
          const resp = await fetch(apiUrl("/plugins/banana-canvas/reveal"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: node.imagePath }),
          });
          const data = await resp.json();
          if (!data?.ok) showToast(data?.error || "无法在访达中显示");
        };

        const handleSaveToWorkspace = async (node) => {
          let targetDir = settings.workspaceDir;
          if (!targetDir) {
            targetDir = window.prompt("请输入目标工作区目录绝对路径：", "/Users/leidai/Documents/") || "";
            if (!targetDir.trim()) return;
            const nextSettings = { ...settings, workspaceDir: targetDir.trim() };
            setSettings(nextSettings);
            scheduleSaveState(viewport, nodes, edges, nextSettings);
          }
          const resp = await fetch(apiUrl("/plugins/banana-canvas/save-to-workspace"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: node.imagePath, workspaceDir: targetDir.trim() }),
          });
          const data = await resp.json();
          if (data?.ok) showToast(`已保存到工作区：${data.destPath}`);
          else showToast(data?.error || "保存失败");
        };

        const nodeById = useMemo(() => {
          const map = new Map();
          for (const n of nodes) map.set(n.id, n);
          return map;
        }, [nodes]);

        const annotatingNode = annotatingNodeId ? nodeById.get(annotatingNodeId) : null;
        const extraRefNodesForAnnot = useMemo(
          () =>
            selectedIds
              .filter((id) => id !== annotatingNodeId)
              .map((id) => nodeById.get(id))
              .filter(Boolean),
          [annotatingNodeId, nodeById, selectedIds],
        );

        const gridStep = Math.max(12, Math.round(24 * viewport.zoom));

        return h(
          "div",
          { className: `dbc-root ${fullscreen ? "dbc-root--fullscreen" : ""}` },
          // 顶部工具栏
          h(
            "div",
            { className: "dbc-topbar" },
            h(
              "div",
              { className: "dbc-topbar-left" },
              h("span", { className: "dbc-brand" }, "🍌 Banana 画布"),
              h("span", { className: "dbc-pill-badge" }, `${nodes.length} 图`),
              h(
                "button",
                {
                  type: "button",
                  className: "dbc-status-capsule",
                  title: "点击刷新 GFlow / Gemini 网页端 / 本地 LocalAI 状态与今日额度",
                  onClick: () => void refreshHealth(true),
                },
                h(
                  "span",
                  {
                    className: `dbc-quota-pill ${(health?.providers?.gflow?.dailyCount ?? health?.usage?.gflow ?? 0) >= (health?.providers?.gflow?.dailyLimit ?? health?.usage?.gflowLimit ?? 60) ? "dbc-quota-pill--warn" : ""}`,
                  },
                  `GFlow ${health?.providers?.gflow?.dailyCount ?? health?.usage?.gflow ?? 0}/${health?.providers?.gflow?.dailyLimit ?? health?.usage?.gflowLimit ?? 60}`,
                ),
                h(
                  "span",
                  { className: "dbc-status-item" },
                  h("span", { className: `dbc-dot ${health?.providers?.geminiWeb?.ok ? "dbc-dot--on" : "dbc-dot--off"}` }),
                  "Gemini网页",
                ),
                h(
                  "span",
                  { className: "dbc-status-item" },
                  h("span", { className: `dbc-dot ${health?.providers?.localai?.ok ? "dbc-dot--on" : "dbc-dot--off"}` }),
                  "本地LocalAI",
                ),
              ),
              selectedIds.length > 0
                ? h(
                    "span",
                    { className: "dbc-pill-badge" },
                    `已选参考 ${selectedIds.length}/${currentModelSpec.maxRefs}`,
                  )
                : null,
            ),
            h(
              "div",
              { className: "dbc-topbar-right" },
              h("input", {
                ref: fileInputRef,
                type: "file",
                accept: "image/*",
                multiple: true,
                style: { display: "none" },
                onChange: async (e) => {
                  const files = Array.from(e.target.files || []);
                  for (const file of files) {
                    const dataUrl = await readFileAsDataUrl(file);
                    await uploadAndAddImage(dataUrl, file.name);
                  }
                  e.target.value = "";
                },
              }),
              h("button", { className: "dbc-btn", onClick: () => fileInputRef.current?.click() }, "＋ 导入图片"),
              selectedIds.length === 2
                ? h(
                    "button",
                    { className: "dbc-btn dbc-btn--active", onClick: () => handleOpenCompare(null) },
                    "⇄ 卷帘对比",
                  )
                : null,
              h("button", { className: "dbc-btn", onClick: handleFitView, title: "适应画面" }, `${Math.round(viewport.zoom * 100)}% 适应`),
              h("button", { className: "dbc-btn", onClick: () => setShowSettings(true), title: "设置" }, "⚙️"),
              h(
                "button",
                {
                  className: `dbc-btn ${fullscreen ? "dbc-btn--active" : ""}`,
                  onClick: () => {
                    if (props?.onCloseOverlay && fullscreen) {
                      props.onCloseOverlay();
                    } else {
                      setFullscreen((v) => !v);
                    }
                  },
                },
                fullscreen ? "✕ 退出全屏" : "⛶ 全屏",
              ),
            ),
          ),

          // 无限画布舞台
          h(
            "div",
            {
              ref: stageRef,
              className: `dbc-stage ${panning ? "dbc-stage--panning" : ""} ${dragOver ? "dbc-stage--dragover" : ""}`,
              style: {
                backgroundSize: `${gridStep}px ${gridStep}px`,
                backgroundPosition: `${viewport.x % gridStep}px ${viewport.y % gridStep}px`,
              },
              onWheel: handleWheel,
              onPointerDown: handleStagePointerDown,
              onPointerMove: handleStagePointerMove,
              onPointerUp: handleStagePointerUp,
              onDragOver: (e) => {
                e.preventDefault();
                setDragOver(true);
              },
              onDragLeave: () => setDragOver(false),
              onDrop: async (e) => {
                e.preventDefault();
                setDragOver(false);
                const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/"));
                for (const file of files) {
                  const dataUrl = await readFileAsDataUrl(file);
                  await uploadAndAddImage(dataUrl, file.name);
                }
              },
            },
            nodes.length === 0 && activeJobs.length === 0
              ? h(
                  "div",
                  { className: "dbc-empty" },
                  h("div", { style: { fontSize: "34px" } }, "🍌"),
                  h("div", { className: "dbc-empty-title" }, "欢迎使用 Banana 无限画布"),
                  h(
                    "div",
                    { className: "dbc-empty-sub" },
                    "直接在下方输入提示词用 Nano Banana 3 生图，或拖入本地图片 / Cmd+V 粘贴剪贴板图片。选中任意图片可开启「编号圈选局部改图」、血缘连线与卷帘对比。",
                  ),
                )
              : null,

            h(
              "div",
              {
                className: "dbc-world",
                style: { transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` },
              },
              // SVG 血缘连线层
              h(
                "svg",
                { className: "dbc-edges-svg" },
                h(
                  "g",
                  { transform: "translate(4000, 4000)" },
                  edges.map((ed) => {
                    const fromNode = nodeById.get(ed.from);
                    const toNode = nodeById.get(ed.to);
                    if (!fromNode || !toNode) return null;
                    const d = buildBezierPath(fromNode, toNode);
                    const isRef = ed.kind === "ref";
                    const isUpscale = ed.kind === "upscale";
                    return h("path", {
                      key: ed.id,
                      d,
                      className: "dbc-edge-path",
                      stroke: isUpscale ? "#10b981" : isRef ? "#60a5fa" : "#facc15",
                      strokeDasharray: isRef ? "7 6" : undefined,
                      opacity: 0.72,
                      onMouseEnter: (e) => setHoveredEdge({ edge: ed, x: e.clientX, y: e.clientY }),
                      onMouseLeave: () => setHoveredEdge(null),
                    });
                  }),
                ),
              ),

              // 图像节点层
              nodes.map((node) => {
                const selIdx = selectedIds.indexOf(node.id);
                const isSelected = selIdx >= 0;
                const showSingleToolbar = isSelected && selectedIds.length === 1;
                const imgH = (Number(node.cardHeight) || 320) - 46;
                return h(
                  "div",
                  {
                    key: node.id,
                    className: `dbc-node ${isSelected ? "dbc-node--selected" : ""}`,
                    style: {
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      width: `${node.cardWidth || 280}px`,
                    },
                    onPointerDown: (e) => {
                      if (e.button !== 0 || spacePressedRef.current) return;
                      if (e.target.closest(".dbc-node-toolbar")) return;
                      handleSelectNode(node.id, e);
                      dragNodeRef.current = {
                        nodeId: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                      };
                      stageRef.current?.setPointerCapture?.(e.pointerId);
                    },
                    onDoubleClick: (e) => {
                      e.stopPropagation();
                      setLightboxNode(node);
                    },
                  },
                  showSingleToolbar
                    ? h(
                        "div",
                        { className: "dbc-node-toolbar", onPointerDown: (e) => e.stopPropagation() },
                        h("button", { onClick: () => setAnnotatingNodeId(node.id) }, "✏️ 圈选改图"),
                        h("button", { onClick: () => handleOpenCompare(node) }, "⇄ 对比"),
                        node.mediaName
                          ? h("button", { onClick: () => handleUpscale(node, "2k") }, "✨ 2K")
                          : null,
                        node.mediaName
                          ? h("button", { onClick: () => handleUpscale(node, "4k") }, "✨ 4K")
                          : null,
                        h("button", { onClick: () => handleSendToChat(node) }, "💬 发到对话"),
                        h("button", { onClick: () => handleRevealNode(node) }, "📂 访达"),
                        h("button", { onClick: () => handleSaveToWorkspace(node) }, "💾 保存"),
                        h(
                          "button",
                          {
                            onClick: async () => {
                              const r = await copyImageToClipboard(buildFileUrl(node.imagePath || node.url), node.imagePath);
                              showToast(r.ok ? (r.mode === "image" ? "已复制图片到剪贴板" : "已复制图片路径") : "复制失败");
                            },
                          },
                          "📋 复制",
                        ),
                        h(
                          "button",
                          { className: "dbc-tb-danger", onClick: () => handleDeleteNode(node.id) },
                          "🗑",
                        ),
                      )
                    : null,
                  h(
                    "div",
                    { className: "dbc-node-img-wrap", style: { height: `${imgH}px` } },
                    isSelected
                      ? h("span", { className: "dbc-node-ref-badge" }, `参考 ${selIdx + 1}`)
                      : null,
                    node.scale
                      ? h("span", { className: "dbc-node-scale-badge" }, `${String(node.scale).toUpperCase()} 超清`)
                      : null,
                    node.provider || node.fallbackFrom
                      ? h(
                          "div",
                          { className: "dbc-node-badges-bottom" },
                          node.provider
                            ? h(
                                "span",
                                { className: "dbc-node-provider-badge" },
                                formatProviderBadge(node.provider, node.model),
                              )
                            : h("span"),
                          node.fallbackFrom
                            ? h(
                                "span",
                                {
                                  className: "dbc-node-fallback-badge",
                                  title: node.fallbackReason || `已从 ${node.fallbackFrom} 自动接力`,
                                },
                                "⚡ 已自动接力",
                              )
                            : null,
                        )
                      : null,
                    h("img", {
                      className: "dbc-node-img",
                      src: buildFileUrl(node.imagePath || node.url),
                      alt: node.title || "画布图像",
                      draggable: false,
                    }),
                  ),
                  h(
                    "div",
                    { className: "dbc-node-meta" },
                    h("div", { className: "dbc-node-title", title: node.prompt || node.title }, node.title || "画布图像"),
                    h(
                      "div",
                      { className: "dbc-node-sub" },
                      node.width && node.height ? `${node.width}×${node.height}` : node.model || "",
                    ),
                  ),
                );
              }),

              // 生成中呼吸占位卡层
              activeJobs.map((job, idx) => {
                const parent = job.sourceNodeId ? nodeById.get(job.sourceNodeId) : null;
                const px = parent
                  ? (Number(parent.x) || 120) + (Number(parent.cardWidth) || 280) + 110
                  : 120 + nodes.length * 360;
                const py = parent ? (Number(parent.y) || 120) + idx * 340 : 120 + idx * 340;
                const sec = job.startedAt ? ((nowTick - job.startedAt) / 1000).toFixed(1) : "0.0";
                return h(
                  "div",
                  {
                    key: job.id,
                    className: "dbc-placeholder",
                    style: { left: `${px}px`, top: `${py}px`, width: "280px", height: "300px" },
                  },
                  h("div", { className: "dbc-spinner" }),
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", justifyContent: "center" } },
                    h(
                      "span",
                      { className: "dbc-node-provider-badge" },
                      formatProviderBadge(job.provider || "gflow", job.provider === "localai" ? job.localaiPreset : job.model),
                    ),
                    job.fallbackFrom
                      ? h(
                          "span",
                          { className: "dbc-node-fallback-badge", title: job.fallbackReason || "已自动接力切换通道" },
                          "⚡ 已自动接力",
                        )
                      : null,
                  ),
                  h("div", { style: { fontWeight: 700, fontSize: "13px" } }, job.type === "upscale" ? "正在超清放大…" : "图像生成中…"),
                  h("div", { style: { fontSize: "12px", fontFamily: "ui-monospace, monospace", color: "#facc15" } }, `已耗时 ${sec} 秒`),
                  h(
                    "div",
                    { style: { fontSize: "11px", opacity: 0.72, maxHeight: "48px", overflow: "hidden" } },
                    (job.prompt || "").slice(0, 64),
                  ),
                  h(
                    "button",
                    { className: "dbc-btn dbc-btn--danger", onClick: () => handleCancelJob(job.id) },
                    "取消任务",
                  ),
                );
              }),
            ),

            hoveredEdge
              ? h(
                  "div",
                  {
                    className: "dbc-edge-tooltip",
                    style: { left: `${hoveredEdge.x + 14}px`, top: `${hoveredEdge.y + 14}px`, position: "fixed" },
                  },
                  h("div", { style: { fontWeight: 700, marginBottom: "3px" } }, `模型：${hoveredEdge.edge.model || "nano3"}`),
                  h("div", null, hoveredEdge.edge.prompt || "血缘派生关联"),
                )
              : null,
          ),

          // 底部悬浮毛玻璃胶囊创作栏
          h(
            "div",
            { className: "dbc-composer-wrap" },
            h(
              "div",
              { className: "dbc-recipes" },
              QUICK_RECIPES.map((r) =>
                h(
                  "button",
                  {
                    key: r.label,
                    className: "dbc-recipe-chip",
                    onClick: () => setPromptText((prev) => (prev ? `${prev}，${r.text}` : r.text)),
                  },
                  `✦ ${r.label}`,
                ),
              ),
              selectedIds.length > 0
                ? h(
                    "button",
                    {
                      className: "dbc-recipe-chip",
                      style: { borderColor: "rgba(250,204,21,0.5)", color: "#facc15" },
                      onClick: () => setSelectedIds([]),
                    },
                    `已挂 ${selectedIds.length} 张参考图 ✕`,
                  )
                : null,
            ),
            h(
              "div",
              { className: "dbc-composer-row" },
              h("textarea", {
                className: "dbc-textarea",
                rows: 2,
                placeholder:
                  selectedIds.length > 0
                    ? `基于已选 ${selectedIds.length} 张参考图进行改图/融合（Cmd+Enter 快速生成）…`
                    : "输入中文或英文创作描述，按 Cmd+Enter 立即用 Nano Banana 3 生成…",
                value: promptText,
                onChange: (e) => setPromptText(e.target.value),
                onKeyDown: (e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    void handleGenerate();
                  }
                },
              }),
              h(
                "button",
                {
                  className: "dbc-btn dbc-btn--primary",
                  style: { height: "42px", padding: "0 16px", fontSize: "13px" },
                  onClick: () => void handleGenerate(),
                },
                selectedIds.length > 0 ? "🍌 改图" : "🍌 生成",
              ),
            ),
            h(
              "div",
              { className: "dbc-controls" },
              h(
                "div",
                { className: "dbc-provider-bar", role: "group", "aria-label": "生图通道切换" },
                PROVIDER_OPTIONS.map((opt) =>
                  h(
                    "button",
                    {
                      key: opt.id,
                      type: "button",
                      title: opt.title,
                      className: `dbc-provider-btn ${(settings.provider || "auto") === opt.id ? "dbc-provider-btn--active" : ""}`,
                      onClick: () => {
                        const next = { ...settings, provider: opt.id };
                        setSettings(next);
                        scheduleSaveState(viewport, nodes, edges, next);
                      },
                    },
                    opt.label,
                  ),
                ),
              ),
              (settings.provider || "auto") === "localai"
                ? h(
                    "select",
                    {
                      className: "dbc-select",
                      title: "本地 LocalAI 预设模型",
                      value: settings.localaiPreset || "qwen21",
                      onChange: (e) => {
                        const next = { ...settings, localaiPreset: e.target.value };
                        setSettings(next);
                        scheduleSaveState(viewport, nodes, edges, next);
                      },
                    },
                    LOCALAI_PRESET_OPTIONS.map((p) => h("option", { key: p.id, value: p.id }, `预设 ${p.label}`)),
                  )
                : (settings.provider || "auto") !== "gemini-web"
                  ? h(
                      "select",
                      {
                        className: "dbc-select",
                        value: settings.model,
                        onChange: (e) => {
                          const next = { ...settings, model: e.target.value };
                          setSettings(next);
                          scheduleSaveState(viewport, nodes, edges, next);
                        },
                      },
                      models.map((m) => h("option", { key: m.id, value: m.id }, m.label)),
                    )
                  : null,
              h(
                "select",
                {
                  className: "dbc-select",
                  value: settings.aspect,
                  onChange: (e) => {
                    const next = { ...settings, aspect: e.target.value };
                    setSettings(next);
                    scheduleSaveState(viewport, nodes, edges, next);
                  },
                },
                ASPECT_OPTIONS.map((a) => h("option", { key: a, value: a }, `画幅 ${a}`)),
              ),
              (settings.provider || "auto") !== "localai" && (settings.provider || "auto") !== "gemini-web"
                ? h(
                    "select",
                    {
                      className: "dbc-select",
                      value: String(settings.count),
                      onChange: (e) => {
                        const next = { ...settings, count: Number(e.target.value) };
                        setSettings(next);
                        scheduleSaveState(viewport, nodes, edges, next);
                      },
                    },
                    [1, 2, 3, 4].map((n) => h("option", { key: n, value: String(n) }, `×${n} 张`)),
                  )
                : null,
              (settings.provider || "auto") !== "localai" && (settings.provider || "auto") !== "gemini-web"
                ? h(
                    "select",
                    {
                      className: "dbc-select",
                      value: settings.thinkingLevel || "",
                      onChange: (e) => {
                        const next = { ...settings, thinkingLevel: e.target.value };
                        setSettings(next);
                        scheduleSaveState(viewport, nodes, edges, next);
                      },
                    },
                    THINKING_OPTIONS.map((t) => h("option", { key: t.id || "auto", value: t.id }, t.label)),
                  )
                : null,
            ),
          ),

          toast ? h("div", { className: "dbc-toast" }, toast) : null,

          annotatingNode
            ? h(AnnotationStudioModal, {
                node: annotatingNode,
                extraRefNodes: extraRefNodesForAnnot,
                onClose: () => setAnnotatingNodeId(""),
                onSubmit: handleAnnotatedSubmit,
              })
            : null,

          comparePair
            ? h(CompareModal, {
                beforeNode: comparePair.before,
                afterNode: comparePair.after,
                onClose: () => setComparePair(null),
              })
            : null,

          showSettings
            ? h(SettingsModal, {
                settings,
                health,
                onSave: (partial) => {
                  const next = { ...settings, ...partial };
                  setSettings(next);
                  scheduleSaveState(viewport, nodes, edges, next);
                  showToast("画布设置已保存");
                },
                onClose: () => setShowSettings(false),
              })
            : null,

          lightboxNode
            ? h(
                "div",
                { className: "dbc-modal-backdrop", onClick: () => setLightboxNode(null) },
                h("img", {
                  src: buildFileUrl(lightboxNode.imagePath || lightboxNode.url),
                  alt: lightboxNode.title || "预览",
                  style: {
                    maxWidth: "92vw",
                    maxHeight: "90vh",
                    borderRadius: "12px",
                    boxShadow: "0 24px 64px rgba(0,0,0,0.65)",
                  },
                }),
              )
            : null,
        );
      };
    }

    function createHeaderButtonComponent() {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function") return null;
      const h = React.createElement;
      return function BananaHeaderButton(props) {
        const sid = props?.sessionId || props?.scope?.sessionId || "";
        if (sid) latestHeaderSessionId = sid;
        return h(
          "button",
          {
            type: "button",
            className: "dbc-header-trigger",
            title: "打开 Banana 无限画布",
            onClick: () => openBananaCanvasEntry(sid),
          },
          "🍌 画布",
        );
      };
    }

    function mountFullscreenOverlay(BananaCanvasPanel, sessionId) {
      if (typeof document === "undefined") return;
      const React = resolveReact();
      let ReactDOMClient = null;
      try {
        ReactDOMClient = require("react-dom/client");
      } catch {}
      if (!React || !ReactDOMClient || typeof ReactDOMClient.createRoot !== "function") return;

      let container = document.getElementById(OVERLAY_ROOT_ID);
      if (container) return;
      container = document.createElement("div");
      container.id = OVERLAY_ROOT_ID;
      document.body.appendChild(container);
      const root = ReactDOMClient.createRoot(container);
      const closeOverlay = () => {
        try {
          root.unmount();
        } catch {}
        container.remove();
      };
      root.render(
        React.createElement(BananaCanvasPanel, {
          sessionId,
          initialFullscreen: true,
          onCloseOverlay: closeOverlay,
        }),
      );
    }

    function apply(ctx) {
      if (typeof document === "undefined") return;
      runtimeCtx = ctx;

      const install = () => {
        ensureStyles();
        const React = resolveReact();
        const BananaCanvasPanel = createBananaCanvasComponent();
        const HeaderBtn = createHeaderButtonComponent();
        const h = React?.createElement;
        const cleanups = [];

        if (BananaCanvasPanel) {
          openOverlayHandler = (sid) => mountFullscreenOverlay(BananaCanvasPanel, sid);
        }

        // 路线 1：注册 dsh-better-sidebar 页签
        let betterSidebarDisposer = null;
        const mountBetterSidebarTab = (bs) => {
          if (!bs || typeof bs.registerTab !== "function" || betterSidebarDisposer || !BananaCanvasPanel || !h) return;
          runtimeBetterSidebar = bs;
          betterSidebarDisposer = bs.registerTab({
            id: BETTER_SIDEBAR_TAB_ID,
            title: "Banana 画布",
            description: "无限画布 · Nano Banana 3 生图、编号圈选改图与卷帘对比",
            icon: () => h("span", { style: { fontSize: "14px", lineHeight: 1 } }, "🍌"),
            order: 36,
            single: true,
            component: BananaCanvasPanel,
          });
        };
        try {
          const directBs = safeGetService(ctx, "betterSidebar");
          if (directBs) {
            mountBetterSidebarTab(directBs);
          } else if (typeof ctx?.inject === "function") {
            ctx.inject(["betterSidebar"], (sub) => {
              mountBetterSidebarTab(safeGetService(sub, "betterSidebar"));
            });
          }
        } catch (err) {
          console.warn("[dsh-banana-canvas] 注册 betterSidebar 页签失败:", err);
        }

        // 路线 2：注册原生 sidebarRightTabs + sidebar.right.pane.tab
        let nativeDisposers = [];
        let nativeRetryTimer = null;
        let nativeRetries = 0;
        const tryMountNativeTab = () => {
          if (nativeDisposers.length > 0 || !BananaCanvasPanel || !h) return true;
          const tabs = safeGetService(ctx, "sidebarRightTabs");
          if (!tabs || typeof tabs.register !== "function") {
            if (nativeRetries < 60) {
              nativeRetries += 1;
              nativeRetryTimer = setTimeout(tryMountNativeTab, 250);
            }
            return false;
          }
          try {
            const dTab = tabs.register({
              id: NATIVE_TAB_ID,
              kind: NATIVE_TAB_KIND,
              title: () => "Banana 画布",
            });
            if (typeof dTab === "function") nativeDisposers.push(dTab);

            if (ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
              const dPane = ctx.slots.inject("sidebar.right.pane.tab", () =>
                ctx.slots.register(
                  {
                    name: "sidebar.right.pane.tab",
                    key: NATIVE_TAB_ID,
                    inject: (sessionId) => ({ sessionId }),
                  },
                  BananaCanvasPanel,
                ),
              );
              if (typeof dPane === "function") nativeDisposers.push(dPane);

              const dTitle = ctx.slots.inject("sidebar.right.pane.tab.title", () =>
                ctx.slots.register(
                  { name: "sidebar.right.pane.tab.title", key: NATIVE_TAB_ID },
                  () => h("span", null, "🍌 Banana 画布"),
                ),
              );
              if (typeof dTitle === "function") nativeDisposers.push(dTitle);
            }
            return true;
          } catch (err) {
            console.warn("[dsh-banana-canvas] 注册原生右侧栏页签失败:", err);
            return false;
          }
        };
        tryMountNativeTab();

        // 路线 3：在会话顶栏注入「🍌 画布」按钮
        try {
          if (HeaderBtn && ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
            const dHeader = ctx.slots.inject("conversation.session.header.actions", () =>
              ctx.slots.register(
                {
                  name: "conversation.session.header.actions",
                  id: "dsh-banana-canvas-header-btn",
                  order: 18,
                  inject: (sessionId) => ({ sessionId }),
                },
                HeaderBtn,
              ),
            );
            if (typeof dHeader === "function") cleanups.push(dHeader);
          }
        } catch (err) {
          console.warn("[dsh-banana-canvas] 挂载顶栏画布按钮失败:", err);
        }

        return () => {
          openOverlayHandler = null;
          if (nativeRetryTimer) clearTimeout(nativeRetryTimer);
          try {
            if (typeof betterSidebarDisposer === "function") betterSidebarDisposer();
          } catch {}
          for (const d of [...nativeDisposers, ...cleanups]) {
            try {
              if (typeof d === "function") d();
            } catch {}
          }
          document.getElementById(OVERLAY_ROOT_ID)?.remove();
          document.getElementById(STYLE_ID)?.remove();
        };
      };

      if (ctx && typeof ctx.effect === "function") {
        ctx.effect(install);
      } else {
        install();
      }
    }

    exports.name = name;
    exports.inject = inject;
    exports.apply = apply;
    exports.buildBezierPath = buildBezierPath;
    exports.getApiOrigin = getApiOrigin;
    exports.formatCircled = formatCircled;
    exports.QUICK_RECIPES = QUICK_RECIPES;
    exports.PROVIDER_OPTIONS = PROVIDER_OPTIONS;
    exports.LOCALAI_PRESET_OPTIONS = LOCALAI_PRESET_OPTIONS;
    exports.formatProviderBadge = formatProviderBadge;
    return module.exports;
  },
});
