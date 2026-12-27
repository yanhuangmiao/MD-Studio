export interface StyleSettings {
  bodyFont: string;
  headingFont: string;
  latinFont: string;
  codeFont: string;
  bodySize: number;
  h1Size: number;
  h2Size: number;
  h3Size: number;
  fontWeight: number;
  textColor: string;
  letterSpacing: number;
  lineHeight: number;
  spaceBefore: number;
  spaceAfter: number;
  indent: boolean;
  align: 'left' | 'justify' | 'center';
  maxWidth: number;
  pageSize: 'A4' | 'A3' | 'Letter' | 'custom';
  customWidth: number;
  customHeight: number;
  orientation: 'portrait' | 'landscape';
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  backgroundColor: string;
  headerText: string;
  footerText: string;
  pageNumbers: boolean;
  watermark: string;
  pageBreakBeforeH1: boolean;
  avoidBreakInside: boolean;
  cover: boolean;
  toc: boolean;
  tocDepth: number;
  headingNumbers: boolean;
  figureNumbers: boolean;
  tableNumbers: boolean;
  codeLineNumbers: boolean;
  codeWrap: boolean;
  codeTheme: 'light' | 'dark';
  showDate: boolean;
  author: string;
  showStats: boolean;
  docTitle: string;
  subtitle: string;
  imageMaxHeight: number;
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface DocumentMeta {
  title: string;
  author: string;
  date: string;
  abstract: string;
  keywords: string;
  filename: string;
}

export interface RenderedDocument {
  html: string;
  bodyHtml: string;
  toc: TocItem[];
  meta: DocumentMeta;
  charCount: number;
  wordCount: number;
  readMinutes: number;
  warnings: string[];
  mathSummary?: {
    total: number;
    ok: number;
    failed: number;
    warnings: number;
    items: {
      id: string;
      index: number;
      tex: string;
      line: number;
      delimiter: string;
      displayMode: boolean;
      status: 'ok' | 'error';
      error?: string;
      compat: 'native' | 'warning' | 'degraded';
      overflowRisk: boolean;
      degraded: boolean;
      notes: string[];
    }[];
  };
}

export type ExportFormat =
  | 'html'
  | 'html-zip'
  | 'pdf'
  | 'docx'
  | 'txt'
  | 'md'
  | 'md-clean'
  | 'epub'
  | 'rtf'
  | 'tex'
  | 'png'
  | 'jpg';

export interface ConvertOptions {
  format: ExportFormat;
  standalone?: boolean;
  allowRemote?: boolean;
  pageSize?: string;
  orientation?: string;
  customWidth?: number;
  customHeight?: number;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  referenceDocxName?: string;
}

export interface SavedTemplate {
  id: string;
  name: string;
  basedOn: string;
  settings: StyleSettings;
  createdAt: string;
}

export const DEFAULT_SETTINGS: StyleSettings = {
  bodyFont: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", serif',
  headingFont: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif',
  latinFont: '"Times New Roman", Georgia, serif',
  codeFont: 'Consolas, "JetBrains Mono", "Fira Code", monospace',
  bodySize: 16,
  h1Size: 30,
  h2Size: 23,
  h3Size: 19,
  fontWeight: 400,
  textColor: '#1f2328',
  letterSpacing: 0.2,
  lineHeight: 1.8,
  spaceBefore: 0,
  spaceAfter: 12,
  indent: false,
  align: 'justify',
  maxWidth: 820,
  pageSize: 'A4',
  customWidth: 210,
  customHeight: 297,
  orientation: 'portrait',
  marginTop: 22,
  marginRight: 20,
  marginBottom: 22,
  marginLeft: 20,
  backgroundColor: '#ffffff',
  headerText: '',
  footerText: '',
  pageNumbers: true,
  watermark: '',
  pageBreakBeforeH1: false,
  avoidBreakInside: true,
  cover: false,
  toc: false,
  tocDepth: 3,
  headingNumbers: false,
  figureNumbers: false,
  tableNumbers: false,
  codeLineNumbers: false,
  codeWrap: true,
  codeTheme: 'light',
  showDate: true,
  author: '',
  showStats: false,
  docTitle: '',
  subtitle: '',
  imageMaxHeight: 680,
};
