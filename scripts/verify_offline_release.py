#!/usr/bin/env python3
"""End-to-end acceptance test for a built MD Studio Offline single-file HTML.

Usage (from repository root, with playwright installed and chromium browser available):
    python scripts/verify_offline_release.py --html path/to/MD-Studio-v0.3.0-Offline.html --out-dir ./test-artifacts

Optional flags:
    --word-com     Also open the generated DOCX via Microsoft Word COM (requires Windows + Word + pywin32).

Tests run in an isolated temporary directory opened via file:// with ALL external network requests
aborted and recorded. If any non-file/data/blob request is attempted, the test fails and lists it.
"""
from __future__ import annotations

import argparse
import io
import json
import re
import shutil
import struct
import sys
import zlib
import zipfile
from pathlib import Path

from playwright.sync_api import sync_playwright


def tiny_png_b64(w: int = 64, h: int = 40) -> str:
    import base64

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw = b"".join(b"\x00" + bytes([40, 120, 210] * w) for _ in range(h))
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
    return "data:image/png;base64," + base64.b64encode(png).decode()


def set_editor_md(page, text: str) -> None:
    page.locator(".cm-content").first.click()
    page.keyboard.press("Control+A")
    page.keyboard.insert_text(text)
    page.wait_for_timeout(1800)


def get_preview_frame(page):
    el = page.wait_for_selector("iframe[title='实时渲染预览']", timeout=20000)
    return el.content_frame()


def close_export_dialog(page) -> None:
    if page.locator("[data-testid='export-filename-input']").count() == 0:
        return
    try:
        page.get_by_role("button", name="关闭", exact=True).last.click(timeout=3000)
    except Exception:
        page.keyboard.press("Escape")
    page.wait_for_timeout(400)


