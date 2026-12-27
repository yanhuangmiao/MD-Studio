import { DEFAULT_SETTINGS, StyleSettings } from './types';

export interface TemplateDef {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  swatch: [string, string, string];
  settings: Partial<StyleSettings>;
  css: string;
}

const base = (overrides: Partial<StyleSettings>) => ({ ...DEFAULT_SETTINGS, ...overrides });

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'minimal',
    name: '极简白',
    subtitle: '纯粹留白 · 日常阅读',
    category: '通用',
    swatch: ['#ffffff', '#1f2328', '#d1d5db'],
    settings: base({
      bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      headingFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      bodySize: 16, lineHeight: 1.85, maxWidth: 800, headingNumbers: false,
    }),
    css: `
.doc-page { background:#fff; color:#1f2328; padding:56px 64px; }
.doc-body h1,.doc-body h2,.doc-body h3 { font-weight:650; letter-spacing:-0.02em; }
.doc-body h1 { border-bottom:1px solid #eceef0; padding-bottom:14px; }
.doc-body blockquote { border-left:3px solid #1f2328; color:#4b5563; background:transparent; }
.doc-body table th { border-bottom:2px solid #1f2328; background:transparent; }
.doc-body table td { border-bottom:1px solid #eceef0; }
.doc-body table th,.doc-body table td { border-left:0; border-right:0; border-top:0; }
`,
  },
  {
    id: 'notion',
    name: 'Notion 风格',
    subtitle: '柔和层级 · 现代工作区',
    category: '通用',
    swatch: ['#fbfbfa', '#37352f', '#e9e9e7'],
    settings: base({
      backgroundColor: '#fbfbfa', textColor: '#37352f', bodyFont: '"Noto Sans SC", "Inter", "Microsoft YaHei", sans-serif',
      headingFont: '"Noto Sans SC", "Inter", sans-serif', bodySize: 16, lineHeight: 1.75, maxWidth: 820, letterSpacing: 0,
    }),
    css: `
.doc-page { background:#fbfbfa; color:#37352f; padding:60px 72px; }
.doc-body h1 { font-size:2em; font-weight:700; margin-bottom:0.6em; }
.doc-body h2 { font-weight:650; margin-top:1.8em; border-bottom:1px solid #ecece9; padding-bottom:6px; }
.doc-body a { color:#37352f; text-decoration:underline; text-decoration-color:#c7c7c2; text-underline-offset:3px; }
.doc-body blockquote { border-left:3px solid #37352f; background:#f4f4f1; padding:10px 16px; border-radius:0 4px 4px 0; }
.doc-body pre { background:#f7f7f5; border:1px solid #ebebe8; border-radius:8px; }
.doc-body table th { background:#f1f1ee; }
.doc-body mark { background:#fdecc8; padding:1px 4px; border-radius:3px; }
`,
  },
  {
    id: 'github',
    name: 'GitHub 风格',
    subtitle: '技术文档 · README 标准',
    category: '技术',
    swatch: ['#ffffff', '#0969da', '#d0d7de'],
    settings: base({
      bodyFont: '-apple-system, "Noto Sans SC", "Segoe UI", "Microsoft YaHei", sans-serif',
      headingFont: '-apple-system, "Noto Sans SC", "Segoe UI", sans-serif', latinFont: '-apple-system, "Segoe UI", sans-serif',
      codeFont: 'ui-monospace, Consolas, monospace', textColor: '#1f2328', bodySize: 15, lineHeight: 1.7, maxWidth: 900,
    }),
    css: `
.doc-page { background:#fff; color:#1f2328; padding:44px 52px; }
.doc-body h1 { font-weight:600; border-bottom:1px solid #d0d7de; padding-bottom:.3em; font-size:2em; }
.doc-body h2 { font-weight:600; border-bottom:1px solid #d8dee4; padding-bottom:.3em; font-size:1.5em; }
.doc-body h3 { font-weight:600; }
.doc-body a { color:#0969da; text-decoration:none; }
.doc-body a:hover { text-decoration:underline; }
.doc-body blockquote { border-left:4px solid #d0d7de; color:#656d76; background:transparent; padding:0 1em; }
.doc-body pre { background:#f6f8fa; border-radius:6px; }
.doc-body code:not(pre code) { background:rgba(175,184,193,.2); border-radius:6px; padding:.2em .4em; }
.doc-body table { border-collapse:collapse; }
.doc-body table th,.doc-body table td { border:1px solid #d0d7de; padding:6px 13px; }
.doc-body table tr:nth-child(2n) { background:#f6f8fa; }
`,
  },
  {
    id: 'academic',
    name: '学术论文',
    subtitle: '规范编号 · 严谨引用',
    category: '学术',
    swatch: ['#ffffff', '#111827', '#1e3a5f'],
    settings: base({
      bodyFont: '"Times New Roman", "Noto Serif SC", "SimSun", serif',
      headingFont: '"Times New Roman", "Noto Sans SC", "SimHei", sans-serif',
      bodySize: 15, lineHeight: 1.75, indent: true, align: 'justify', maxWidth: 780,
      headingNumbers: true, figureNumbers: true, tableNumbers: true, toc: true, tocDepth: 3,
    }),
    css: `
.doc-page { background:#fff; color:#111827; padding:60px 68px; }
.doc-header-block { text-align:center; border-bottom:none; margin-bottom:28px; }
.doc-body h1 { font-size:1.5em; text-align:center; font-weight:700; margin:1.5em 0 .8em; }
.doc-body h2 { font-size:1.22em; font-weight:700; margin:1.4em 0 .6em; }
.doc-body h3 { font-size:1.06em; font-weight:700; }
.doc-body p { text-indent:2em; text-align:justify; }
.doc-body blockquote { border:none; border-left:2px solid #9ca3af; background:#f9fafb; font-size:.92em; }
.doc-body table th { background:#f3f4f6; font-weight:700; }
.doc-body .abstract-box { border-top:1.5px solid #111827; border-bottom:1.5px solid #111827; padding:12px 0; margin:18px 0 28px; }
`,
  },
  {
    id: 'business',
    name: '商务报告',
    subtitle: '深蓝主调 · 企业方案',
    category: '商务',
    swatch: ['#ffffff', '#0f2b46', '#1d6fa5'],
    settings: base({
      bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      headingFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      textColor: '#1f2937', bodySize: 15.5, lineHeight: 1.8, maxWidth: 880,
      cover: false, toc: true, headingNumbers: true,
    }),
    css: `
.doc-page { background:#fff; color:#1f2937; padding:52px 60px; }
.doc-body h1 { color:#0f2b46; background:#0f2b46; color:#fff; padding:14px 22px; border-radius:4px; font-weight:650; font-size:1.5em; }
.doc-body h2 { color:#0f2b46; border-left:5px solid #1d6fa5; padding-left:12px; font-weight:650; }
.doc-body h3 { color:#1d6fa5; font-weight:650; }
.doc-body blockquote { border-left:4px solid #1d6fa5; background:#f0f6fa; color:#1e3a5f; padding:14px 20px; }
.doc-body table th { background:#0f2b46; color:#fff; border-color:#0f2b46; }
.doc-body table td { border-color:#dbe5ee; }
.doc-body table tr:nth-child(even) td { background:#f7fafc; }
`,
  },
  {
    id: 'gongwen',
    name: '政府公文',
    subtitle: '仿宋正文 · 红头分隔',
    category: '公文',
    swatch: ['#ffffff', '#1a1a1a', '#c81e1e'],
    settings: base({
      bodyFont: '"FangSong", "STFangsong", "仿宋", serif',
      headingFont: '"SimHei", "黑体", "Noto Sans SC", sans-serif',
      latinFont: '"Times New Roman", serif',
      bodySize: 18, lineHeight: 1.85, textColor: '#1a1a1a', indent: true, align: 'justify',
      marginTop: 30, marginBottom: 28, marginLeft: 26, marginRight: 24,
    }),
    css: `
.doc-page { background:#fff; color:#1a1a1a; padding:64px 72px; }
.doc-body h1 { font-family:"SimSun","宋体",serif; color:#c81e1e; text-align:center; font-weight:700; font-size:1.85em; border-bottom:3px solid #c81e1e; padding-bottom:20px; }
.doc-body h2 { font-family:"SimHei","黑体",sans-serif; font-size:1.12em; font-weight:700; color:#1a1a1a; margin-top:1.4em; }
.doc-body h3 { font-family:"KaiTi","楷体",serif; font-size:1em; font-weight:700; color:#1a1a1a; }
.doc-body h4,.doc-body h5,.doc-body h6 { font-family:inherit; font-weight:700; font-size:1em; color:#1a1a1a; }
.doc-body p { text-indent:2em; }
.doc-body table th,.doc-body table td { border:1px solid #333; }
.doc-body table th { background:#f5f5f5; }
`,
  },
  {
    id: 'tech',
    name: '科技蓝',
    subtitle: '冷蓝几何 · AI 与技术报告',
    category: '技术',
    swatch: ['#f8fbff', '#0b3b8c', '#2563eb'],
    settings: base({
      backgroundColor: '#fbfdff', textColor: '#16243b',
      bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      headingFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      codeTheme: 'dark', bodySize: 15.5, lineHeight: 1.8, maxWidth: 900,
    }),
    css: `
.doc-page { background:#fbfdff; color:#16243b; padding:52px 60px; }
.doc-body h1 { color:#0b3b8c; font-weight:800; border-left:8px solid #2563eb; padding-left:18px; background:linear-gradient(90deg,#eef5ff,transparent 70%); padding-top:10px; padding-bottom:10px; }
.doc-body h2 { color:#0b3b8c; font-weight:700; border-bottom:2px solid #dbeafe; padding-bottom:8px; }
.doc-body h2::before { content:'▸ '; color:#2563eb; }
.doc-body blockquote { border:1px solid #bfdbfe; border-left:4px solid #2563eb; background:#eff6ff; color:#1e3a8a; border-radius:0 8px 8px 0; padding:14px 18px; }
.doc-body pre { border:1px solid #1e293b; border-radius:8px; }
.doc-body table th { background:#1e40af; color:#fff; border-color:#2563eb; }
.doc-body table td { border-color:#dbeafe; }
.doc-body code:not(pre code) { color:#1d4ed8; background:#eff6ff; padding:2px 6px; border-radius:4px; }
`,
  },
  {
    id: 'magazine',
    name: '杂志排版',
    subtitle: '大字标题 · 视觉节奏',
    category: '设计',
    swatch: ['#fdfcf8', '#18181b', '#c2410c'],
    settings: base({
      backgroundColor: '#fdfcf8', textColor: '#27272a',
      bodyFont: '"Noto Serif SC", Georgia, serif', headingFont: '"Noto Sans SC", Impact, sans-serif',
      bodySize: 16.5, lineHeight: 1.85, maxWidth: 860, letterSpacing: 0.3, align: 'left',
    }),
    css: `
.doc-page { background:#fdfcf8; color:#27272a; padding:60px 72px; }
.doc-body h1 { font-family:Georgia,"Noto Serif SC",serif; font-size:2.7em; line-height:1.15; font-weight:900; letter-spacing:-0.03em; text-transform:none; border-top:8px solid #18181b; padding-top:20px; }
.doc-body h2 { font-size:1.45em; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:#c2410c; margin-top:2em; }
.doc-body h2::after { content:''; display:block; width:48px; height:3px; background:#18181b; margin-top:10px; }
.doc-body h1 + p, .doc-body h2 + p { font-size:1.12em; color:#52525b; }
.doc-body blockquote { font-family:Georgia,"Noto Serif SC",serif; font-size:1.3em; line-height:1.5; font-style:italic; border-left:none; border-top:2px solid #18181b; border-bottom:2px solid #18181b; padding:22px 8px; text-align:center; color:#18181b; }
.doc-body img { filter:contrast(1.04); }
.doc-body table th { background:#18181b; color:#fdfcf8; }
`,
  },
  {
    id: 'notes',
    name: '学习笔记',
    subtitle: '卡片提示 · 重点标记',
    category: '学习',
    swatch: ['#fffef7', '#2c3e50', '#f59e0b'],
    settings: base({
      backgroundColor: '#fffef7', textColor: '#2c3e50',
      bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif', headingFont: '"Noto Sans SC", sans-serif',
      bodySize: 15.5, lineHeight: 1.85, maxWidth: 840,
    }),
    css: `
.doc-page { background:#fffef7; color:#2c3e50; padding:48px 58px; }
.doc-body h1 { background:#fef3c7; border:2px solid #f59e0b; border-radius:10px; padding:16px 22px; font-weight:750; color:#78350f; }
.doc-body h2 { background:#f1f5f9; border-left:6px solid #3b82f6; padding:8px 14px; border-radius:0 8px 8px 0; font-weight:700; }
.doc-body h3 { color:#1d4ed8; font-weight:700; }
.doc-body ul > li::marker { color:#f59e0b; }
.doc-body blockquote, .doc-body .md-callout { background:#fff; border:1px dashed #f59e0b; border-radius:10px; padding:14px 20px; box-shadow:2px 2px 0 #fde68a; }
.doc-body mark { background:#fde047; color:#422006; border-radius:4px; padding:0 4px; font-weight:600; }
.doc-body table th { background:#dbeafe; color:#1e3a8a; }
.doc-body pre { border-radius:10px; border:1px solid #e2e8f0; }
`,
  },
  {
    id: 'dark',
    name: '深色阅读',
    subtitle: '护眼暗色 · 夜间博客',
    category: '阅读',
    swatch: ['#14171f', '#d8dee9', '#7aa2f7'],
    settings: base({
      backgroundColor: '#14171f', textColor: '#d8dee9',
      bodyFont: '"Noto Sans SC", "Microsoft YaHei", sans-serif', headingFont: '"Noto Sans SC", sans-serif',
      codeTheme: 'dark', bodySize: 16, lineHeight: 1.85, maxWidth: 840,
    }),
    css: `
.doc-page { background:#14171f; color:#d8dee9; padding:56px 64px; }
.doc-body h1,.doc-body h2,.doc-body h3 { color:#eef2ff; font-weight:650; }
.doc-body h1 { border-bottom:1px solid #2a3142; padding-bottom:14px; }
.doc-body h2 { border-bottom:1px solid #222837; padding-bottom:8px; }
.doc-body a { color:#7aa2f7; }
.doc-body blockquote { border-left:3px solid #7aa2f7; background:#1b2030; color:#b8c0d4; padding:12px 18px; border-radius:0 6px 6px 0; }
.doc-body pre { background:#0f121a !important; border:1px solid #2a3142; }
.doc-body pre code { color:#d8dee9 !important; }
.doc-body code:not(pre code) { background:#232938; color:#9ece6a; padding:2px 5px; border-radius:4px; }
.doc-body table th { background:#1e2536; color:#eef2ff; border-color:#323b52; }
.doc-body table td { border-color:#2a3142; }
.doc-body hr { border-color:#2a3142; }
`,
  },
  {
    id: 'book',
    name: '书籍排版',
    subtitle: '章节分页 · 书卷气息',
    category: '出版',
    swatch: ['#faf6ee', '#2b2622', '#8b6f47'],
    settings: base({
      backgroundColor: '#faf6ee', textColor: '#2b2622',
      bodyFont: '"Noto Serif SC", "Source Han Serif SC", "SimSun", serif',
      headingFont: '"Noto Serif SC", "Songti SC", serif',
      bodySize: 16.5, lineHeight: 1.95, indent: true, align: 'justify', maxWidth: 720,
      pageBreakBeforeH1: true, headingNumbers: false,
    }),
    css: `
.doc-page { background:#faf6ee; color:#2b2622; padding:72px 80px; }
.doc-body h1 { font-size:2em; text-align:center; font-weight:700; margin-top:1.2em; padding-top:1em; letter-spacing:.12em; border-bottom:none; }
.doc-body h1::after { content:'❖'; display:block; font-size:16px; color:#8b6f47; margin-top:14px; letter-spacing:0; }
.doc-body h2 { font-size:1.3em; text-align:center; font-weight:600; letter-spacing:.08em; margin-top:2em; }
.doc-body p { text-indent:2em; }
.doc-body blockquote { font-style:italic; border:none; text-align:center; color:#6b5e50; background:transparent; }
.doc-body hr { border:none; text-align:center; margin:36px 0; }
.doc-body hr::after { content:'·  ·  ·'; color:#8b6f47; font-size:20px; letter-spacing:8px; }
`,
  },
  {
    id: 'chinese',
    name: '中文精美排版',
    subtitle: '宋黑相衬 · 标点与留白优化',
    category: '中文',
    swatch: ['#fffdf9', '#26221e', '#9c2b23'],
    settings: base({
      backgroundColor: '#fffdf9', textColor: '#26221e',
      bodyFont: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", serif',
      headingFont: '"Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", "SimHei", sans-serif',
      latinFont: '"Times New Roman", serif',
      bodySize: 16.5, lineHeight: 1.92, letterSpacing: 0.5, indent: true, align: 'justify', maxWidth: 760,
    }),
    css: `
.doc-page { background:#fffdf9; color:#26221e; padding:64px 74px; text-autospace:ideograph-alpha ideograph-numeric; }
.doc-body h1 { font-weight:700; letter-spacing:.08em; text-align:center; border-bottom:2px solid #9c2b23; padding-bottom:20px; margin-bottom:1.4em; }
.doc-body h2 { font-weight:700; letter-spacing:.05em; padding-left:14px; border-left:4px solid #9c2b23; margin-top:2em; }
.doc-body h3 { font-weight:600; letter-spacing:.03em; color:#5c1d18; }
.doc-body p { text-indent:2em; margin-bottom:.95em; }
.doc-body strong { color:#9c2b23; font-weight:700; }
.doc-body blockquote { background:#f6f1e7; border-left:3px solid #9c2b23; color:#4a423a; padding:14px 22px; font-family:"KaiTi","STKaiti",serif; font-size:1.05em; }
.doc-body table { font-family:"Noto Sans SC","Microsoft YaHei",sans-serif; font-size:.88em; }
.doc-body table th { background:#f3ece0; color:#26221e; border-bottom:2px solid #9c2b23; }
`,
  },
];

export const getTemplate = (id: string): TemplateDef => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
