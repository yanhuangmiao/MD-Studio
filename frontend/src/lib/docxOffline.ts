import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, AlignmentType, ImageRun, ExternalHyperlink, Header, Footer, PageNumber,
  PageBreak, BorderStyle, ShadingType,
} from 'docx';
import { ImportedXmlComponent } from 'docx';
import { convertLatexToOmml, renderMathOutcome } from './mathEngine';
import { renderMarkdown } from './markdown';
import { StyleSettings } from './types';
import { renderMermaidSvg } from './mermaidLoader';
import katexInlineCssRaw from '../assets/katex-inline.css?raw';

export interface OfflineDocxResult {
  blob: Blob;
  filename: string;
  notes: string[];
  ommlCount: number;
  fallbackImageCount: number;
  failedMathCount: number;
}

const XML_NS_BOTH = 'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

function withNs(xml: string): string {
  // Add namespace declarations only on root element that lack them
  return xml.replace(/<m:(oMathPara|oMath)(\s[^>]*)?>/, (full, tag, attrs = '') => {
    let a = attrs || '';
    if (!a.includes('xmlns:m=')) a += ' xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"';
    if (!a.includes('xmlns:w=')) a += ' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    return `<m:${tag}${a}>`;
  });
}

function safeHex(color: string, fallback = '1F2328'): string {
  const m = (color || '').match(/#([0-9a-fA-F]{6})/);
  return m ? m[1].toUpperCase() : fallback;
}

function primaryFont(stack: string, fallback: string): string {
  if (!stack) return fallback;
  const first = stack.split(',')[0].trim().replace(/^["']|["']$/g, '');
  const map: Record<string, string> = {
    'Noto Serif SC': '宋体',
    'Source Han Serif SC': '宋体',
    SimSun: '宋体',
    'Noto Sans SC': '微软雅黑',
    'Source Han Sans SC': '微软雅黑',
    'Microsoft YaHei': '微软雅黑',
    SimHei: '黑体',
    FangSong: '仿宋',
    KaiTi: '楷体',
  };
  return map[first] || first || fallback;
}

async function dataUrlToUint8Array(src: string): Promise<{ bytes: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null> {
  try {
    const resp = await fetch(src);
    const blob = await resp.blob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    const mime = blob.type || '';
    if (mime.includes('jpeg') || mime.includes('jpg')) return { bytes: buf, type: 'jpg' };
    if (mime.includes('gif')) return { bytes: buf, type: 'gif' };
    if (mime.includes('bmp')) return { bytes: buf, type: 'bmp' };
    if (!mime.includes('png')) {
      const png = await rasterizeImageToPng(src);
      if (png) return png;
    }
    return { bytes: buf, type: 'png' };
  } catch {
    return null;
  }
}

function rasterizeImageToPng(src: string, maxW = 1200): Promise<{ bytes: Uint8Array; type: 'png' } | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: { bytes: Uint8Array; type: 'png' } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(null), 10000);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const scale = Math.min(1, maxW / (img.naturalWidth || maxW));
        const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) { finish(null); return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        c.toBlob(async (b) => {
          if (!b) { finish(null); return; }
          finish({ bytes: new Uint8Array(await b.arrayBuffer()), type: 'png' });
        }, 'image/png');
      };
      img.onerror = () => finish(null);
      img.src = src;
    } catch {
      finish(null);
    }
  });
}

function imageDimensions(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve({ w: im.naturalWidth || 640, h: im.naturalHeight || 360 });
    im.onerror = () => resolve({ w: 640, h: 360 });
    im.src = src;
  });
}

interface MathPngResult {
  bytes: Uint8Array;
  type: 'png';
  cssWidth: number;
  cssHeight: number;
}

/**
 * Render complex LaTeX (mhchem chemistry, special macros) with KaTeX into high-DPI transparent PNG
 * using an SVG foreignObject at 3x density. Preserves exact aspect ratio.
 */
