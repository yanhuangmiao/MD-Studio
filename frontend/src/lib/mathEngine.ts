import katex from 'katex';
import 'katex/contrib/mhchem';
import { latexToOmml } from '@quirekit/math-omml';

export type MathDelimiter = 'dollar-inline' | 'dollar-block' | 'paren-inline' | 'bracket-block' | 'bare-env';
export type MathCompatLevel = 'native' | 'warning' | 'degraded';

export interface MathDiagnosticItem {
  id: string;
  index: number;
  tex: string;
  line: number;
  delimiter: MathDelimiter;
  displayMode: boolean;
  status: 'ok' | 'error';
  error?: string;
  compat: MathCompatLevel;
  overflowRisk: boolean;
  degraded: boolean;
  notes: string[];
}

export interface MathSummary {
  total: number;
  ok: number;
  failed: number;
  warnings: number;
  items: MathDiagnosticItem[];
}

export interface ProtectedText {
  text: string;
  restore: (s: string) => string;
  ranges: { start: number; end: number; kind: 'fence' | 'code' | 'math' }[];
}

export interface ExtractedFormula {
  tex: string;
  displayMode: boolean;
  delimiter: MathDelimiter;
  line: number;
}

const MATH_ENV_NAMES = [
  'equation', 'equation*', 'align', 'align*', 'aligned', 'aligned*',
  'gather', 'gather*', 'gathered', 'matrix', 'pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix',
  'smallmatrix', 'array', 'cases', 'cases*', 'dcases', 'rcases', 'split', 'multline', 'multline*', 'alignedat',
];
const BARE_ENV_START_RE = new RegExp(
  `^[ \\t]*\\\\begin\\{(${MATH_ENV_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\}`,
);

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Protect fenced code blocks, indented code blocks, inline code spans, and (optionally) complete math spans.
 * Line numbers of original text are preserved in restored content.
 */
