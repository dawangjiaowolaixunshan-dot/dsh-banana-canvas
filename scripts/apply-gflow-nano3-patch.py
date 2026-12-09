#!/usr/bin/env python3
"""
Nano Banana 3 (PAPER_VOLCANO / BELUGA_THINKING_*) 补丁固化脚本。

用途：
  当本机通过 uv / pip 升级 gflow-cli 后，如果新版本尚未原生合入 Nano Banana 3 支持，
  可运行本脚本安全、幂等地检查并重新打上补丁。

用法：
  python3 scripts/apply-gflow-nano3-patch.py --check   # 只读检查当前状态（默认）
  python3 scripts/apply-gflow-nano3-patch.py --apply   # 必要时备份并应用补丁
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def locate_gflow_package(gflow_bin: Path) -> Path:
    if not gflow_bin.exists():
        raise FileNotFoundError(f"未找到 gflow 可执行文件：{gflow_bin}")
    first_line = gflow_bin.read_text(encoding="utf-8", errors="ignore").splitlines()[0]
    if not first_line.startswith("#!"):
        raise RuntimeError(f"无法从 {gflow_bin} 识别 Python 解释器路径")
    py_exe = first_line[2:].strip().split()[0]
    out = subprocess.check_output(
        [py_exe, "-c", "import gflow_cli, pathlib; print(pathlib.Path(gflow_cli.__file__).parent)"],
        text=True,
    ).strip()
    pkg = Path(out)
    if not pkg.is_dir():
        raise FileNotFoundError(f"未找到 gflow_cli 包目录：{pkg}")
    return pkg


PATCH_SPECS = [
    {
        "rel_path": "api/image.py",
        "marker": 'PAPER_VOLCANO = "PAPER_VOLCANO"',
        "replacements": [
            (
                '    NARWHAL = "NARWHAL"\n',
                '    NARWHAL = "NARWHAL"\n    PAPER_VOLCANO = "PAPER_VOLCANO"\n',
            ),
            (
                '        "nanobanana2": Model.NARWHAL,\n',
                '        "nanobanana2": Model.NARWHAL,\n'
                '        # PAPER_VOLCANO — Nano Banana 3 on flow.google.com\n'
                '        "paper_volcano": Model.PAPER_VOLCANO,\n'
                '        "paper-volcano": Model.PAPER_VOLCANO,\n'
                '        "nano3": Model.PAPER_VOLCANO,\n'
                '        "nano-3": Model.PAPER_VOLCANO,\n'
                '        "nano-banana-3": Model.PAPER_VOLCANO,\n'
                '        "nano_banana_3": Model.PAPER_VOLCANO,\n'
                '        "nanobanana3": Model.PAPER_VOLCANO,\n'
                '        "banana3": Model.PAPER_VOLCANO,\n',
            ),
            (
                '        Model.NARWHAL: "Nano Banana 2.1 (labs last showed Nano Banana 2)",\n',
                '        Model.NARWHAL: "Nano Banana 2.1 (labs last showed Nano Banana 2)",\n'
                '        Model.PAPER_VOLCANO: "Nano Banana 3",\n',
            ),
            (
                "        Model.NARWHAL: 10,\n",
                "        Model.NARWHAL: 10,\n        Model.PAPER_VOLCANO: 14,\n",
            ),
        ],
    },
    {
        "rel_path": "api/model_catalog.py",
        "marker": 'ImageModel.PAPER_VOLCANO: ("paper_volcano", "PAPER_VOLCANO")',
        "replacements": [
            (
                '        ImageModel.NARWHAL: ("beluga_display", "BELUGA"),\n',
                '        ImageModel.NARWHAL: ("beluga_display", "BELUGA"),\n'
                '        ImageModel.PAPER_VOLCANO: ("paper_volcano", "PAPER_VOLCANO"),\n',
            ),
        ],
    },
    {
        "rel_path": "api/transports/_ui_common.py",
        "marker": "Model.PAPER_VOLCANO:",
        "replacements": [
            (
                '    Model.NARWHAL: ("[role=\'menuitem\']:has-text(\'Nano Banana 2\'):not(:has-text(\'Lite\'))",),\n',
                '    Model.NARWHAL: ("[role=\'menuitem\']:has-text(\'Nano Banana 2\'):not(:has-text(\'Lite\'))",),\n'
                '    Model.PAPER_VOLCANO: ("[role=\'menuitem\']:has-text(\'Nano Banana 3\')",),\n',
            ),
        ],
    },
    {
        "rel_path": "api/transports/_mc_common.py",
        "marker": "BELUGA_THINKING_HIGH",
        "replacements": [
            (
                '    ImageModel.NARWHAL: ModelMenuMatcher("Nano Banana 2", excludes=("Lite",)),\n',
                '    ImageModel.NARWHAL: ModelMenuMatcher("Nano Banana 2", excludes=("Lite",)),\n'
                '    ImageModel.PAPER_VOLCANO: ModelMenuMatcher("Nano Banana 3"),\n',
            ),
            (
                '    ImageModel.NARWHAL: ("NARWHAL", "BELUGA"),\n',
                '    ImageModel.NARWHAL: ("NARWHAL", "BELUGA"),\n'
                '    ImageModel.PAPER_VOLCANO: (\n'
                '        "PAPER_VOLCANO",\n'
                '        "BELUGA_THINKING_LOW",\n'
                '        "BELUGA_THINKING_MED",\n'
                '        "BELUGA_THINKING_HIGH",\n'
                '        "BELUGA_THINKING",\n'
                "    ),\n",
            ),
        ],
    },
    {
        "rel_path": "image_batch.py",
        "marker": '"nano3"',
        "replacements": [
            (
                "ALLOWED_MODELS: tuple[str, ...] = (\n",
                'ALLOWED_MODELS: tuple[str, ...] = (\n'
                '    "nano3",\n'
                '    "nano-3",\n'
                '    "nano-banana-3",\n'
                '    "banana3",\n',
            ),
        ],
    },
]


def process_spec(pkg_dir: Path, spec: dict, apply_mode: bool) -> str:
    target = pkg_dir / spec["rel_path"]
    if not target.exists():
        return f"[跳过] 未找到目标文件：{spec['rel_path']}"
    content = target.read_text(encoding="utf-8")
    if spec["marker"] in content:
        return f"[已就绪] {spec['rel_path']} 已包含 Nano Banana 3 支持，无需重复打补丁"

    updated = content
    missing_anchors = []
    for old, new in spec["replacements"]:
        if old not in updated:
            missing_anchors.append(old.strip())
            continue
        updated = updated.replace(old, new, 1)

    if missing_anchors:
        return f"[需人工核查] {spec['rel_path']} 上游代码结构已变化，未命中锚点：{missing_anchors[0]}"

    if not apply_mode:
        return f"[待打补丁] {spec['rel_path']} 缺少 Nano Banana 3 支持（可加 --apply 自动应用）"

    backup = target.with_suffix(target.suffix + ".nano3.bak")
    if not backup.exists():
        shutil.copy2(target, backup)
    target.write_text(updated, encoding="utf-8")
    return f"[已应用] {spec['rel_path']} 已打好 Nano Banana 3 补丁（原文件已备份至 {backup.name}）"


def main() -> int:
    parser = argparse.ArgumentParser(description="检查或重新应用 gflow-cli 的 Nano Banana 3 补丁")
    parser.add_argument(
        "--gflow-bin",
        default="/Users/leidai/.local/bin/gflow",
        help="gflow 可执行文件路径（默认：/Users/leidai/.local/bin/gflow）",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="执行写入补丁（不传此参数时仅做只读检查）",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="仅执行只读检查（默认行为）",
    )
    args = parser.parse_args()
    apply_mode = bool(args.apply and not args.check)

    try:
        pkg_dir = locate_gflow_package(Path(args.gflow_bin))
    except Exception as exc:
        print(f"定位 gflow_cli 失败：{exc}", file=sys.stderr)
        return 1

    print(f"目标 gflow_cli 目录：{pkg_dir}")
    print(f"运行模式：{'应用补丁' if apply_mode else '只读检查'}")
    has_pending = False
    for spec in PATCH_SPECS:
        msg = process_spec(pkg_dir, spec, apply_mode=apply_mode)
        print(" ", msg)
        if msg.startswith("[待打补丁]") or msg.startswith("[需人工核查]"):
            has_pending = True

    if not apply_mode and has_pending:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
