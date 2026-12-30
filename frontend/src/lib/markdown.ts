import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import mark from 'markdown-it-mark';
import taskLists from 'markdown-it-task-lists';
import sup from 'markdown-it-sup';
import sub from 'markdown-it-sub';
import anchor from 'markdown-it-anchor';
import container from 'markdown-it-container';
import hljs from 'highlight.js';
import * as yaml from 'js-yaml';
import { buildDocumentCss, watermarkHtml } from './styles';
import { StyleSettings, RenderedDocument, DocumentMeta, TocItem } from './types';
import { stripEmbeddedImagesForStats } from './editorBase64';
import {
  toCanonicalMathMarkdown,
  protectMathPipesInTables,
  renderMathOutcome,
  analyzeMath,
  MathSummary,
} from './mathEngine';

export function slugify(text: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\u4e00-\u9fff]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'section';
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderMath(tex: string, displayMode: boolean): string {
  return renderMathOutcome(tex, displayMode).html;
}

function highlightCode(code: string, lang: string): string {
  const normalized = lang.trim().toLowerCase().split(/[\s:{]/)[0];
  if (normalized && hljs.getLanguage(normalized)) {
    try {
      return hljs.highlight(code, { language: normalized, ignoreIllegals: true }).value;
    } catch {
      // fallback below
    }
  }
  try {
    return hljs.highlightAuto(code).value;
  } catch {
    return escapeHtml(code);
  }
}

function detectLang(text: string): string {
  const trimmed = text.trimStart();
  if (/^\s*(import |from |def |class |async def )/.test(trimmed)) return 'python';
  if (/^\s*(const |let |function |import .* from)/.test(trimmed)) return 'typescript';
  if (/^\s*(\{|\[)\s*"/.test(trimmed)) return 'json';
  if (/^\s*<(div|html|!DOCTYPE|template)/i.test(trimmed)) return 'html';
  if (/^\s*(SELECT |CREATE TABLE|INSERT INTO)/i.test(trimmed)) return 'sql';
  if (/^\s*(package main|func main)/.test(trimmed)) return 'go';
  if (/^\s*(fn main|use std::)/.test(trimmed)) return 'rust';
  return 'text';
}

export function parseFrontMatter(raw: string): { content: string; data: Record<string, any> } {
  const m = raw.match(/^﻿?---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/);
  if (!m) return { content: raw, data: {} };
  try {
    const data = yaml.load(m[1]);
    return { content: raw.slice(m[0].length), data: data && typeof data === 'object' ? (data as Record<string, any>) : {} };
  } catch {
    return { content: raw, data: {} };
  }
}

function createMarkdownIt() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false,
    breaks: false,
  });

  // markdown-it's default validateLink only whitelists gif/png/jpeg/webp data URIs and rejects SVG (image/svg+xml).
  // Allow safe raster + SVG data images here; scripts/javascript URLs remain blocked by markdown-it and DOMPurify/nh3.
  const defaultValidateLink = md.validateLink.bind(md);
  md.validateLink = (url: string) => {
    const v = (url || '').trim();
    if (/^data:image\/(png|jpeg|jpg|gif|webp|bmp|x-icon|vnd\.microsoft\.icon|svg\+xml|avif);base64,/i.test(v)) {
      // Keep <img> parsing here; unsafe SVG payloads are replaced with an explicit placeholder by isSafeImageSrc().
      return /^[a-z0-9+/=\s]+$/i.test(v.slice(v.indexOf(',') + 1));
    }
    if (/^data:/i.test(v) || /^javascript:/i.test(v) || /^vbscript:/i.test(v) || /^file:/i.test(v)) return false;
    return defaultValidateLink(v);
  };
  const defaultNormalizeLink = md.normalizeLink.bind(md);
  md.normalizeLink = (url: string) => {
    if (/^data:image\//i.test(url)) return url.replace(/\s+/g, '').replace('data:image/svg+xml;base64,', 'data:image/svg+xml;base64,');
    return defaultNormalizeLink(url);
  };

  md.use(footnote);
  md.use(mark);
  md.use(sup);
  md.use(sub);
  md.use(taskLists, { label: false, labelAfter: false });
  md.use(anchor, { slugify, permalink: false });

  const defaultLinkOpen =
    md.renderer.rules.link_open ||
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet('href') || '';
    if (/^https?:\/\//i.test(href)) {
      tokens[idx].attrSet('rel', 'noopener noreferrer');
      tokens[idx].attrSet('target', '_blank');
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  for (const type of ['note', 'tip', 'warning', 'caution', 'important', 'danger', 'info', 'success']) {
    md.use(container, type, {
      validate: (params: string) => params.trim().match(new RegExp(`^${type}\\s*(.*)$`, 'i')),
      render: (tokens: any[], idx: number) => {
        if (tokens[idx].nesting === 1) {
          const info = tokens[idx].info.trim().replace(new RegExp(`^${type}\\s*`, 'i'), '');
          const label = info || type.toUpperCase();
          return `<div class="md-callout ${type}"><div class="md-callout-title">${escapeHtml(label)}</div>`;
        }
        return '</div>';
      },
    });
  }

  // Canonical preprocessing has already normalized math to $...$ / $$...$$ outside code.
  md.inline.ruler.after('backticks', 'math_inline', (state: any, silent: boolean) => {
    const start = state.pos;
    const max = state.posMax;
    if (start + 2 >= max) return false;
    if (state.src[start] !== '$') return false;
    let openLen = 0;
    if (state.src[start + 1] === '$') openLen = 2;
    else if (validDollarStart(state.src, start)) openLen = 1;
    if (!openLen) return false;
    if (start > 0 && state.src[start - 1] === '\\') {
      let bslashes = 0, p = start - 1;
      while (p >= 0 && state.src[p] === '\\') { bslashes++; p--; }
      if (bslashes % 2 === 1) return false;
    }
    const closeMark = openLen === 2 ? '$$' : '$';
    let pos = start + openLen;
    while (pos < max) {
      if (state.src[pos] === '\\') { pos += 2; continue; }
      if (state.src[pos] === '`') return false;
      if (openLen === 1 && state.src[pos] === '$' && state.src[pos + 1] === '$') { pos += 2; continue; }
      if (state.src.startsWith(closeMark, pos)) {
        if (openLen === 1) {
          const innerSoFar = state.src.slice(start + 1, pos);
          if (/\s/.test(state.src[pos - 1]) || /[0-9]/.test(state.src[pos + 1] || '')) return false;
          if (/[\u4e00-\u9fff]/.test(state.src[pos - 1] || '') || (/^\d+(?:\.\d+)?$/.test(innerSoFar.trim()) && /[\s，。；！？,.;!?（）()、：\u4e00-\u9fff]/.test(state.src[pos + 1] || ' '))) return false;
        }
        break;
      }
      if (openLen === 1 && state.src[pos] === '$') return false;
      pos++;
    }
    if (pos >= max) return false;
    const content = state.src.slice(start + openLen, pos);
    if (!content.trim() || /\n\s*\n/.test(content)) return false;
    if (!silent) {
      const token = state.push(openLen === 2 ? 'math_block_inline' : 'math_inline', 'math', 0);
      token.content = content;
      token.markup = closeMark;
    }
    state.pos = pos + openLen;
    return true;
  });
  md.renderer.rules.math_inline = (tokens: any[], idx: number) => renderMath(tokens[idx].content, false);
  md.renderer.rules.math_block_inline = (tokens: any[], idx: number) =>
    renderMath(tokens[idx].content, true);

  // Block math is pre-isolated on its own $$...$$ lines by toCanonicalMathMarkdown; inline ruler handles it inside paragraphs too.
  md.renderer.rules.math_block = (tokens: any[], idx: number) =>
    `${renderMath(tokens[idx].content, true)}\n`;
  md.block.ruler.before(
    'paragraph',
    'math_block',
    (state: any, startLine: number, endLine: number, silent: boolean) => {
      const pos = state.bMarks[startLine] + state.tShift[startLine];
      const max = state.eMarks[startLine];
      const firstLine = state.src.slice(pos, max).trim();
      if (!firstLine.startsWith('$$')) return false;
      if (firstLine.length > 2 && firstLine.endsWith('$$') && !firstLine.endsWith('$$$')) {
        if (silent) return true;
        const token = state.push('math_block', 'math', 0);
        token.content = firstLine.slice(2, -2);
        token.map = [startLine, startLine + 1];
        state.line = startLine + 1;
        return true;
      }
      if (firstLine !== '$$') return false;
      let next = startLine + 1;
      while (next < endLine) {
        const lineText = state.src.slice(state.bMarks[next] + state.tShift[next], state.eMarks[next]).trim();
        if (lineText === '$$' || lineText.endsWith('$$')) break;
        if (lineText.startsWith('$$') && lineText !== '$$') return false;
        next++;
      }
      if (next >= endLine) return false;
      if (!silent) {
        const lastText = state.src.slice(state.bMarks[next] + state.tShift[next], state.eMarks[next]).trim();
        const inner = lastText === '$$'
          ? state.getLines(startLine + 1, next, 0, false)
          : state.getLines(startLine + 1, next, 0, false) + lastText.slice(0, -2);
        const token = state.push('math_block', 'math', 0);
        token.content = inner;
        token.map = [startLine, next + 1];
      }
      state.line = next + 1;
      return true;
    },
  );

  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info ? md.utils.unescapeAll(token.info).trim() : '';
    const langRaw = info.split(/\s+/)[0] || '';
    const lang = langRaw.toLowerCase();
    if (lang === 'mermaid') {
      const src = token.content;
      return `<div class="mermaid-block" data-mermaid-source="${escapeHtml(src)}"><pre class="mermaid-source">${escapeHtml(src)}</pre></div>\n`;
    }
    const useLang = lang || detectLang(token.content);
    const highlighted = useLang === 'text' ? escapeHtml(token.content) : highlightCode(token.content, useLang);
    return `<div class="code-block-wrap" data-lang="${escapeHtml(langRaw || 'text')}" data-code="${escapeHtml(token.content)}"><div class="code-block-bar"><span class="code-lang-label">${escapeHtml(langRaw || 'text')}</span><button type="button" class="code-copy-btn no-print">复制</button></div><pre class="hljs"><code>${highlighted}</code></pre></div>\n`;
  };

  return md;
}

function validDollarStart(src: string, start: number): boolean {
  const next = src[start + 1];
  if (!next || next === '$' || /\s/.test(next)) return false;
  if (/\d/.test(next)) {
    const tail = src.slice(start + 1, start + 24);
    if (/^\d+(?:\.\d+)?\s*[<>=+\-*/^_(]/.test(tail)) return true;
    if (/^\d+(?:\.\d+)?(?:到|至|-|–|~)\$?\d/.test(tail)) return false;
    if (/^\d{1,3}(?:,\d{3})+(?:\s|$|[元块美元，。,.!?])/.test(tail)) return false;
      if (/^\d+(?:\.\d+)?\s+[\u4e00-\u9fff]/.test(tail) && !/^\d+(?:\.\d+)?\s+(?:个|种)?\s*(?:变量|参数|矩阵|向量|函数|方程|组|维)/.test(tail)) return false;
    if (/^\d+(?:\.\d+)?(?:\s*(?:[元块美元港币美刀人民币万千百兆亿])|\s+(?:[A-Za-z]{2,}\b))/.test(tail)) return false;
    let p = start + 1;
    while (p < src.length && src[p] !== '$' && src[p] !== '\n') p++;
    if (src[p] === '$') {
      const inner = src.slice(start + 1, p);
        if (/^\d+(?:\.\d+)?$/.test(inner.trim()) && (src[p + 1] === undefined || /[\s，。；！？,.;!?]/.test(src[p + 1]) || /[\u4e00-\u9fff]/.test(src[p + 1]))) return false;
    }
  }
  return true;
}

let cachedMd: MarkdownIt | null = null;
const getMd = () => (cachedMd ||= createMarkdownIt());

function applyHeadingEnhancements(html: string, s: StyleSettings, maxDepth: number, toc: TocItem[]) {
  const doc = new DOMParser().parseFromString(`<div id="root">${html}</div>`, 'text/html');
  const root = doc.getElementById('root')!;
  const usedIds = new Map<string, number>();
  const counters = [0, 0, 0, 0, 0, 0];
  root.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    const level = parseInt(h.tagName[1], 10);
    const text = h.textContent?.trim() || '';
    let id = slugify(text);
    const count = usedIds.get(id) || 0;
    usedIds.set(id, count + 1);
    if (count > 0) id = `${id}-${count}`;
    h.id = id;
    if (s.headingNumbers && level <= 3) {
      counters[level - 1]++;
      for (let i = level; i < 6; i++) counters[i] = 0;
      const num = counters.slice(0, level).join('.');
      h.insertAdjacentText('afterbegin', `${num}  `);
    }
    if (level <= maxDepth) toc.push({ id, text: h.textContent?.trim() || text, level });
  });

  let tableNum = 0;
  root.querySelectorAll('table').forEach((table) => {
    tableNum++;
    const wrapper = doc.createElement('div');
    wrapper.className = 'table-scroll';
    table.parentNode?.insertBefore(wrapper, table);
    wrapper.appendChild(table);
    if (s.tableNumbers) {
      const cap = doc.createElement('div');
      cap.className = 'doc-table-caption';
      cap.textContent = `表 ${tableNum}`;
      wrapper.parentNode?.insertBefore(cap, wrapper);
    }
  });

  let figNum = 0;
  root.querySelectorAll('img').forEach((img) => {
    if (s.figureNumbers) {
      figNum++;
      const alt = img.getAttribute('alt') || '';
      const parentP = img.parentElement;
      if (parentP && parentP.tagName === 'P' && (parentP.textContent || '').trim() === alt) {
        const fig = doc.createElement('figure');
        fig.className = 'doc-figure';
        parentP.parentNode?.insertBefore(fig, parentP);
        fig.appendChild(img);
        const cap = doc.createElement('figcaption');
        cap.textContent = `图 ${figNum}${alt ? ' ' + alt : ''}`;
        fig.appendChild(cap);
        parentP.remove();
      } else {
        figNum;
        const wrap = doc.createElement('figure');
        wrap.className = 'doc-figure';
        img.parentNode?.insertBefore(wrap, img);
        wrap.appendChild(img);
        const cap = doc.createElement('figcaption');
        cap.textContent = `图 ${figNum}${alt ? ' ' + alt : ''}`;
        wrap.appendChild(cap);
      }
    }
  });

  root.querySelectorAll('blockquote').forEach((bq) => {
    const firstP = bq.querySelector('p');
    if (!firstP) return;
    const m = (firstP.innerHTML || '').match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br\s*\/?>)?/i);
    if (m) {
      const kind = m[1].toLowerCase();
      firstP.innerHTML = firstP.innerHTML.slice(m[0].length);
      bq.classList.add('md-callout', kind);
      const title = doc.createElement('div');
      title.className = 'md-callout-title';
      title.textContent = m[1].toUpperCase();
      bq.insertBefore(title, bq.firstChild);
    }
  });

  root.querySelectorAll('p').forEach((p) => {
    const t = (p.textContent || '').trim();
    if (t === '\\newpage' || t === '[[pagebreak]]') {
      const br = doc.createElement('div');
      br.className = 'page-break';
      p.replaceWith(br);
    }
  });

  root.querySelectorAll('.code-block-wrap').forEach((wrap) => {
    const codeEl = wrap.querySelector('code');
    if (!codeEl) return;
    const rawText = codeEl.textContent || '';
    const lineCount = rawText.replace(/\n$/, '').split('\n').length;
    if (lineCount <= 28 && rawText.length < 1800) wrap.classList.add('short-code');
    if (s.codeLineNumbers) {
      const htmlText = codeEl.innerHTML.replace(/\n$/, '');
      const simpleLines = htmlText.split('\n');
      const balanced = simpleLines.every((l) => (l.match(/<span\b/g) || []).length === (l.match(/<\/span>/g) || []).length);
      if (balanced) {
        codeEl.innerHTML = simpleLines.map((l) => `<span class="code-line"><span class="code-ln"></span>${l || ' '}</span>`).join('');
      } else {
        wrap.classList.add('code-ln-counter-mode');
        codeEl.innerHTML = simpleLines.map((l) => `<span class="code-line">${l || ' '}</span>`).join('');
      }
    }
  });

  return root.innerHTML;
}

