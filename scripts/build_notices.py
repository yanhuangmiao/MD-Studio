#!/usr/bin/env python3
"""Generate THIRD_PARTY_NOTICES.md and embedded license notices JSON from actual bundled packages.

Run from project root: python scripts/build_notices.py
Does not modify anything outside the repository root.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NM = ROOT / "frontend" / "node_modules"
PKG_LIST = json.loads((ROOT / "scripts" / "offline-bundle-packages.json").read_text(encoding="utf-8"))["packages"]

# Packages bundled *inside* mermaid.min.js (UMD prebuilt bundle) plus mhchem and KaTeX fonts.
EXTRA_NOTICES = [
    {
        "name": "mhchem (KaTeX 化学方程式扩展)",
        "version": "3.3.0 (bundled in katex)",
        "license": "Apache-2.0",
        "text": (
            "Copyright (c) 2011-2015 The MathJax Consortium\n"
            "Copyright (c) 2015-2018 Martin Hensel\n\n"
            "Licensed under the Apache License, Version 2.0 (the \"License\");\n"
            "you may not use this file except in compliance with the License.\n"
            "You may obtain a copy of the License at\n\n"
            "    http://www.apache.org/licenses/LICENSE-2.0\n\n"
            "Unless required by applicable law or agreed to in writing, software\n"
            "distributed under the License is distributed on an \"AS IS\" BASIS,\n"
            "WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n"
            "See the License for the specific language governing permissions and\n"
            "limitations under the License."
        ),
    },
    {
        "name": "KaTeX 内嵌数学字体（KaTeX_Main / AMS / Caligraphic / Fraktur / Math / SansSerif / Script / Size1-4 / Typewriter）",
        "version": "bundled woff2",
        "license": "SIL Open Font License 1.1",
        "text": (
            "Copyright (c) 2009-2010, Design Science, Inc. (<www.mathjax.org>)\n"
            "Copyright (c) 2014-2018 Khan Academy (<www.khanacademy.org>),\n"
            "with Reserved Font Names KaTeX_AMS, KaTeX_Caligraphic, KaTeX_Fraktur, KaTeX_Main,\n"
            "KaTeX_Math, KaTeX_SansSerif, KaTeX_Script, KaTeX_Size1, KaTeX_Size2, KaTeX_Size3,\n"
            "KaTeX_Size4, KaTeX_Typewriter.\n\n"
            "This Font Software is licensed under the SIL Open Font License, Version 1.1.\n"
            "This license is available with a FAQ at: http://scripts.sil.org/OFL\n\n"
            "SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n\n"
            "PREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\n"
            "collaborative development of font projects, to support the font creation efforts\n"
            "of academic and linguistic communities, and to provide a free and open framework\n"
            "in which fonts may be shared and improved in partnership with others.\n\n"
            "The OFL allows the licensed fonts to be used, studied, modified and redistributed\n"
            "freely as long as they are not sold by themselves. The fonts, including any\n"
            "derivative works, can be bundled, embedded, redistributed and/or sold with any\n"
            "software provided that any reserved names are not used by derivative works. The\n"
            "fonts and derivatives, however, cannot be released under any other type of license.\n"
            "The requirement for fonts to remain under this license does not apply to any\n"
            "document created using the fonts or their derivatives.\n\n"
            "DEFINITIONS\n\"Font Software\" refers to the set of files released by the Copyright\n"
            "Holder(s) under this license and clearly marked as such. This may include source\n"
            "files, build scripts and documentation.\n\n"
            "\"Reserved Font Name\" refers to any names specified as such after the copyright\n"
            "statement(s).\n\n\"Original Version\" refers to the collection of Font Software components\n"
            "as distributed by the Copyright Holder(s).\n\n\"Modified Version\" refers to any\n"
            "derivative made by adding to, deleting, or substituting -- in part or in whole --\n"
            "any of the components of the Original Version, by changing formats or by porting\n"
            "the Font Software to a new environment.\n\n\"Author\" refers to any designer,\n"
            "engineer, programmer, technical writer or other person who contributed to the\n"
            "Font Software.\n\nPERMISSION & CONDITIONS\nPermission is hereby granted, free of\n"
            "charge, to any person obtaining a copy of the Font Software, to use, study, copy,\n"
            "merge, embed, modify, redistribute, and sell modified and unmodified copies of the\n"
            "Font Software, subject to the following conditions:\n\n"
            "1) Neither the Font Software nor any of its individual components, in Original or\n"
            "Modified Versions, may be sold by itself.\n\n"
            "2) Original or Modified Versions of the Font Software may be bundled, redistributed\n"
            "and/or sold with any software, provided that each copy contains the above copyright\n"
            "notice and this license. These can be included either as stand-alone text files,\n"
            "human-readable headers or in the appropriate machine-readable metadata fields\n"
            "within text or binary files as long as those fields can be easily viewed by the user.\n\n"
            "3) No Modified Version of the Font Software may use the Reserved Font Name(s) or\n"
            "any Project Name of the Copyright Holder(s) unless explicit written permission is\n"
            "granted by the corresponding Copyright Holder. This restriction only applies to the\n"
            "primary font name as presented to the users.\n\n"
            "4) The name(s) of the Copyright Holder(s) and the Author(s) of the Font Software\n"
            "shall not be used to promote, endorse or advertise any Modified Version, except to\n"
            "acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with\n"
            "their explicit written permission.\n\n"
            "5) The Font Software, modified or unmodified, in part or in whole, must be distributed\n"
            "entirely under this license, and must not be distributed under any other license. The\n"
            "requirement for fonts to remain under this license does not apply to any document\n"
            "created using the Font Software.\n\n"
            "TERMINATION\nThis license becomes null and void if any of the above conditions are\n"
            "not met.\n\n"
            "DISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND,\n"
            "EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY,\n"
            "FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT,\n"
            "TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY\n"
            "CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT,\n"
            "INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR\n"
            "OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR\n"
            "FROM OTHER DEALINGS IN THE FONT SOFTWARE."
        ),
    },
]


def find_license_file(pkg_dir: Path) -> str | None:
    for name in ("LICENSE", "LICENSE.md", "LICENSE.txt", "LICENSE-MIT.txt", "LICENCE", "UNLICENSE"):
        fp = pkg_dir / name
        if fp.is_file():
            return fp.read_text(encoding="utf-8", errors="replace").strip()
    return None


def apache_2_fulltext() -> str:
    for p in NM.glob("*/LICENSE*"):
        try:
            t = p.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        if "Apache License" in t and "Version 2.0" in t and "TERMS AND CONDITIONS FOR USE" in t and len(t) > 9000:
            start = t.find("                                 Apache License")
            if start < 0:
                start = t.find("Apache License")
            end = t.find("   END OF TERMS AND CONDITIONS")
            if end > start:
                return t[start:end + len("   END OF TERMS AND CONDITIONS")].strip()
    return "Licensed under the Apache License, Version 2.0: http://www.apache.org/licenses/LICENSE-2.0"


def collect() -> list[dict]:
    items: list[dict] = []
    missing_text: list[str] = []
    for name in sorted(set(PKG_LIST)):
        d = NM / name
        if not d.is_dir():
            raise SystemExit(f"依赖包目录不存在：{name}（请先 npm ci）")
        meta = json.loads((d / "package.json").read_text(encoding="utf-8"))
        lic = meta.get("license") or "unknown"
        if not isinstance(lic, str):
            lic = str(lic)
        text = find_license_file(d)
        if not text:
            missing_text.append(name)
            text = f"License identifier: {lic}"
        items.append({"name": name, "version": meta.get("version", ""), "license": lic, "text": text})
    if missing_text:
        print("提示：以下包目录未包含独立 LICENSE 文件，已记录许可证标识：", ", ".join(missing_text))

    # Include Apache-2.0 full license text as required by section 4(a) for mhchem.
    items.append({"name": "Apache License 2.0 许可证全文（适用于 mhchem 等 Apache-2.0 组件）", "version": "2.0", "license": "Apache-2.0", "text": apache_2_fulltext()})
    items.extend(EXTRA_NOTICES)

    # Extract Mermaid's own bundled license comment block verbatim if present.
    mmd_js = NM / "mermaid" / "dist" / "mermaid.min.js"
    mmd_raw = mmd_js.read_text(encoding="utf-8", errors="replace")
    idx = mmd_raw.find("/*! Bundled license information:")
    bundled_block = ""
    if idx >= 0:
        end = mmd_raw.find("*/", idx)
        if end > idx:
            bundled_block = mmd_raw[idx:end + 2]
    items.append({
        "name": "mermaid.min.js 内嵌第三方库声明（由上游 esbuild 原样附带）",
        "version": meta_version(NM / "mermaid"),
        "license": "MIT 及各上游子库许可证",
        "text": (bundled_block + "\n\nMermaid UMD bundle also incorporates d3 (ISC), dayjs (MIT), cytoscape (MIT), "
                 "dagre-d3-es (MIT), khroma (MIT, Copyright (c) 2019-present Fabio Spampinato, Andrew Maney), "
                 "roughjs (MIT), stylis (MIT), marked (MIT), @braintree/sanitize-url (MIT), @iconify/utils (MIT), "
                 "cytoscape-fcose (MIT), cytoscape-cose-bilkent (MIT), d3-sankey (MIT), es-toolkit (MIT), "
                 "fastdom (MIT), @upsetjs/venn.js (MIT), @mermaid-js/parser (MIT), uuid (MIT), ts-dedent (MIT) "
                 "and their transitive components. Full upstream sources: https://github.com/mermaid-js/mermaid"),
    })
    return items


def meta_version(d: Path) -> str:
    return json.loads((d / "package.json").read_text(encoding="utf-8")).get("version", "")


def write_notices_md(items: list[dict]) -> str:
    lines = [
        "# MD Studio 第三方组件声明（Third-Party Notices）",
        "",
        "MD Studio v0.3.0 Beta 采用 **GPL-3.0-only** 许可证开源。",
        "以下组件在构建、运行或导出文档时作为第三方库/资源使用，其版权归各自权利人所有，遵循各自许可证。",
        "本文件由 `scripts/build_notices.py` 根据实际打包依赖清单与 `node_modules` 中的许可证原文生成。",
        "",
        "## 一、MD Studio Offline（单文件离线 HTML）内嵌的组件与字体",
        "",
        "| 包名 / 资源 | 版本 | 许可证 |",
        "|---|---|---|",
    ]
    for it in items:
        lines.append(f"| {it['name']} | {it['version']} | {it['license']} |")
    lines += [
        "",
        "> 说明：`mermaid.min.js` 作为整体 UMD 脚本内嵌在单文件 HTML 中，其内部还捆绑了 d3、cytoscape、lodash、dayjs、khroma 等开源子库（以上声明中已附上游 esbuild 附带的 license 注释及子库清单）。",
        "> 为避免用户单独下载或转发单个 HTML 文件时丢失第三方版权与许可证声明，上述组件的版权声明与许可证全文已作为非执行的 `<script type=\"application/json\" id=\"mdstudio-third-party-notices\">` 内嵌于单文件 HTML 中（不显示在界面中、不被浏览器执行）。",
        "> 导出的独立 HTML 阅读文档内嵌了 KaTeX 字体（SIL OFL 1.1）、用户可选的交互脚本及预渲染 SVG（由 Mermaid / KaTeX 生成）。导出的 HTML 同样包含第三方许可证声明注释块；用户撰写的正文内容归用户所有，不受第三方代码许可证影响。",
        "",
        "## 二、其他产品形态附带的组件（非本次 MD Studio Offline 单文件发行内容）",
        "",
        "Windows 桌面完整版另行捆绑 Python 运行时（PSF）、Pandoc（GPL-2.0-or-later，独立进程调用）、Playwright（Apache-2.0）、pywebview（BSD-3-Clause）、FastAPI（MIT）、Uvicorn（BSD-3-Clause）、python-docx（MIT）、lxml（BSD-3-Clause）、nh3（MIT）等，详见桌面发行包 `_internal/` 下的许可文件。",
        "Android 客户端（内部测试，未在本次公开发行中提供下载）使用 Capacitor 7 系列（MIT）。",
        "",
        "## 三、字体说明",
        "",
        "- 软件不捆绑微软雅黑、宋体、黑体、楷体、仿宋、Times New Roman 等商业字体文件，仅通过字体名称调用用户操作系统已合法安装的字体。",
        "- 内嵌的 KaTeX 数学字体遵循 SIL Open Font License 1.1（保留字体名称，未修改字体文件，允许随软件捆绑与再分发）。",
        "- 应用图标与 Logo 为项目原创几何矢量绘制，无第三方版权限制。",
        "",
        "## 四、各组件许可证原文",
        "",
    ]
    for it in items:
        lines += [f"### {it['name']} ({it['version']}) — {it['license']}", "", "```text", it["text"], "```", ""]
    md = "\n".join(lines)
    (ROOT / "THIRD_PARTY_NOTICES.md").write_text(md, encoding="utf-8")
    return md


def main() -> None:
    items = collect()
    write_notices_md(items)
    payload = [{"name": i["name"], "version": i["version"], "license": i["license"], "text": i["text"]} for i in items]
    out_json = ROOT / "frontend" / "src" / "assets" / "third-party-notices.json"
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    print(f"已生成 THIRD_PARTY_NOTICES.md 与 {out_json}（{len(payload)} 条声明）")


if __name__ == "__main__":
    main()
