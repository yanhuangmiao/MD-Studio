import { StyleSettings } from './types';

export type ExportPurpose = 'formal' | 'mobile';
export type MobilePdfPreset = 'phone-105' | 'phone-120' | 'a5-148';

export interface MobilePdfPresetInfo {
  id: MobilePdfPreset;
  label: string;
  widthMm: number;
  heightMm: number;
  desc: string;
  androidMediaSize: string;
}

export const MOBILE_PDF_PRESETS: Record<MobilePdfPreset, MobilePdfPresetInfo> = {
  'phone-105': {
    id: 'phone-105',
    label: '通用窄页 (105×190mm)',
    widthMm: 105,
    heightMm: 190,
    desc: '行宽约 20–24 个汉字，接近手机屏幕纵向比例，适合大多数手机 PDF 阅读器',
    androidMediaSize: 'NARROW_105',
  },
  'phone-120': {
    id: 'phone-120',
    label: '稍宽手机页 (120×210mm)',
    widthMm: 120,
    heightMm: 210,
    desc: '页面略宽，适合表格稍多或喜欢单行多放几个字的阅读场景',
    androidMediaSize: 'NARROW_120',
  },
  'a5-148': {
    id: 'a5-148',
    label: 'A5 小册页 (148×210mm)',
    widthMm: 148,
    heightMm: 210,
    desc: '标准 A5 纸张，兼顾平板与手机阅读器，打印成纸质小册也方便',
    androidMediaSize: 'ISO_A5',
  },
};

export const DEFAULT_MOBILE_FONT_SIZE = 17;
export const MIN_MOBILE_FONT_SIZE = 14;
export const MAX_MOBILE_FONT_SIZE = 22;

export function isExportPurpose(value: unknown): value is ExportPurpose {
  return value === 'formal' || value === 'mobile';
}

export function isMobilePdfPreset(value: unknown): value is MobilePdfPreset {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(MOBILE_PDF_PRESETS, value);
}

export function clampMobileFontSize(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_MOBILE_FONT_SIZE;
  return Math.min(MAX_MOBILE_FONT_SIZE, Math.max(MIN_MOBILE_FONT_SIZE, Math.round(n)));
}

export function getMobilePdfPreset(value?: MobilePdfPreset): MobilePdfPresetInfo {
  return MOBILE_PDF_PRESETS[isMobilePdfPreset(value) ? (value as MobilePdfPreset) : 'phone-105'];
}

/**
 * Derive format-specific export StyleSettings from the user's current settings.
 * Does not mutate the workspace preview settings or template.
 */
export function resolveExportSettings(
  base: StyleSettings,
  purpose: ExportPurpose = 'formal',
  preset: MobilePdfPreset = 'phone-105',
  mobileFontSize: number = DEFAULT_MOBILE_FONT_SIZE,
): StyleSettings {
  if (purpose !== 'mobile') return { ...base };
  const fs = clampMobileFontSize(mobileFontSize);
  const p = getMobilePdfPreset(preset);
  return {
    ...base,
    bodySize: fs,
    h1Size: Math.round(fs * 1.42),
    h2Size: Math.round(fs * 1.24),
    h3Size: Math.round(fs * 1.1),
    lineHeight: 1.78,
    spaceBefore: 0,
    spaceAfter: 10,
    letterSpacing: 0.2,
    indent: false,
    align: 'left',
    maxWidth: 760,
    pageSize: 'custom',
    customWidth: p.widthMm,
    customHeight: p.heightMm,
    orientation: 'portrait',
    marginTop: 11,
    marginBottom: 11,
    marginLeft: 9,
    marginRight: 9,
    cover: false,
    pageBreakBeforeH1: false,
    imageMaxHeight: 460,
  };
}

export function paperDimensionsMm(s: StyleSettings): { widthMm: number; heightMm: number } {
  let w = 210;
  let h = 297;
  if (s.pageSize === 'A3') { w = 297; h = 420; }
  else if (s.pageSize === 'Letter') { w = 215.9; h = 279.4; }
  else if (s.pageSize === 'custom') { w = Number(s.customWidth) || 210; h = Number(s.customHeight) || 297; }
  const widthMm = s.orientation === 'landscape' ? Math.max(w, h) : Math.min(w, h);
  const heightMm = s.orientation === 'landscape' ? Math.min(w, h) : Math.max(w, h);
  return { widthMm, heightMm };
}

/**
 * Mobile reading CSS for exported standalone HTML (screen responsive + print-safe overrides).
 * Appended AFTER document CSS and reader chrome CSS so its rules win without changing templates.
 */
