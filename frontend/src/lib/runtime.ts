import { ExportFormat, StyleSettings } from './types';
import type { ExportPurpose, MobilePdfPreset } from './mobileReading';

export type RuntimeMode = 'desktop-webview' | 'desktop-browser' | 'offline' | 'android';

export interface SaveOutcome {
  status: 'saved' | 'cancelled' | 'browser-download' | 'failed';
  path?: string;
  filename?: string;
  size?: number;
  message?: string;
  error?: string;
}

export async function shareOrSaveFile(blob: Blob, filename: string): Promise<boolean> {
  const bridge = typeof window !== 'undefined' ? (window as any).MDStudioAndroidBridge : null;
  if (bridge?.shareFile) {
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ''));
        rd.onerror = () => reject(new Error('读取分享数据失败'));
        rd.readAsDataURL(blob);
      });
      bridge.shareFile(filename, dataUrl.slice(dataUrl.indexOf(',') + 1), blob.type || 'application/octet-stream');
      return true;
    } catch {
      return false;
    }
  }
  try {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    const nav = navigator as any;
    if (nav.canShare && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], title: filename });
      return true;
    }
  } catch (e: any) {
    if (e?.name === 'AbortError') return true;
  }
  return false;
}

export function printStandaloneHtml(html: string, usableWidthPx = 680): Promise<void> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(iframe);
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      setTimeout(() => iframe.remove(), 1000);
      resolve();
    };
    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        const doc = iframe.contentDocument;
        if (win && doc) {
          // Auto-fit wide formulas before print
          doc.querySelectorAll('.katex-display-wrap').forEach((wrap) => {
            const el = wrap as HTMLElement;
            const inner = el.querySelector('.katex-display') as HTMLElement || el.querySelector('.katex') as HTMLElement | null;
            if (inner && inner.scrollWidth > usableWidthPx) {
              const ratio = Math.max(0.45, (usableWidthPx - 8) / inner.scrollWidth);
              inner.style.width = 'max-content';
              inner.style.minWidth = '0';
              inner.style.maxWidth = 'none';
              inner.style.display = 'inline-block';
              inner.style.transformOrigin = 'left top';
              inner.style.transform = `scale(${ratio})`;
              el.style.overflow = 'visible';
              el.style.height = `${Math.ceil(inner.getBoundingClientRect().height)}px`;
            }
          });
          win.addEventListener('afterprint', cleanup);
          win.focus();
          setTimeout(() => { try { win.print(); } catch (e) { cleanup(); reject(e); } }, 300);
          setTimeout(cleanup, 60000);
        } else {
          cleanup();
        }
      } catch (e) {
        cleanup();
        reject(e);
      }
    };
    iframe.srcdoc = html;
  });
}

export interface RuntimeCapabilities {
  mode: RuntimeMode;
  label: string;
  nativeSaveDialog: boolean;
  desktopBridge: boolean;
  multiFormatZip: boolean;
  supportedFormats: ExportFormat[];
  experimentalFormats: ExportFormat[];
  unsupportedReasons: Partial<Record<ExportFormat, string>>;
  pdfMode: 'backend-chromium' | 'browser-print';
}

declare global {
  interface Window {
    pywebview?: {
      api: {
        save_file_dialog?: (payload: { filename: string; data_b64?: string; stage_token?: string; mime: string; last_dir?: string }) => Promise<SaveOutcome>;
        save_zip_dialog?: (payload: { filename: string; data_b64: string; last_dir?: string }) => Promise<SaveOutcome>;
        open_file_in_explorer?: (path: string) => Promise<{ ok: boolean; error?: string }>;
        open_folder_in_explorer?: (path: string) => Promise<{ ok: boolean; error?: string }>;
        read_desktop_state?: () => Promise<{ ok: boolean; data?: Record<string, any>; error?: string }>;
        write_desktop_state?: (data: Record<string, any>) => Promise<{ ok: boolean; error?: string }>;
        clear_desktop_state?: () => Promise<{ ok: boolean }>;
        get_app_info?: () => Promise<{ mode: string; data_dir: string }>;
      };
    };
  }
}

let cachedMode: RuntimeMode | null = null;

export function detectRuntimeMode(): RuntimeMode {
  if ((import.meta as any).env?.VITE_ANDROID === '1' || typeof window !== 'undefined' && (window as any).MDStudioAndroidBridge) {
    cachedMode = 'android';
    return cachedMode;
  }
  if (typeof window !== 'undefined' && ((window as any).MDStudioAndroidBridge || (window as any).Capacitor?.isNativePlatform?.())) {
    cachedMode = 'android';
    return cachedMode;
  }
  if ((import.meta as any).env?.VITE_OFFLINE === '1') {
    cachedMode = 'offline';
    return cachedMode;
  }
  if (window.location.protocol === 'file:') {
    cachedMode = 'offline';
    return cachedMode;
  }
  if (window.pywebview && window.pywebview.api) {
    cachedMode = 'desktop-webview';
    return cachedMode;
  }
  // Once WebView2 bridge is ready (or if bridge already succeeded earlier in this page), keep desktop-webview.
  if (cachedMode === 'desktop-webview') return cachedMode;
  cachedMode = 'desktop-browser';
  return cachedMode;
}

