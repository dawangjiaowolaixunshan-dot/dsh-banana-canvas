import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
import {
  apply,
  buildAnnotatedEditPrompt,
  buildCompositeBlendPrompt,
  buildGflowArgs,
  createBananaCanvasRuntime,
  detectImageDimensions,
  isPathAllowedForRead,
  parseGflowJsonOutput,
} from "./index.js";
import {
  BrowserOsMcpClient,
  ProviderConfigStore,
  UsageTracker,
  buildLocalAiImageArgs,
  executeWithProviderRouter,
  isAntiBotOrRiskError,
  isQuotaExhaustedError,
  parseMcpResponseBody,
  runChatGptWebImageGeneration,
  runLocalAiImageGeneration,
  runOpenAiCompatImageGeneration,
} from "./providers.js";

// 合法的 1x1 透明 PNG
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const TINY_PNG_DATA_URL = `data:image/png;base64,${TINY_PNG_BASE64}`;

function makeMockReq(method, url, body = null, headers = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = headers;
  req.body = body;
  return req;
}

function makeMockRes() {
  const chunks = [];
  let statusCode = 0;
  let resHeaders = {};
  let resolveDone;
  const done = new Promise((r) => {
    resolveDone = r;
  });
  const res = new EventEmitter();
  res.writeHead = (code, headers = {}) => {
    statusCode = code;
    resHeaders = headers;
  };
  res.write = (chunk) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    return true;
  };
  res.end = (chunk) => {
    if (chunk !== undefined) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
    resolveDone({
      status: statusCode,
      headers: resHeaders,
      body: Buffer.concat(chunks),
      text: () => Buffer.concat(chunks).toString("utf8"),
      json: () => JSON.parse(Buffer.concat(chunks).toString("utf8")),
    });
  };
  return { res, done };
}

function createFakeSpawn(outImagePath, { delayMs = 20, hang = false } = {}) {
  const calls = [];
  const spawnFn = (bin, args) => {
    calls.push({ bin, args });
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.killed = false;
    child.kill = () => {
      child.killed = true;
      setTimeout(() => child.emit("close", null), 5);
    };

    if (!hang) {
      setTimeout(() => {
        if (child.killed) return;
        const payload = {
          status: "ok",
          model: "PAPER_VOLCANO",
          project_id: "00000000-0000-4000-8000-000000000001",
          images: [
            {
              local_path: outImagePath,
              media_name: "media-uuid-001",
              dimensions: { width: 2048, height: 2048 },
            },
          ],
        };
        child.stdout.emit("data", Buffer.from(`INFO starting...\n${JSON.stringify(payload)}\n`));
        child.emit("close", 0);
      }, delayMs);
    }
    return child;
  };
  return { spawnFn, calls };
}

test("buildGflowArgs 正确构造 t2i / i2i / upscale 与思考等级参数", () => {
  const t2i = buildGflowArgs({
    mode: "t2i",
    prompt: "一只戴墨镜的橘猫",
    model: "nano3",
    aspect: "16:9",
    count: 2,
    thinkingLevel: "high",
    projectId: "proj-123",
  });
  assert.deepEqual(t2i, [
    "image",
    "t2i",
    "一只戴墨镜的橘猫",
    "--model",
    "nano3",
    "--aspect",
    "16:9",
    "-n",
    "2",
    "--json",
    "--project",
    "proj-123",
    "--thinking-level",
    "high",
  ]);

  const i2i = buildGflowArgs({
    mode: "i2i",
    prompt: "融合风格",
    refs: ["/a.png", "/b.png", "/c.png", "/d.png"],
    model: "nano2-lite", // 最多 3 张参考图
    aspect: "1:1",
    count: 1,
    thinkingLevel: "medium",
  });
  assert.equal(i2i.filter((x) => x === "--ref").length, 3);
  assert.ok(i2i.includes("--thinking-level"));
  assert.ok(i2i.includes("medium"));

  const up = buildGflowArgs({
    mode: "upscale",
    mediaId: "uuid-999",
    scale: "4k",
    projectId: "proj-123",
    outDir: "/tmp/out",
  });
  assert.deepEqual(up, [
    "image",
    "upscale",
    "uuid-999",
    "--scale",
    "4k",
    "--json",
    "--project",
    "proj-123",
    "--out",
    "/tmp/out",
  ]);
});

test("buildAnnotatedEditPrompt 生成编号局部改图提示词并包含严禁渲染红圈编号约束", () => {
  const prompt = buildAnnotatedEditPrompt({
    prompt: "整体保持自然阳光质感",
    annotations: [
      { index: 1, tool: "brush", instruction: "换成手拿冰美式咖啡" },
      { index: 2, tool: "rect", instruction: "背景墙壁改为浅灰色微水泥" },
    ],
    extraRefCount: 1,
  });
  assert.match(prompt, /参考图 1/);
  assert.match(prompt, /参考图 2/);
  assert.match(prompt, /参考图 3/);
  assert.match(prompt, /① \[涂抹区域\]：换成手拿冰美式咖啡/);
  assert.match(prompt, /② \[矩形框选区域\]：背景墙壁改为浅灰色微水泥/);
  assert.match(prompt, /整体保持自然阳光质感/);
  assert.match(prompt, /严禁将参考图 2 中的任何红圈/);
  assert.match(prompt, /NEVER render any red circles/);
});