function buildTocHtml(toc: TocItem[], depth: number): string {
  const filtered = toc.filter((t) => t.level <= depth);
  if (!filtered.length) return '';
  const parts: string[] = ['<nav class="doc-toc" aria-label="目录"><div class="doc-toc-title">目录</div>'];
  let prevLevel = filtered[0].level;
  parts.push('<ol>');
  filtered.forEach((item, idx) => {
    if (idx > 0) {
      if (item.level > prevLevel) {
        for (let l = prevLevel; l < item.level; l++) parts.push('<ol>');
      } else {
        parts.push('</li>');
        for (let l = prevLevel; l > item.level; l--) parts.push('</ol></li>');
      }
    }
    prevLevel = item.level;
    parts.push(`<li><a href="#${item.id}">${escapeHtml(item.text)}</a>`);
  });
  parts.push('</li>');
  for (let l = prevLevel; l >= filtered[0].level; l--) parts.push('</ol>' + (l > filtered[0].level ? '</li>' : ''));
  parts.push('</nav>');
  return parts.join('');
}

export function renderMarkdown(raw: string, settings: StyleSettings, templateId: string, options?: { preview?: boolean }): RenderedDocument {
  const { content, data } = parseFrontMatter(raw);
  const mathSummary: MathSummary = analyzeMath(content);
  const canonical = protectMathPipesInTables(toCanonicalMathMarkdown(content));
  const normalized = canonical.replace(/<!--\s*pagebreak\s*-->/gi, '\n\n<div class="page-break"></div>\n\n');
  const md = getMd();
  const bodyHtml = applyHeadingEnhancements(md.render(normalized), settings, settings.tocDepth, []);
  const toc: TocItem[] = [];
  const doc = new DOMParser().parseFromString(`<div>${bodyHtml}</div>`, 'text/html');
  doc.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    const level = parseInt(h.tagName[1], 10);
    if (level <= settings.tocDepth) toc.push({ id: h.id, text: h.textContent?.trim() || '', level });
  });
  const firstH1 = doc.querySelector('h1');
  const rawH1Match = content.match(/^#\s+(.+)$/m);
  const cleanRawH1 = rawH1Match ? rawH1Match[1].replace(/[#*`~]+/g, '').trim() : '';
  const firstH1Text = cleanRawH1 || (firstH1?.getAttribute('data-raw-title') || '');
  const fileTitle = settings.docTitle || String(data.title || '') || firstH1Text || '未命名文档';
  const author = settings.author || String(data.author || '');
  const date = String(data.date || new Date().toISOString().slice(0, 10));
  const abstract = String(data.abstract || '');
  const keywords = Array.isArray(data.keywords) ? data.keywords.join('、') : String(data.keywords || '');
  const safeFilename = fileTitle.replace(/[\\/:*?"<>|\r\n]+/g, '_').trim() || 'document';

  const meta: DocumentMeta = {
    title: fileTitle,
    author,
    date,
    abstract,
    keywords,
    filename: safeFilename,
  };

  const textForStats = stripEmbeddedImagesForStats(content);
  const cjkChars = (textForStats.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const latinWords = (textForStats.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9_]+(?:'[A-Za-z]+)?/g) || []).length;
  const charCount = content.length;
  const wordCount = cjkChars + latinWords;
  const readMinutes = Math.max(1, Math.ceil(cjkChars / 400 + latinWords / 200));

  let extraHtml = '';
  if (settings.cover) {
    extraHtml += `<section class="cover-page"><div class="cover-title">${escapeHtml(fileTitle)}</div>`;
    if (settings.subtitle) extraHtml += `<div class="cover-subtitle">${escapeHtml(settings.subtitle)}</div>`;
    extraHtml += `<div class="cover-meta">`;
    if (author) extraHtml += `<div>作者：${escapeHtml(author)}</div>`;
    if (settings.showDate) extraHtml += `<div>${escapeHtml(date)}</div>`;
    extraHtml += `</div></section>`;
  }

  let headerBlock = '';
  if (!settings.cover && (settings.docTitle || templateId === 'academic')) {
    headerBlock += `<header class="doc-header-block"><h1 class="doc-title">${escapeHtml(fileTitle)}</h1>`;
    if (settings.subtitle) headerBlock += `<div class="doc-subtitle">${escapeHtml(settings.subtitle)}</div>`;
    headerBlock += `<div class="doc-meta-line">`;
    if (author) headerBlock += `<span>${escapeHtml(author)}</span>`;
    if (settings.showDate) headerBlock += `<span>${escapeHtml(date)}</span>`;
    if (settings.showStats) headerBlock += `<span>约 ${wordCount} 字 · 阅读 ${readMinutes} 分钟</span>`;
    headerBlock += `</div></header>`;
  }
  if (templateId === 'academic' && (abstract || keywords)) {
    headerBlock += `<div class="abstract-box">${abstract ? `<p style="text-indent:0"><strong>摘要：</strong>${escapeHtml(abstract)}</p>` : ''}${keywords ? `<p style="text-indent:0"><strong>关键词：</strong>${escapeHtml(keywords)}</p>` : ''}</div>`;
  }
  const tocHtml = settings.toc ? buildTocHtml(toc, settings.tocDepth) : '';
  const finalHtml = `${extraHtml}${headerBlock}${tocHtml}${bodyHtml ? `<div class="doc-body">${bodyHtml}</div>` : ''}`;
  const css = buildDocumentCss(settings, templateId, !options?.preview);
  const warnings: string[] = [];
  const fenceMatches = raw.match(/^\s*```/gm) || [];
  if (fenceMatches.length % 2 !== 0) warnings.push('检测到代码块围栏数量为奇数，可能存在未闭合的代码块。');
  if (mathSummary.failed > 0) {
    warnings.push(`检测到 ${mathSummary.failed} 个公式解析失败，已保留 LaTeX 原文并标红提示，请在状态栏「公式检查」中定位。`);
  }

  return {
    html: `<article class="doc-page">${watermarkHtml(settings)}${finalHtml}</article>`,
    bodyHtml: finalHtml,
    toc,
    meta,
    charCount,
    wordCount,
    readMinutes,
    warnings,
    mathSummary,
  };
}