async function renderMathFormulaToPng(tex: string, displayMode: boolean): Promise<MathPngResult | null> {
  const outcome = renderMathOutcome(tex, displayMode);
  if (!outcome.ok) return null;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none;visibility:hidden;z-index:-1;';
  const inner = document.createElement('div');
  inner.style.cssText = displayMode
    ? 'display:inline-block;padding:6px 10px;background:#ffffff;font-size:16px;line-height:1.4;'
    : 'display:inline-block;padding:2px 2px;background:transparent;font-size:15px;line-height:1.3;';
  inner.innerHTML = outcome.html.replace(/<span class="math-src[^"]*"[^>]*>[\s\S]*?<\/span>/g, '');
  const tagLabel = inner.querySelector('.math-tag-label');
  if (tagLabel) tagLabel.remove();
  host.appendChild(inner);
  document.body.appendChild(host);
  try {
    await new Promise((r) => setTimeout(r, 25));
    const w = Math.max(16, Math.ceil(inner.scrollWidth || inner.offsetWidth));
    const h = Math.max(14, Math.ceil(inner.offsetHeight));
    if (w <= 16 || !inner.querySelector('.katex')) return null;
    const xhtml = new XMLSerializer().serializeToString(inner);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="${w}" height="${h}"><style xmlns="http://www.w3.org/1999/xhtml">${katexInlineCssRaw}</style>${xhtml}</foreignObject></svg>`;
    const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      const timer = window.setTimeout(() => reject(new Error('公式图片渲染超时')), 12000);
      im.onload = () => { window.clearTimeout(timer); resolve(im); };
      im.onerror = () => { window.clearTimeout(timer); reject(new Error('公式 SVG 栅格化失败')); };
      im.src = svgUrl;
    });
    const scale = Math.min(3, 1800 / Math.max(w, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!pngBlob) return null;
    return {
      bytes: new Uint8Array(await pngBlob.arrayBuffer()),
      type: 'png',
      cssWidth: w,
      cssHeight: h,
    };
  } catch {
    return null;
  } finally {
    host.remove();
  }
}

interface ImageRegistry {
  urls: Record<string, string>;
  maxWidthPx: number;
  notes: string[];
  allowRemote?: boolean;
}

async function buildImageRun(src: string, reg: ImageRegistry): Promise<ImageRun | null> {
  if (/^https?:\/\//i.test(src) && !reg.allowRemote && !/^http:\/\/127\.0\.0\.1:/i.test(src)) {
    const note = `外部网络图片「${src}」未下载（默认保护隐私，未授权访问外部网络），已用占位文字保留位置。`;
    if (!reg.notes.some((n) => n.startsWith('外部网络图片') && n.includes(src))) reg.notes.push(note);
    return null;
  }
  let resolvedSrc = src;
  const key = src.split('?')[0].replace(/^\.?\//, '').toLowerCase();
  const base = key.split('/').pop() || key;
  if (reg.urls[src]) resolvedSrc = reg.urls[src];
  else if (reg.urls[key]) resolvedSrc = reg.urls[key];
  else {
    const matchKey = Object.keys(reg.urls).find((k) => k.toLowerCase().endsWith('/' + key) || k.toLowerCase() === key || k.toLowerCase().split('/').pop() === base);
    if (matchKey) resolvedSrc = reg.urls[matchKey];
  }
  if (!resolvedSrc.startsWith('data:') && !resolvedSrc.startsWith('blob:') && !resolvedSrc.startsWith('http')) {
    if (!reg.notes.some((n) => n.includes(`「${src}」`))) {
      reg.notes.push(`图片「${src}」在纯前端浏览器中无法自动读取同目录文件，已用占位文字保留位置；请通过「打开文件」同时上传图片或 ZIP 资源包。`);
    }
    return null;
  }
  const bytes = await dataUrlToUint8Array(resolvedSrc);
  if (!bytes) {
    reg.notes.push(`图片「${src}」解码失败，已保留文字占位。`);
    return null;
  }
  const dims = await imageDimensions(resolvedSrc);
  const maxW = reg.maxWidthPx;
  const scale = Math.min(1, maxW / (dims.w || maxW));
  return new ImageRun({
    data: bytes.bytes,
    transformation: { width: Math.round((dims.w || maxW) * scale), height: Math.round((dims.h || 400) * scale) },
    type: bytes.type,
  });
}

export async function convertMarkdownToDocxOffline(
  markdown: string,
  settings: StyleSettings,
  templateId: string,
  images: Record<string, string> = {},
  allowRemote: boolean = false,
): Promise<OfflineDocxResult> {
  const notes: string[] = [];
  const rendered = renderMarkdown(markdown, { ...settings, toc: false }, templateId, { preview: true });
  const title = settings.docTitle || rendered.meta.title || '未命名文档';

  const mermaidSources: string[] = [];
  const mRe = /```mermaid[^\n]*\n([\s\S]*?)\n```/g;
  let mm: RegExpExecArray | null;
  while ((mm = mRe.exec(markdown))) mermaidSources.push(mm[1]);
  const mermaidSvgs: string[] = [];
  if (mermaidSources.length) {
    try {
      for (let i = 0; i < mermaidSources.length; i++) {
        try {
          mermaidSvgs.push(await renderMermaidSvg(mermaidSources[i], 'default'));
        } catch {
          notes.push(`Mermaid 图表 #${i + 1} 渲染失败，已在 Word 中保留源码文本。`);
          mermaidSvgs.push('');
        }
      }
    } catch (e: any) {
      notes.push(`Mermaid 引擎加载失败: ${String(e?.message || e).slice(0, 100)}`);
    }
  }

  const parser = new DOMParser();
  const docHtml = parser.parseFromString(`<div>${rendered.bodyHtml}</div>`, 'text/html');
  docHtml.querySelectorAll('.mermaid-block').forEach((el, i) => {
    if (mermaidSvgs[i]) {
      const p = docHtml.createElement('p');
      const im = docHtml.createElement('img');
      im.setAttribute('src', `mermaid-index:${i}`);
      im.setAttribute('alt', `图表 ${i + 1}`);
      p.appendChild(im);
      el.replaceWith(p);
    } else {
      const pre = docHtml.createElement('pre');
      pre.textContent = `[Mermaid 原始源码]\n${mermaidSources[i] || ''}`;
      el.replaceWith(pre);
    }
  });

  const bodySizeHalfPt = Math.round(settings.bodySize * 0.75 * 2);
  const bodyFontName = primaryFont(settings.bodyFont, '宋体');
  const headFontName = primaryFont(settings.headingFont, '微软雅黑');
  const textColorHex = safeHex(settings.textColor);
  const paperWmm = settings.pageSize === 'A3' ? 297 : settings.pageSize === 'Letter' ? 215.9 : settings.pageSize === 'custom' ? settings.customWidth : 210;
  const paperHmm = settings.pageSize === 'A3' ? 420 : settings.pageSize === 'Letter' ? 279.4 : settings.pageSize === 'custom' ? settings.customHeight : 297;
  const effWmm = settings.orientation === 'landscape' ? Math.max(paperWmm, paperHmm) : Math.min(paperWmm, paperHmm);
  const pageContentWidthPx = Math.max(200, Math.round(((effWmm - settings.marginLeft - settings.marginRight) / 25.4) * 96));
  const maxWidthPx = Math.max(180, Math.min(Math.round((settings.maxWidth || 820) * 0.85), pageContentWidthPx));

  if (!allowRemote) {
    let blockedRemote = 0;
    docHtml.querySelectorAll('img').forEach((el) => {
      const src = el.getAttribute('src') || '';
      if (/^https?:\/\//i.test(src) && !/^http:\/\/127\.0\.0\.1:/i.test(src)) {
        blockedRemote++;
        notes.push(`外部网络图片「${src}」未下载（默认保护隐私，未授权访问外部网络），已跳过内嵌。`);
        el.remove();
      }
    });
    if (blockedRemote > 0) notes.push(`共 ${blockedRemote} 张外部网络图片因未授权访问网络而未内嵌，请先将图片保存到本地或打包 ZIP 上传。`);
  }
  const reg: ImageRegistry = { urls: images, maxWidthPx, notes, allowRemote };
  let ommlCount = 0;
  let fallbackImageCount = 0;
  let failedMathCount = 0;
  const ommlCache = new Map<string, { ok: boolean; xml?: string; innerXml?: string; error?: string; note?: string }>();
  const mathPngCache = new Map<string, Promise<MathPngResult | null>>();
  const getMathPng = (tex: string, displayMode: boolean) => {
    const key = `${displayMode ? 'D' : 'I'}:${tex}`;
    if (!mathPngCache.has(key)) mathPngCache.set(key, renderMathFormulaToPng(tex, displayMode));
    return mathPngCache.get(key)!;
  };

  const pushInlineMathFallback = async (tex: string, parts: any[], baseSizeHalfPt: number): Promise<boolean> => {
    const png = await getMathPng(tex, false);
    if (png) {
      const scale = Math.min(1, pageContentWidthPx / png.cssWidth, (baseSizeHalfPt / 1.5) / Math.max(10, png.cssHeight * 0.55));
      parts.push(new ImageRun({
        data: png.bytes,
        type: 'png',
        transformation: { width: Math.max(8, Math.round(png.cssWidth * scale * 0.85)), height: Math.max(8, Math.round(png.cssHeight * scale * 0.85)) },
      }));
      fallbackImageCount++;
      return true;
    }
    return false;
  };

  const alignToDocx = (a: string) =>
    a === 'center' ? AlignmentType.CENTER : a === 'justify' ? AlignmentType.JUSTIFIED : AlignmentType.LEFT;

  const mathComponent = (xml: string) => {
    const comp = ImportedXmlComponent.fromXmlString(withNs(xml)) as any;
    // ImportedXmlComponent.fromXmlString wraps the parsed root inside .root[0]; unwrap to avoid <undefined> tags.
    return comp.root && comp.root[0] ? comp.root[0] : comp;
  };
  const rawXmlComponent = (xml: string) => {
    const comp = ImportedXmlComponent.fromXmlString(xml) as any;
    return comp.root && comp.root[0] ? comp.root[0] : comp;
  };

  async function buildInlineChildren(node: Node, opts: { bold?: boolean; italics?: boolean; strike?: boolean; font?: string; size?: number; color?: string } = {}): Promise<any[]> {
    const parts: any[] = [];
    const baseRunProps = {
      font: opts.font || bodyFontName,
      size: opts.size || bodySizeHalfPt,
      color: opts.color || textColorHex,
      bold: opts.bold,
      italics: opts.italics,
      strike: opts.strike,
    };
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const t = child.textContent || '';
        if (t) parts.push(new TextRun({ text: t, ...baseRunProps }));
        continue;
      }
      if (!(child instanceof Element)) continue;
      const tag = child.tagName.toLowerCase();
      if (tag === 'br') { parts.push(new TextRun({ text: '', break: 1 })); continue; }
      if (child.classList.contains('katex-inline-wrap') || child.classList.contains('math-error-inline')) {
        const tex = child.getAttribute('data-tex') || child.textContent || '';
        if (child.classList.contains('math-error')) {
          failedMathCount++;
          notes.push(`行内公式语法错误，已在 Word 中保留 LaTeX 原文：${tex.slice(0, 60)}`);
          parts.push(new TextRun({ text: ` [公式错误: ${tex}] `, font: 'Consolas', color: 'B91C1C', size: baseRunProps.size }));
          continue;
        }
        const key = `I:${tex}`;
        let conv = ommlCache.get(key);
        if (!conv) { conv = convertLatexToOmml(tex, false); ommlCache.set(key, conv); }
        if (conv.ok && conv.innerXml) {
          parts.push(mathComponent(conv.innerXml));
          ommlCount++;
          if (conv.note) notes.push(`行内公式近似转换: ${conv.note}`);
        } else {
          const okImg = await pushInlineMathFallback(tex, parts, baseRunProps.size || bodySizeHalfPt);
          if (!okImg) {
            failedMathCount++;
            notes.push(`行内公式未能转为 OMML 或高清图片（${conv.error || '超出支持范围'}），已保留完整 LaTeX 源码：$${tex}$`);
            parts.push(new TextRun({ text: ` $${tex}$ `, font: 'Consolas', color: '7C2D12', size: baseRunProps.size }));
          } else {
            notes.push(`1 处行内公式因含复杂宏（如化学 \\ce）已降级为 3x 高清公式图片（不可编辑公式对象），原 LaTeX：$${tex.slice(0, 80)}$`);
          }
        }
        continue;
      }
      if (tag === 'a') {
        const href = child.getAttribute('href') || '';
        const ch = await buildInlineChildren(child, { ...opts, color: '1D4ED8' });
        if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) {
          parts.push(new ExternalHyperlink({ link: href, children: ch.length ? ch : [new TextRun({ text: href })] }));
        } else parts.push(...ch);
        continue;
      }
      if (tag === 'input') continue;
      const nextOpts = {
        ...opts,
        bold: opts.bold || tag === 'strong' || tag === 'b',
        italics: opts.italics || tag === 'em' || tag === 'i',
        strike: opts.strike || tag === 'del' || tag === 's',
        font: tag === 'code' ? 'Consolas' : opts.font,
        color: tag === 'code' ? 'BE185D' : opts.color,
      };
      parts.push(...(await buildInlineChildren(child, nextOpts)));
    }
    return parts;
  }

  async function buildDisplayMathParagraph(tex: string): Promise<Paragraph> {
    const key = `D:${tex}`;
    let conv = ommlCache.get(key);
    if (!conv) { conv = convertLatexToOmml(tex, true); ommlCache.set(key, conv); }
    if (conv.ok && conv.xml) {
      ommlCount++;
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 120 },
        children: [mathComponent(conv.xml)],
      });
    }
    const png = await getMathPng(tex, true);
    if (png) {
      const scale = Math.min(1, pageContentWidthPx / png.cssWidth);
      fallbackImageCount++;
      notes.push(`独立公式含复杂宏未能转 OMML（${conv.error || '超出支持范围'}），已生成 3x 高清图片嵌入：${tex.slice(0, 100)}`);
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 120 },
        children: [new ImageRun({ data: png.bytes, type: 'png', transformation: { width: Math.max(20, Math.round(png.cssWidth * scale * 0.85)), height: Math.max(16, Math.round(png.cssHeight * scale * 0.85)) } })],
      });
    }
    failedMathCount++;
    notes.push(`独立公式未转为原生 OMML 或高清图片（${conv.error || '超出支持范围'}），已在 Word 中以等宽字体保留完整 LaTeX 源码：$$${tex}$$`);
    return new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 80, after: 80 },
      shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
      children: [new TextRun({ text: `$$${tex}$$`, font: 'Consolas', size: Math.max(18, bodySizeHalfPt - 3), color: '7C2D12' })],
    });
  }

  const pageWmm = settings.pageSize === 'A3' ? 297 : settings.pageSize === 'Letter' ? 215.9 : settings.pageSize === 'custom' ? settings.customWidth : 210;
  const pageHmm = settings.pageSize === 'A3' ? 420 : settings.pageSize === 'Letter' ? 279.4 : settings.pageSize === 'custom' ? settings.customHeight : 297;

  const children: any[] = [];

  if (settings.cover) {
    children.push(new Paragraph({ spacing: { before: 2800 } }));
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: title, bold: true, size: Math.round(settings.h1Size * 0.75 * 2 * 1.4), font: headFontName, color: textColorHex })],
    }));
    if (settings.subtitle) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 300 },
        children: [new TextRun({ text: settings.subtitle, size: 28, color: '4B5563', font: headFontName })],
      }));
    }
    const metaLine = [settings.author ? `作者：${settings.author}` : '', settings.showDate ? rendered.meta.date : ''].filter(Boolean).join('    ');
    if (metaLine) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 1600 },
        children: [new TextRun({ text: metaLine, size: 24, color: '6B7280', font: bodyFontName })],
      }));
    }
    children.push(new Paragraph({ children: [new PageBreak()] }));
  } else if (settings.docTitle || templateId === 'academic') {
    children.push(new Paragraph({
      style: 'Title',
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: title, bold: true, font: headFontName, color: textColorHex, size: Math.round(settings.h1Size * 0.75 * 2) })],
    }));
  }

  if (settings.toc) {
    children.push(new Paragraph({
      spacing: { before: 200, after: 160 },
      children: [new TextRun({ text: '目录', bold: true, size: 32, font: headFontName })],
    }));
    children.push(
      rawXmlComponent(
        `<w:p xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-${settings.tocDepth}" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>在 Word 中右键此处选择「更新域」（或按 F9）生成目录</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>`,
      ),
    );
    children.push(new Paragraph({ children: [new PageBreak()] }));
  }

  if (!settings.cover && (settings.author || settings.showDate)) {
    const metaParts: string[] = [];
    if (settings.author) metaParts.push(`作者：${settings.author}`);
    if (settings.showDate) metaParts.push(rendered.meta.date);
    if (metaParts.length) {
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: metaParts.join('  ·  '), color: '6B7280', size: 20, font: bodyFontName })] }));
    }
  }

  const headingLevelMap: Record<number, any> = {
    1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3,
    4: HeadingLevel.HEADING_4, 5: HeadingLevel.HEADING_5, 6: HeadingLevel.HEADING_6,
  };
  let figCounter = 0;
  let tblCounter = 0;

  async function processList(listEl: Element, level: number): Promise<any[]> {
    const out: any[] = [];
    for (const li of Array.from(listEl.children)) {
      if (li.tagName.toLowerCase() !== 'li') continue;
      const inlineWrap = document.createElement('div');
      Array.from(li.childNodes).forEach((n) => {
        if (n.nodeType === Node.ELEMENT_NODE && ((n as Element).tagName === 'UL' || (n as Element).tagName === 'OL')) return;
        inlineWrap.appendChild(n.cloneNode(true));
      });
      const runs = await buildInlineChildren(inlineWrap);
      out.push(new Paragraph({
        children: runs.length ? runs : [new TextRun({ text: '' })],
        bullet: listEl.tagName.toLowerCase() === 'ul' ? { level } : undefined,
        numbering: listEl.tagName.toLowerCase() === 'ol' ? { reference: 'mds-numbering', level } : undefined,
        spacing: { after: 80, line: Math.round(settings.lineHeight * 240) },
        indent: { left: 360 * (level + 1) },
      }));
      for (const sub of Array.from(li.children)) {
        if (sub.tagName === 'UL' || sub.tagName === 'OL') out.push(...(await processList(sub, level + 1)));
      }
    }
    return out;
  }

  async function buildTable(tbl: Element): Promise<any[]> {
    tblCounter++;
    const out: any[] = [];
    if (settings.tableNumbers) {
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 80 }, children: [new TextRun({ text: `表 ${tblCounter}`, size: 19, color: '6B7280', font: bodyFontName })] }));
    }
    const rows: any[] = [];
    const trList = Array.from(tbl.querySelectorAll('tr'));
    const colCount = Math.max(1, trList.reduce((m, tr) => Math.max(m, tr.querySelectorAll('th,td').length), 0));
    for (const tr of trList) {
      const cells: any[] = [];
      for (const cell of Array.from(tr.querySelectorAll('th,td'))) {
        const isHead = cell.tagName.toLowerCase() === 'th';
        cells.push(new TableCell({
          width: { size: Math.round(100 / colCount), type: WidthType.PERCENTAGE },
          shading: isHead ? { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' } : undefined,
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [new Paragraph({ children: await buildInlineChildren(cell, { bold: isHead, size: Math.max(18, bodySizeHalfPt - 2) }) })],
        }));
      }
      rows.push(new TableRow({ children: cells, tableHeader: tr.parentElement?.tagName.toLowerCase() === 'thead', cantSplit: true }));
    }
    if (rows.length) {
      out.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
      out.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
    }
    return out;
  }

  const wrapper = docHtml.querySelector('.doc-body') || docHtml.body.firstElementChild || docHtml.body;
  const rootChildren = Array.from(wrapper.children);
  for (const el of rootChildren) {
    const tag = el.tagName.toLowerCase();
    if (el.classList.contains('doc-toc') || el.classList.contains('cover-page') || el.classList.contains('doc-header-block')) {
      continue;
    }
    if (el.classList.contains('math-display-block')) {
      children.push(await buildDisplayMathParagraph(el.getAttribute('data-tex') || ''));
    } else if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      const lvl = Number(tag[1]);
      const sz = lvl === 1 ? settings.h1Size : lvl === 2 ? settings.h2Size : settings.h3Size * (lvl === 3 ? 1 : 0.88);
      children.push(new Paragraph({
        heading: headingLevelMap[lvl],
        pageBreakBefore: lvl === 1 && settings.pageBreakBeforeH1 && children.length > 0,
        spacing: { before: lvl <= 2 ? 280 : 200, after: 120 },
        children: await buildInlineChildren(el, { bold: true, font: headFontName, size: Math.round(sz * 0.75 * 2), color: textColorHex }),
      }));
    } else if (tag === 'p') {
      if ((el.textContent || '').trim() === '' && !el.querySelector('img, .katex')) continue;
      const displayMathEls = Array.from(el.querySelectorAll('.math-display-block'));
      if (displayMathEls.length) {
        for (const dm of displayMathEls) {
          children.push(await buildDisplayMathParagraph(dm.getAttribute('data-tex') || ''));
        }
        const clone = el.cloneNode(true) as Element;
        clone.querySelectorAll('.math-display-block').forEach((n) => n.remove());
        if ((clone.textContent || '').trim()) {
          children.push(new Paragraph({ alignment: alignToDocx(settings.align), spacing: { after: Math.round(settings.spaceAfter * 0.75) }, indent: settings.indent ? { firstLine: 480 } : undefined, children: await buildInlineChildren(clone) }));
        }
        continue;
      }
      const imgs = Array.from(el.querySelectorAll('img'));
      if (imgs.length === 1 && (el.textContent || '').trim() === '') {
        const src = imgs[0].getAttribute('src') || '';
        const alt = imgs[0].getAttribute('alt') || '';
        if (src.startsWith('mermaid-index:')) {
          const idx = Number(src.split(':')[1]);
          const svg = mermaidSvgs[idx];
          let inserted = false;
          if (svg) {
            const b64 = btoa(unescape(encodeURIComponent(svg)));
            const png = await rasterizeImageToPng(`data:image/svg+xml;base64,${b64}`, 1400);
            if (png) {
              const vbMatch = svg.match(/viewBox="([\d.\-\s]+)"/);
              const vbParts = vbMatch ? vbMatch[1].trim().split(/\s+/).map(Number) : [];
              const vbW = vbParts.length === 4 && vbParts[2] > 0 ? vbParts[2] : 800;
              const vbH = vbParts.length === 4 && vbParts[3] > 0 ? vbParts[3] : 480;
              const fitScale = Math.min(1, maxWidthPx / vbW, (maxWidthPx * 1.5) / vbH);
              children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: png.bytes, transformation: { width: Math.max(24, Math.round(vbW * fitScale)), height: Math.max(20, Math.round(vbH * fitScale)) }, type: 'png' })] }));
              inserted = true;
            }
          }
          if (!inserted) children.push(new Paragraph({ children: [new TextRun({ text: `[Mermaid 图表 #${idx + 1}]\n${mermaidSources[idx] || ''}`, font: 'Consolas', size: 20 })] }));
        } else {
          const imgRun = await buildImageRun(src, reg);
          if (imgRun) {
            children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 80 }, children: [imgRun] }));
            if (alt || settings.figureNumbers) {
              figCounter++;
              children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 180 }, children: [new TextRun({ text: `${settings.figureNumbers ? `图 ${figCounter} ` : ''}${alt}`, size: 19, color: '6B7280', font: bodyFontName })] }));
            }
          } else {
            children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `[图片无法内嵌：${alt || src}]`, color: '92400E', size: 20 })] }));
          }
        }
        continue;
      }
      children.push(new Paragraph({
        alignment: alignToDocx(settings.align),
        indent: settings.indent ? { firstLine: 480 } : undefined,
        spacing: { after: Math.round(settings.spaceAfter * 0.75), line: Math.round(settings.lineHeight * 240) },
        children: await buildInlineChildren(el),
      }));
    } else if (tag === 'div' && (el.classList.contains('math-display-block') || el.classList.contains('katex-display-wrap'))) {
      children.push(await buildDisplayMathParagraph(el.getAttribute('data-tex') || ''));
    } else if (tag === 'div' && el.classList.contains('table-scroll')) {
      const tbl = el.querySelector('table');
      if (tbl) children.push(...(await buildTable(tbl)));
    } else if (tag === 'img') {
      const src = el.getAttribute('src') || '';
      const imgRun = await buildImageRun(src, reg);
      if (imgRun) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [imgRun] }));
    } else if (tag === 'table') {
      children.push(...(await buildTable(el)));
    } else if (tag === 'ul' || tag === 'ol') {
      children.push(...(await processList(el, 0)));
    } else if (tag === 'blockquote') {
      const innerP = el.querySelectorAll('p');
      const textContent = innerP.length ? Array.from(innerP) : [el];
      for (const p of textContent) {
        children.push(new Paragraph({
          indent: { left: 420 },
          spacing: { before: 80, after: 80, line: Math.round(settings.lineHeight * 240) },
          border: { left: { style: BorderStyle.SINGLE, size: 18, color: '2563EB', space: 8 } },
          shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
          children: await buildInlineChildren(p, { color: '374151' }),
        }));
      }
    } else if (tag === 'pre' || (tag === 'div' && el.classList.contains('code-block-wrap'))) {
      const codeEl = el.querySelector('code') || el.querySelector('pre') || el;
      const raw = codeEl.textContent || '';
      const lines = raw.replace(/\n$/, '').split('\n');
      children.push(...lines.map((ln) => new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: settings.codeTheme === 'dark' ? '1E293B' : 'F6F8FA', color: 'auto' },
        spacing: { before: 0, after: 0, line: 260 },
        indent: { left: 160, right: 160 },
        children: [new TextRun({ text: ln || ' ', font: { ascii: 'Consolas', eastAsia: '微软雅黑', hAnsi: 'Consolas' }, size: 19, color: settings.codeTheme === 'dark' ? 'E2E8F0' : '1F2937' })],
      })));
      children.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
    } else if (tag === 'hr') {
      children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 1 } }, spacing: { before: 200, after: 200 } }));
    } else if (tag === 'div' && el.classList.contains('page-break')) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    } else if (el.classList.contains('md-callout') || tag === 'section' || tag === 'header') {
      if (el.classList.contains('doc-toc') || el.classList.contains('cover-page') || el.classList.contains('doc-header-block')) continue;
      for (const sub of Array.from(el.children)) {
        if (sub.classList.contains('md-callout-title')) {
          children.push(new Paragraph({ children: [new TextRun({ text: sub.textContent || '', bold: true, font: headFontName, size: bodySizeHalfPt })] }));
        } else {
          children.push(new Paragraph({ children: await buildInlineChildren(sub) }));
        }
      }
    } else if (tag === 'figure') {
      const im = el.querySelector('img');
      if (im) {
        const imgRun = await buildImageRun(im.getAttribute('src') || '', reg);
        if (imgRun) {
          children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [imgRun] }));
          const cap = el.querySelector('figcaption')?.textContent || im.getAttribute('alt') || '';
          if (cap) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: cap, size: 19, color: '6B7280' })] }));
        }
      }
    }
  }

  const uniqNotes = Array.from(new Set(notes)).slice(0, 60);
  const fontCfg = { ascii: bodyFontName, eastAsia: bodyFontName, hAnsi: bodyFontName };
  const headingSizes = [1, 2, 3, 4, 5, 6].map((l) => Math.round((l === 1 ? settings.h1Size : l === 2 ? settings.h2Size : settings.h3Size * (l === 3 ? 1 : 0.88)) * 0.75 * 2));

  const doc = new Document({
    creator: 'MD Studio Offline',
    title,
    description: 'Generated by MD Studio Offline (Single-file HTML)',
    numbering: {
      config: [
        {
          reference: 'mds-numbering',
          levels: [0, 1, 2, 3, 4].map((lvl) => ({
            level: lvl,
            format: 'decimal',
            text: `%${lvl + 1}.`,
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 360 * (lvl + 1), hanging: 260 } } },
          })),
        },
      ],
    },
    styles: {
      default: {
        document: { run: { font: fontCfg, size: bodySizeHalfPt, color: textColorHex }, paragraph: { spacing: { line: Math.round(settings.lineHeight * 240), after: Math.round(settings.spaceAfter * 0.75) } } },
        heading1: { run: { font: headFontName, size: headingSizes[0], bold: true, color: textColorHex }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true } },
        heading2: { run: { font: headFontName, size: headingSizes[1], bold: true, color: textColorHex }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true } },
        heading3: { run: { font: headFontName, size: headingSizes[2], bold: true, color: textColorHex }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: Math.round((settings.orientation === 'landscape' ? pageHmm : pageWmm) * 56.7),
              height: Math.round((settings.orientation === 'landscape' ? pageWmm : pageHmm) * 56.7),
            },
            margin: {
              top: Math.round(settings.marginTop * 56.7),
              bottom: Math.round(settings.marginBottom * 56.7),
              left: Math.round(settings.marginLeft * 56.7),
              right: Math.round(settings.marginRight * 56.7),
            },
          },
        },
        headers: settings.headerText
          ? { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: settings.headerText, size: 18, color: '6B7280', font: bodyFontName })] })] }) }
          : undefined,
        footers: settings.pageNumbers || settings.footerText
          ? {
              default: new Footer({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      ...(settings.footerText ? [new TextRun({ text: settings.footerText + '  ', size: 18, font: bodyFontName })] : []),
                      ...(settings.pageNumbers ? [new TextRun({ children: ['第 ', PageNumber.CURRENT, ' 页'], size: 18, font: bodyFontName })] : []),
                    ],
                  }),
                ],
              }),
            }
          : undefined,
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (title || '未命名文档').replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 100);
  return { blob, filename: `${safeName}.docx`, notes: uniqNotes, ommlCount, fallbackImageCount, failedMathCount };
}