test("isPathAllowedForRead 拦截路径穿越与非白名单文件", () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-sec-"));
  try {
    const inside = join(tmp, "sessions", "s1", "assets", "ok.png");
    const traversal = join(tmp, "sessions", "..", "..", "etc", "passwd");
    const nonImage = join(tmp, "sessions", "s1", "state.json");

    assert.equal(isPathAllowedForRead(inside, { baseDir: tmp }).ok, true);
    assert.equal(isPathAllowedForRead("/etc/passwd", { baseDir: tmp }).ok, false);
    assert.equal(isPathAllowedForRead(traversal, { baseDir: tmp }).ok, false);
    assert.equal(isPathAllowedForRead(nonImage, { baseDir: tmp }).ok, false);

    const registered = new Set(["/Users/demo/custom-approved.png"]);
    assert.equal(
      isPathAllowedForRead("/Users/demo/custom-approved.png", { baseDir: tmp, registeredPaths: registered }).ok,
      true,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("状态持久化与并发写入保持原子一致不丢节点", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-state-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        rt.enqueueSessionWrite("session-concurrent", (st) => {
          st.nodes.push({ id: `n-${idx}`, x: idx * 100, y: 100 });
          return st;
        }),
      ),
    );
    const loaded = rt.loadSessionState("session-concurrent");
    assert.equal(loaded.nodes.length, 8);
    assert.deepEqual(
      loaded.nodes.map((n) => n.id),
      ["n-0", "n-1", "n-2", "n-3", "n-4", "n-5", "n-6", "n-7"],
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("端到端 HTTP 路由：上传、圈选改图、血缘连线、超分、保存工作区与取消任务", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-e2e-"));
  const outImg = join(tmp, "generated-2k.png");
  writeFileSync(outImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  const { spawnFn, calls } = createFakeSpawn(outImg, { delayMs: 15 });
  const revealed = [];
  const rt = createBananaCanvasRuntime({
    baseDir: tmp,
    gflowBin: process.execPath,
    spawnFn,
    execFileFn: (_bin, _args, _opts, cb) => cb(null, "gflow 0.9.9-nano3", ""),
    probeProviders: async () => ({
      geminiWeb: { ok: true, url: "http://127.0.0.1:9010/mcp", latencyMs: 12 },
      localai: { ok: true, presets: [{ preset: "qwen21", state: "offline" }] },
    }),
    revealFn: async (p) => {
      revealed.push(p);
      return { ok: true };
    },
  });

  try {
    // 1. Health
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleHealth(makeMockReq("GET", "/plugins/banana-canvas/health"), res);
      const out = await done;
      assert.equal(out.status, 200);
      const data = out.json();
      assert.equal(data.ok, true);
      assert.equal(data.models[0].id, "nano3");
    }

    // 2. Upload PNG DataURL & 识别 1x1 尺寸
    let uploaded;
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleUpload(
        makeMockReq("POST", "/plugins/banana-canvas/upload", {
          sessionId: "sess-1",
          dataUrl: TINY_PNG_DATA_URL,
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      uploaded = out.json();
      assert.equal(uploaded.ok, true);
      assert.equal(uploaded.width, 1);
      assert.equal(uploaded.height, 1);
      assert.equal(existsSync(uploaded.path), true);
    }

    // 3. 保存初始父节点到状态
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleState(
        makeMockReq("POST", "/plugins/banana-canvas/state", {
          sessionId: "sess-1",
          nodes: [
            {
              id: "parent-1",
              kind: "image",
              imagePath: uploaded.path,
              url: uploaded.url,
              x: 100,
              y: 100,
              cardWidth: 280,
              cardHeight: 320,
            },
          ],
          edges: [],
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
    }

    // 4. 发起编号圈选改图任务
    let genJobId = "";
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleGenerate(
        makeMockReq("POST", "/plugins/banana-canvas/generate", {
          sessionId: "sess-1",
          provider: "gflow",
          mode: "i2i",
          prompt: "保持棚拍光线",
          model: "nano3",
          aspect: "1:1",
          count: 1,
          thinkingLevel: "high",
          sourceNodeId: "parent-1",
          sourceImagePath: uploaded.path,
          annotatedImageDataUrl: TINY_PNG_DATA_URL,
          annotations: [{ index: 1, tool: "brush", instruction: "换成金色手提包" }],
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 202);
      const data = out.json();
      assert.equal(data.ok, true);
      genJobId = data.job.id;
    }

    // 等待异步任务完成
    await new Promise((r) => setTimeout(r, 80));

    {
      const { res, done } = makeMockRes();
      rt.handlers.handleJob(makeMockReq("GET", `/plugins/banana-canvas/job?id=${genJobId}`), res);
      const out = await done;
      const data = out.json();
      assert.equal(data.job.status, "completed");
      assert.equal(data.job.createdNodeIds.length, 1);
    }

    // 检查 gflow 参数中是否传入了 原图 + 引导图 两个 --ref
    assert.equal(calls.length, 1);
    assert.equal(calls[0].args[1], "i2i");
    assert.equal(calls[0].args.filter((x) => x === "--ref").length, 2);

    // 验证状态自动追加子节点与父子血缘连线
    const stateAfter = rt.loadSessionState("sess-1");
    assert.equal(stateAfter.nodes.length, 2);
    assert.equal(stateAfter.edges.length, 1);
    assert.equal(stateAfter.edges[0].from, "parent-1");
    assert.equal(stateAfter.edges[0].kind, "parent");
    const childNode = stateAfter.nodes[1];
    assert.ok(childNode.x > 100);

    // 5. 2K 超清放大
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleUpscale(
        makeMockReq("POST", "/plugins/banana-canvas/upscale", {
          sessionId: "sess-1",
          sourceNodeId: childNode.id,
          scale: "2k",
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 202);
    }
    await new Promise((r) => setTimeout(r, 80));
    const stateUpscaled = rt.loadSessionState("sess-1");
    assert.equal(stateUpscaled.nodes.length, 3);
    assert.equal(stateUpscaled.edges.at(-1).kind, "upscale");

    // 6. 安全读取图片与越界拒绝
    {
      const { res, done } = makeMockRes();
      rt.handlers.handleFile(
        makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(uploaded.path)}`),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      assert.equal(out.headers["Content-Type"], "image/png");
    }
    {
      const { res, done } = makeMockRes();
      rt.handlers.handleFile(makeMockReq("GET", "/plugins/banana-canvas/file?path=%2Fetc%2Fpasswd"), res);
      const out = await done;
      assert.equal(out.status, 403);
    }

    // 7. 访达显示 & 保存到工作区
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleReveal(
        makeMockReq("POST", "/plugins/banana-canvas/reveal", { path: uploaded.path }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      assert.equal(revealed.length, 1);
    }
    {
      const wsDir = join(tmp, "workspace-export");
      const { res, done } = makeMockRes();
      await rt.handlers.handleSaveToWorkspace(
        makeMockReq("POST", "/plugins/banana-canvas/save-to-workspace", {
          path: uploaded.path,
          workspaceDir: wsDir,
          fileName: "hero-shot",
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      const data = out.json();
      assert.equal(existsSync(data.destPath), true);
    }

    // 8. 取消运行中的任务
    const hangSpawn = createFakeSpawn(outImg, { hang: true });
    const rtCancel = createBananaCanvasRuntime({ baseDir: tmp, gflowBin: process.execPath, spawnFn: hangSpawn.spawnFn });
    const { job: hangJob } = rtCancel.startGenerateJob({
      sessionId: "sess-cancel",
      prompt: "测试取消",
    });
    const { res: cancelRes, done: cancelDone } = makeMockRes();
    await rtCancel.handlers.handleJobCancel(
      makeMockReq("POST", "/plugins/banana-canvas/job/cancel", { id: hangJob.id }),
      cancelRes,
    );
    const cancelOut = await cancelDone;
    assert.equal(cancelOut.status, 200);
    assert.equal(cancelOut.json().job.status, "cancelled");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("parseGflowJsonOutput 与 detectImageDimensions 解析稳健", () => {
  const parsed = parseGflowJsonOutput('warning: blah\n{"status":"ok","images":[]}');
  assert.deepEqual(parsed, { status: "ok", images: [] });
  const dims = detectImageDimensions(Buffer.from(TINY_PNG_BASE64, "base64"));
  assert.deepEqual(dims, { width: 1, height: 1 });
});

test("插件 apply 注册路由与 /canvas 斜杠命令", async () => {
  const routes = [];
  const commands = [];
  const ctx = {
    webServer: {
      register: (route) => {
        routes.push(route);
        return () => {};
      },
    },
    commands: {
      register: (cmd) => {
        commands.push(cmd);
        return () => {};
      },
    },
    effect: (fn) => fn(),
  };

  apply(ctx, { enabled: true });
  assert.ok(routes.length >= 11);
  assert.ok(routes.some((r) => r.path === "/plugins/banana-canvas/generate"));
  assert.equal(commands.length, 1);
  assert.equal(commands[0].name, "canvas");

  const helpMsg = await commands[0].handler({ rawInput: "", sessionId: "test-cmd" });
  assert.match(helpMsg, /Banana 画布/);
  const statusMsg = await commands[0].handler({ rawInput: "status", sessionId: "test-cmd" });
  assert.match(statusMsg, /画布图像节点/);
});

test("client.js 语法有效并通过 window.__ModuleLoader__.load 正确导出", () => {
  const source = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) {
          loadedDef = def;
        },
      },
      location: { origin: "http://127.0.0.1:3000" },
    },
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(source, sandbox, { filename: "client.js" });

  assert.ok(loadedDef, "client.js 必须调用 window.__ModuleLoader__.load");
  assert.equal(loadedDef.id, "dsh-banana-canvas");
  assert.equal(typeof loadedDef.factory, "function");

  const mod = loadedDef.factory(() => ({}));
  assert.equal(mod.name, "dsh-banana-canvas");
  assert.deepEqual(Array.from(mod.inject), ["slots"]);
  assert.equal(typeof mod.apply, "function");
  assert.equal(typeof mod.buildBezierPath, "function");
  assert.equal(mod.QUICK_RECIPES, undefined, "已移除多余的 QUICK_RECIPES 预设标签");
  assert.equal(Array.from(mod.PROVIDER_OPTIONS).length, 6);
  assert.equal(mod.formatProviderBadge("gflow", "nano3"), "Banana 3 · GFlow");
  assert.equal(mod.formatProviderBadge("gemini-web", "nano-banana-web"), "🌐 Gemini 网页");
  assert.equal(mod.formatProviderBadge("chatgpt-web", "chatgpt-images-web"), "💬 ChatGPT 网页");
  assert.equal(mod.formatProviderBadge("openai-compat", "gpt-image-1"), "🔌 gpt-image-1");
  assert.equal(mod.formatProviderBadge("localai", "qwen21"), "🖥️ 本地 Qwen2.1");
  assert.equal(mod.formatProviderBadge("localai", "noctq-edit"), "🖥️ 本地 NoctQ V4");

  const pathStr = mod.buildBezierPath(
    { x: 0, y: 0, cardWidth: 280, cardHeight: 320 },
    { x: 400, y: 100, cardWidth: 280, cardHeight: 320 },
  );
  assert.match(pathStr, /^M 280 160 C /);
});

test("client.js 注册 documentPreviews 与 sidebar.right.tab.document 接管常见图片格式", () => {
  const source = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) {
          loadedDef = def;
        },
      },
      location: { origin: "http://127.0.0.1:3000" },
    },
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(source, sandbox, { filename: "client.js" });

  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (init) => [typeof init === "function" ? init() : init, () => {}],
    useEffect: (fn) => {
      try { fn(); } catch {}
    },
    useRef: (init) => ({ current: init }),
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
  };
  const mod = loadedDef.factory((id) => (id === "react" ? fakeReact : {}));

  // 1. 直接 ctx.get("documentPreviews") 模式
  const registeredDefs = [];
  const registeredSlots = [];
  const ctxDirect = {
    get: (key) => {
      if (key === "documentPreviews") {
        return {
          register: (def) => {
            registeredDefs.push(def);
            return () => {};
          },
        };
      }
      if (key === "sessions") {
        return {
          list: {
            getSnapshot: () => ({
              byId: { "sess-abc": { cwd: "/Users/demo/project" } },
            }),
          },
        };
      }
      return null;
    },
    slots: {
      inject: (_name, cb) => cb(),
      register: (opts, comp) => {
        registeredSlots.push({ opts, comp });
        return () => {};
      },
    },
    effect: (fn) => fn(),
  };

  mod.apply(ctxDirect);
  assert.equal(registeredDefs.length, 1);
  assert.equal(registeredDefs[0].id, "banana-canvas-image-doc");
  assert.equal(registeredDefs[0].priority, "extension");
  assert.equal(registeredDefs[0].loading, "renderer");
  assert.equal(registeredDefs[0].wrap, false);
  for (const ext of [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif"]) {
    assert.ok(registeredDefs[0].extensions.includes(ext), `应接管 ${ext}`);
    assert.ok(registeredDefs[0].binaryExtensions.includes(ext), `binaryExtensions 应包含 ${ext}`);
  }

  const docSlot = registeredSlots.find(
    (s) => s.opts.name === "sidebar.right.tab.document" && s.opts.key === "banana-canvas-image-doc",
  );
  assert.ok(docSlot, "应注册 sidebar.right.tab.document 渲染器");
  let loadedVersion = "";
  const rendered = docSlot.comp({
    resourceAddress: "dsh-resource://file/session/sess-abc/images/%E6%B5%8B%E8%AF%95.png",
    content: {
      revision: 3,
      loaded: (v) => {
        loadedVersion = v;
      },
    },
  });
  assert.equal(loadedVersion, "3");
  assert.equal(rendered.props.initialImagePath, "/Users/demo/project/images/测试.png");
  assert.equal(rendered.props.sessionId, "sess-abc");

  // 2. 延迟 ctx.inject(["documentPreviews"], ...) 模式
  const injectedDefs = [];
  const ctxInject = {
    get: () => null,
    inject: (deps, cb) => {
      if (deps.includes("documentPreviews")) {
        cb({
          get: (k) =>
            k === "documentPreviews"
              ? {
                  register: (def) => {
                    injectedDefs.push(def);
                    return () => {};
                  },
                }
              : null,
          effect: (fn) => fn(),
        });
      }
      return { dispose: () => {} };
    },
    slots: {
      inject: (_name, cb) => cb(),
      register: () => () => {},
    },
    effect: (fn) => fn(),
  };
  mod.apply(ctxInject);
  assert.equal(injectedDefs.length, 1);
  assert.equal(injectedDefs[0].id, "banana-canvas-image-doc");

  // 3. file:// 与路径标准化
  assert.equal(
    mod.resolveDocumentImagePath(ctxDirect, { resourceAddress: "file:///Users/demo/%E5%9B%BE%E7%89%87.webp" }),
    "/Users/demo/图片.webp",
  );
});

test("POST /plugins/banana-canvas/upload 支持 localPath 直接登记本地图片且可安全读取", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-local-reg-"));
  const externalDir = join(tmp, "external-photos");
  mkdirSync(externalDir, { recursive: true });
  const localImg = join(externalDir, "hero.png");
  writeFileSync(localImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  const rt = createBananaCanvasRuntime({ baseDir: join(tmp, "canvas-data") });
  try {
    // 1. 通过 localPath 直登本地图片
    const { res, done } = makeMockRes();
    await rt.handlers.handleUpload(
      makeMockReq("POST", "/plugins/banana-canvas/upload", {
        sessionId: "sess-local",
        localPath: localImg,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const data = out.json();
    assert.equal(data.ok, true);
    assert.equal(data.path, localImg, "应直接登记原路径而非重复拷贝");
    assert.equal(data.width, 1);
    assert.equal(data.height, 1);
    assert.match(data.url, /\/plugins\/banana-canvas\/file\?path=/);

    // 2. /file 接口可以安全读取已登记的外部本地图片
    const { res: fileRes, done: fileDone } = makeMockRes();
    rt.handlers.handleFile(
      makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(localImg)}`),
      fileRes,
    );
    const fileOut = await fileDone;
    assert.equal(fileOut.status, 200);
    assert.equal(fileOut.headers["Content-Type"], "image/png");
    assert.equal(fileOut.body.length, Buffer.from(TINY_PNG_BASE64, "base64").length);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("UsageTracker 计数、60 张上限判断与跨日自动归零", () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-usage-"));
  try {
    let fakeDate = new Date(2026, 11, 9, 10, 0, 0);
    const tracker = new UsageTracker({
      baseDir: tmp,
      gflowDailyLimit: 60,
      nowFn: () => fakeDate,
    });

    assert.equal(tracker.isGflowDailyLimitReached(), false);
    tracker.recordUsage("gflow", 59);
    assert.equal(tracker.getTodayUsage().gflow, 59);
    assert.equal(tracker.isGflowDailyLimitReached(), false);

    tracker.recordUsage("gflow", 1);
    assert.equal(tracker.getTodayUsage().gflow, 60);
    assert.equal(tracker.isGflowDailyLimitReached(), true);

    tracker.recordUsage("gemini-web", 3);
    tracker.recordUsage("localai", 2);
    const summary = tracker.getTodayUsage();
    assert.equal(summary["gemini-web"], 3);
    assert.equal(summary.localai, 2);
    assert.equal(summary.total, 65);

    // 跨日后自动归零
    fakeDate = new Date(2026, 11, 10, 0, 5, 0);
    const nextDay = tracker.getTodayUsage();
    assert.equal(nextDay.date, "2026-12-10");
    assert.equal(nextDay.gflow, 0);
    assert.equal(nextDay["gemini-web"], 0);
    assert.equal(nextDay.localai, 0);
    assert.equal(tracker.isGflowDailyLimitReached(), false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("isQuotaExhaustedError 精准识别中英文限流与配额耗尽错误", () => {
  const positives = [
    "HTTP 429 Too Many Requests",
    "Rate limit exceeded, please retry later",
    "Daily limit reached for image generation",
    "Error: RESOURCE_EXHAUSTED: Quota exceeded",
    "Insufficient credits to complete request",
    "今日额度已用完，请明天再试",
    "触发限流，请求过于频繁",
    "日配额耗尽，已达日上限",
  ];
  for (const msg of positives) {
    assert.equal(isQuotaExhaustedError(msg), true, `应识别为配额/限流错误：${msg}`);
  }

  const negatives = [
    "ENOENT: no such file or directory",
    "提示词不能为空",
    "Invalid aspect ratio parameter",
    "Connection refused 127.0.0.1:9010",
  ];
  for (const msg of negatives) {
    assert.equal(isQuotaExhaustedError(msg), false, `不应误判为配额错误：${msg}`);
  }
});

test("isAntiBotOrRiskError 精准识别中英文反人机与风控错误", () => {
  const positives = [
    "Google reCAPTCHA challenge required",
    "Blocked by Cloudflare Turnstile captcha",
    "Unusual traffic detected from your computer network",
    "Please verify you are human before continuing",
    "触发谷歌反人机验证，请手动完成人机身份验证",
    "上传素材触发风控拦截，需要安全验证",
  ];
  for (const msg of positives) {
    assert.equal(isAntiBotOrRiskError(msg), true, `应识别为反人机/风控错误：${msg}`);
  }

  const negatives = [
    "参考图路径无效",
    "提示词不能为空",
    "Invalid aspect ratio parameter",
    "HTTP 429 Too Many Requests",
  ];
  for (const msg of negatives) {
    assert.equal(isAntiBotOrRiskError(msg), false, `不应误判为反人机错误：${msg}`);
  }
});

test("executeWithProviderRouter 智能接力：直出、满 60 张自动切、限流自动切与非限流原样报错", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-router-"));
  try {
    // 1. GFlow 正常直出
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u1"), gflowDailyLimit: 60 });
      let webCalled = false;
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => ({ ok: true, model: "nano3", images: [{ local_path: "/a.png" }] }),
        execGeminiWeb: async () => {
          webCalled = true;
          return { ok: true, images: [{ local_path: "/web.png" }] };
        },
      });
      assert.equal(res.provider, "gflow");
      assert.equal(res.fallbackFrom, "");
      assert.equal(webCalled, false);
      assert.equal(tracker.getTodayUsage().gflow, 1);
    }

    // 2. GFlow 已满 60 张直接切 Gemini 网页端
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u2"), gflowDailyLimit: 60 });
      tracker.recordUsage("gflow", 60);
      let gflowCalled = false;
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => {
          gflowCalled = true;
          return { ok: true, images: [{ local_path: "/g.png" }] };
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web.png" }],
        }),
      });
      assert.equal(gflowCalled, false);
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /60\/60/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 3. GFlow 报 429 限流时自动无缝切 Gemini 网页端
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u3"), gflowDailyLimit: 60 });
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => {
          throw new Error("HTTP 429: daily quota exceeded");
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web-fallback.png" }],
        }),
      });
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /限流|配额/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 4. 带参考图上传时自动跳过无头 GFlow，直接无缝切 Gemini 网页端（BrowserOS neo）
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u4-refs"), gflowDailyLimit: 60 });
      let gflowCalled = false;
      const res = await executeWithProviderRouter({
        provider: "auto",
        hasRefs: true,
        usageTracker: tracker,
        execGflow: async () => {
          gflowCalled = true;
          return { ok: true, images: [{ local_path: "/g.png" }] };
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web-refs.png" }],
        }),
      });
      assert.equal(gflowCalled, false);
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /参考图上传.*BrowserOS neo/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 5. GFlow 命中反人机/风控验证报错时自动无缝切 Gemini 网页端（BrowserOS neo）
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u5-antibot"), gflowDailyLimit: 60 });
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => {
          throw new Error("reCAPTCHA challenge triggered: unusual traffic detected");
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web-antibot.png" }],
        }),
      });
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /反人机\/风控.*BrowserOS neo/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 6. GFlow 报普通错误时不静默乱切
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u4"), gflowDailyLimit: 60 });
      let webCalled = false;
      await assert.rejects(
        () =>
          executeWithProviderRouter({
            provider: "auto",
            usageTracker: tracker,
            execGflow: async () => {
              throw new Error("参考图路径无效");
            },
            execGeminiWeb: async () => {
              webCalled = true;
              return { ok: true, images: [] };
            },
          }),
        /参考图路径无效/,
      );
      assert.equal(webCalled, false);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("BrowserOsMcpClient 支持 JSON 与 SSE 响应解析及会话握手", async () => {
  const jsonParsed = parseMcpResponseBody('{"jsonrpc":"2.0","id":1,"result":{"ok":true}}', "application/json");
  assert.deepEqual(jsonParsed.result, { ok: true });

  const sseRaw = [
    "event: message",
    'data: {"jsonrpc":"2.0","method":"notifications/progress","params":{"p":1}}',
    "",
    "event: message",
    'data: {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"<<<DBC_GEMINI_RESULT_BEGIN>>>{\\"ok\\":true,\\"pageId\\":\\"p1\\"}<<<DBC_GEMINI_RESULT_END>>>"}]}}',
    "",
  ].join("\n");
  const sseParsed = parseMcpResponseBody(sseRaw, "text/event-stream");
  assert.equal(sseParsed.id, 2);

  const seenHeaders = [];
  const fakeFetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    seenHeaders.push({ method: body.method, sid: opts.headers["mcp-session-id"] || "" });
    if (body.method === "initialize") {
      return {
        ok: true,
        status: 200,
        headers: new Map([
          ["content-type", "application/json"],
          ["mcp-session-id", "sid-abc-123"],
        ]),
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { protocolVersion: "2025-03-26" } }),
      };
    }
    if (body.method === "notifications/initialized") {
      return { ok: true, status: 202, headers: new Map(), text: async () => "" };
    }
    return {
      ok: true,
      status: 200,
      headers: new Map([["content-type", "text/event-stream"]]),
      text: async () => sseRaw,
    };
  };

  const client = new BrowserOsMcpClient({ serverUrl: "http://127.0.0.1:9010/mcp", fetchImpl: fakeFetch });
  const result = await client.runScript("return 1;", { timeout: 20_000 });
  assert.deepEqual(result, { ok: true, pageId: "p1" });
  assert.equal(seenHeaders[0].method, "initialize");
  assert.equal(seenHeaders[2].method, "tools/call");
  assert.equal(seenHeaders[2].sid, "sid-abc-123");
});

