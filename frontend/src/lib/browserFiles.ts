import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';

export interface BrowserImportedMarkdown {
  name: string;
  filename: string;
  text: string;
  sourcePath: string;
}

export interface BrowserImportResult {
  markdowns: BrowserImportedMarkdown[];
  images: Record<string, string>;
  imageBytes: Record<string, Uint8Array>;
  warnings: string[];
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|svg)$/i;
const MD_EXT = /\.(md|markdown|txt)$/i;

function decodeTextBytes(data: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data).replace(/^\uFEFF/, '');
  } catch {
    try {
      return new TextDecoder('gb18030').decode(data);
    } catch {
      return new TextDecoder('utf-8', { fatal: false }).decode(data);
    }
  }
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function mimeForImage(path: string): string {
  const l = path.toLowerCase();
  if (l.endsWith('.jpg') || l.endsWith('.jpeg')) return 'image/jpeg';
  if (l.endsWith('.gif')) return 'image/gif';
  if (l.endsWith('.webp')) return 'image/webp';
  if (l.endsWith('.svg')) return 'image/svg+xml';
  if (l.endsWith('.bmp')) return 'image/bmp';
  return 'image/png';
}

export async function importFilesInBrowser(files: File[]): Promise<BrowserImportResult> {
  const markdowns: BrowserImportedMarkdown[] = [];
  const images: Record<string, string> = {};
  const imageBytes: Record<string, Uint8Array> = {};
  const warnings: string[] = [];
  const addImage = (relPath: string, bytes: Uint8Array) => {
    const safeRel = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (safeRel.split('/').some((seg) => seg === '..')) return;
    const dataUrl = `data:${mimeForImage(safeRel)};base64,${uint8ToBase64(bytes)}`;
    imageBytes[safeRel] = bytes;
    const base = safeRel.split('/').pop() || safeRel;
    if (!(base in imageBytes)) imageBytes[base] = bytes;
    if (!images[safeRel] || images[safeRel] === dataUrl) {
      images[safeRel] = dataUrl;
    } else {
      images[`alt_${Object.keys(images).length}_${safeRel}`] = dataUrl;
    }
  };
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (file.size > 60 * 1024 * 1024) {
      warnings.push(`文件 ${file.name} 超过 60MB 已跳过`);
      continue;
    }
    if (lower.endsWith('.zip')) {
      try {
        const buf = new Uint8Array(await file.arrayBuffer());
        const unzipped = unzipSync(buf, {
          filter: (entry) => {
            const name = entry.name.replace(/\\/g, '/');
            if (name.startsWith('__MACOSX/') || name.includes('/.')) return false;
            if (name.split('/').some((seg) => seg === '..')) return false;
            return MD_EXT.test(name) || IMAGE_EXT.test(name);
          },
        });
        let count = 0;
        for (const [rel, bytes] of Object.entries(unzipped)) {
          if (MD_EXT.test(rel)) {
            const text = decodeTextBytes(bytes);
            const baseName = rel.replace(/^.*\//, '').replace(MD_EXT, '');
            markdowns.push({ name: baseName, filename: rel.replace(/^.*\//, ''), text, sourcePath: rel });
            count++;
          } else {
            addImage(rel, bytes);
          }
        }
        if (count === 0) warnings.push(`压缩包 ${file.name} 中未找到 Markdown 文件`);
      } catch (e: any) {
        warnings.push(`ZIP 解析失败（${file.name}）：${String(e?.message || e).slice(0, 120)}`);
      }
    } else if (MD_EXT.test(lower)) {
      const text = decodeTextBytes(new Uint8Array(await file.arrayBuffer()));
      markdowns.push({ name: file.name.replace(MD_EXT, ''), filename: file.name, text, sourcePath: file.name });
    } else if (IMAGE_EXT.test(lower) || file.type.startsWith('image/')) {
      const buf = new Uint8Array(await file.arrayBuffer());
      addImage(file.name, buf);
    } else {
      warnings.push(`不支持的文件类型已跳过：${file.name}`);
    }
  }
  return { markdowns, images, imageBytes, warnings };
}

export function resolveImagesInMarkdown(md: string, images: Record<string, string>): { markdown: string; missing: string[] } {
  const missing: string[] = [];
  const keys = Object.keys(images).filter((k) => !k.startsWith('alt_'));
  const lowerKeys = keys.map((k) => k.toLowerCase());
  const findImage = (src: string): string | null => {
    if (/^(data:|blob:|https?:\/\/)/i.test(src)) return null;
    let clean = src.split('?')[0].split('#')[0].trim();
    try { clean = decodeURIComponent(clean); } catch {}
    clean = clean.replace(/\\/g, '/').replace(/^\.?\//, '');
    const base = clean.split('/').pop() || clean;
    const exactIdx = lowerKeys.indexOf(clean.toLowerCase());
    if (exactIdx !== -1) return images[keys[exactIdx]];
    const suffixIdx = lowerKeys.findIndex((k) => k.endsWith('/' + clean.toLowerCase()));
    if (suffixIdx !== -1) return images[keys[suffixIdx]];
    const baseMatches = lowerKeys.filter((k) => k.split('/').pop() === base.toLowerCase());
    if (baseMatches.length === 1) return images[keys[lowerKeys.indexOf(baseMatches[0])]];
    return null;
  };
  const out = md.replace(/(!\[[^\]]*\]\(\s*)([^)\s]+)((?:\s+"[^"]*")?\s*\))/g, (full, pre, src, post) => {
    if (/^(data:|blob:|https?:\/\/)/i.test(src)) return full;
    const found = findImage(src);
    if (found) return `${pre}${found}${post}`;
    missing.push(src);
    return full;
  });
  return { markdown: out, missing: Array.from(new Set(missing)) };
}

export function createZipBlob(entries: Record<string, Uint8Array | string>): Blob {
  const packed: Record<string, Uint8Array> = {};
  for (const [k, v] of Object.entries(entries)) {
    packed[k] = typeof v === 'string' ? strToU8(v) : v;
  }
  const zipped = zipSync(packed, { level: 6 });
  return new Blob([zipped as BlobPart], { type: 'application/zip' });
}

export function strToBytes(text: string): Uint8Array {
  return strToU8(text);
}

export function bytesToText(bytes: Uint8Array): string {
  return strFromU8(bytes);
}
