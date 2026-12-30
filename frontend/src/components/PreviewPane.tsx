import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { renderMarkdown } from '../lib/markdown';
import { buildDocumentCss } from '../lib/styles';
import { RenderedDocument, StyleSettings } from '../lib/types';
import { resolveImagesInMarkdown } from '../lib/browserFiles';
import { renderMermaidSvg } from '../lib/mermaidLoader';
import { sanitizeMermaidSvg } from '../lib/mermaidSanitize';
import { buildMediaViewerJs, MEDIA_VIEWER_CSS } from '../lib/mediaViewer';
import { isSafeImageSrc, describeImageSource } from '../lib/imageRules';
import { MERMAID_RESPONSIVE_JS } from '../lib/standaloneHtml';
import katexInlineCss from '../assets/katex-inline.css?raw';

interface Props {
  markdown: string;
  settings: StyleSettings;
  templateId: string;
  syncFraction?: number;
  onRendered?: (doc: RenderedDocument) => void;
  onScrollFraction?: (frac: number) => void;
  images?: Record<string, string>;
  allowRemote?: boolean;
  zoom?: number | 'fit';
  syncEnabled?: boolean;
  fitNonce?: number;
}

const mermaidSvgCache = new Map<string, string>();
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default function PreviewPane({
  markdown, settings, templateId, syncFraction, onRendered, onScrollFraction,
  images = {}, allowRemote = false, zoom = 1, syncEnabled = true, fitNonce = 0,
}: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [mermaidErrors, setMermaidErrors] = useState<string[]>([]);
  const [debouncedMd, setDebouncedMd] = useState(markdown);
  const [iframeReady, setIframeReady] = useState(false);
  const renderSeqRef = useRef(0);
  const programmaticScrollUntil = useRef(0);
  const scrollCbRef = useRef({ onScrollFraction, syncEnabled });
  scrollCbRef.current = { onScrollFraction, syncEnabled };

  useEffect(() => {
    const t = setTimeout(() => setDebouncedMd(markdown), 140);
    return () => clearTimeout(t);
  }, [markdown]);

  const resolved = useMemo(() => resolveImagesInMarkdown(debouncedMd, images), [debouncedMd, images]);
  const doc = useMemo(
    () => renderMarkdown(resolved.markdown, settings, templateId, { preview: true }),
    [resolved.markdown, settings, templateId],
  );

  useEffect(() => { onRendered?.(doc); }, [doc, onRendered]);

  const mermaidSources = useMemo(() => {
    const list: string[] = [];
    const re = /```mermaid[^\n]*\n([\s\S]*?)\n```/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(resolved.markdown))) list.push(m[1]);
    return list;
  }, [resolved.markdown]);

  const cleanBody = useMemo(() => {
    const rawClean = DOMPurify.sanitize(doc.html, {
      USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
      ADD_TAGS: ['foreignObject'],
      ADD_ATTR: ['target', 'rel', 'class', 'style', 'aria-hidden', 'viewBox', 'preserveAspectRatio', 'data-tex', 'data-display', 'data-lang', 'data-code', 'data-mermaid-source'],
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'xlink:href'],
    });
    return rawClean.replace(/<img\b[^>]*>/gi, (tag) => {
      const src = tag.match(/\bsrc="([^"]*)"/i)?.[1] || tag.match(/\bsrc='([^']*)'/i)?.[1] || '';
      if (!isSafeImageSrc(src, allowRemote) || (!allowRemote && /^https?:\/\//i.test(src) && !/^http:\/\/127\.0\.0\.1:/i.test(src))) {
        const label = escapeHtml(describeImageSource(src).slice(0, 80));
        return `<span class="img-error-placeholder">${src.startsWith('data:') ? '[图片格式不支持或已被安全策略拦截]' : `[外部网络图片未加载（默认保护隐私）：${label}]`}</span>`;
      }
      return tag;
    });
  }, [doc.html, allowRemote]);

  const css = useMemo(() => buildDocumentCss(settings, templateId, false), [settings, templateId]);

  const shellHtml = useMemo(() => {
    const scriptCsp = `default-src 'none'; img-src data: blob: ${allowRemote ? 'https: http:' : ''}; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; connect-src 'none';`;
    const viewerJs = buildMediaViewerJs({ hostInParent: true, allowRemote }).replace(/<\/script/gi, '<\\/script');
    return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="color-scheme" content="only light">
<meta http-equiv="Content-Security-Policy" content="${scriptCsp}">
<style>${katexInlineCss}</style>
<style id="mds-doc-style">${css}</style>
<style>
${MEDIA_VIEWER_CSS}
html { color-scheme: only light; }
html, body { background: #eef0f4; }
body { margin: 0; padding: 22px 20px 60px; }
#zoom-wrap { transform-origin: top left; margin: 0 auto; width: 100%; max-width: 100%; }
.doc-page { width: 100% !important; box-sizing: border-box; box-shadow: 0 2px 20px rgba(15,23,42,.07); border-radius: 10px; margin: 0 auto; padding: 36px 40px !important; max-width: ${settings.maxWidth}px !important; overflow-wrap: break-word; }
.table-scroll { max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
@media (min-width: 641px) { #zoom-wrap { width: fit-content; } }
@media (max-width: 640px) {
  body { padding: 0; overflow-x: hidden; }
  #zoom-wrap { width: 100% !important; max-width: 100% !important; }
  .doc-page { width: 100% !important; max-width: 100% !important; border-radius: 0; padding: 16px 14px 40px !important; box-shadow: none; letter-spacing: 0 !important; }
  .doc-body { font-size: 15px !important; }
  .doc-body p, .doc-body li, .doc-body blockquote p, .doc-body .doc-toc li { text-align: left !important; text-indent: 0 !important; }
  .doc-body h1 { font-size: 1.5em !important; line-height: 1.32 !important; }
  .doc-body h2 { font-size: 1.25em !important; line-height: 1.38 !important; }
  .doc-body h3 { font-size: 1.12em !important; }
  .doc-body h4, .doc-body h5, .doc-body h6 { font-size: 1em !important; }
  .doc-body a { word-break: break-word !important; }
  .doc-body table { width: max-content !important; min-width: 100% !important; max-width: none !important; font-size: 0.88em !important; }
  .doc-body table th, .doc-body table td { min-width: 4em; max-width: 15em; padding: 7px 9px !important; word-break: break-word !important; overflow-wrap: anywhere !important; }
  .doc-body img { max-width: 100% !important; height: auto !important; }
  .doc-body pre { font-size: 12.5px !important; }
  .katex-display, .katex-display-wrap { max-width: 100% !important; overflow-x: auto !important; }
  .mermaid-block { max-width: 100% !important; overflow-x: auto !important; }
  .mermaid-svg { max-width: 100%; overflow-x: visible; }
  .mermaid-block svg { max-width: 100% !important; height: auto !important; }
}
</style></head>
<body><div id="zoom-wrap"><div id="preview-root"></div></div>
<script>${viewerJs}</script>
<script>${MERMAID_RESPONSIVE_JS.replace(/<\/script/gi, '<\\/script')}</script>
</body></html>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!iframeReady) return;
    const docObj = iframeRef.current?.contentDocument;
    if (!docObj) return;
    const styleEl = docObj.getElementById('mds-doc-style');
    if (styleEl && styleEl.textContent !== css) styleEl.textContent = css;
    const page = docObj.querySelector('.doc-page') as HTMLElement | null;
    if (page) page.style.maxWidth = `${settings.maxWidth}px`;
  }, [css, settings.maxWidth, iframeReady]);

  useEffect(() => {
    if (!iframeReady) return;
    const docObj = iframeRef.current?.contentDocument;
    const root = docObj?.getElementById('preview-root');
    if (!root || root.getAttribute('data-last-html') === cleanBody) return;
    root.innerHTML = cleanBody;
    root.setAttribute('data-last-html', cleanBody);
    root.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => {
        if (!img.parentElement || img.dataset.failed === '1') return;
        img.dataset.failed = '1';
        if (!docObj) return;
        const span = docObj.createElement('span');
        span.className = 'img-error-placeholder';
        span.textContent = `[图片加载失败：${img.getAttribute('alt') || '内嵌或本地图片'}]`;
        img.replaceWith(span);
      });
    });
  }, [cleanBody, iframeReady]);

  useEffect(() => {
    if (!iframeReady) return;
    let cancelled = false;
    const seq = ++renderSeqRef.current;
    const timer = setTimeout(async () => {
      const docObj = iframeRef.current?.contentDocument;
      if (!docObj) return;
      const blocks = Array.from(docObj.querySelectorAll('.mermaid-block')) as HTMLElement[];
      if (!blocks.length) { if (!cancelled) setMermaidErrors([]); return; }
      const errors: string[] = [];
      const theme = settings.codeTheme === 'dark' ? 'dark' : 'default';
      for (let i = 0; i < blocks.length; i++) {
        if (cancelled || seq !== renderSeqRef.current) return;
        const block = blocks[i];
        const src = mermaidSources[i] || block.getAttribute('data-mermaid-source') || block.querySelector('pre.mermaid-source')?.textContent || '';
        if (block.getAttribute('data-rendered-src') === src && (block.getAttribute('data-rendered') === '1' || block.getAttribute('data-rendered') === 'error')) continue;
        const cacheKey = `${theme}::${src}`;
        const cached = mermaidSvgCache.get(cacheKey);
        if (cached) {
          block.innerHTML = `<div class="mermaid-svg">${cached}</div>`;
          block.setAttribute('data-rendered', '1');
          block.setAttribute('data-rendered-src', src);
          continue;
        }
        try {
          const svg = await renderMermaidSvg(src, theme);
          if (cancelled || seq !== renderSeqRef.current) return;
          const cleanSvg = sanitizeMermaidSvg(svg);
          if (mermaidSvgCache.size > 80) mermaidSvgCache.clear();
          mermaidSvgCache.set(cacheKey, cleanSvg);
          block.innerHTML = `<div class="mermaid-svg">${cleanSvg}</div>`;
          block.setAttribute('data-rendered', '1');
          block.setAttribute('data-rendered-src', src);
        } catch (e: any) {
          const msg = String(e?.message || e).slice(0, 160);
          errors.push(`图表 #${i + 1}：${msg}`);
          block.innerHTML = '';
          const pre = docObj.createElement('pre');
          pre.className = 'mermaid-error';
          pre.textContent = `[Mermaid 图表解析失败，已保留原始内容]\n${src}\n\n错误详情：${msg}`;
          block.appendChild(pre);
          block.setAttribute('data-rendered', 'error');
          block.setAttribute('data-rendered-src', src);
        }
      }
      if (!cancelled && seq === renderSeqRef.current) {
        setMermaidErrors(errors);
        try { iframeRef.current?.contentWindow?.dispatchEvent(new Event('resize')); } catch { /* ignore */ }
      }
    }, 60);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [cleanBody, iframeReady, mermaidSources, settings.codeTheme]);

  const applyZoom = useCallback(() => {
    const iframe = iframeRef.current;
    const docObj = iframe?.contentDocument;
    const wrap = docObj?.getElementById('zoom-wrap') as HTMLElement | null;
    if (!iframe || !docObj || !wrap) return;
    const narrow = iframe.clientWidth <= 640;
    if (docObj.body) {
      docObj.body.style.overflowX = narrow ? (zoom === 'fit' ? 'hidden' : (Number(zoom) > 1 ? 'auto' : 'hidden')) : '';
    }
    if (zoom === 'fit') {
      if (narrow) {
        wrap.style.zoom = '1';
        return;
      }
      const naturalPageWidth = settings.maxWidth + 40;
      const avail = iframe.clientWidth - 4;
      const z = Math.max(0.35, Math.min(1, avail / naturalPageWidth));
      wrap.style.zoom = String(z);
    } else {
      wrap.style.zoom = String(zoom);
    }
  }, [zoom, settings.maxWidth]);

  useEffect(() => {
    applyZoom();
    const iframe = iframeRef.current;
    const ro = new ResizeObserver(() => applyZoom());
    if (iframe && zoom === 'fit') ro.observe(iframe);
    window.addEventListener('resize', applyZoom);
    return () => { ro.disconnect(); window.removeEventListener('resize', applyZoom); };
  }, [applyZoom, zoom, iframeReady, cleanBody]);

  useEffect(() => { applyZoom(); }, [fitNonce, applyZoom]);

  useEffect(() => {
    if (!iframeReady) return;
    const docObj = iframeRef.current?.contentDocument;
    const win = iframeRef.current?.contentWindow;
    if (!docObj || !win) return;
    const onScroll = () => {
      if (!scrollCbRef.current.syncEnabled || Date.now() < programmaticScrollUntil.current) return;
      const max = docObj.documentElement.scrollHeight - win.innerHeight;
      if (max > 0 && scrollCbRef.current.onScrollFraction) scrollCbRef.current.onScrollFraction(docObj.documentElement.scrollTop / max);
    };
    const clickHandler = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('.code-copy-btn') as HTMLElement | null;
      if (btn) {
        ev.preventDefault();
        const wrap = btn.closest('.code-block-wrap');
        const code = wrap?.getAttribute('data-code') || wrap?.querySelector('code')?.textContent || '';
        navigator.clipboard?.writeText(code).then(() => {
          const old = btn.textContent || '复制';
          btn.textContent = '已复制';
          setTimeout(() => { btn.textContent = old; }, 1200);
        }).catch(() => {});
        return;
      }
      const a = target.closest('a') as HTMLElement | null;
      if (a) {
        ev.preventDefault();
        const href = a.getAttribute('href') || '';
        if (href.startsWith('#')) docObj.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else if (/^https?:\/\//i.test(href)) window.open(href, '_blank', 'noopener,noreferrer');
      }
    };
    win.addEventListener('scroll', onScroll, { passive: true });
    docObj.addEventListener('click', clickHandler);
    return () => { win.removeEventListener('scroll', onScroll); docObj.removeEventListener('click', clickHandler); };
  }, [iframeReady]);

  useEffect(() => {
    if (!syncEnabled || syncFraction === undefined) return;
    const iframe = iframeRef.current;
    const docObj = iframe?.contentDocument;
    const win = iframe?.contentWindow;
    if (!docObj || !win) return;
    const max = Math.max(docObj.documentElement.scrollHeight, docObj.body.scrollHeight) - win.innerHeight;
    if (max > 0) {
      programmaticScrollUntil.current = Date.now() + 200;
      win.scrollTo(0, syncFraction * max);
    }
  }, [syncFraction, syncEnabled]);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#eef0f4]" data-testid="preview-pane">
      {(mermaidErrors.length > 0 || resolved.missing.length > 0) && (
        <div className="space-y-0.5 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
          {mermaidErrors.length > 0 && <div>部分 Mermaid 图表语法有误，已保留原始代码展示：{mermaidErrors[0]}</div>}
          {resolved.missing.length > 0 && (
            <div>以下本地图片尚未读取（可点击「打开文件」同时选择图片或 ZIP 包）：{resolved.missing.slice(0, 5).join('、')}</div>
          )}
        </div>
      )}
      <iframe
        ref={iframeRef}
        title="实时渲染预览"
        sandbox="allow-same-origin allow-scripts allow-popups"
        srcDoc={shellHtml}
        onLoad={() => { setIframeReady(true); }}
        className="h-full w-full flex-1 border-0 bg-[#eef0f4]"
      />
    </div>
  );
}