test("LocalAI 参数构造、样张单发与 8192 保护性报错原样透传", async () => {
  const t2i = buildLocalAiImageArgs({
    brokerPath: "/fake/media_broker.py",
    preset: "qwen21",
    prompt: "一杯冰美式咖啡",
    aspect: "16:9",
  });
  assert.deepEqual(t2i.args, [
    "/fake/media_broker.py",
    "image",
    "--preset",
    "qwen21",
    "--prompt",
    "一杯冰美式咖啡",
    "--width",
    "1344",
    "--height",
    "768",
  ]);
  assert.equal(t2i.args.includes("--batch"), false);

  const edit = buildLocalAiImageArgs({
    brokerPath: "/fake/media_broker.py",
    preset: "qwen21",
    prompt: "换成红色包装",
    aspect: "3:4",
    inputRelativePath: "canvas-edit/123-demo.png",
  });
  assert.equal(edit.preset, "edit21");
  assert.ok(edit.args.includes("--input"));
  assert.ok(edit.args.includes("--denoise"));
  assert.equal(edit.args[edit.args.indexOf("--denoise") + 1], "1");

  const tmp = mkdtempSync(join(tmpdir(), "dbc-localai-"));
  try {
    const outDir = join(tmp, "assets");
    const inboxDir = join(tmp, "inbox");
    const outputsDir = join(tmp, "outputs");
    const fakeOutFile = join(outputsDir, "qwen21_0001.png");
    const fakeRefFile = join(tmp, "src.png");
    writeFileSync(fakeRefFile, Buffer.from(TINY_PNG_BASE64, "base64"));

    // 1. 8192 保护性报错原样透传
    const protectiveMsg = "8192 保护性拦截：已有同底图样张任务正在运行，请等待出图确认后再提交";
    await assert.rejects(
      () =>
        runLocalAiImageGeneration({
          prompt: "测试保护性报错",
          aspect: "1:1",
          refPaths: [fakeRefFile],
          preset: "qwen21",
          outputDir: outDir,
          inboxDir,
          outputsDir,
          execFileFn: (_bin, _args, _opts, cb) =>
            cb(
              new Error("exit 1"),
              JSON.stringify({ ok: false, error: protectiveMsg, status: "not_submitted" }),
              "",
            ),
        }),
      (err) => err.message === protectiveMsg,
    );

    // 2. 正常提交 -> 轮询 status -> 复制成品到会话 assets
    mkdirSync(outputsDir, { recursive: true });
    writeFileSync(fakeOutFile, Buffer.from(TINY_PNG_BASE64, "base64"));
    let statusCalls = 0;
    const okRes = await runLocalAiImageGeneration({
      prompt: "一杯咖啡",
      aspect: "1:1",
      preset: "noctq",
      outputDir: outDir,
      inboxDir,
      outputsDir,
      pollIntervalMs: 10,
      execFileFn: (_bin, args, _opts, cb) => {
        if (args[1] === "image") {
          cb(null, JSON.stringify({ ok: true, job: { id: "img-job-88", status: "queued" } }), "");
          return;
        }
        if (args[1] === "status" && args[2] === "img-job-88") {
          statusCalls += 1;
          if (statusCalls === 1) {
            cb(null, JSON.stringify({ ok: true, job: { id: "img-job-88", status: "running" } }), "");
          } else {
            cb(
              null,
              JSON.stringify({
                ok: true,
                job: { id: "img-job-88", status: "done", outputs: [{ filename: "qwen21_0001.png", subfolder: "" }] },
              }),
              "",
            );
          }
          return;
        }
        cb(new Error("unexpected"), "", "");
      },
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.provider, "localai");
    assert.equal(okRes.model, "noctq");
    assert.equal(okRes.images.length, 1);
    assert.equal(existsSync(okRes.images[0].local_path), true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("端到端 HTTP 路由：health 多通道状态与 generate 自动接力落盘", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-multi-e2e-"));
  const webImg = join(tmp, "web-out.png");
  writeFileSync(webImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  const rt = createBananaCanvasRuntime({
    baseDir: tmp,
    gflowBin: process.execPath,
    gflowDailyLimit: 60,
    execFileFn: (_bin, _args, _opts, cb) => cb(null, "gflow 1.0.0", ""),
    probeProviders: async () => ({
      geminiWeb: { ok: true, url: "http://127.0.0.1:9010/mcp", latencyMs: 18 },
      localai: { ok: true, presets: [{ preset: "qwen21", state: "offline" }, { preset: "noctq", state: "offline" }] },
    }),
    execGflow: async () => {
      throw new Error("HTTP 429: daily limit reached");
    },
    execGeminiWeb: async () => ({
      ok: true,
      provider: "gemini-web",
      model: "nano-banana-web",
      images: [{ local_path: webImg, width: 1024, height: 1024 }],
    }),
  });

  try {
    // 1. Health 包含 providers 与 usage 且兼容原有字段
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleHealth(makeMockReq("GET", "/plugins/banana-canvas/health"), res);
      const out = await done;
      assert.equal(out.status, 200);
      const data = out.json();
      assert.equal(data.ok, true);
      assert.equal(data.providers.gflow.ok, true);
      assert.equal(data.providers.gflow.dailyLimit, 60);
      assert.equal(data.providers.geminiWeb.ok, true);
      assert.equal(data.providers.localai.ok, true);
      assert.equal(data.usage.gflow, 0);
    }

    // 2. Generate 触发 GFlow 限流 -> 自动接力 Gemini 网页端
    let jobId = "";
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleGenerate(
        makeMockReq("POST", "/plugins/banana-canvas/generate", {
          sessionId: "sess-multi",
          provider: "auto",
          prompt: "一只在月光下的白猫",
          aspect: "1:1",
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 202);
      jobId = out.json().job.id;
    }

    await new Promise((r) => setTimeout(r, 60));

    const job = rt.getJob(jobId);
    assert.equal(job.status, "completed");
    assert.equal(job.provider, "gemini-web");
    assert.equal(job.fallbackFrom, "gflow");
    assert.match(job.fallbackReason, /限流|配额/);

    const st = rt.loadSessionState("sess-multi");
    assert.equal(st.nodes.length, 1);
    assert.equal(st.nodes[0].provider, "gemini-web");
    assert.equal(st.nodes[0].fallbackFrom, "gflow");
    assert.equal(rt.usageTracker.getTodayUsage()["gemini-web"], 1);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("ProviderConfigStore 支持多预设持久化、密钥掩码保护与留空沿用", () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-cfg-"));
  try {
    const store = new ProviderConfigStore(tmp);
    const initial = store.getPublicConfig();
    assert.ok(initial.openaiProfiles.length >= 3);
    assert.equal(initial.openaiProfiles[0].id, "openai-gpt-image");

    // 写入明文密钥后，公开读取仅返回掩码
    const saved = store.save({
      activeOpenAiProfileId: "openai-gpt-image",
      openaiProfiles: [
        {
          id: "openai-gpt-image",
          name: "OpenAI 官方",
          baseUrl: "https://api.openai.com/v1/",
          model: "gpt-image-1",
          apiKey: "sk-test-1234567890abcd",
          supportsEdit: true,
        },
      ],
    });
    assert.equal(saved.openaiProfiles[0].hasApiKey, true);
    assert.equal(saved.openaiProfiles[0].apiKeyMasked, "sk-t***abcd");
    assert.equal(saved.openaiProfiles[0].apiKey, undefined);

    // 再次保存时留空 apiKey，必须自动保留原密钥
    store.save({
      openaiProfiles: [
        {
          id: "openai-gpt-image",
          name: "OpenAI 官方新版",
          baseUrl: "https://api.openai.com/v1",
          model: "gpt-image-1.5",
          apiKey: "",
          supportsEdit: true,
        },
      ],
    });
    const raw = store.getActiveOpenAiProfile("openai-gpt-image");
    assert.equal(raw.apiKey, "sk-test-1234567890abcd");
    assert.equal(raw.model, "gpt-image-1.5");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("runOpenAiCompatImageGeneration 支持文生图(b64_json)与参考图改图(FormData + url下载)", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-oai-"));
  const outDir = join(tmp, "out");
  const refImg = join(tmp, "ref.png");
  writeFileSync(refImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  try {
    // 1. 文生图走 /images/generations，解析 b64_json
    const calls = [];
    const t2iRes = await runOpenAiCompatImageGeneration({
      prompt: "赛博朋克雨夜茶馆",
      aspect: "16:9",
      count: 1,
      profile: {
        id: "openai-gpt-image",
        name: "OpenAI GPT Image",
        baseUrl: "https://api.example.test/v1",
        model: "gpt-image-1",
        apiKey: "sk-demo-key",
        supportsEdit: true,
      },
      outputDir: outDir,
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ data: [{ b64_json: TINY_PNG_BASE64 }] }),
        };
      },
    });
    assert.equal(t2iRes.ok, true);
    assert.equal(t2iRes.provider, "openai-compat");
    assert.equal(t2iRes.images.length, 1);
    assert.equal(existsSync(t2iRes.images[0].local_path), true);
    assert.equal(calls[0].url, "https://api.example.test/v1/images/generations");

    // 2. 带参考图走 /images/edits，解析 url 并下载落盘
    const editCalls = [];
    const editRes = await runOpenAiCompatImageGeneration({
      prompt: "把背景换成雪山",
      aspect: "1:1",
      count: 1,
      refPaths: [refImg],
      profile: {
        id: "openai-gpt-image",
        name: "OpenAI GPT Image",
        baseUrl: "https://api.example.test/v1",
        model: "gpt-image-1",
        apiKey: "sk-demo-key",
        supportsEdit: true,
      },
      outputDir: outDir,
      fetchImpl: async (url, init) => {
        editCalls.push({ url, init });
        if (String(url).endsWith("/images/edits")) {
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ data: [{ url: "https://cdn.example.test/out.png" }] }),
          };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => "image/png" },
          arrayBuffer: async () => Buffer.from(TINY_PNG_BASE64, "base64"),
        };
      },
    });
    assert.equal(editRes.ok, true);
    assert.equal(editCalls[0].url, "https://api.example.test/v1/images/edits");
    assert.equal(existsSync(editRes.images[0].local_path), true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("runChatGptWebImageGeneration 三阶段落盘与 /providers-config 路由验收", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-cgpt-"));
  const outDir = join(tmp, "out");
  try {
    let stage = 0;
    const fakeMcp = {
      async runScript() {
        stage += 1;
        if (stage === 1) return { ok: true, pageId: "pg-99", baselineSrcs: [] };
        if (stage === 2) return { ok: true, ready: true, src: "https://chatgpt.com/img/1.png", width: 1024, height: 1024 };
        if (stage === 3) return { ok: true, mimeType: "image/png", dataBase64: TINY_PNG_BASE64, width: 1024, height: 1024 };
        return { ok: true };
      },
    };
    const res = await runChatGptWebImageGeneration({
      prompt: "水彩风格的杭州西湖断桥",
      aspect: "16:9",
      outputDir: outDir,
      mcpClient: fakeMcp,
    });
    assert.equal(res.ok, true);
    assert.equal(res.provider, "chatgpt-web");
    assert.equal(existsSync(res.images[0].local_path), true);

    // HTTP 路由校验：providers-config 读写
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    const route = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/providers-config");
    assert.ok(route, "应注册 /plugins/banana-canvas/providers-config 路由");
    const { res: postRes, done: postDone } = makeMockRes();
    route.handler(
      makeMockReq("POST", "/plugins/banana-canvas/providers-config", {
        activeOpenAiProfileId: "openai-gpt-image",
        openaiProfiles: [
          {
            id: "openai-gpt-image",
            name: "GPT Image 1",
            baseUrl: "https://api.openai.com/v1",
            model: "gpt-image-1",
            apiKey: "sk-live-abcdef1234",
            supportsEdit: true,
          },
        ],
      }),
      postRes,
    );
    const postOut = await postDone;
    assert.equal(postOut.status, 200);
    assert.equal(postOut.json().config.openaiProfiles[0].hasApiKey, true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("openBananaCanvasEntry 传对象给 betterSidebar.openTab 并注册文件树与图片右键动作", () => {
  const clientCode = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const mockReact = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: (v) => [typeof v === "function" ? v() : v, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
  };
  const sandbox = {
    window: {
      __ModuleLoader__: { load: (def) => { loadedDef = def; } },
      location: { origin: "http://127.0.0.1:50052", pathname: "/", search: "" },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
      React: mockReact,
    },
    console,
    URL,
    CustomEvent: class CustomEvent {
      constructor(type, init) {
        this.type = type;
        this.detail = init?.detail;
      }
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(clientCode, sandbox);
  const mod = loadedDef.factory((id) => (id === "react" ? mockReact : {}));

  const openCalls = [];
  const fileActions = [];
  const tabActions = [];
  const fakeBs = {
    registerTab: () => () => {},
    registerFileAction: (d) => { fileActions.push(d); return () => {}; },
    registerTabAction: (d) => { tabActions.push(d); return () => {}; },
    openTab: (seed, scope) => { openCalls.push({ seed, scope }); },
  };
  const ctx = {
    get: (k) => (k === "betterSidebar" ? fakeBs : null),
    slots: { inject: () => () => {}, register: () => () => {} },
    effect: (fn) => fn(),
  };
  mod.apply(ctx);

  assert.equal(fileActions.length, 1);
  assert.equal(fileActions[0].when({ path: "/tmp/demo.png", isDir: false }), true);
  assert.equal(fileActions[0].when({ path: "/tmp/readme.md", isDir: false }), false);
  assert.equal(tabActions.length, 1);

  mod.openBananaCanvasEntry("sess-99", { imagePath: "/tmp/hero.png" });
  assert.equal(openCalls.length, 1);
  assert.equal(typeof openCalls[0].seed, "object");
  assert.equal(openCalls[0].seed.type, "banana-canvas");
  assert.equal(openCalls[0].seed.path, "/tmp/hero.png");
  assert.equal(openCalls[0].scope.sessionId, "sess-99");

  assert.equal(
    mod.extractLocalPathFromUrlOrRaw("http://127.0.0.1:50052/plugins/finder-reveal/view?path=%2Ftmp%2F%E6%B5%8B%E8%AF%95.jpg"),
    "/tmp/测试.jpg",
  );
  assert.equal(
    mod.extractLocalPathFromUrlOrRaw("/plugins/agy-link/media?path=%2FUsers%2Fdemo%2Fa.png"),
    "/Users/demo/a.png",
  );
});

test("buildCompositeBlendPrompt 包含前景位置/文字/Logo 100% 保真与光影融合约束", () => {
  const promptSingle = buildCompositeBlendPrompt({ prompt: "暖阳午后窗边柔光", foregroundCount: 1 });
  assert.match(promptSingle, /参考图 1/);
  assert.match(promptSingle, /参考图 2/);
  assert.match(promptSingle, /参考图 3/);
  assert.match(promptSingle, /位置|比例/);
  assert.match(promptSingle, /包装印刷文字|Logo/);
  assert.match(promptSingle, /接触阴影|contact shadows/);
  assert.match(promptSingle, /边缘融光|edge light wrap/);
  assert.match(promptSingle, /暖阳午后窗边柔光/);

  const promptMulti = buildCompositeBlendPrompt({ foregroundCount: 2 });
  assert.match(promptMulti, /参考图 2 至 图 3/);
  assert.match(promptMulti, /参考图 4/);
});

test("POST /plugins/banana-canvas/cutout 生成透明子节点与 cutout 连线，未安装工具时优雅回退", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-cutout-"));
  try {
    const cutoutCalls = [];
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      cutoutBin: join(tmp, "nonexistent-cutout.py"),
      execCutout: async ({ inputPath, outputPath, despill }) => {
        cutoutCalls.push({ inputPath, outputPath, despill });
        writeFileSync(outputPath, Buffer.from(TINY_PNG_BASE64, "base64"));
      },
      probeProviders: async () => ({
        geminiWeb: { ok: false, url: "http://127.0.0.1:9000/mcp" },
        localai: { ok: false, presets: [] },
      }),
    });

    // 先上传一张源图并写入节点
    const uploaded = rt.saveDataUrlToAssets("sess-cut", TINY_PNG_DATA_URL, "src");
    await rt.enqueueSessionWrite("sess-cut", (st) => {
      st.nodes.push({
        id: "node-src-1",
        kind: "image",
        title: "精华液瓶子",
        imagePath: uploaded.path,
        url: uploaded.url,
        width: 1,
        height: 1,
        x: 100,
        y: 120,
        cardWidth: 280,
        cardHeight: 280,
      });
      return st;
    });

    // 1. 正常调用 mock 离线抠图器
    const cutoutRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/cutout");
    assert.ok(cutoutRoute, "应注册 /plugins/banana-canvas/cutout 路由");

    const { res, done } = makeMockRes();
    cutoutRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/cutout", {
        sessionId: "sess-cut",
        sourceNodeId: "node-src-1",
        sourceImagePath: uploaded.path,
        despill: true,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const body = out.json();
    assert.equal(body.ok, true);
    assert.equal(body.engine, "local-birefnet");
    assert.equal(cutoutCalls.length, 1);
    assert.equal(cutoutCalls[0].despill, true);
    assert.equal(body.node.isCutout, true);
    assert.equal(body.node.hasAlpha, true);
    assert.equal(body.node.parentId, "node-src-1");
    assert.equal(existsSync(body.node.imagePath), true);
    assert.equal(body.edge.from, "node-src-1");
    assert.equal(body.edge.to, body.node.id);
    assert.equal(body.edge.kind, "cutout");

    const savedState = rt.loadSessionState("sess-cut");
    assert.equal(savedState.nodes.length, 2);
    assert.equal(savedState.edges.length, 1);

    // 2. 未安装本地工具且无 mock 时优雅回退不崩溃，同时 health 正确上报 capabilities.localCutout
    const rtMissing = createBananaCanvasRuntime({
      baseDir: tmp,
      cutoutBin: join(tmp, "does-not-exist-cutout.py"),
      probeProviders: async () => ({
        geminiWeb: { ok: false, url: "http://127.0.0.1:9000/mcp" },
        localai: { ok: false, presets: [] },
      }),
    });
    const health = await rtMissing.checkHealth();
    assert.equal(health.capabilities.localCutout, false);

    const missingRoute = rtMissing.getRoutes().find((r) => r.path === "/plugins/banana-canvas/cutout");
    const { res: res2, done: done2 } = makeMockRes();
    missingRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/cutout", {
        sessionId: "sess-cut",
        sourceNodeId: "node-src-1",
        sourceImagePath: uploaded.path,
      }),
      res2,
    );
    const out2 = await done2;
    assert.equal(out2.status, 200);
    const body2 = out2.json();
    assert.equal(body2.ok, false);
    assert.equal(body2.fallbackSuggested, "banana-alpha");
    assert.match(body2.error, /未检测到本地离线抠图工具/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("POST /plugins/banana-canvas/generate (mode: blend) 落盘布局引导图、组装多参考图并建立双血缘连线", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-blend-"));
  try {
    const capturedCalls = [];
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      execGflow: async ({ job, refs, outputDir }) => {
        capturedCalls.push({ job, refs });
        const outFile = join(outputDir, "blended-out.png");
        writeFileSync(outFile, Buffer.from(TINY_PNG_BASE64, "base64"));
        return {
          ok: true,
          provider: "gflow",
          model: job.model,
          images: [{ local_path: outFile, width: 1024, height: 1024 }],
        };
      },
      probeProviders: async () => ({
        geminiWeb: { ok: false, url: "http://127.0.0.1:9000/mcp" },
        localai: { ok: false, presets: [] },
      }),
    });

    const bgAsset = rt.saveDataUrlToAssets("sess-blend", TINY_PNG_DATA_URL, "bg");
    const fgAsset = rt.saveDataUrlToAssets("sess-blend", TINY_PNG_DATA_URL, "fg");
    await rt.enqueueSessionWrite("sess-blend", (st) => {
      st.nodes.push(
        {
          id: "node-bg",
          kind: "image",
          title: "木桌背景",
          imagePath: bgAsset.path,
          url: bgAsset.url,
          width: 1024,
          height: 1024,
          x: 100,
          y: 100,
          cardWidth: 320,
          cardHeight: 320,
        },
        {
          id: "node-fg",
          kind: "image",
          title: "透明商品",
          imagePath: fgAsset.path,
          url: fgAsset.url,
          width: 512,
          height: 512,
          x: 160,
          y: 180,
          cardWidth: 160,
          cardHeight: 160,
          isCutout: true,
          hasAlpha: true,
        },
      );
      return st;
    });

    const genRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/generate");
    const { res, done } = makeMockRes();
    genRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/generate", {
        sessionId: "sess-blend",
        mode: "blend",
        provider: "gflow",
        prompt: "清晨柔光与木桌自然倒影",
        sourceNodeId: "node-bg",
        backgroundImagePath: bgAsset.path,
        foregroundPaths: [fgAsset.path],
        extraRefNodeIds: ["node-fg"],
        compositeLayoutDataUrl: TINY_PNG_DATA_URL,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 202);
    const jobId = out.json().job.id;

    await new Promise((r) => setTimeout(r, 60));

    const job = rt.getJob(jobId);
    assert.equal(job.status, "completed");
    assert.equal(job.mode, "blend");
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0].refs.length, 3);
    assert.equal(existsSync(capturedCalls[0].refs[0]), true, "拼贴布局引导图应落盘");
    assert.equal(capturedCalls[0].refs[1], fgAsset.path);
    assert.equal(capturedCalls[0].refs[2], bgAsset.path);
    assert.match(capturedCalls[0].job.finalPrompt, /接触阴影|contact shadows/);

    const st = rt.loadSessionState("sess-blend");
    assert.equal(st.nodes.length, 3);
    const blendedNode = st.nodes.find((n) => n.mode === "blend");
    assert.ok(blendedNode, "应创建 mode=blend 的融合节点");
    const bgEdge = st.edges.find((e) => e.from === "node-bg" && e.to === blendedNode.id);
    const fgEdge = st.edges.find((e) => e.from === "node-fg" && e.to === blendedNode.id);
    assert.ok(bgEdge, "应建立背景节点到融合节点的血缘连线");
    assert.ok(fgEdge, "应建立前景节点到融合节点的血缘连线");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("POST /plugins/banana-canvas/stitch-save 落盘羽化回贴图、保留 rawGeneratedPath 并标记 pixelLocked", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-stitch-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    const rawAsset = rt.saveDataUrlToAssets("sess-stitch", TINY_PNG_DATA_URL, "raw-gen");
    await rt.enqueueSessionWrite("sess-stitch", (st) => {
      st.nodes.push({
        id: "node-gen-1",
        kind: "image",
        title: "局部改图结果",
        imagePath: rawAsset.path,
        url: rawAsset.url,
        width: 1,
        height: 1,
        x: 420,
        y: 120,
        cardWidth: 280,
        cardHeight: 280,
      });
      return st;
    });

    const stitchRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/stitch-save");
    assert.ok(stitchRoute, "应注册 /plugins/banana-canvas/stitch-save 路由");

    const { res, done } = makeMockRes();
    stitchRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/stitch-save", {
        sessionId: "sess-stitch",
        nodeId: "node-gen-1",
        stitchedDataUrl: TINY_PNG_DATA_URL,
        featherPx: 14,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const body = out.json();
    assert.equal(body.ok, true);
    assert.equal(body.node.pixelLocked, true);
    assert.equal(body.node.featherPx, 14);
    assert.equal(body.node.rawGeneratedPath, rawAsset.path);
    assert.notEqual(body.node.imagePath, rawAsset.path);
    assert.equal(existsSync(body.node.imagePath), true);

    const saved = rt.loadSessionState("sess-stitch");
    const nodeInState = saved.nodes.find((n) => n.id === "node-gen-1");
    assert.equal(nodeInState.pixelLocked, true);
    assert.equal(nodeInState.rawGeneratedPath, rawAsset.path);
    assert.equal(nodeInState.imagePath, body.node.imagePath);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
