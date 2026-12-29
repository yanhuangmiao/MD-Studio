import { getTemplate } from './templates';
import { StyleSettings } from './types';

const esc = (v: string) => v.replace(/[<>"'`]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]!));

export function paperSizeCss(s: StyleSettings): string {
  if (s.pageSize === 'custom') {
    return s.orientation === 'landscape'
      ? `${Math.max(s.customWidth, s.customHeight)}mm ${Math.min(s.customWidth, s.customHeight)}mm`
      : `${Math.min(s.customWidth, s.customHeight)}mm ${Math.max(s.customWidth, s.customHeight)}mm`;
  }
  return `${s.pageSize} ${s.orientation}`;
}

export function pageMarginCss(s: StyleSettings): string {
  return `${s.marginTop}mm ${s.marginRight}mm ${s.marginBottom}mm ${s.marginLeft}mm`;
}

export function buildDocumentCss(s: StyleSettings, templateId: string, forPrint = false, options?: { mobilePurpose?: boolean }): string {
  const tpl = getTemplate(templateId);
  const bodyStack = `${s.latinFont}, ${s.bodyFont}`;
  const headStack = `${s.latinFont}, ${s.headingFont}`;
  const wrapRule = s.codeWrap ? 'white-space:pre-wrap; overflow-wrap:anywhere;' : 'white-space:pre;';
  const h1Break = s.pageBreakBeforeH1 ? 'break-before:page; page-break-before:always;' : '';
  // User overrides emitted AFTER template CSS with higher specificity so user adjustments always win.
  const userOverrideCss = `
.doc-page, .reader-main .doc-page {
  font-family: ${bodyStack} !important;
  font-size: ${s.bodySize}px !important;
  font-weight: ${s.fontWeight} !important;
  color: ${s.textColor} !important;
  line-height: ${s.lineHeight} !important;
  letter-spacing: ${s.letterSpacing}px !important;
  background: ${s.backgroundColor} !important;
  max-width: ${s.maxWidth}px !important;
  text-align: ${s.align} !important;
}
.doc-body h1 { font-size: ${s.h1Size}px !important; font-family: ${headStack} !important; }
.doc-body h2 { font-size: ${s.h2Size}px !important; font-family: ${headStack} !important; }
.doc-body h3 { font-size: ${s.h3Size}px !important; font-family: ${headStack} !important; }
.doc-body h4 { font-family: ${headStack} !important; }
.doc-body h5, .doc-body h6 { font-family: ${headStack} !important; }
.doc-body p { margin: ${s.spaceBefore}px 0 ${s.spaceAfter}px !important; text-indent: ${s.indent ? '2em' : '0'} !important; text-align: ${s.align} !important; }
.doc-body li > p, .doc-body blockquote p, .doc-body .abstract-box p { text-indent: 0 !important; }
.doc-body blockquote { border-left-width: 4px; }
.doc-page .doc-title, .doc-page .doc-header-block h1.doc-title { font-size: ${Math.round(s.h1Size * 1.3)}px !important; }
@media print {
  .doc-page { max-width: none !important; }
  .doc-body .katex-display-wrap, .doc-body .katex-display { overflow: visible !important; }
}
`;
  return `
:root {
  --doc-bg: ${s.backgroundColor};
  --doc-text: ${s.textColor};
  --doc-accent: ${tpl.swatch[2]};
  --doc-muted: #6b7280;
  --doc-border: rgba(127,127,127,0.22);
}
* { box-sizing: border-box; }
html, body { margin:0; padding:0; }
.doc-page {
  font-family: ${bodyStack};
  font-size: ${s.bodySize}px;
  font-weight: ${s.fontWeight};
  color: ${s.textColor};
  line-height: ${s.lineHeight};
  letter-spacing: ${s.letterSpacing}px;
  text-align: ${s.align};
  background: ${s.backgroundColor};
  max-width: ${s.maxWidth}px;
  margin: 0 auto;
  word-wrap: break-word;
  overflow-wrap: break-word;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}
.doc-header-block { margin-bottom: 28px; }
.doc-title { font-family: ${headStack}; font-size: ${s.h1Size * 1.25}px; font-weight: 800; line-height:1.25; margin:0 0 12px; }
.doc-subtitle { font-size: 18px; opacity:.72; margin:0 0 14px; }
.doc-meta-line { font-size: 13px; opacity:.65; display:flex; flex-wrap:wrap; gap:16px; justify-content:center; }
.doc-toc { margin: 24px 0 32px; padding: 18px 24px; border: 1px solid var(--doc-border); border-radius: 10px; background: rgba(127,127,127,0.03); }
.doc-toc-title { font-family:${headStack}; font-weight:700; margin:0 0 10px; font-size:1.05em; }
.doc-toc ol { list-style:none; margin:0; padding-left:0; }
.doc-toc ol ol { padding-left: 1.3em; }
.doc-toc li { margin: 4px 0; }
.doc-toc a { text-decoration: none; color: inherit; opacity: .85; }
.doc-toc a:hover { opacity: 1; text-decoration: underline; }
.doc-body { font-family: ${bodyStack}; }
.doc-body h1, .doc-body h2, .doc-body h3, .doc-body h4, .doc-body h5, .doc-body h6 {
  font-family: ${headStack};
  color: inherit;
  line-height: 1.35;
  break-after: avoid-page;
  page-break-after: avoid;
  margin: ${s.spaceBefore ? s.spaceBefore + 'px' : '1.6em'} 0 0.65em;
  position: relative;
}
.doc-body h1 { font-size: ${s.h1Size}px; ${h1Break} }
.doc-body h2 { font-size: ${s.h2Size}px; }
.doc-body h3 { font-size: ${s.h3Size}px; }
.doc-body h4 { font-size: ${Math.round(s.h3Size * 0.9 * 10) / 10}px; }
.doc-body h5 { font-size: ${Math.round(s.h3Size * 0.82 * 10) / 10}px; }
.doc-body h6 { font-size: ${Math.round(s.h3Size * 0.75 * 10) / 10}px; opacity:.85; }
.doc-body h1:first-child { margin-top: 0.3em; }
.doc-body p { margin: ${s.spaceBefore}px 0 ${s.spaceAfter}px; text-align: ${s.align}; ${s.indent ? 'text-indent:2em;' : ''} orphans:3; widows:3; }
.doc-body a { color: #1d4ed8; text-decoration: underline; text-underline-offset: 2px; overflow-wrap:anywhere; word-break:break-all; }
.doc-body strong { font-weight: 700; }
.doc-body del { opacity: .7; }
.doc-body ul, .doc-body ol { margin: 0.4em 0 ${s.spaceAfter}px; padding-left: 1.6em; }
.doc-body li { margin: 0.25em 0; orphans:3; widows:3; }
.doc-body li > p { margin: 0.2em 0; }
.doc-body li > p { text-indent: 0 !important; }
.doc-body li ul, .doc-body li ol { margin: 0.2em 0; }
.doc-body blockquote {
  margin: 1.1em 0;
  padding: 8px 20px;
  border-left: 4px solid var(--doc-accent);
  background: rgba(127,127,127,0.06);
  break-inside: avoid-page;
}
.doc-body blockquote p { text-indent: 0 !important; margin: 0.35em 0; }
.doc-body hr { border: none; border-top: 1px solid var(--doc-border); margin: 2.2em 0; }
.doc-body img { max-width: 100%; max-height: ${s.imageMaxHeight}px; height: auto; display: block; margin: 14px auto; break-inside: avoid-page; page-break-inside: avoid; border-radius: 4px; }
.doc-body figure { margin: 18px 0; text-align:center; break-inside: avoid-page; }
.doc-body figcaption, .doc-table-caption { text-align:center; font-size: 0.86em; opacity: .72; margin: 6px 0 12px; }
.table-scroll { width: 100%; overflow-x: auto; margin: 1.1em 0; break-inside: auto; }
.doc-body table { width: 100%; border-collapse: collapse; font-size: 0.92em; table-layout: auto; }
.doc-body table th, .doc-body table td { border: 1px solid var(--doc-border); padding: 8px 12px; text-align: left; vertical-align: top; word-break: break-word; overflow-wrap: anywhere; }
.doc-body table th { font-family: ${headStack}; font-weight: 700; background: rgba(127,127,127,0.07); }
.doc-body tr { break-inside: avoid-page; page-break-inside: avoid; }
.doc-body thead { display: table-header-group; }
.doc-body pre {
  font-family: ${s.codeFont};
  font-size: ${Math.max(11, Math.round(s.bodySize * 0.82))}px;
  line-height: 1.6;
  letter-spacing: 0;
  text-align: left;
  border-radius: 8px;
  margin: 1.2em 0;
  overflow-x: auto;
  max-width: 100%;
  position: relative;
  break-inside: auto;
}
.doc-body pre code { font-family: inherit; background: transparent !important; padding: 0 !important; display: block; ${wrapRule} }
.doc-body code { font-family: ${s.codeFont}; font-size: 0.88em; letter-spacing: 0; }
.code-block-wrap { margin: 1.2em 0; border-radius: 8px; overflow: hidden; ${s.avoidBreakInside ? '' : ''} }
.code-block-wrap.short-code { break-inside: avoid-page; page-break-inside: avoid; }
.code-block-bar { display:flex; justify-content:space-between; align-items:center; padding:6px 14px; font-size:11px; font-family:${s.codeFont}; background:${s.codeTheme === 'dark' ? '#0f172a' : '#e5e7eb'}; color:${s.codeTheme === 'dark' ? '#cbd5e1' : '#374151'}; letter-spacing:0; text-align:left; }
.code-copy-btn { border:1px solid rgba(127,127,127,.35); background:transparent; color:inherit; border-radius:4px; padding:2px 8px; cursor:pointer; font-size:11px; }
.code-copy-btn:hover { background:rgba(127,127,127,.15); }
.code-block-wrap pre { margin: 0 !important; border-radius: 0 !important; border-top-left-radius:0 !important; border-top-right-radius:0 !important; }
.code-line { display: block; min-height: 1.6em; }
.code-ln { display:inline-block; width:2.6em; opacity:.45; user-select:none; text-align:right; padding-right:12px; color:inherit; }
.katex-display { overflow-x: auto; overflow-y: hidden; padding: 4px 0; margin: 1em 0 !important; max-width: 100%; break-inside: avoid-page; page-break-inside: avoid; text-align:center; }
.katex-display-wrap { overflow-x: auto; overflow-y: hidden; max-width: 100%; margin: 0.9em 0; break-inside: avoid-page; page-break-inside: avoid; position: relative; }
.katex-inline-wrap { display: inline-block; max-width: 100%; vertical-align: middle; }
.katex-display-wrap .katex-display { margin: 0.2em 0 !important; }
.math-tag-label { display: inline-block; margin-left: 0.8em; font-family: ${bodyStack}; font-size: 0.9em; color: inherit; vertical-align: middle; }
.math-error-block { border: 1px solid #f87171; background: #fef2f2; color: #991b1b; border-radius: 8px; padding: 10px 14px; margin: 12px 0; text-align: left; font-size: 13px; break-inside: avoid-page; }
.math-error-title { font-weight: 600; margin-bottom: 4px; white-space: normal; overflow-wrap: anywhere; }
.math-error-src { white-space: pre-wrap !important; word-break: break-all; font-size: 12px; margin: 4px 0 0 !important; background: transparent !important; color: #7f1d1d !important; }
.math-error-inline { display: inline; color: #b91c1c; background: #fef2f2; border: 1px dashed #f87171; border-radius: 4px; padding: 0 4px; font-size: 0.9em; overflow-wrap: anywhere; }
.katex { font-size: 1.06em; }
.code-block-wrap.code-ln-counter-mode pre code { counter-reset: line; }
.code-block-wrap.code-ln-counter-mode .code-line { counter-increment: line; }
.code-block-wrap.code-ln-counter-mode .code-line::before { content: counter(line); display: inline-block; width: 2.6em; opacity: .45; user-select: none; text-align: right; padding-right: 12px; color: inherit; }
.mermaid-block { text-align: center; margin: 1.4em 0; break-inside: avoid-page; page-break-inside: avoid; padding: 10px; overflow-x: auto; max-width: 100%; -webkit-overflow-scrolling: touch; cursor: zoom-in; }
.mermaid-svg { overflow-x: visible; max-width: 100%; text-align: center; }
.mermaid-block svg { max-width: 100% !important; height: auto !important; margin: 0 auto; }
.mmd-hint { margin: -0.4em 0 0.9em; text-align: center; font-size: 11px; line-height: 1.4; color: #6b7280; }
.mermaid-block foreignObject { overflow: visible !important; }
.mermaid-block foreignObject > div { word-break: keep-all; overflow-wrap: anywhere; white-space: normal; line-height: 1.45; }
@media (max-width: 640px) {
  .mermaid-block { padding: 6px 2px; text-align: left; }
  .mermaid-block svg { min-width: var(--mmd-mobile-min-w, 0px); }
  .doc-body img { max-height: min(62vh, ${s.imageMaxHeight}px); }
  .katex-display-wrap, .katex-display { overflow-x: auto; -webkit-overflow-scrolling: touch; }
}
.img-error-placeholder { display: block; padding: 12px 16px; margin: 10px auto; border: 1px dashed #d97706; color: #b45309; background: #fffbeb; border-radius: 6px; font-size: 13px; text-align: left; }
.mermaid-error { text-align:left; white-space:pre-wrap; font-family:${s.codeFont}; font-size:12px; color:#b91c1c; background:#fef2f2; border:1px solid #fecaca; border-radius:6px; padding:12px; }
.md-callout { border: 1px solid var(--doc-border); border-left-width: 4px; border-radius: 6px; padding: 10px 16px; margin: 1.1em 0; background: rgba(127,127,127,0.05); break-inside: avoid-page; }
.md-callout-title { font-family:${headStack}; font-weight:700; margin-bottom:4px; font-size:.94em; }
.md-callout.info, .md-callout.note { border-left-color:#3b82f6; background:rgba(59,130,246,0.07); }
.md-callout.warning, .md-callout.caution { border-left-color:#f59e0b; background:rgba(245,158,11,0.08); }
.md-callout.danger, .md-callout.important { border-left-color:#ef4444; background:rgba(239,68,68,0.07); }
.md-callout.tip, .md-callout.success { border-left-color:#10b981; background:rgba(16,185,129,0.07); }
.task-list-item { list-style: none; margin-left: -1.35em; }
.task-list-item input { margin-right: 8px; accent-color: var(--doc-accent); }
.footnotes { font-size: .88em; opacity: .85; border-top: 1px solid var(--doc-border); margin-top: 2.5em; padding-top: 12px; }
.page-break { break-after: page; page-break-after: always; height: 0; margin: 0; border: none; }
.cover-page { min-height: ${forPrint ? '900' : '680'}px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 60px; break-after: page; page-break-after: always; border-bottom: 1px solid var(--doc-border); }
.cover-title { font-family:${headStack}; font-size: 44px; font-weight: 800; line-height:1.25; margin: 0 0 20px; max-width: 90%; }
.cover-subtitle { font-size: 20px; opacity: .7; margin: 0 0 48px; }
.cover-meta { font-size: 15px; opacity: .75; line-height: 2; }
.doc-watermark { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 999; font-size: 72px; font-weight: 700; color: rgba(100,116,139,0.10); transform: rotate(-28deg); white-space: nowrap; }
.doc-watermark span { user-select: none; }
${tpl.css}
${s.codeTheme === 'dark' ? darkCodeCss() : lightCodeCss()}
${userOverrideCss}
${forPrint ? `
@page { size: ${paperSizeCss(s)}; margin: ${pageMarginCss(s)}; }
@media print {
  html, body { background: #ffffff !important; }
  .doc-page { max-width: none !important; width: 100% !important; margin: 0 !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; }
  .code-copy-btn, .no-print, .mmd-hint { display: none !important; }
  .doc-body h1, .doc-body h2, .doc-body h3, .doc-body h4 { break-after: avoid-page !important; }
  .cover-page { min-height: 80vh; border-bottom: none; }
  .doc-watermark { position: fixed !important; display: flex !important; }
  ${options?.mobilePurpose ? `
  .doc-body p { line-height: 1.7 !important; }
  .doc-body table { table-layout: auto !important; font-size: 0.8em !important; }
  .doc-body table th, .doc-body table td { padding: 5px 6px !important; word-break: break-word !important; overflow-wrap: anywhere !important; }
  .doc-body pre, .code-block-wrap pre { white-space: pre-wrap !important; overflow-wrap: anywhere !important; font-size: 12px !important; }
  .doc-body pre code { white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: break-word !important; }
  .code-line { white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: break-word !important; }
  .doc-body img { max-width: 100% !important; height: auto !important; }
  ` : ''}
}
` : ''}
`;
}

function lightCodeCss() {
  return `
.doc-body .hljs { background:#f6f8fa; color:#24292e; }
.doc-body .hljs-doctag,.doc-body .hljs-keyword,.doc-body .hljs-meta .hljs-keyword,.doc-body .hljs-template-tag,.doc-body .hljs-template-variable,.doc-body .hljs-type,.doc-body .hljs-variable.language_ { color:#cf222e; }
.doc-body .hljs-title,.doc-body .hljs-title.class_,.doc-body .hljs-title.class_.inherited__,.doc-body .hljs-title.function_ { color:#8250df; }
.doc-body .hljs-attr,.doc-body .hljs-attribute,.doc-body .hljs-literal,.doc-body .hljs-meta,.doc-body .hljs-number,.doc-body .hljs-operator,.doc-body .hljs-selector-attr,.doc-body .hljs-selector-class,.doc-body .hljs-selector-id,.doc-body .hljs-variable { color:#0550ae; }
.doc-body .hljs-meta .hljs-string,.doc-body .hljs-regexp,.doc-body .hljs-string { color:#0a3069; }
.doc-body .hljs-built_in,.doc-body .hljs-symbol { color:#953800; }
.doc-body .hljs-comment,.doc-body .hljs-code,.doc-body .hljs-formula { color:#6e7781; }
.doc-body .hljs-name,.doc-body .hljs-quote,.doc-body .hljs-selector-pseudo,.doc-body .hljs-selector-tag { color:#116329; }
`;
}

function darkCodeCss() {
  return `
.doc-body pre { background:#0d1117; color:#c9d1d9; }
.doc-body .hljs { background:#0d1117; color:#c9d1d9; }
.doc-body .hljs-keyword,.doc-body .hljs-literal,.doc-body .hljs-selector-id,.doc-body .hljs-selector-class { color:#ff7b72; }
.doc-body .hljs-title,.doc-body .hljs-title.function_ { color:#d2a8ff; }
.doc-body .hljs-attr,.doc-body .hljs-attribute,.doc-body .hljs-variable,.doc-body .hljs-template-variable,.doc-body .hljs-number { color:#79c0ff; }
.doc-body .hljs-string,.doc-body .hljs-regexp { color:#a5d6ff; }
.doc-body .hljs-built_in,.doc-body .hljs-symbol { color:#ffa657; }
.doc-body .hljs-comment,.doc-body .hljs-quote { color:#8b949e; font-style:italic; }
.doc-body .hljs-name,.doc-body .hljs-tag { color:#7ee787; }
`;
}

export function watermarkHtml(s: StyleSettings): string {
  return s.watermark ? `<div class="doc-watermark" aria-hidden="true"><span>${esc(s.watermark)}</span></div>` : '';
}
