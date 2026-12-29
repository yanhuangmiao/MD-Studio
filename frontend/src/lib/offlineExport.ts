import DOMPurify from 'dompurify';
import { renderMarkdown } from './markdown';
import { assembleStandaloneHtml } from './standaloneHtml';
import { buildDocumentCss, paperSizeCss, pageMarginCss } from './styles';
import { smartFormat } from './smartFormat';
import { resolveImagesInMarkdown, createZipBlob, strToBytes } from './browserFiles';
import { ExportFormat, StyleSettings, RenderedDocument } from './types';
import { convertMarkdownToDocxOffline } from './docxOffline';
import { analyzeMath } from './mathEngine';
import { renderMermaidSvg } from './mermaidLoader';
import { isSafeImageSrc, describeImageSource } from './imageRules';
import katexInlineCssRaw from '../assets/katex-inline.css?raw';
import { ExportPurpose, MobilePdfPreset, resolveExportSettings, DEFAULT_MOBILE_FONT_SIZE, clampMobileFontSize } from './mobileReading';

export interface ExportLayoutOptions {
  purpose?: ExportPurpose;
  mobilePdfPreset?: MobilePdfPreset;
  mobileFontSize?: number;
}

function applyExportPurposeSettings(settings: StyleSettings, opts?: ExportLayoutOptions): StyleSettings {
  const purpose = opts?.purpose || 'formal';
  const preset = opts?.mobilePdfPreset || 'phone-105';
  const fs = clampMobileFontSize(opts?.mobileFontSize || settings.bodySize || DEFAULT_MOBILE_FONT_SIZE);
  return resolveExportSettings(settings, purpose, preset, fs);
}

let cachedKatexCss: string | null = null;

/** Collect KaTeX CSS (including base64 embedded woff2 fonts) from loaded <style> tags. */
export function getBundledKatexCss(): string {
  if (katexInlineCssRaw && katexInlineCssRaw.includes('.katex')) return katexInlineCssRaw;
  if (cachedKatexCss) return cachedKatexCss;
  const parts: string[] = [];
  const styleEls = Array.from(document.querySelectorAll('style'));
  for (const st of styleEls) {
    const t = st.textContent || '';
    if (t.includes('.katex') && t.includes('font-face')) parts.push(t);
  }
  cachedKatexCss = parts.join('\n');
  return cachedKatexCss;
}

export function sanitizeDocumentHtml(html: string, allowRemote = false): string {
  const sanitized = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
    ADD_TAGS: ['foreignObject'],
    ADD_ATTR: ['target', 'rel', 'class', 'style', 'aria-hidden', 'viewBox', 'preserveAspectRatio', 'data-tex', 'data-display', 'data-mermaid-source', 'data-lang', 'data-code', 'encoding', 'mathvariant', 'displaystyle', 'scriptlevel', 'linethickness', 'numalign', 'denomalign', 'bevelled', 'notation', 'lspace', 'rspace', 'minsize', 'maxsize', 'stretchy', 'symmetric', 'largeop', 'movablelimits', 'accent', 'accentunder', 'align', 'columnalign', 'rowalign', 'columnlines', 'rowlines', 'columnspacing', 'rowspacing', 'framespacing', 'width', 'height', 'valign'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base', 'applet'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onbegin', 'onend', 'formaction', 'xlink:href'],
    ALLOW_DATA_ATTR: true,
  });
  // Enforce image data URI policy after DOMPurify (DOMPurify allows data:image/* broadly by default).
  return sanitized.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = tag.match(/\bsrc="([^"]*)"/i)?.[1] || tag.match(/\bsrc='([^']*)'/i)?.[1] || '';
    if (!isSafeImageSrc(src, true)) return `<span class="img-error-placeholder">[图片格式不支持或已被安全策略拦截]</span>`;
    if (!allowRemote && /^https?:\/\//i.test(src) && !/^http:\/\/127\.0\.0\.1:/i.test(src)) {
      const safeLabel = describeImageSource(src).replace(/[<>"'&]/g, '');
      return `<span class="img-error-placeholder">[外部网络图片未加载（默认保护隐私）：${safeLabel}]</span>`;
    }
    return tag;
  });
}