export function onDesktopBridgeReady(callback: () => void): () => void {
  const handler = () => {
    if (window.pywebview?.api) {
      cachedMode = 'desktop-webview';
      callback();
    }
  };
  window.addEventListener('pywebviewready', handler);
  if (window.pywebview?.api) handler();
  return () => window.removeEventListener('pywebviewready', handler);
}

export function getRuntimeCapabilities(): RuntimeCapabilities {
  const mode = detectRuntimeMode();
  const core: ExportFormat[] = ['html', 'pdf', 'docx'];
  const extended: ExportFormat[] = ['html-zip', 'txt', 'md', 'md-clean', 'epub', 'rtf', 'tex', 'png', 'jpg'];
  if (mode === 'android') {
    return {
      mode,
      label: 'MD Studio Mobile (Android)',
      nativeSaveDialog: true,
      desktopBridge: false,
      multiFormatZip: true,
      supportedFormats: ['html', 'pdf', 'docx', 'txt', 'md', 'md-clean'],
      experimentalFormats: ['txt', 'md', 'md-clean'],
      unsupportedReasons: {
        'html-zip': 'Android 版暂请直接导出独立 HTML（单文件已内嵌全部资源）。',
        png: 'Android 版长图导出暂未启用，建议导出 HTML 后查看。',
        jpg: 'Android 版长图导出暂未启用，建议导出 HTML 后查看。',
        epub: 'EPUB 需桌面版 Pandoc 引擎，请使用 Windows 桌面版导出。',
        rtf: 'RTF 需桌面版 Pandoc 引擎，请使用 Windows 桌面版导出。',
        tex: 'LaTeX 完整源文件请使用 Windows 桌面版导出。',
      },
      pdfMode: 'browser-print',
    };
  }
  if (mode === 'offline') {
    return {
      mode,
      label: '单文件离线模式',
      nativeSaveDialog: typeof (window as any).showSaveFilePicker === 'function',
      desktopBridge: false,
      multiFormatZip: true,
      supportedFormats: ['html', 'pdf', 'docx', 'html-zip', 'txt', 'md', 'md-clean', 'png', 'jpg'],
      experimentalFormats: ['html-zip', 'txt', 'md', 'md-clean', 'png', 'jpg'],
      unsupportedReasons: {
        epub: 'EPUB 电子书在离线版中需 Pandoc 引擎，请使用 Windows 桌面版。',
        rtf: 'RTF 富文本在离线版中需 Pandoc 引擎，请使用 Windows 桌面版。',
        tex: 'LaTeX 完整源文件在离线版中需 Pandoc 转换（可直接导出 Markdown 源码自行编译）。',
      },
      pdfMode: 'browser-print',
    };
  }
  return {
    mode,
    label: mode === 'desktop-webview' ? 'Windows 桌面版' : '本地服务浏览器模式',
    nativeSaveDialog: true,
    desktopBridge: mode === 'desktop-webview',
    multiFormatZip: true,
    supportedFormats: [...core, ...extended],
    experimentalFormats: extended,
    unsupportedReasons: {},
    pdfMode: 'backend-chromium',
  };
}

export function waitForBridge(timeoutMs = 3000): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.pywebview?.api) { resolve(true); return; }
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.pywebview?.api) { clearInterval(timer); resolve(true); }
      else if (Date.now() - start > timeoutMs) { clearInterval(timer); resolve(false); }
    }, 100);
  });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || '');
      resolve(s.includes(',') ? s.slice(s.indexOf(',') + 1) : s);
    };
    r.onerror = () => reject(new Error('读取生成文件失败'));
    r.readAsDataURL(blob);
  });
}

export function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 3000);
}