export function protectCodeAndMath(
  src: string,
  options: { includeMath?: boolean } = {},
): ProtectedText {
  const includeMath = !!options.includeMath;
  const stash: string[] = [];
  const padNewlines: number[] = [];
  const ranges: { start: number; end: number; kind: 'fence' | 'code' | 'math' }[] = [];
  const tokenRe = /@@MDSP(\d+)@@/g;

  const save = (value: string, kind: 'fence' | 'code' | 'math'): string => {
    const idx = stash.length;
    stash.push(value);
    const nl = (value.match(/\n/g) || []).length;
    padNewlines.push(nl);
    ranges.push({ start: idx, end: idx + 1, kind });
    return `@@MDSP${idx}@@${'\n'.repeat(nl)}`;
  };

  // 1. Fenced code blocks (line anchored; unclosed fences protected to EOF)
  let work = src;
  const fenceBlockRe = /(^|\n)[ \t]*(?:`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n[ \t]*(?:`{3,}|~{3,})[ \t]*(?=\n|$)|$)/g;
  // Use a small state machine to match fences with matching char & length
  {
    const lines = src.split('\n');
    const segments: string[] = [];
    let plainBuf: string[] = [];
    let fBuf: string[] | null = null;
    let fCh = '', fLen = 0;
    const flushPlain = () => {
      if (plainBuf.length) { segments.push(plainBuf.join('\n')); plainBuf = []; }
    };
    for (const ln of lines) {
      const m = ln.match(/^[ \t]*(`{3,}|~{3,})(.*)$/);
      if (!fBuf) {
        if (m && !(m[1][0] === '`' && m[2].includes('`'))) {
          flushPlain();
          fBuf = [ln]; fCh = m[1][0]; fLen = m[1].length;
        } else {
          plainBuf.push(ln);
        }
      } else {
        fBuf.push(ln);
        if (m && m[1][0] === fCh && m[1].length >= fLen && m[2].trim() === '') {
          segments.push(save(fBuf.join('\n'), 'fence'));
          fBuf = null;
        }
      }
    }
    if (fBuf) {
      segments.push(save(fBuf.join('\n'), 'fence'));
    } else {
      flushPlain();
    }
    work = segments.join('\n');
  }
  void fenceBlockRe;

  // 2. Inline code spans (backtick runs of equal length, including math-like backticks)
  work = work.replace(/(`+)([\s\S]*?)\1/g, (full) => save(full, 'code'));

  // 3. Math delimiters (only when requested)
  if (includeMath) {
    const spans = extractMathSpansWithPositions(work);
    let rebuilt = '';
    let cursor = 0;
    for (const s of spans) {
      rebuilt += work.slice(cursor, s.start) + save(work.slice(s.start, s.end), 'math');
      cursor = s.end;
    }
    rebuilt += work.slice(cursor);
    work = rebuilt;
  }

  const restore = (s: string): string => {
    return s.replace(/@@MDSP(\d+)@@([ \t]*)(\n*)/g, (_m, idxStr, spaces: string, nls: string) => {
      const i = Number(idxStr);
      if (i < 0 || i >= stash.length) return _m;
      const pad = padNewlines[i];
      if (pad === 0) return stash[i] + spaces + nls;
      // Multiline blocks (code fences, multiline math) must stay separated from adjacent text by a blank line.
      return stash[i] + '\n\n' + (spaces.length ? ' ' : '') + nls.replace(/^\n+/, '');
    });
  };

  return { text: work, restore, ranges };
}

export interface MathSpan {
  start: number;
  end: number;
  innerStart: number;
  innerEnd: number;
  tex: string;
  displayMode: boolean;
  delimiter: MathDelimiter;
}

function isEscaped(src: string, pos: number): boolean {
  let backslashes = 0;
  let p = pos - 1;
  while (p >= 0 && src[p] === '\\') { backslashes++; p--; }
  return backslashes % 2 === 1;
}

function lineOf(src: string, pos: number): number {
  let count = 1;
  for (let i = 0; i < pos && i < src.length; i++) if (src[i] === '\n') count++;
  return count;
}

function findUnescaped(src: string, needle: string, from: number, limit: number): number {
  let i = from;
  while (i < limit) {
    const idx = src.indexOf(needle, i);
    if (idx === -1 || idx >= limit) return -1;
    if (!isEscaped(src, idx)) return idx;
    i = idx + 1;
  }
  return -1;
}

function validInlineDollarOpen(src: string, pos: number): boolean {
  const next = src[pos + 1];
  if (next === undefined || next === '$' || /\s/.test(next)) return false;
  // Currency heuristic for "$<digits>": only treat as math if closing $ is immediately adjacent (e.g. $2x$ has letter after digit)
  // and the inner content has no spaces/CJK unit words right after the leading number.
  if (/[0-9]/.test(next)) {
    const tail = src.slice(pos + 1, pos + 24);
    if (/^\d+(?:\.\d+)?\s*[<>=+\-*/^_(]/.test(tail)) {
      return true;
    }
    if (/^\d+(?:\.\d+)?(?:到|至|-|–|~)\$?\d/.test(tail)) return false;
    if (/^\d{1,3}(?:,\d{3})+(?:\s|$|[元块美元，。,.!?])/.test(tail)) return false;
    if (/^\d+(?:\.\d+)?\s+[\u4e00-\u9fff]/.test(tail) && !/^\d+(?:\.\d+)?\s+(?:个|种)?\s*(?:变量|参数|矩阵|向量|函数|方程|组|维)/.test(tail)) {
      return false;
    }
    if (/^\d+(?:\.\d+)?(?:\s*(?:[元块美元港币美刀人民币万千百兆亿])|\s+(?:[A-Za-z]{2,}\b))/.test(tail)) {
      return false;
    }
    const closeIdx = findClosingDollar(src, pos + 1, false);
    if (closeIdx > 0) {
      const inner = src.slice(pos + 1, closeIdx);
      if (/^\d+(?:\.\d+)?$/.test(inner.trim())) {
        const afterClose = src[closeIdx + 1];
        if (afterClose === undefined || /[\s，。；！？,.;!?（）()]/.test(afterClose) || /[\u4e00-\u9fff]/.test(afterClose)) return false;
    }
    }
  }
  return true;
}

function findClosingDollar(src: string, from: number, doubleDollar: boolean): number {
  let p = from;
  const limit = src.length;
  while (p < limit) {
    if (src[p] === '\\') { p += 2; continue; }
    if (src[p] === '`') return -1;
    if (src[p] === '$') {
      if (doubleDollar) {
        if (src[p + 1] === '$') return p;
        // A lone single '$' inside a $$...$$ span usually indicates the closing '$$' was missing;
        // abort rather than swallowing subsequent paragraphs.
        return -1;
      }
      if (src[p + 1] === '$') { p += 2; continue; }
      if (/\s/.test(src[p - 1])) { p++; continue; }
        // Pandoc rule: a closing $ cannot be immediately followed by a digit or preceded by whitespace.
        // When violated (e.g. "$20 与 $30"), abort this opener immediately instead of scanning further
        // and swallowing subsequent currency amounts or paragraphs.
        if (/[0-9]/.test(src[p + 1] || '')) return -1;
        if (/[\u4e00-\u9fff]/.test(src[p - 1] || '')) return -1;
        if (src[p + 1] === undefined || /[\s，。；！？,.;!?（）()、：]/.test(src[p + 1]) || /[\u4e00-\u9fff]/.test(src[p + 1])) {
          // Only pure numeric inner like "$20" is currency; allow normal formulas like "$x$元" only when backslash/command present
          const inner = src.slice(from, p);
          if (/^\d+(?:\.\d+)?$/.test(inner.trim())) return -1;
        }
      return p;
    }
    // Unescaped bare '$' inside inline $...$ (e.g. another currency amount or next inline formula open)
    // aborts this candidate opener instead of spanning across them.
    if (!doubleDollar && src[p] === '$' && src[p + 1] !== '$') {
      return -1;
    }
    p++;
  }
  return -1;
}

export function extractMathSpansWithPositions(src: string): MathSpan[] {
  const out: MathSpan[] = [];
  const n = src.length;
  let i = 0;

  while (i < n) {
    // Line-anchored bare environments: line begins with optional spaces then \begin{env}
    if ((i === 0 || src[i - 1] === '\n')) {
      const lineEnd = src.indexOf('\n', i);
      const line = src.slice(i, lineEnd === -1 ? n : lineEnd);
      const m = line.match(BARE_ENV_START_RE);
      if (m) {
        const leadSpaces = m[0].length - m[0].trimStart().length;
        const startIdx = i + leadSpaces;
        if (isEscaped(src, startIdx)) { i++; continue; }
        // Find matching \end{env} (supports multiline)
        const envName = m[1];
        const closePat = new RegExp(`\\\\end\\{${envName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\}`);
        const rest = src.slice(startIdx);
        const cm = closePat.exec(rest);
        if (cm) {
          const end = startIdx + cm.index + cm[0].length;
          out.push({
            start: startIdx, end, innerStart: startIdx, innerEnd: end,
            tex: src.slice(startIdx, end), displayMode: true, delimiter: 'bare-env',
          });
          i = end;
          continue;
        }
      }
    }

    if (isEscaped(src, i)) { i++; continue; }

    // \[ ... \] and \( ... \) using backslash pair tokens (multi-line aware, no regex dotall greed issues)
    if (src[i] === '\\' && (src[i + 1] === '[' || src[i + 1] === '(')) {
      const isBlock = src[i + 1] === '[';
      const closeSeq = isBlock ? '\\]' : '\\)';
      const startContent = i + 2;
      let p = startContent;
      let closePos = -1;
      while (p < n) {
        if (src[p] === '\\') {
          if (!isBlock && src[p + 1] === ')') { closePos = p; break; }
          if (isBlock && src[p + 1] === ']') { closePos = p; break; }
          if (isBlock && src[p + 1] === '[') { break; }
          p += 2;
          continue;
        }
        // Unescaped $ starting a new math span aborts invalid bracket span
        if (!isBlock && src[p] === '$' && !isEscaped(src, p)) break;
        p++;
      }
      if (closePos !== -1) {
        const tex = src.slice(startContent, closePos);
        if (tex.trim()) {
          out.push({
            start: i, end: closePos + 2, innerStart: startContent, innerEnd: closePos,
            tex, displayMode: isBlock, delimiter: isBlock ? 'bracket-block' : 'paren-inline',
          });
          i = closePos + 2;
          continue;
        }
      }
    }

    if (src[i] === '$') {
      if (src[i + 1] === '$') {
        // $$ ... $$ block or inline-paired
        const close = findClosingDollar(src, i + 2, true);
        if (close !== -1 && close > i + 2) {
          const tex = src.slice(i + 2, close);
          const lineStart = src.lastIndexOf('\n', i - 1) + 1;
          const before = src.slice(lineStart, i).trim();
          const lineEndPos = src.indexOf('\n', close + 2);
          const after = src.slice(close + 2, lineEndPos === -1 ? n : lineEndPos).trim();
          const standalone = before === '' && after === '';
          out.push({
            start: i, end: close + 2, innerStart: i + 2, innerEnd: close,
            tex, displayMode: standalone || tex.includes('\n'), delimiter: 'dollar-block',
          });
          i = close + 2;
          continue;
        }
        i += 2;
        continue;
      }
      if (validInlineDollarOpen(src, i)) {
        const close = findClosingDollar(src, i + 1, false);
        if (close !== -1) {
          const tex = src.slice(i + 1, close);
          const hasBlankLine = /\n\s*\n/.test(tex);
          if (tex.trim() && !hasBlankLine) {
            out.push({
              start: i, end: close + 1, innerStart: i + 1, innerEnd: close,
              tex, displayMode: false, delimiter: 'dollar-inline',
            });
            i = close + 1;
            continue;
          }
        }
      }
    }
    i++;
  }
  return out;
}

/**
 * Canonical markdown for Pandoc and consistent rendering:
 * - protects code fences and inline code completely
 * - normalizes \(...\) -> $...$ and \[...\] -> standalone $$...$$ blocks
 * - converts inline $$...$$ to $...$ inside sentences (prevents breaking <p> structure) or standalone $$ blocks
 * - wraps bare \begin{...}...\end{...} blocks (not already inside $$) into $$...$$
 */
export function toCanonicalMathMarkdown(src: string): string {
  const prot = protectCodeAndMath(src, { includeMath: false });
  const text = prot.text;
  const spans = extractMathSpansWithPositions(text);
  let out = '';
  let cursor = 0;
  const escapePlainDollars = (seg: string): string =>
    seg.replace(/(?<!\\)\$/g, '\\$');
  for (const s of spans) {
    out += escapePlainDollars(text.slice(cursor, s.start));
    const inner = s.tex.trim();
    if (s.displayMode) {
      out += `\n\n$$\n${inner}\n$$\n\n`;
    } else {
      out += `$${inner}$`;
    }
    cursor = s.end;
  }
  out += escapePlainDollars(text.slice(cursor));
  out = out.replace(/\n{3,}/g, '\n\n');
  out = prot.restore(out);
  return replaceBareEnvsInPlain(out);
}

/**
 * Escape unescaped single pipes inside math spans on Markdown table rows so pipe_tables parsers
 * do not split cells at `|` inside $|x|$ or \begin{vmatrix}.
 */
export function protectMathPipesInTables(src: string): string {
  const lines = src.split('\n');
  // Now escape pipes inside math spans on every table block line (header, separator and body rows).
  let inFence2 = false;
  let fenceCh2 = '';
  for (let i = 0; i < lines.length; i++) {
    const fm = lines[i].match(/^\s*(`{3,}|~{3,})/);
    if (fm) {
      if (!inFence2) { inFence2 = true; fenceCh2 = fm[1][0]; }
      else if (fm[1][0] === fenceCh2) inFence2 = false;
      continue;
    }
    if (inFence2) continue;
    const nextSep = i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1]) && lines[i + 1].includes('|');
    const prevRow = i > 0 && lines[i - 1].includes('|') && (nextSep || /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i - 1]) || /^\s*\|?.*\|.*\|/.test(lines[i - 1]));
    const isPipeRow = lines[i].includes('|') && (nextSep || prevRow);
    const prevPipeRow = prevRow && lines[i - 1].includes('|');
    if (!isPipeRow && !prevPipeRow) continue;
    if (!lines[i].includes('$') && !lines[i].includes('\\(') && !lines[i].includes('\\[')) continue;
    const prot = protectCodeAndMath(lines[i], { includeMath: false });
    const spans = extractMathSpansWithPositions(prot.text);
    if (!spans.length) continue;
    let out = '';
    let cursor = 0;
    for (const s of spans) {
      out += prot.text.slice(cursor, s.start);
      const inner = s.tex.replace(/(?<!\\)\|/g, '\\vert{}');
      const open = s.delimiter === 'bracket-block' ? '$$' : s.delimiter === 'paren-inline' ? '$' : s.displayMode ? '$$' : '$';
      out += `${open}${inner}${open}`;
      cursor = s.end;
    }
    out += prot.text.slice(cursor);
    lines[i] = prot.restore(out);
  }
  return lines.join('\n');
}

function replaceBareEnvsInPlain(src: string): string {
  // Only wrap bare \begin{...}...\end{...} when surrounded by blank lines or line boundaries
  const lines = src.split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    const m = trimmed.match(BARE_ENV_START_RE);
    if (!m) { out.push(lines[i]); i++; continue; }
    const endTag = `\\end{${m[1]}}`;
    const buf = [lines[i]];
    let found = lines[i].includes(endTag);
    let j = i + 1;
    while (!found && j < lines.length) {
      buf.push(lines[j]);
      if (lines[j].includes(endTag)) found = true;
      j++;
    }
    if (found) {
      // Skip if previous non-empty line ended with '$$' and this block is inside an unclosed $$...$$ region
      const beforeText = out.join('\n');
      const dollarsBefore = (beforeText.match(/(?<!\\)\$\$/g) || []).length;
      const insideMath = dollarsBefore % 2 === 1;
      if (!insideMath) {
        if (out.length && out[out.length - 1].trim() !== '') out.push('');
        out.push('$$');
        out.push(buf.join('\n'));
        out.push('$$');
        if (j < lines.length && lines[j].trim() !== '') out.push('');
        i = j;
        continue;
      }
    }
    out.push(lines[i]);
    i++;
  }
  return out.join('\n');
}

/** Split chemical \ce{...} segments or leave intact depending on target engine. */
export function hasChemistry(tex: string): boolean {
  return /\\ce\s*\{/.test(tex) || /\\pu\s*\{/.test(tex);
}

/**
 * Convert LaTeX to native OMML string.
 * Returns { ok, xml?, error?, degraded }.
 */
export function convertLatexToOmml(tex: string, displayMode: boolean): { ok: boolean; xml?: string; innerXml?: string; error?: string; note?: string } {
  const trimmed = tex.trim();
  // Chemical formulas: try converting simple \ce content as \mathrm fallback, else fail clearly
  if (hasChemistry(trimmed)) {
    return { ok: false, error: '包含 \\ce/\\pu 化学宏，纯前端 OMML 引擎不支持；桌面版将以高清矢量/PNG 图片降级并保留原公式提示。' };
  }
  try {
    const r = latexToOmml(trimmed, { display: displayMode });
    if (r.ok && r.xml) {
      const innerMatch = r.xml.match(/<m:oMath\b[^>]*>([\s\S]*?)<\/m:oMath>/);
      return {
        ok: true,
        xml: r.xml,
        innerXml: innerMatch ? `<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${innerMatch[1]}</m:oMath>` : r.xml,
        note: r.losses && r.losses.length ? `部分记号近似转换: ${r.losses.map((x: any) => x.kind || x.type || String(x)).slice(0, 3).join(', ')}` : undefined,
      };
    }
    return { ok: false, error: (r as any).diagnostic?.message || 'LaTeX 语法超出纯前端 OMML 转换器支持范围' };
  } catch (e: any) {
    return { ok: false, error: String(e?.message || e) };
  }
}

export interface RenderMathOutcome {
  html: string;
  ok: boolean;
  error?: string;
  overflowRisk: boolean;
  degraded: boolean;
  compatNotes: string[];
}

const mathHtmlCache = new Map<string, RenderMathOutcome>();

export function renderMathOutcome(tex: string, displayMode: boolean): RenderMathOutcome {
  const trimmed = tex.trim();
  const key = `${displayMode ? 'D' : 'I'}:${trimmed}`;
  const cached = mathHtmlCache.get(key);
  if (cached) return cached;

  const compatNotes: string[] = [];
  const overflowRisk = isOverflowRisk(trimmed, displayMode);
  const degradeTex = normalizeBareEnvForKatex(trimmed);

  let innerHtml = '';
  let ok = false;
  let error: string | undefined;
  let degraded = false;

  // Throw on error so invalid formulas never masquerade as correct math; mhchem fallback first try with mhchem enabled.
  try {
    innerHtml = katex.renderToString(degradeTex, {
      displayMode,
      throwOnError: true,
      strict: false,
      output: 'html',
      trust: false,
    });
    ok = true;
  } catch (e: any) {
    error = String(e?.message || e).replace(/^KaTeX parse error:\s*/, '').slice(0, 300);
  }

  // If \ce was inside an environment or unsupported construct, try converting \ce{...} -> \mathrm{...} as degraded display
  if (!ok && hasChemistry(trimmed)) {
    try {
      const simpleChem = trimmed.replace(/\\ce\{([^}]*)\}/g, (_m, body) => `\\mathrm{${chemicalBodyToLatex(body)}}`);
      innerHtml = katex.renderToString(simpleChem, { displayMode, throwOnError: true, strict: false, output: 'html', trust: false });
      ok = true;
      degraded = true;
      compatNotes.push('化学方程式使用了 \\mathrm 近似降级显示（桌面版 HTML/PDF 已原生支持 mhchem）');
    } catch {
      // keep error state
    }
  }

  if (ok && /\\tag\s*\{/.test(trimmed) && !innerHtml.includes('tag')) {
    compatNotes.push('公式编号已尽量保留');
  }
  if (overflowRisk) {
    compatNotes.push('公式较宽或结构较高，预览/HTML 将启用横向滚动，PDF 将自动缩放适配');
  }

  let html: string;
  if (ok) {
    const wrapperClass = displayMode ? 'katex-display-wrap math-display-block' : 'katex-inline-wrap';
    const attrs = `data-tex="${escapeHtml(trimmed)}" data-display="${displayMode ? '1' : '0'}" title="点击复制 LaTeX 源码（双击）"`;
    const sourceCopy = `<span class="math-src no-print" style="display:none">${escapeHtml(trimmed)}</span>`;
    const tagMatch = trimmed.match(/\\tag\*?\{([^{}]*)\}/);
    const visibleTag = tagMatch ? `<span class="math-tag-label no-math-copy">(${escapeHtml(tagMatch[1])})</span>` : '';
    html = displayMode
      ? `<div class="${wrapperClass}" ${attrs}>${innerHtml}${visibleTag}${sourceCopy}</div>`
      : `<span class="${wrapperClass}" ${attrs}>${innerHtml}${sourceCopy}</span>`;
  } else {
    const label = displayMode ? 'div' : 'span';
    const msg = `公式解析失败：${error || '未知语法错误'}`;
    html = displayMode
      ? `<div class="math-error-block math-error" data-tex="${escapeHtml(trimmed)}" data-display="1" role="alert"><div class="math-error-title">⚠ ${escapeHtml(msg)}</div><pre class="math-error-src">${escapeHtml(trimmed)}</pre></div>`
      : `<span class="math-error-inline math-error" data-tex="${escapeHtml(trimmed)}" data-display="0" title="${escapeHtml(msg)}">[公式错误: ${escapeHtml(trimmed)}]</span>`;
    void label;
  }

  const outcome: RenderMathOutcome = { html, ok, error, overflowRisk, degraded, compatNotes };
  if (mathHtmlCache.size > 8000) mathHtmlCache.clear();
  mathHtmlCache.set(key, outcome);
  return outcome;
}

function chemicalBodyToLatex(body: string): string {
  return body
    .replace(/->|<=>|->/g, ' \\rightarrow ')
    .replace(/\+/g, ' + ')
    .replace(/([A-Za-z])(\d+)/g, '$1_{$2}');
}

function normalizeBareEnvForKatex(tex: string): string {
  // KaTeX renders align/equation/gather only in display mode (already passed displayMode); strip outer \begin{equation}..\end{equation}
  // because equation adds an extra counter number alongside \tag or duplicates numbering.
  const eq = tex.match(/^\\begin\{(equation\*?)\}([\s\S]*?)\\end\{\1\}$/);
  if (eq) return eq[2].trim();
  return tex;
}

export function isOverflowRisk(tex: string, displayMode: boolean): boolean {
  if (!displayMode) return tex.length > 70;
  if (tex.length > 110) return true;
  const rows = tex.split(/\\\\/).length;
  if (/\\begin\{([bBvV]?matrix|array|cases|aligned)\}/.test(tex)) {
    const maxCols = Math.max(...tex.split(/\\\\/).map((r) => (r.match(/(?<!\\)&/g) || []).length + 1));
    if (maxCols >= 8 || rows >= 12) return true;
  }
  return false;
}

export function analyzeMath(src: string): MathSummary {
  const prot = protectCodeAndMath(src, { includeMath: false });
  const spans = extractMathSpansWithPositions(prot.text);
  const items: MathDiagnosticItem[] = spans.map((s, idx) => {
    const res = renderMathOutcome(s.tex, s.displayMode);
    const ommlCheck = s.displayMode || s.tex.length < 200 ? convertLatexToOmml(s.tex, s.displayMode) : { ok: true as const, note: undefined };
    const compatNotes = [...res.compatNotes];
    if (!ommlCheck.ok) compatNotes.push(`Word 原生公式兼容性: ${ommlCheck.error}`);
    const hasWarnings = compatNotes.length > 0 || res.degraded;
    return {
      id: `math-${idx + 1}`,
      index: idx + 1,
      tex: s.tex.trim(),
      line: lineOf(prot.text, s.start),
      delimiter: s.delimiter,
      displayMode: s.displayMode,
      status: res.ok ? 'ok' : 'error',
      error: res.error,
      compat: res.degraded ? 'degraded' : hasWarnings ? 'warning' : 'native',
      overflowRisk: res.overflowRisk,
      degraded: res.degraded,
      notes: compatNotes,
    };
  });
  const ok = items.filter((i) => i.status === 'ok').length;
  const failed = items.length - ok;
  const warnings = items.filter((i) => i.status === 'ok' && i.compat !== 'native').length;
  return { total: items.length, ok, failed, warnings, items };
}