export function injectMermaidSvgsIntoHtml(bodyHtml: string, svgs: string[]): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="root">${bodyHtml}</div>`, 'text/html');
  const root = doc.getElementById('root')!;
  const blocks = Array.from(root.querySelectorAll('.mermaid-block'));
  blocks.forEach((block, i) => {
    const pre = block.querySelector('pre.mermaid-source');
    const src = pre?.textContent || block.getAttribute('data-mermaid-source') || '';
    const svg = svgs[i];
    if (svg) {
      const cleanSvg = DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true }, ADD_TAGS: ['foreignObject'], FORBID_TAGS: ['style'], ADD_ATTR: ['xmlns', 'viewBox', 'preserveAspectRatio', 'dominant-baseline'] });
      block.innerHTML = `<div class="mermaid-svg">${cleanSvg}</div>`;
      block.setAttribute('data-rendered', '1');
      // Also include source in collapsible details for transparency
      const det = doc.createElement('details');
      det.className = 'mermaid-raw no-print';
      det.style.cssText = 'margin-top:6px;font-size:11px;opacity:.6;text-align:left;';
      const sum = doc.createElement('summary');
      sum.textContent = '查看图表源码';
      const p = doc.createElement('pre');
      p.textContent = src;
      det.appendChild(sum);
      det.appendChild(p);
      block.appendChild(det);
    } else {
      block.innerHTML = '';
      const p = doc.createElement('pre');
      p.className = 'mermaid-error';
      p.textContent = `[Mermaid 图表渲染失败，已保留原始源码]\n${src}`;
      block.appendChild(p);
    }
  });
  return root.innerHTML;
}

export async function renderMermaidSvgsInDocument(doc: Document, markdown: string): Promise<{ svgs: string[]; errors: string[] }> {
  const sources: string[] = [];
  // Extract from source code blocks to never read mutated error content
  const re = /```mermaid[^\n]*\n([\s\S]*?)\n```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown))) sources.push(m[1]);
  if (!sources.length) return { svgs: [], errors: [] };
  try {
    const svgs: string[] = [];
    const errors: string[] = [];
    for (let i = 0; i < sources.length; i++) {
      try {
        svgs.push(await renderMermaidSvg(sources[i], 'default'));
      } catch (e: any) {
        errors.push(`Mermaid 图表 #${i + 1} 渲染失败，已保留原始源码：${String(e?.message || e).slice(0, 160)}`);
        svgs.push('');
      }
    }
    void doc;
    return { svgs, errors };
  } catch (e: any) {
    return { svgs: sources.map(() => ''), errors: [`Mermaid 引擎加载失败: ${String(e?.message || e).slice(0, 100)}`] };
  }
}