export async function saveBlobToUser(blob: Blob, filename: string, options: { preferPicker?: boolean; lastDir?: string } = {}): Promise<SaveOutcome> {
  const mode = detectRuntimeMode();
  if (mode === 'android') {
    const bridge = (window as any).MDStudioAndroidBridge;
    if (bridge?.saveFile) {
      try {
        const dataUrl: string = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('读取文件字节失败'));
          r.readAsDataURL(blob);
        });
        const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
        const res = await new Promise<any>((resolve, reject) => {
          const timer = setTimeout(() => { cleanup(); reject(new Error('系统保存超时（未收到结果）')); }, 180000);
          const onResult = (ev: Event) => { cleanup(); resolve((ev as CustomEvent).detail || {}); };
          const cleanup = () => { clearTimeout(timer); window.removeEventListener('mdstudio-save-result', onResult); };
          window.addEventListener('mdstudio-save-result', onResult);
          const raw = bridge.saveFile(filename, b64, blob.type || 'application/octet-stream');
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (parsed && parsed.status !== 'pending') { cleanup(); resolve(parsed); }
        });
        if (res?.status === 'cancelled') return { status: 'cancelled', message: '已取消保存' };
        if (res?.status === 'saved' || res?.status === 'ok') {
          return { status: 'saved', path: res.path || res.uri || filename, filename, size: blob.size, message: res.message || '已保存到您选择的目录' };
        }
        return { status: 'failed', error: res?.error || 'Android 文件保存失败' };
      } catch (e: any) {
        return { status: 'failed', error: `保存异常：${String(e?.message || e)}` };
      }
    }
    // WebView Blob download fallback: try share first, then anchor download
    try {
      if (await shareOrSaveFile(blob, filename)) return { status: 'saved', filename, size: blob.size, message: '已通过系统分享面板发送文件' };
    } catch {}
  }
  if (mode === 'desktop-webview') {
    const okBridge = await waitForBridge(2000);
    if (okBridge && window.pywebview?.api?.save_file_dialog) {
      try {
        // Stage bytes via local HTTP loopback to avoid large base64 payloads over WebView2 JS bridge
        const origin = window.location.protocol.startsWith('http') ? window.location.origin : '';
        const stageResp = await fetch(`${origin}/api/desktop/stage?filename=${encodeURIComponent(filename)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: blob,
        });
        if (!stageResp.ok) throw new Error(`本地暂存失败 (HTTP ${stageResp.status})`);
        const { token } = await stageResp.json();
        const res = await window.pywebview.api.save_file_dialog({
          filename,
          stage_token: token,
          mime: blob.type || 'application/octet-stream',
          last_dir: options.lastDir || '',
        });
        if (!res) return { status: 'failed', error: '桌面保存接口未返回结果' };
        return res;
      } catch (e: any) {
        return { status: 'failed', error: `原生另存为失败：${String(e?.message || e)}` };
      }
    }
    triggerBrowserDownload(blob, filename);
    return { status: 'browser-download', filename, message: '已触发浏览器下载，文件将保存至浏览器默认下载目录。' };
  }
  if (options.preferPicker && typeof (window as any).showSaveFilePicker === 'function') {
    try {
      const dot = filename.lastIndexOf('.');
      const ext = dot >= 0 ? filename.slice(dot) : '.bin';
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: filename,
        types: [{ description: '导出文件', accept: { [blob.type || 'application/octet-stream']: [ext] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { status: 'saved', filename: handle.name, path: handle.name, size: blob.size, message: '已写入您选择的位置。' };
    } catch (e: any) {
      if (e?.name === 'AbortError') return { status: 'cancelled', message: '已取消保存' };
    }
  }
  triggerBrowserDownload(blob, filename);
  return { status: 'browser-download', filename, size: blob.size, message: '已交给浏览器下载（默认保存到浏览器下载目录，或弹出系统下载提示）。' };
}

export async function openExportedPath(path: string, folderOnly = false): Promise<void> {
  const api = window.pywebview?.api;
  if (!api) return;
  if (folderOnly && api.open_folder_in_explorer) await api.open_folder_in_explorer(path);
  else if (!folderOnly && api.open_file_in_explorer) await api.open_file_in_explorer(path);
}

export interface DesktopPersistedState {
  draft?: string;
  prefs?: { templateId: string; settings: StyleSettings; uiTheme: 'light' | 'dark'; exportPurpose?: ExportPurpose; mobilePdfPreset?: MobilePdfPreset; mobileFontSize?: number };
  history?: any[];
  templates?: any[];
  lastDir?: string;
}

export async function persistDesktopState(state: DesktopPersistedState): Promise<boolean> {
  if (detectRuntimeMode() === 'android') {
    try {
      const bridge = (window as any).MDStudioAndroidBridge;
      if (bridge?.writeState) {
        const r = bridge.writeState(JSON.stringify(state));
        return r !== 'false';
      }
    } catch {}
    return false;
  }
  if (detectRuntimeMode() !== 'desktop-webview') return false;
  const api = window.pywebview?.api;
  if (!api?.write_desktop_state) return false;
  try {
    const res = await api.write_desktop_state(state as Record<string, any>);
    return !!res?.ok;
  } catch {
    return false;
  }
}

export async function loadDesktopPersistedState(): Promise<DesktopPersistedState | null> {
  if (detectRuntimeMode() === 'android') {
    try {
      const bridge = (window as any).MDStudioAndroidBridge;
      if (bridge?.readState) {
        const s = bridge.readState();
        return s ? JSON.parse(s) : null;
      }
    } catch {}
    return null;
  }
  if (detectRuntimeMode() !== 'desktop-webview') return null;
  const api = window.pywebview?.api;
  if (!api?.read_desktop_state) return null;
  try {
    const res = await api.read_desktop_state();
    return res?.ok && res.data ? (res.data as DesktopPersistedState) : null;
  } catch {
    return null;
  }
}
