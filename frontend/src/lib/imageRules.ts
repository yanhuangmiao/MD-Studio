/**
 * Shared image validation rules for Markdown links, preview sanitization and exported documents.
 * Only raster formats and SVG data URIs are allowed as inline data images; SVG scripts/events are blocked.
 */
const SAFE_IMAGE_DATA_RE = /^data:image\/(png|jpeg|jpg|gif|webp|bmp|x-icon|vnd\.microsoft\.icon|svg\+xml|avif);(?:charset=utf-8;)?base64,[a-z0-9+/=\s]+$/i;

export function isAllowedDataImageUrl(url: string): boolean {
  const clean = url.trim().replace(/\s+/g, (m) => (/base64,/i.test(url.slice(0, url.indexOf(m) + m.length)) ? '' : m));
  if (!SAFE_IMAGE_DATA_RE.test(clean)) return false;
  if (/^data:image\/svg\+xml/i.test(clean)) {
    try {
      const b64 = clean.slice(clean.indexOf(',') + 1);
      const text = new TextDecoder('utf-8').decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
      if (/<script\b|\bon[a-z]+\s*=|<foreignObject\b|<iframe\b|javascript:/i.test(text)) return false;
    } catch {
      return false;
    }
  }
  return SAFE_IMAGE_DATA_RE.test(clean);
}

export function isSafeImageSrc(src: string, allowRemote = false): boolean {
  const v = (src || '').trim();
  if (!v) return false;
  if (/^javascript:/i.test(v) || /^vbscript:/i.test(v) || /^file:/i.test(v)) return false;
  if (/^data:/i.test(v)) return isAllowedDataImageUrl(v);
  if (/^blob:/i.test(v)) return true;
  if (/^https?:\/\//i.test(v)) return allowRemote || /^http:\/\/127\.0\.0\.1:/i.test(v);
  if (v.startsWith('//')) return allowRemote;
  return true;
}

export function describeImageSource(src: string, alt = ''): string {
  const v = (src || '').trim();
  if (/^data:image\/([^;]+);base64,/i.test(v)) {
    const mime = v.match(/^data:image\/([^;]+)/i)?.[1] || 'image';
    const label = alt ? alt.slice(0, 40) : `嵌入 ${mime.toUpperCase()} 图片`;
    return `${label}.${mime === 'svg+xml' ? 'svg' : mime === 'jpeg' ? 'jpg' : mime}`;
  }
  if (/^https?:\/\//i.test(v)) return alt || v.slice(0, 60);
  const clean = v.split('?')[0].split('#')[0];
  try {
    const decoded = decodeURIComponent(clean);
    return decoded.split('/').pop() || alt || '图片';
  } catch {
    return clean.split('/').pop() || alt || '图片';
  }
}

export const IMAGE_GUARD_SCRIPT = `(function(){window.__mdStudioIsSafeImage=function(src,allowRemote){if(!src)return false;src=String(src).trim();if(/^\\x6aavascript:|^vbscript:|^file:/i.test(src))return false;if(/^data:/i.test(src)){if(!/^data:image\\/(png|jpeg|jpg|gif|webp|bmp|x-icon|vnd\\.microsoft\\.icon|svg\\+xml|avif);(?:charset=utf-8;)?base64,[a-z0-9+/=\\s]+$/i.test(src))return false;if(/^data:image\\/svg\\+xml/i.test(src)){try{var txt=new TextDecoder('utf-8').decode(Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),function(c){return c.charCodeAt(0);}));if(/<script\\b|\\bon[a-z]+\\s*=|<foreignObject\\b|<iframe\\b|\\x6aavascript:/i.test(txt))return false;}catch(e){return false;}}return true;}if(/^blob:/i.test(src))return true;if(/^https?:\\/\\//i.test(src))return !!allowRemote||/^http:\\/\\/127\\.0\\.0\\.1:/i.test(src);if(src.indexOf('//')===0)return !!allowRemote;return true;};})();`;