export async function buildStandaloneHtmlOffline(opts: {
  markdown: string;
  settings: StyleSettings;
  templateId: string;
  images: Record<string, string>;
  allowRemote: boolean;
  interactive?: boolean;
  purpose?: ExportPurpose;
  mobilePdfPreset?: MobilePdfPreset;
  mobileFontSize?: number;
}): Promise<{ html: string; filename: string; notes: string[]; doc: RenderedDocument }> {
  const { markdown, templateId, images, allowRemote, interactive = true, purpose = 'formal' } = opts;
  const baseSettings = { ...opts.settings };
  const settings = purpose === 'mobile'
    ? resolveExportSettings(baseSettings, 'mobile', opts.mobilePdfPreset || 'phone-105', clampMobileFontSize(opts.mobileFontSize || baseSettings.bodySize || DEFAULT_MOBILE_FONT_SIZE))
    : { ...baseSettings, docTitle: baseSettings.docTitle || '' };
  const resolved = resolveImagesInMarkdown(markdown, images);
  const s = { ...settings };
  const doc = renderMarkdown(resolved.markdown, s, templateId, { preview: false });
  const { svgs, errors } = await renderMermaidSvgsInDocument(document, resolved.markdown);
  const bodyWithMermaid = injectMermaidSvgsIntoHtml(doc.bodyHtml, svgs);
  // Sanitize the inner HTML fragment (without outer <article> so watermark stays if allowed — re-add watermark explicitly)
  const cleanInner = sanitizeDocumentHtml(bodyWithMermaid, allowRemote);
  const wm = s.watermark ? `<div class="doc-watermark" aria-hidden="true"><span>${escapeXml(s.watermark)}</span></div>` : '';
  const finalDoc: RenderedDocument = {
    ...doc,
    html: `<article class="doc-page">${wm}${cleanInner}</article>`,
  };
  const katexCss = getBundledKatexCss();
  const printCss = `@page { size: ${paperSizeCss(s)}; margin: ${pageMarginCss(s)}; }`;
  let html = assembleStandaloneHtml({
    doc: finalDoc,
    settings: s,
    templateId,
    katexCssInline: katexCss,
    cssExtra: printCss,
    interactive,
    allowRemote,
    purpose,
    mobileFontSize: clampMobileFontSize(opts.mobileFontSize || baseSettings.bodySize || DEFAULT_MOBILE_FONT_SIZE),
  });
  if (!interactive) {
    // Ensure print-only HTML never loads remote assets or reader chrome
    html = html.replace(/<button id="back-top"[^>]*>.*?<\/button>/s, '');
  }
  const notes = [...errors];
  if (resolved.missing.length) {
    notes.push(`以下本地图片未能自动读取，已保留原始引用位置，建议先通过「打开文件」上传图片或 ZIP：${resolved.missing.slice(0, 10).join('、')}`);
  }
  // Strip unauthorized external network images (replace with explicit placeholder) if allowRemote=false
  if (!allowRemote) {
    const parser = new DOMParser();
    const d = parser.parseFromString(html, 'text/html');
    let removed = 0;
    d.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src') || '';
      if (/^https?:\/\//i.test(src)) {
        removed++;
        const span = d.createElement('span');
        span.style.cssText = 'display:block;padding:8px;border:1px dashed #d97706;color:#b45309;font-size:12px;margin:8px 0;';
        span.textContent = `[外部网络图片未内嵌（未开启授权）：${src}]`;
        img.replaceWith(span);
      }
    });
    html = '<!DOCTYPE html>\n' + d.documentElement.outerHTML;
    if (removed) notes.push(`${removed} 张外部网络图片因未授权访问网络而未内嵌，已用占位说明保留位置。`);
  }
  const title = (doc.meta.filename || doc.meta.title || '文档').replace(/[\\/:*?"<>|]+/g, '_');
  if (purpose === 'mobile') {
    notes.push('手机阅读 HTML：在窄屏设备上随视口宽度自适应重排；宽表格、超宽公式、代码块和宽图表在各自区域内横向滑动或点击放大。桌面浏览器打开时会以居中阅读栏显示，不会固定为手机像素宽度。');
  }
  return { html, filename: `${title}${purpose === 'mobile' ? '-手机阅读' : ''}.html`, notes, doc };
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface OfflineExportItemResult {
  format: ExportFormat;
  ok: boolean;
  filename?: string;
  blob?: Blob;
  notes?: string[];
  error?: string;
}

export async function convertSingleOffline(
  fmt: ExportFormat,
  opts: { markdown: string; settings: StyleSettings; templateId: string; images: Record<string, string>; allowRemote: boolean } & ExportLayoutOptions,
): Promise<OfflineExportItemResult> {
  const { markdown, settings, templateId, images, allowRemote } = opts;
  const purpose: ExportPurpose = opts.purpose || 'formal';
  const effSettings = applyExportPurposeSettings(settings, opts);
  const purposeNotes = purpose === 'mobile' && (fmt === 'pdf' || fmt === 'docx')
    ? purpose === 'mobile' && fmt === 'pdf'
      ? ['手机阅读 PDF 使用固定窄页面尺寸，不会像网页一样随屏幕动态重排；文字保持矢量可选择复制。若从浏览器打印对话框另存，请以预览为准确认纸张方向与边距。']
      : ['手机阅读 Word 使用窄页面与小边距以便在手机上显示更多正文，但 DOCX 在固定排版软件中仍按页宽排版，不等同于响应式网页；可在 Word/阅读器中切换「移动视图/适应手机」获得重排。']
    : [];
  try {
    if (fmt === 'html') {
      const r = await buildStandaloneHtmlOffline({ markdown, settings, templateId, images, allowRemote, purpose, mobilePdfPreset: opts.mobilePdfPreset, mobileFontSize: opts.mobileFontSize });
      return { format: fmt, ok: true, filename: r.filename, blob: new Blob([r.html], { type: 'text/html;charset=utf-8' }), notes: r.notes };
    }
    if (fmt === 'docx') {
      const resolved = resolveImagesInMarkdown(markdown, images);
      const r = await convertMarkdownToDocxOffline(resolved.markdown, effSettings, templateId, images, allowRemote);
      const extra = resolved.missing.length ? [`未自动读取的本地图片：${resolved.missing.join('、')}（可上传图片或 ZIP 后重试）`] : [];
      return {
        format: fmt,
        ok: true,
        filename: purpose === 'mobile' ? r.filename.replace(/\.docx$/i, '-手机阅读.docx') : r.filename,
        blob: r.blob,
        notes: [...r.notes, ...extra, ...purposeNotes],
      };
    }
    if (fmt === 'md' || fmt === 'md-clean') {
      const text = fmt === 'md-clean' ? smartFormat(markdown).text : markdown;
      const title = renderMarkdown(markdown, settings, templateId).meta.filename;
      return { format: fmt, ok: true, filename: `${title}${fmt === 'md-clean' ? '-clean' : ''}.md`, blob: new Blob([text], { type: 'text/markdown;charset=utf-8' }), notes: [] };
    }
    if (fmt === 'txt') {
      const doc = renderMarkdown(resolveImagesInMarkdown(markdown, images).markdown, settings, templateId);
      const clean = sanitizeDocumentHtml(doc.bodyHtml);
      const d = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
      d.querySelectorAll('script,style').forEach((e) => e.remove());
      const text = (d.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
      return { format: fmt, ok: true, filename: `${doc.meta.filename}.txt`, blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), notes: [] };
    }
    if (fmt === 'html-zip') {
      const r = await buildStandaloneHtmlOffline({ markdown, settings, templateId, images, allowRemote, purpose, mobilePdfPreset: opts.mobilePdfPreset, mobileFontSize: opts.mobileFontSize });
      const stem = r.filename.replace(/\.html$/, '');
      const css = buildDocumentCss(settings, templateId, false);
      const zipBlob = createZipBlob({
        'index.html': r.html,
        'assets/document.css': css,
        'README.txt': `MD Studio 网站资源包\n1. index.html 已内嵌全部样式、数学公式字体与交互脚本，可独立离线打开。\n2. assets/ 内为便于二次编辑的样式副本。\n${r.notes.length ? '提示：\n' + r.notes.join('\n') : ''}`,
      });
      return { format: fmt, ok: true, filename: `${stem}-site.zip`, blob: zipBlob, notes: r.notes };
    }
    if (fmt === 'png' || fmt === 'jpg') {
      const resolved = resolveImagesInMarkdown(markdown, images);
      const doc = renderMarkdown(resolved.markdown, settings, templateId);
      const host = document.createElement('div');
      host.style.cssText = `position:fixed;left:-10000px;top:0;width:${Math.min(1100, settings.maxWidth + 120)}px;background:#f3f4f6;padding:20px;z-index:-1;`;
      const html2canvasMod = await import('html2canvas');
      const html2canvas = (html2canvasMod as any).default || html2canvasMod;
      host.innerHTML = `<style>${getBundledKatexCss()}\n${buildDocumentCss(settings, templateId, false)}</style><article class="doc-page" style="border-radius:8px;overflow:hidden">${sanitizeDocumentHtml(doc.html)}</article>`;
      document.body.appendChild(host);
      try {
        const canvas = await html2canvas(host.querySelector('article.doc-page') as HTMLElement, { scale: 1.5, backgroundColor: settings.backgroundColor, useCORS: false, logging: false });
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b: Blob | null) => res(b), fmt === 'png' ? 'image/png' : 'image/jpeg', 0.92));
        if (!blob) throw new Error('Canvas 生成图片失败');
        return { format: fmt, ok: true, filename: `${doc.meta.filename}.${fmt}`, blob, notes: ['长图为实验性功能，复杂跨页图表在纯前端长图中以静态拼接呈现。'] };
      } finally {
        document.body.removeChild(host);
      }
    }
    return { format: fmt, ok: false, error: `「${fmt}」在纯前端单文件版中不支持（需要 Pandoc / Python 引擎），请使用 Windows 桌面版导出。` };
  } catch (e: any) {
    return { format: fmt, ok: false, error: String(e?.message || e) };
  }
}

export function getMathSummaryForMarkdown(md: string) {
  return analyzeMath(md);
}

export { strToBytes };