def safe_print(value: str) -> None:
    try:
        print(value, flush=True)
    except UnicodeEncodeError:
        print(value.encode("gbk", errors="replace").decode("gbk"), flush=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--html", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--word-com", action="store_true")
    args = ap.parse_args()

    src_html = Path(args.html).resolve()
    if not src_html.is_file():
        raise SystemExit(f"HTML 不存在：{src_html}")
    out_dir = Path(args.out_dir).resolve()
    if out_dir.exists():
        shutil.rmtree(out_dir)
    iso = out_dir / "独立隔离目录"
    iso.mkdir(parents=True)
    target = iso / src_html.name
    shutil.copy2(src_html, target)

    report: dict = {
        "html_bytes": target.stat().st_size,
        "external_requests_attempted": [],
        "page_errors": [],
        "checks": {},
        "mobile": {},
        "note": "PDF 使用 Chromium page.pdf 模拟浏览器打印「另存为 PDF」；真实系统打印对话框手动保存未自动点击。",
    }
    c = report["checks"]

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": 1600, "height": 1000}, accept_downloads=True, locale="zh-CN")
        ctx.add_init_script("try { delete window.showSaveFilePicker; } catch (e) {}")
        ext_hits: list[str] = []

        def guard(route):
            u = route.request.url
            if u.startswith(("file:", "data:", "blob:", "about:")):
                route.continue_()
            else:
                ext_hits.append(u)
                route.abort()

        ctx.route("**/*", guard)
        page = ctx.new_page()
        page.on("pageerror", lambda e: report["page_errors"].append(str(e)))
        page.goto(target.as_uri(), wait_until="load", timeout=60000)
        page.wait_for_selector(".cm-content", timeout=30000)
        page.wait_for_timeout(2000)

        # 1. Standalone load + sample SVG + embedded third-party license block
        fr = get_preview_frame(page)
        fr.wait_for_selector(".katex", timeout=20000)
        c["file_url_loaded"] = page.url.startswith("file://")
        c["sample_svg_renders"] = fr.evaluate("() => { const i = Array.from(document.querySelectorAll('.doc-body img')).find(x => x.src.startsWith('data:image/svg+xml')); return !!(i && i.complete && i.naturalWidth > 0); }")
        c["sample_svg_not_raw_base64_text"] = fr.evaluate("() => !document.querySelector('.doc-body').textContent.includes('PHN2ZyB4bWxucz0iaHR0cDov')")
        c["embedded_notices_count"] = page.evaluate("() => { const el = document.getElementById('mdstudio-third-party-notices'); if (!el) return 0; try { return JSON.parse(el.textContent).length; } catch(e) { return -1; } }")
        c["license_meta"] = page.evaluate("() => document.querySelector('meta[name=license]')?.content || ''")

        # 2. Template dropdown via real click path + 12 templates + switch + close
        page.locator("[data-testid='top-template-menu-btn']").click()
        page.wait_for_timeout(400)
        dd = page.locator("[data-testid='top-template-dropdown']")
        c["template_dropdown_visible"] = dd.is_visible()
        c["template_dropdown_builtin_count"] = dd.locator("[data-template-id]").count()
        c["template_dropdown_topmost_hit_is_menu"] = page.evaluate("() => { const dd = document.querySelector('[data-testid=top-template-dropdown]'); const r = dd.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width/2, r.top + 30); return !!(el && el.closest('[data-testid=top-template-dropdown]')); }")
        dd.locator("[data-template-id='academic']").first.click()
        page.wait_for_timeout(700)
        c["template_switch_closes_menu"] = page.locator("[data-testid='top-template-dropdown']").count() == 0
        c["template_switch_syncs_header_button"] = "学术" in page.locator("[data-testid='top-template-menu-btn']").inner_text()

        # 3. Rich Markdown: math + mhchem + currency + code + mermaid + images + XSS attempts
        png_uri = tiny_png_b64()
        rich_md = "\n".join([
            "# 验收测试文档：高等数学与工程笔记", "",
            "行内 $E=mc^2$ 与 $\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$，货币 $20 与 $30 不是公式，行内代码 `$x+1$` 保留。化学 $\\ce{2H2 + O2 -> 2H2O}$。", "",
            "\\[\\begin{aligned} \\int_0^1 x^2 dx &= \\frac{1}{3} \\\\ \\sum_{k=1}^n k &= \\frac{n(n+1)}{2} \\end{aligned}\\]", "",
            "```python", "def f(x):", "    return x ** 2", "```", "",
            "```mermaid", "flowchart LR", "    A[用户输入] --> B{语法检查}", "    B -->|通过| C[生成文档]", "```", "",
            "![本地内嵌PNG](" + png_uri + ")", "",
            "![恶意SVG](data:image/svg+xml;base64," + __import__("base64").b64encode(b'<svg xmlns="http://www.w3.org/2000/svg"><script>window.__xss=1</script><rect width="10" height="10" onload="window.__xss2=1"/></svg>').decode() + ")", "",
            "![远程图片未授权](https://example.invalid/track.png)", "",
            "<script>window.__mdScriptXss=1</script>", "",
        ])
        set_editor_md(page, rich_md)
        fr = get_preview_frame(page)
        fr.wait_for_selector(".katex", timeout=15000)
        page.wait_for_timeout(2500)
        c["xss_script_not_executed"] = not fr.evaluate("() => !!window.__mdScriptXss") and not fr.evaluate("() => !!window.__xss")
        c["evil_svg_blocked_with_placeholder"] = fr.locator(".img-error-placeholder").count() >= 2
        # Expected 4 formulas: $E=mc^2$, quadratic, \ce{...}, aligned block. $20 / $30 must NOT add formulas.
        c["currency_not_math_and_katex_present"] = fr.locator(".katex").count() == 4
        c["mhchem_rendered"] = "2H" in fr.locator(".doc-body").inner_text() and "H" in fr.evaluate("() => Array.from(document.querySelectorAll('.katex')).map(k=>k.textContent).join(' ')")
        c["code_block_preserved"] = "return x ** 2" in fr.locator(".doc-body").inner_text()
        try:
            fr.wait_for_selector(".mermaid-block svg", timeout=25000)
            c["mermaid_svg_rendered"] = "用户输入" in fr.locator(".mermaid-block").inner_text()
        except Exception as e:
            c["mermaid_svg_rendered"] = False
            c["mermaid_error"] = str(e)[:200]

        # 4. Media viewer for formula & image, Esc close
        sqrt_el = fr.locator("[data-tex*='sqrt']").first
        sqrt_el.click(position={"x": 8, "y": 8})
        page.wait_for_timeout(600)
        c["formula_viewer_opens"] = page.locator("[data-testid='media-viewer-overlay']").is_visible()
        c["formula_viewer_has_copy_latex"] = page.locator("[data-testid='media-viewer-overlay']").get_by_role("button", name="复制 LaTeX").count() > 0
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        c["formula_viewer_esc_closes"] = page.locator("[data-testid='media-viewer-overlay']").count() == 0

        # 5. Smart format diff & apply/undo
        set_editor_md(page, "```markdown\n#无空格标题\n\n\n正文。\n```")
        page.locator("button", has_text="智能排版").first.click()
        page.wait_for_timeout(800)
        c["smart_format_modal_opens"] = "差异" in page.inner_text("body") or page.locator("[data-testid='unwrap-outer-fence-btn']").is_visible()
        apply_btn = page.locator("button", has_text="应用").last
        if apply_btn.count() and apply_btn.is_visible():
            apply_btn.click()
            page.wait_for_timeout(500)
        for _ in range(3):
            xbtns = page.locator(".fixed.inset-0 button")
            clicked = False
            for i in range(xbtns.count()):
                cls = xbtns.nth(i).get_attribute("class") or ""
                txt = xbtns.nth(i).inner_text().strip()
                if "lucide-x" in cls or txt in ("关闭", "取消"):
                    try:
                        xbtns.nth(i).click(timeout=800)
                        page.wait_for_timeout(200)
                        clicked = True
                        break
                    except Exception:
                        pass
            if not clicked:
                break
        page.keyboard.press("Escape")

        # 6. Export HTML + DOCX in one multi-export ZIP
        set_editor_md(page, rich_md)
        page.click("[data-testid='top-export-btn']")
        page.wait_for_selector("[data-testid='export-filename-input']", timeout=8000)
        page.fill("[data-testid='export-filename-input']", "公开发行验收文档")

        def card_on(cid: str) -> bool:
            return "border-blue-600" in (page.get_attribute(f"[data-testid='export-card-{cid}']", "class") or "")

        for cid, want in [("html", True), ("docx", True), ("pdf", False)]:
            if card_on(cid) != want:
                page.click(f"[data-testid='export-card-{cid}']")
        with page.expect_download(timeout=180000) as dl_info:
            page.click("[data-testid='export-submit-btn']")
        dl = dl_info.value
        zip_path = out_dir / dl.suggested_filename
        dl.save_as(str(zip_path))
        exported_html_path = out_dir / "exported-doc.html"
        exported_docx_path = out_dir / "exported-doc.docx"
        with zipfile.ZipFile(zip_path) as zf:
            html_entry = next(n for n in zf.namelist() if n.endswith(".html"))
            docx_entry = next(n for n in zf.namelist() if n.endswith(".docx"))
            exported_html_path.write_bytes(zf.read(html_entry))
            exported_docx_path.write_bytes(zf.read(docx_entry))

        exp_html_text = exported_html_path.read_text(encoding="utf-8")
        c["exported_html_has_inline_katex_fonts"] = "data:font/woff2;base64" in exp_html_text
        c["exported_html_has_notices_block"] = "mdstudio-third-party-notices" in exp_html_text
        with zipfile.ZipFile(io.BytesIO(exported_docx_path.read_bytes())) as dz:
            xml = dz.read("word/document.xml").decode("utf-8")
            c["docx_valid_zip_with_document_xml"] = True
            c["docx_omml_count"] = xml.count("<m:oMath")
            c["docx_has_heading_style"] = "Heading1" in xml or 'w:val="1"' in xml
            c["docx_has_media_images"] = any(n.startswith("word/media/") for n in dz.namelist())
            c["docx_mhchem_has_no_raw_ce_text"] = "\\ce{" not in xml

        close_export_dialog(page)

        # 7. Open exported HTML offline with strict network block, test theme/search/viewer/print
        ep = ctx.new_page()
        ep.goto(exported_html_path.as_uri(), wait_until="load")
        ep.wait_for_timeout(1200)
        c["exported_html_offline_katex_count"] = ep.locator(".katex").count()
        c["exported_html_offline_mermaid_svg_count"] = ep.locator(".mermaid-svg svg, .mermaid-block svg").count()
        ep.click("#theme-toggle")
        c["exported_html_theme_toggle_works"] = ep.evaluate("() => document.body.classList.contains('reader-dark')")
        ep.click("#theme-toggle")
        ep.pdf(path=str(out_dir / "exported-html-print-simulation.pdf"), format="A4", print_background=True, prefer_css_page_size=True)
        try:
            from pypdf import PdfReader
            pr = PdfReader(str(out_dir / "exported-html-print-simulation.pdf"))
            ptext = "\n".join((pg.extract_text() or "") for pg in pr.pages)
            c["pdf_print_simulation_pages"] = len(pr.pages)
            c["pdf_print_simulation_text_searchable"] = "验收测试文档" in ptext
        except ImportError:
            c["pdf_print_simulation_pages"] = None
            c["pdf_print_simulation_note"] = "未安装 pypdf，未自动提取文字；PDF 文件已生成，可人工打开验证可搜索性。"
        ep.close()

        # 8. PDF print-only iframe from export modal (clean document, no editor chrome)
        page.click("[data-testid='top-export-btn']")
        page.wait_for_selector("[data-testid='export-card-pdf']")
        if not card_on("pdf"):
            page.click("[data-testid='export-card-pdf']")
        for cid in ("html", "docx"):
            if card_on(cid):
                page.click(f"[data-testid='export-card-{cid}']")
        print_btn = page.locator("button", has_text="直接打印 PDF")
        if print_btn.count():
            ctx.add_init_script("window.__printInvoked = 0; const _p = window.print; window.print = function(){ window.top.__printInvoked = (window.top.__printInvoked||0)+1; };")
            print_btn.first.click()
            page.wait_for_timeout(3500)
            srcdoc = page.evaluate("""() => { const f = Array.from(document.querySelectorAll('iframe')).find(x => x !== document.querySelector('iframe[title="实时渲染预览"]') && x.srcdoc && x.srcdoc.length > 2000); return f ? f.srcdoc : ''; }""")
            c["pdf_print_srcdoc_generated"] = len(srcdoc) > 5000
            c["pdf_print_srcdoc_no_editor_ui"] = "cm-editor" not in srcdoc and "实时排版预览" not in srcdoc
        else:
            c["pdf_print_srcdoc_generated"] = False
        close_export_dialog(page)

        # 9. Draft persistence on reload via localStorage
        page.reload(wait_until="load")
        page.wait_for_selector(".cm-content", timeout=20000)
        page.wait_for_timeout(1000)
        c["draft_restored_after_reload"] = "验收测试文档" in page.locator(".cm-content").inner_text()

        # 10. Mobile & tablet simulated viewports
        for w, h in [(320, 568), (360, 800), (375, 812), (390, 844), (430, 932), (768, 1024), (1024, 768)]:
            mp = ctx.new_page()
            mp.set_viewport_size({"width": w, "height": h})
            mp.goto(target.as_uri(), wait_until="load", timeout=60000)
            mp.wait_for_selector(".cm-content", timeout=30000)
            mp.wait_for_timeout(800)
            if mp.locator("[data-testid='mobile-tab-preview']").count():
                mp.click("[data-testid='mobile-tab-preview']")
                mp.wait_for_timeout(500)
            report["mobile"][f"{w}x{h}"] = {
                "horizontal_overflow_px": mp.evaluate("document.documentElement.scrollWidth - window.innerWidth"),
            }
            mp.close()

        # 11. Real Microsoft Word COM check (optional)
        if args.word_com:
            com_out = run_word_com_check(exported_docx_path, out_dir / "word-com")
            report["word_com"] = com_out

        report["external_requests_attempted"] = sorted(set(ext_hits))
        browser.close()

    checks = report["checks"]
    hard_keys = [
        "file_url_loaded", "sample_svg_renders", "sample_svg_not_raw_base64_text",
        "template_dropdown_visible", "template_dropdown_topmost_hit_is_menu", "template_switch_closes_menu",
        "xss_script_not_executed", "evil_svg_blocked_with_placeholder", "mermaid_svg_rendered",
        "formula_viewer_opens", "formula_viewer_esc_closes", "docx_valid_zip_with_document_xml",
        "docx_omml_count", "exported_html_offline_katex_count", "exported_html_theme_toggle_works",
        "pdf_print_srcdoc_generated", "pdf_print_srcdoc_no_editor_ui", "draft_restored_after_reload",
    ]
    failures = [k for k in hard_keys if not checks.get(k)]
    if checks.get("docx_omml_count", 0) < 2:
        failures.append("docx_omml_count_too_low")
    if report["external_requests_attempted"]:
        failures.append("external_requests_attempted_nonzero")
    if report["page_errors"]:
        failures.append("page_errors_nonzero")
    if any(v["horizontal_overflow_px"] != 0 for v in report["mobile"].values()):
        failures.append("mobile_horizontal_overflow")

    report["passed"] = not failures
    report["failures"] = failures
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "release-acceptance.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    safe_print(json.dumps({"passed": report["passed"], "failures": failures, "external_requests_attempted": len(report["external_requests_attempted"]), "page_errors": len(report["page_errors"])}, ensure_ascii=False))
    return 0 if report["passed"] else 1


