import mermaidRawCode from 'mermaid/dist/mermaid.min.js?raw';
import { inlineSvgStyles } from './inlineSvgStyles';

let loadPromise: Promise<any> | null = null;

/** Load the bundled Mermaid UMD script once into the host window (offline-safe, no network/CDN). */
export function getMermaid(): Promise<any> {
  if (typeof (window as any).mermaid !== 'undefined' && (window as any).mermaid.render) {
    return Promise.resolve((window as any).mermaid);
  }
  if (!loadPromise) {
    loadPromise = new Promise<any>((resolve, reject) => {
      const blob = new Blob([mermaidRawCode], { type: 'text/javascript;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = () => {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        const m = (window as any).mermaid;
        if (m) resolve(m);
        else { loadPromise = null; reject(new Error('Mermaid 脚本加载后未找到全局对象')); }
      };
      s.onerror = () => {
        URL.revokeObjectURL(url);
        loadPromise = null;
        reject(new Error('Mermaid 本地脚本执行失败'));
      };
      document.head.appendChild(s);
    });
  }
  return loadPromise;
}

export function getMermaidSourceCode(): string {
  return mermaidRawCode;
}

export function escapeForInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

export async function renderMermaidSvg(source: string, theme: 'default' | 'dark' = 'default'): Promise<string> {
  const mermaid = await getMermaid();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme,
    fontFamily: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif',
    flowchart: { htmlLabels: true, wrappingWidth: 240, nodeSpacing: 42, rankSpacing: 52, padding: 14 },
  });
  const id = 'mmd-main-' + Date.now() + '-' + Math.floor(Math.random() * 1e6);
  try {
    const { svg } = await mermaid.render(id, source);
    return inlineSvgStyles(svg);
  } finally {
    // Remove stray temporary containers mermaid leaves on document.body on parse error
    document.querySelectorAll(`body > div[id^="d${id}"], body > svg[id="${id}"]`).forEach((el) => el.remove());
  }
}
