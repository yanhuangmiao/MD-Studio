import { parseFrontMatter } from './markdown';

const WINDOWS_RESERVED = new Set([
  'CON', 'PRN', 'AUX', 'NUL',
  ...Array.from({ length: 9 }, (_, i) => `COM${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `LPT${i + 1}`),
]);

export function sanitizeFileStem(raw: string, fallback = '未命名文档'): string {
  let s = (raw || '').trim();
  s = s.replace(/\.(md|markdown|txt|html|pdf|docx|zip|epub|rtf|tex|png|jpg)$/i, '');
  s = s.replace(/[\\/:*?"<>|\x00-\x1f]+/g, '_');
  s = s.replace(/\s+/g, ' ').replace(/[. ]+$/g, '').trim();
  if (!s) s = fallback;
  if (WINDOWS_RESERVED.has(s.toUpperCase())) s = `_${s}`;
  if (s.length > 80) s = s.slice(0, 80).replace(/[. ]+$/g, '');
  return s || fallback;
}

export function stripMarkdownInline(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~#>]+/g, '')
    .replace(/\$([^$]+)\$/g, '$1')
    .trim();
}

export interface TitleInput {
  markdown: string;
  userInputName?: string | null;
  docTitle?: string | null;
  sourceFileName?: string | null;
}

export function deriveDocumentTitle(input: TitleInput): string {
  const { markdown, userInputName, docTitle, sourceFileName } = input;
  if (userInputName && userInputName.trim()) return sanitizeFileStem(userInputName);
  const { content, data } = parseFrontMatter(markdown || '');
  const cleanDocTitle = (docTitle || '').trim();
  if (cleanDocTitle && cleanDocTitle !== '未命名文档' && cleanDocTitle !== '未命名文档.md') {
    return sanitizeFileStem(cleanDocTitle);
  }
  if (data && data.title !== undefined && data.title !== null) {
    const fmTitle = String(data.title).trim();
    if (fmTitle) return sanitizeFileStem(stripMarkdownInline(fmTitle));
  }
  const lines = content.split(/\r?\n/);
  let inFence = false;
  let fenceCh = '';
  let firstH1: string | null = null;
  let firstPlain: string | null = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const fm = line.match(/^(`{3,}|~{3,})/);
    if (fm) {
      if (!inFence) { inFence = true; fenceCh = fm[1][0]; }
      else if (fm[1][0] === fenceCh) inFence = false;
      continue;
    }
    if (inFence) continue;
    if (!line) continue;
    if (line === '---' || line === '***' || line === '___' || /^(-\s*){3,}$/.test(line)) continue;
    if (/^<[^>]+>$/.test(line)) continue;
    const h = line.match(/^(#{1,6})\s+(.+)$/);
    if (h) {
      const cleanH = stripMarkdownInline(h[2].replace(/\s+#+$/, ''));
      if (!firstH1 && cleanH) {
        firstH1 = cleanH;
        if (h[1] === '#') break;
      }
      continue;
    }
    if (!firstPlain) {
      const cleanP = stripMarkdownInline(line.replace(/^[-*+]\s+/, '').replace(/^\d+\.\s+/, ''));
      if (cleanP.length >= 2 && !/^[$\\]/.test(cleanP)) firstPlain = cleanP.slice(0, 40);
    }
  }
  if (firstH1) return sanitizeFileStem(firstH1);
  if (sourceFileName) {
    const stem = sourceFileName.replace(/\.(md|markdown|txt)$/i, '');
    if (stem && stem !== '未命名文档' && stem !== 'document' && stem !== 'Untitled') {
      return sanitizeFileStem(stem);
    }
  }
  if (firstPlain) return sanitizeFileStem(firstPlain);
  return '未命名文档';
}

export function ensureExtension(filename: string, ext: string): string {
  const cleanExt = ext.startsWith('.') ? ext : `.${ext}`;
  const stem = sanitizeFileStem(filename, '未命名文档');
  return `${stem}${cleanExt.toLowerCase()}`;
}

export function avoidDuplicateName(name: string, used: Set<string>): string {
  const lower = name.toLowerCase();
  if (!used.has(lower)) { used.add(lower); return name; }
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let i = 2;
  while (used.has(`${stem}-${i}${ext}`.toLowerCase())) i++;
  const out = `${stem}-${i}${ext}`;
  used.add(out.toLowerCase());
  return out;
}