def run_word_com_check(docx_path: Path, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    out_pdf = out_dir / "word-com-export.pdf"
    import subprocess
    python_exe = sys.executable
    try:
        subprocess.run([python_exe, "-c", "import win32com.client"], check=True, capture_output=True)
    except Exception:
        candidates = [
            r"C:\Program Files\Python310\python.exe",
            r"C:\Program Files\Python311\python.exe",
            r"C:\Program Files\Python312\python.exe",
            r"C:\Program Files\Python313\python.exe",
        ]
        python_exe = next((c for c in candidates if Path(c).is_file()), python_exe)
    code = (
        "import win32com.client, sys, json\n"
        f"docx = r'''{str(docx_path)}'''\n"
        f"pdf = r'''{str(out_pdf)}'''\n"
        "w = win32com.client.Dispatch('Word.Application')\n"
        "w.Visible = False\n"
        "try:\n"
        "    d = w.Documents.Open(docx, ReadOnly=True)\n"
        "    om = d.OMaths.Count\n"
        "    tables = d.Tables.Count\n"
        "    paras = d.Paragraphs.Count\n"
        "    d.ExportAsFixedFormat(pdf, 17)\n"
        "    d.Close(False)\n"
        "    print(json.dumps({'ok': True, 'omaths': om, 'tables': tables, 'paragraphs': paras}))\n"
        "finally:\n"
        "    w.Quit()\n"
    )
    proc = subprocess.run([python_exe, "-c", code], capture_output=True, text=True, timeout=180)
    line = proc.stdout.strip().splitlines()[-1] if proc.stdout.strip() else "{}"
    try:
        res = json.loads(line)
    except Exception:
        res = {"ok": False, "raw_stdout": proc.stdout[-500:], "stderr": proc.stderr[-500:]}
    res["pdf_exported"] = out_pdf.is_file()
    if out_pdf.is_file() and res.get("ok"):
        try:
            from pypdf import PdfReader
            r = PdfReader(str(out_pdf))
            txt = "\n".join((pg.extract_text() or "") for pg in r.pages)
            res["word_pdf_pages"] = len(r.pages)
            res["word_pdf_text_searchable"] = "验收测试" in txt
        except Exception as e:
            res["pdf_read_error"] = str(e)[:120]
    return res


if __name__ == "__main__":
    raise SystemExit(main())
