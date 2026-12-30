"""Generate verified math category statistics from cases.json and suite-results.json."""
from __future__ import annotations
import json
from collections import Counter, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def compute_stats() -> dict:
    cases = json.loads((ROOT / "tests/mathematics/cases.json").read_text(encoding="utf-8"))
    ids = [c["id"] for c in cases]
    cats: "OrderedDict[str, list]" = OrderedDict()
    for c in cases:
        cats.setdefault(c["category"], []).append(c)
    sr_path = ROOT / "tests/mathematics/suite-results.json"
    sr = json.loads(sr_path.read_text(encoding="utf-8")) if sr_path.exists() else {}
    rows = []
    for idx, (name, items) in enumerate(cats.items(), 1):
        exp = Counter(c["expected"] for c in items)
        rows.append({
            "index": idx,
            "category": name,
            "count": len(items),
            "expected_ok": exp.get("ok", 0),
            "expected_error": exp.get("error", 0),
            "expected_skip": exp.get("skip", 0),
        })
    total = sum(r["count"] for r in rows)
    assert total == len(cases), f"category sum {total} != cases {len(cases)}"
    assert len(set(ids)) == len(ids), "duplicate case IDs found"
    return {
        "total_cases": len(cases),
        "unique_ids": len(set(ids)),
        "id_range": [min(ids), max(ids)],
        "category_count": len(rows),
        "categories": rows,
        "expected_ok": sum(r["expected_ok"] for r in rows),
        "expected_error": sum(r["expected_error"] for r in rows),
        "expected_skip": sum(r["expected_skip"] for r in rows),
        "suite_results": {
            "expected_ok_pass": sr.get("expected_ok_pass"),
            "expected_error_detected": sr.get("expected_error_detected"),
        },
        "old_report_discrepancy_explanation": (
            "cases.json 实测为 15 类共 215 个唯一案例（M001-M215）。旧版手工汇总分类数列 "
            "20/18/17/14/14/14/18/12/18/10/12/12/14/12/12 合计 217，"
            "原因是把第 13 类「化学方程式与 mhchem 兼容」实际 10 个误抄为 14（+4），"
            "把第 14 类「数学公式与 Markdown 元素混排」实际 14 个误抄为 12（-2），净差 +2。"
        ),
    }

if __name__ == "__main__":
    out = compute_stats()
    dest = ROOT / "tests/mathematics/category-stats.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in out.items() if k != "categories"}, ensure_ascii=False, indent=2))
    print("category sum =", sum(r["count"] for r in out["categories"]))
