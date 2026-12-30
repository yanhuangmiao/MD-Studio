import DOMPurify from 'dompurify';

const MERMAID_SVG_CONFIG = {
  USE_PROFILES: { svg: true, svgFilters: true },
  ADD_TAGS: ['foreignObject'],
  ADD_ATTR: ['xmlns', 'viewBox', 'preserveAspectRatio', 'dominant-baseline', 'class', 'style'],
  FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base', 'applet', 'style'],
  FORBID_ATTR: [
    'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur',
    'onbegin', 'onend', 'formaction', 'href', 'xlink:href',
  ],
};

const LABEL_CONFIG = {
  ALLOWED_TAGS: ['div', 'span', 'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'code', 'sub', 'sup'],
  ALLOWED_ATTR: ['class', 'title', 'style'],
  ALLOW_DATA_ATTR: false,
};

const SAFE_CSS_PROPS = new Set([
  'display', 'position', 'top', 'left', 'right', 'bottom',
  'color', 'background', 'background-color', 'fill', 'fill-opacity', 'stroke', 'stroke-width',
  'font', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant',
  'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-decoration', 'text-indent',
  'text-transform', 'text-shadow', 'white-space', 'overflow-wrap', 'word-break', 'word-wrap',
  'vertical-align', 'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'border', 'border-radius', 'border-color', 'border-width', 'border-style',
  'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height',
  'overflow', 'overflow-x', 'overflow-y', 'box-sizing', 'opacity', 'visibility',
  'list-style', 'list-style-type', 'text-overflow', 'hyphens', 'quotes', 'content',
]);

const DANGEROUS_CSS = /url\s*\(|expression\s*\(|javascript\s*:|@import|behavior\s*:|-moz-binding|\\/i;

function filterStyle(style: string): string {
  return style
    .split(';')
    .map((decl) => decl.trim())
    .filter(Boolean)
    .filter((decl) => {
      const idx = decl.indexOf(':');
      if (idx <= 0) return false;
      const prop = decl.slice(0, idx).trim().toLowerCase();
      const value = decl.slice(idx + 1).trim();
      return SAFE_CSS_PROPS.has(prop) && value.length > 0 && value.length <= 300 && !DANGEROUS_CSS.test(value);
    })
    .join(';');
}

function sanitizeLabelHtml(html: string): string {
  const wrapped = `<div>${html}</div>`;
  const clean = DOMPurify.sanitize(wrapped, LABEL_CONFIG) as unknown as string;
  const holder = document.createElement('div');
  holder.innerHTML = clean;
  holder.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name === 'style') {
        const safe = filterStyle(attr.value);
        if (safe) el.setAttribute('style', safe);
        else el.removeAttribute('style');
      } else if (name !== 'class' && name !== 'title') {
        el.removeAttribute(name);
      }
    }
  });
  const wrapper = holder.firstElementChild;
  return wrapper ? wrapper.innerHTML : '';
}

/**
 * Sanitize a Mermaid-rendered SVG.
 * DOMPurify drops every child of <foreignObject> when sanitizing SVG, which erased
 * Mermaid v11 node labels. The labels are therefore sanitized separately as a tiny
 * HTML whitelist (div/span/p/br + safe inline CSS) and re-attached afterwards.
 */
export function sanitizeMermaidSvg(svg: string): string {
  if (!svg) return '';
  const source = document.createElement('div');
  source.innerHTML = svg;
  const labels = Array.from(source.querySelectorAll('foreignObject')).map((fo) => sanitizeLabelHtml(fo.innerHTML));
  const clean = DOMPurify.sanitize(svg, MERMAID_SVG_CONFIG) as unknown as string;
  if (labels.length === 0) return clean;
  const out = document.createElement('div');
  out.innerHTML = clean;
  const targets = Array.from(out.querySelectorAll('foreignObject'));
  if (targets.length !== labels.length) return clean;
  targets.forEach((fo, i) => {
    fo.innerHTML = labels[i];
  });
  return out.innerHTML;
}