export function buildMobileReadingCss(fontSize = DEFAULT_MOBILE_FONT_SIZE): string {
  const fs = clampMobileFontSize(fontSize);
  return `
html, body { max-width: 100%; overflow-x: clip; }
body.mobile-reader { background: #ffffff; }
body.mobile-reader .reader-layout { display: block; width: 100%; max-width: 860px; margin: 0 auto; padding: 0 0 64px; box-sizing: border-box; }
body.mobile-reader .reader-main { width: 100%; min-width: 0; max-width: 100%; }
body.mobile-reader .reader-topbar { padding: 8px 10px; gap: 6px; flex-wrap: nowrap; overflow: visible; position: relative; }
body.mobile-reader .reader-topbar button { flex-shrink: 0; min-height: 36px; padding: 6px 9px; white-space: nowrap; }
body.mobile-reader .reader-title { font-size: 13px !important; max-width: none !important; flex: 1 1 auto; min-width: 0; }
@media (max-width: 640px) {
  body.mobile-reader .reader-topbar.more-open .reader-tools { display: flex; }
  body.mobile-reader .reader-tools input { width: 100%; flex-shrink: 1; min-width: 0; padding: 6px 8px; }
}
body.mobile-reader #search-count { flex-shrink: 0; }
body.mobile-reader .doc-page, body.mobile-reader .reader-main .doc-page {
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 20px 16px 36px !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  font-size: ${fs}px !important;
  line-height: 1.78 !important;
  letter-spacing: 0.2px !important;
  text-align: left !important;
  overflow-wrap: break-word;
  word-wrap: break-word;
}
body.mobile-reader .doc-body { font-size: 1em; }
body.mobile-reader .doc-body h1 { font-size: 1.42em !important; margin: 1.3em 0 0.5em; line-height: 1.35; }
body.mobile-reader .doc-body h2 { font-size: 1.24em !important; margin: 1.2em 0 0.45em; line-height: 1.4; }
body.mobile-reader .doc-body h3 { font-size: 1.1em !important; margin: 1.05em 0 0.4em; }
body.mobile-reader .doc-body h4 { font-size: 1em !important; }
body.mobile-reader .doc-body h5, body.mobile-reader .doc-body h6 { font-size: 0.95em !important; }
body.mobile-reader .doc-body p { margin: 0 0 10px !important; text-indent: 0 !important; text-align: left !important; line-height: 1.78; }
body.mobile-reader .doc-body ul, body.mobile-reader .doc-body ol { padding-left: 1.35em; margin: 0.35em 0 0.85em; }
body.mobile-reader .doc-body li { margin: 0.3em 0; line-height: 1.7; }
body.mobile-reader .doc-body blockquote { padding: 8px 12px; margin: 0.95em 0; border-left-width: 3px; }
body.mobile-reader .md-callout { padding: 9px 12px; margin: 0.95em 0; }
body.mobile-reader .doc-header-block { margin-bottom: 18px; }
body.mobile-reader .doc-page .doc-title, body.mobile-reader .doc-page .doc-header-block h1.doc-title { font-size: 1.6em !important; line-height: 1.3; }
body.mobile-reader .doc-subtitle { font-size: 1em; margin-bottom: 8px; }
body.mobile-reader .doc-meta-line { font-size: 0.82em; gap: 8px 12px; justify-content: flex-start; }
body.mobile-reader .doc-toc { margin: 16px 0 24px; padding: 12px 14px; border-radius: 8px; font-size: 0.94em; }
body.mobile-reader .doc-toc li { margin: 5px 0; line-height: 1.5; }
body.mobile-reader .doc-toc a { display: inline-block; min-height: 28px; line-height: 1.5; }
body.mobile-reader .doc-body img { max-width: 100% !important; width: auto !important; height: auto !important; max-height: 72vh !important; object-fit: contain; margin: 12px auto; }
body.mobile-reader .doc-body figure { margin: 12px 0; max-width: 100%; }
body.mobile-reader .table-scroll {
  display: block;
  width: 100% !important;
  max-width: 100% !important;
  overflow-x: auto !important;
  overflow-y: visible !important;
  -webkit-overflow-scrolling: touch;
  margin: 0.9em 0;
  border: 1px solid var(--doc-border, rgba(127,127,127,0.22));
  border-radius: 8px;
}
body.mobile-reader .doc-body .table-scroll table,
body.mobile-reader .table-scroll table {
  width: max-content !important;
  min-width: 100% !important;
  max-width: none !important;
  border: 0 !important;
  table-layout: auto !important;
  font-size: 0.88em !important;
  margin: 0 !important;
}
body.mobile-reader .table-scroll th, body.mobile-reader .table-scroll td {
  padding: 7px 9px !important;
  min-width: 3.5em;
  max-width: 18em;
  word-break: break-word;
  overflow-wrap: anywhere;
}
body.mobile-reader .code-block-wrap { max-width: 100% !important; width: 100%; margin: 0.95em 0; overflow: hidden; border-radius: 8px; }
body.mobile-reader .code-block-bar { padding: 6px 10px; font-size: 11px; }
body.mobile-reader .doc-body pre, body.mobile-reader .code-block-wrap pre {
  max-width: 100% !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  -webkit-overflow-scrolling: touch;
  font-size: 13px !important;
  line-height: 1.62 !important;
  padding: 10px 12px !important;
  margin: 0 !important;
}
body.mobile-reader .doc-body pre code { white-space: pre !important; overflow-wrap: normal !important; word-break: normal !important; font-size: 1em !important; }
body.mobile-reader .katex-inline-wrap { max-width: 100%; overflow-x: auto; vertical-align: middle; }
body.mobile-reader .katex-display-wrap {
  display: block;
  width: 100% !important;
  max-width: 100% !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  -webkit-overflow-scrolling: touch;
  margin: 0.9em 0 !important;
  padding: 6px 2px !important;
  text-align: left !important;
}
body.mobile-reader .katex-display-wrap .katex-display {
  width: max-content !important;
  min-width: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  text-align: center;
}
body.mobile-reader .katex { font-size: 1.04em; }
body.mobile-reader .mermaid-block { max-width: 100% !important; overflow-x: auto !important; -webkit-overflow-scrolling: touch; padding: 8px 4px; margin: 1em 0; }
body.mobile-reader .mermaid-svg { max-width: 100%; overflow-x: visible; text-align: center; }
body.mobile-reader .mermaid-block svg { max-width: 100% !important; height: auto !important; }
body.mobile-reader .mermaid-block.mmd-wide svg { max-width: none !important; min-width: var(--mmd-mobile-min-w, 0px); }
body.mobile-reader .mmd-hint { color: #6b7280; }
body.reader-dark.mobile-reader .mmd-hint { color: #94a3b8; }
body.mobile-reader .mermaid-raw pre { font-size: 11px !important; }
body.mobile-reader .doc-watermark { display: none !important; }
body.mobile-reader .side-toc {
  display: block !important;
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  bottom: 0 !important;
  z-index: 220 !important;
  width: min(84vw, 320px) !important;
  max-height: none !important;
  height: 100dvh !important;
  border-radius: 0 !important;
  padding: 16px 12px !important;
  overflow-y: auto;
  transform: translateX(0);
  transition: transform .2s ease, visibility .2s;
  box-shadow: 0 0 36px rgba(0,0,0,.24);
  box-sizing: border-box;
}
body.mobile-reader.toc-collapsed .side-toc { transform: translateX(-105%); visibility: hidden; box-shadow: none; }
body.mobile-reader:not(.toc-collapsed)::after { content: ''; position: fixed; inset: 0; background: rgba(15,23,42,.35); z-index: 210; }
#back-top { right: 14px !important; bottom: 18px !important; width: 38px !important; height: 38px !important; }
body.reader-dark.mobile-reader { background: #161b26; }
body.reader-dark.mobile-reader .side-toc { background: #171d29; }
@media (min-width: 768px) {
  body.mobile-reader .reader-layout { padding: 24px 20px 80px; max-width: 920px; }
  body.mobile-reader .doc-page, body.mobile-reader .reader-main .doc-page {
    max-width: 780px !important;
    margin: 0 auto !important;
    padding: 32px 40px 48px !important;
    border-radius: 12px !important;
    box-shadow: 0 4px 24px rgba(0,0,0,0.06) !important;
  }
}
@media print {
  body.mobile-reader::after { display: none !important; content: none !important; }
  body.mobile-reader .reader-topbar, body.mobile-reader #back-top, body.mobile-reader #read-progress, body.mobile-reader .mmd-hint { display: none !important; }
  body.mobile-reader .side-toc { display: none !important; }
  body.mobile-reader .reader-layout { max-width: none !important; padding: 0 !important; }
  body.mobile-reader .doc-page { max-width: none !important; width: 100% !important; padding: 0 !important; font-size: ${fs}px !important; }
  body.mobile-reader .doc-body p { line-height: 1.68 !important; }
  body.mobile-reader .doc-body pre, body.mobile-reader .code-block-wrap pre { white-space: pre-wrap !important; font-size: 12px !important; overflow: visible !important; }
  body.mobile-reader .doc-body pre code, body.mobile-reader .code-line { white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: break-word !important; }
  body.mobile-reader .table-scroll { overflow: visible !important; }
  body.mobile-reader .doc-body table, body.mobile-reader .table-scroll table { width: 100% !important; font-size: 0.8em !important; }
  body.mobile-reader .table-scroll th, body.mobile-reader .table-scroll td { padding: 4px 5px !important; min-width: 0; max-width: none; word-break: break-word !important; overflow-wrap: anywhere !important; }
  body.mobile-reader .katex-display-wrap, body.mobile-reader .katex-display { overflow: visible !important; }
  body.mobile-reader .katex-display { width: auto !important; max-width: 100% !important; }
  body.mobile-reader .mermaid-block svg { max-width: 100% !important; min-width: 0 !important; width: 100% !important; height: auto !important; }
}
`;
}
