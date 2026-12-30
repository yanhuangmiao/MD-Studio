import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X, Download, FileCode2, FileText, FileType2, Package, CheckSquare, Square, AlertCircle,
  ChevronDown, ChevronRight, CheckCircle2, FolderOpen, ExternalLink, Share2, Printer, Smartphone, Monitor,
} from 'lucide-react';
import { ExportFormat, StyleSettings } from '../lib/types';
import {
  ExportPurpose, MobilePdfPreset, MOBILE_PDF_PRESETS, DEFAULT_MOBILE_FONT_SIZE,
  MIN_MOBILE_FONT_SIZE, MAX_MOBILE_FONT_SIZE, resolveExportSettings, paperDimensionsMm,
} from '../lib/mobileReading';
import { convertDocument, convertMultiZipBackend } from '../lib/api';
import { deriveDocumentTitle, sanitizeFileStem, ensureExtension, avoidDuplicateName } from '../lib/filename';
import { convertSingleOffline, buildStandaloneHtmlOffline } from '../lib/offlineExport';
import {
  detectRuntimeMode, getRuntimeCapabilities, saveBlobToUser, openExportedPath,
  printStandaloneHtml, shareOrSaveFile, SaveOutcome,
} from '../lib/runtime';
import { createZipBlob } from '../lib/browserFiles';
import { useDialogA11y } from './useDialogA11y';

export interface FormatOption {
  id: ExportFormat;
  label: string;
  desc: string;
  ext: string;
  core?: boolean;
  group: 'core' | 'extended';
}

export const FORMAT_OPTIONS: FormatOption[] = [
  { id: 'html', label: 'HTML 网页', desc: '单文件离线 HTML（内嵌字体/公式/脚本）', ext: '.html', core: true, group: 'core' },
  { id: 'pdf', label: 'PDF 文档', desc: 'Chromium 专业打印引擎 · 可选中文字', ext: '.pdf', core: true, group: 'core' },
  { id: 'docx', label: 'Word 文档', desc: '原生 DOCX · OMML 可编辑公式优先', ext: '.docx', core: true, group: 'core' },
  { id: 'html-zip', label: '网站资源包', desc: 'index.html + assets 静态网站 ZIP 包', ext: '.zip', group: 'extended' },
  { id: 'txt', label: 'TXT 纯文本', desc: '提取纯文字内容', ext: '.txt', group: 'extended' },
  { id: 'md', label: 'Markdown 原稿', desc: '保留原始 Markdown 源码', ext: '.md', group: 'extended' },
  { id: 'md-clean', label: '美化 Markdown', desc: '经智能排版清洗后的源码', ext: '.md', group: 'extended' },
  { id: 'epub', label: 'EPUB 电子书', desc: '适用于电子书阅读器', ext: '.epub', group: 'extended' },
  { id: 'rtf', label: 'RTF 富文本', desc: '兼容 WPS / Word / 写字板', ext: '.rtf', group: 'extended' },
  { id: 'tex', label: 'LaTeX 源码', desc: 'ctexart 中文支持 · 数学与公式源码', ext: '.tex', group: 'extended' },
  { id: 'png', label: 'PNG 长图', desc: '长图导出（实验性）', ext: '.png', group: 'extended' },
  { id: 'jpg', label: 'JPG 长图', desc: '适合社交平台分享的长图', ext: '.jpg', group: 'extended' },
];

interface Props {
  markdown: string;
  settings: StyleSettings;
  templateId: string;
  images: Record<string, string>;
  filesToken: string | null;
  fileName?: string;
  initialFormat?: ExportFormat;
  onTargetFormatChange?: (fmt: ExportFormat) => void;
  onClose: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
  onOpenBatch: (formats: ExportFormat[]) => void;
  exportPurpose?: ExportPurpose;
  mobilePdfPreset?: MobilePdfPreset;
  mobileFontSize?: number;
  onChangeLayoutPrefs?: (patch: { exportPurpose?: ExportPurpose; mobilePdfPreset?: MobilePdfPreset; mobileFontSize?: number }) => void;
}

interface SavedResultInfo {
  outcome: SaveOutcome;
  blob?: Blob;
  filename: string;
}

function base64FromBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || '');
      resolve(s.slice(s.indexOf(',') + 1));
    };
    r.onerror = () => reject(new Error('读取参考模板失败'));
    r.readAsDataURL(blob);
  });
}

function formatBytes(size?: number): string {
  if (!size && size !== 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ExportModal({
  markdown, settings, templateId, images, filesToken, fileName = '未命名文档.md',
  initialFormat = 'pdf', onTargetFormatChange, onClose, onNotify, onOpenBatch,
  exportPurpose: propPurpose, mobilePdfPreset: propPreset, mobileFontSize: propFontSize, onChangeLayoutPrefs,
}: Props) {
  const runtimeMode = useMemo(() => detectRuntimeMode(), []);
  const dialogRef = useDialogA11y(onClose);
  const hasBackend = runtimeMode === 'desktop-webview' || runtimeMode === 'desktop-browser';
  const isPureBrowser = runtimeMode === 'offline' || runtimeMode === 'android';
  const caps = useMemo(() => getRuntimeCapabilities(), []);
  const [localPurpose, setLocalPurpose] = useState<ExportPurpose>(propPurpose || (runtimeMode === 'android' ? 'mobile' : 'formal'));
  const [localPreset, setLocalPreset] = useState<MobilePdfPreset>(propPreset || 'phone-105');
  const [localFontSize, setLocalFontSize] = useState<number>(propFontSize || DEFAULT_MOBILE_FONT_SIZE);
  useEffect(() => { if (propPurpose) setLocalPurpose(propPurpose); }, [propPurpose]);
  useEffect(() => { if (propPreset) setLocalPreset(propPreset); }, [propPreset]);
  useEffect(() => { if (propFontSize) setLocalFontSize(propFontSize); }, [propFontSize]);
  const purpose: ExportPurpose = propPurpose || localPurpose;
  const mobilePdfPreset: MobilePdfPreset = propPreset || localPreset;
  const mobileFontSize: number = propFontSize || localFontSize;
  const updateLayoutPrefs = (patch: { exportPurpose?: ExportPurpose; mobilePdfPreset?: MobilePdfPreset; mobileFontSize?: number }) => {
    if (patch.exportPurpose) setLocalPurpose(patch.exportPurpose);
    if (patch.mobilePdfPreset) setLocalPreset(patch.mobilePdfPreset);
    if (patch.mobileFontSize) setLocalFontSize(patch.mobileFontSize);
    onChangeLayoutPrefs?.(patch);
  };
  const exportSettings = useMemo(
    () => resolveExportSettings(settings, purpose, mobilePdfPreset, mobileFontSize),
    [settings, purpose, mobilePdfPreset, mobileFontSize],
  );
  const pdfDims = paperDimensionsMm(exportSettings);

  const purposeFormatNote = useMemo(() => {
    if (purpose !== 'mobile') return '';
    return '手机阅读已开启：HTML 随屏幕宽度自适应；PDF 使用固定窄页面（文字可选择复制，非动态重排）；Word 使用窄页小边距与可编辑样式（不等同于网页响应式）。';
  }, [purpose]);
  const autoTitle = useMemo(
    () => deriveDocumentTitle({ markdown, docTitle: settings.docTitle, sourceFileName: fileName }),
    [markdown, settings.docTitle, fileName],
  );
  const [userEditedName, setUserEditedName] = useState(false);
  const [fileStem, setFileStem] = useState(autoTitle);
  const prevAutoRef = useRef(autoTitle);
  useEffect(() => {
    if (!userEditedName && prevAutoRef.current !== autoTitle) {
      prevAutoRef.current = autoTitle;
      setFileStem(autoTitle);
    }
  }, [autoTitle, userEditedName]);

  const supported = (id: ExportFormat) => caps.supportedFormats.includes(id);
  const initialFmt: ExportFormat = supported(initialFormat) ? initialFormat : 'html';
  const [selected, setSelected] = useState<ExportFormat[]>([initialFmt]);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [allowRemote, setAllowRemote] = useState(false);
  const [showExtended, setShowExtended] = useState(false);
  const [showPrintGuide, setShowPrintGuide] = useState(false);
  const [results, setResults] = useState<SavedResultInfo[]>([]);
  const [refDocx, setRefDocx] = useState<File | null>(null);
  const refInputRef = useRef<HTMLInputElement>(null);
  const cleanStem = () => sanitizeFileStem(fileStem || autoTitle);
  const exportOptions = useMemo(() => ({
    allowRemote,
    exportPurpose: purpose,
    mobilePdfPreset,
    mobileFontSize,
    pageSize: exportSettings.pageSize,
    orientation: exportSettings.orientation,
    customWidth: exportSettings.customWidth,
    customHeight: exportSettings.customHeight,
    marginTop: exportSettings.marginTop,
    marginRight: exportSettings.marginRight,
    marginBottom: exportSettings.marginBottom,
    marginLeft: exportSettings.marginLeft,
  }), [allowRemote, purpose, mobilePdfPreset, mobileFontSize, exportSettings]);

  const toggleMulti = (f: ExportFormat) => {
    if (!supported(f)) return;
    setSelected((prev) => {
      const next = prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f];
      if (next.length === 1) onTargetFormatChange?.(next[0]);
      return next;
    });
  };

  const applySaveOutcome = (outcome: SaveOutcome, blob: Blob, filename: string) => {
    setResults((prev) => [...prev, { outcome, blob, filename }]);
    if (outcome.status === 'saved') {
      onNotify('success', `已保存到所选位置：${outcome.path || filename}`);
    } else if (outcome.status === 'cancelled') {
      onNotify('info', `已取消保存「${filename}」`);
    } else if (outcome.status === 'failed') {
      onNotify('error', `文件保存失败：${outcome.error || '未知原因'}`);
    } else {
      onNotify('info', `已触发浏览器下载「${filename}」，请查看浏览器下载目录或底部下载栏`);
    }
  };

  const runPdfPrint = async () => {
    setProgressText('正在生成离线打印文档（公式缩放与中文排版适配中）…');
    const built = await buildStandaloneHtmlOffline({
      markdown, settings: { ...exportSettings, docTitle: cleanStem() }, templateId, images, allowRemote, interactive: false,
      purpose, mobilePdfPreset, mobileFontSize,
    });
    const effW = pdfDims.widthMm;
    const usablePx = Math.max(220, ((effW - exportSettings.marginLeft - exportSettings.marginRight) / 25.4) * 96);
    if (built.notes.length) setNotes((prev) => [...prev, ...built.notes]);
    if (runtimeMode === 'android') {
      const bridge = (window as any).MDStudioAndroidBridge;
      if (bridge?.printHtml) {
        const dataUrl: string = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('打印文档读取失败'));
          r.readAsDataURL(new Blob([built.html], { type: 'text/html;charset=utf-8' }));
        });
        bridge.printHtml(`${cleanStem()}.pdf`, dataUrl, MOBILE_PDF_PRESETS[mobilePdfPreset].androidMediaSize, purpose === 'mobile');
        setShowPrintGuide(true);
        setResults((prev) => [...prev, { outcome: { status: 'browser-download', message: '已调用 Android 系统打印服务，请在打印界面选择「另存为 PDF」或连接打印机。' }, filename: `${cleanStem()}.pdf` }]);
        return;
      }
    }
    setShowPrintGuide(true);
    await printStandaloneHtml(built.html, usablePx);
    setResults((prev) => [...prev, { outcome: { status: 'browser-download', message: '已打开系统打印对话框。请在打印机列表中选择「另存为 PDF / Save as PDF」完成保存。' }, filename: `${cleanStem()}.pdf` }]);
  };

  const doExport = async (formats: ExportFormat[]) => {
    const usableFormats = formats.filter((f) => supported(f));
    if (!markdown.trim()) { onNotify('error', '文档内容为空，请先输入或导入 Markdown'); return; }
    if (!usableFormats.length) { onNotify('error', '当前运行模式下所选格式均不可用，请查看格式限制说明'); return; }
    const stem = cleanStem();
    setFileStem(stem);
    setBusy(true);
    setNotes([]);
    try {
      if (usableFormats.length === 1 && usableFormats[0] === 'pdf' && caps.pdfMode === 'browser-print') {
        await runPdfPrint();
        return;
      }
      if (usableFormats.length > 1) {
        const usedNames = new Set<string>();
        if (isPureBrowser) {
          const entries: Record<string, Uint8Array | string> = {};
          const notesAll: string[] = [];
          let okCount = 0;
          for (let i = 0; i < usableFormats.length; i++) {
            const fmt = usableFormats[i];
            const label = FORMAT_OPTIONS.find((f) => f.id === fmt)?.label || fmt;
            setProgressText(`正在生成 ${label} (${i + 1}/${usableFormats.length})…`);
            const r = await convertSingleOffline(fmt, { markdown, settings: { ...settings, docTitle: '' }, templateId, images, allowRemote, purpose, mobilePdfPreset, mobileFontSize });
            if (r.ok && r.blob) {
              okCount++;
              const ext = FORMAT_OPTIONS.find((f) => f.id === fmt)?.ext || '.bin';
              const extraTag = fmt === 'md-clean' ? '-clean' : fmt === 'html-zip' ? '-site' : '';
              const purposeTag = purpose === 'mobile' && (fmt === 'html' || fmt === 'docx') ? '-手机阅读' : '';
              const name = avoidDuplicateName(`${stem}${extraTag}${purposeTag}${ext}`, usedNames);
              entries[name] = new Uint8Array(await r.blob.arrayBuffer());
            } else {
              notesAll.push(`[${label}] 转换失败：${r.error || '未知错误'}`);
            }
            if (r.notes?.length) notesAll.push(`[${label}] ${r.notes.join('；')}`);
          }
          if (!okCount) throw new Error('所选格式均未转换成功：' + notesAll.join('；'));
          if (notesAll.length) entries['导出说明.txt'] = notesAll.join('\n');
          const zipBlob = createZipBlob(entries);
          const zipName = `${stem}.zip`;
          const outcome = await saveBlobToUser(zipBlob, zipName, { preferPicker: true });
          applySaveOutcome(outcome, zipBlob, zipName);
          setNotes(notesAll);
        } else {
          setProgressText(`正在后端生成 ${usableFormats.length} 种格式并打包 ZIP…`);
          const refB64 = refDocx ? await base64FromBlob(refDocx) : null;
          const res = await convertMultiZipBackend({
            markdown, formats: usableFormats, templateId, settings, options: exportOptions,
            filesToken, images, referenceDocxB64: refB64, zipStem: stem,
          });
          setNotes(res.notes);
          const zipName = `${stem}.zip`;
          const outcome = await saveBlobToUser(res.blob, zipName, { preferPicker: true });
          applySaveOutcome(outcome, res.blob, zipName);
        }
      } else {
        const fmt = usableFormats[0];
        const ext = FORMAT_OPTIONS.find((f) => f.id === fmt)?.ext || '.bin';
        const targetName = ensureExtension(stem, ext);
        setProgressText('正在生成文档…');
        let blob: Blob;
        let notesOut: string[] = [];
        if (isPureBrowser) {
          const r = await convertSingleOffline(fmt, { markdown, settings: { ...settings, docTitle: '' }, templateId, images, allowRemote, purpose, mobilePdfPreset, mobileFontSize });
          if (!r.ok || !r.blob) throw new Error(r.error || '转换失败');
          blob = r.blob;
          notesOut = r.notes || [];
        } else {
          const res = await convertDocument(
            { markdown, format: fmt, templateId, settings, images, filesToken, options: exportOptions },
            fmt === 'docx' ? refDocx : null,
          );
          const bin = atob(res.data);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          blob = new Blob([bytes], { type: res.mimeType });
          notesOut = res.notes || [];
        }
        if (notesOut.length) setNotes(notesOut);
        const outcome = await saveBlobToUser(blob, targetName, { preferPicker: true });
        applySaveOutcome(outcome, blob, targetName);
      }
    } catch (e: any) {
      const msg = String(e?.message || e);
      onNotify('error', '导出失败：' + msg);
      setNotes((prev) => [...prev, `导出失败原因：${msg}`]);
    } finally {
      setBusy(false);
      setProgressText('');
    }
  };

  return (
    <div className="fixed inset-0 z-[1500] flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="export-dialog-title" tabIndex={-1} className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white text-slate-800 shadow-2xl outline-none dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 id="export-dialog-title" className="text-base font-bold">导出文档</h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">全程本地处理 · 文件不上传第三方服务器</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="关闭导出窗口"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:space-y-5 sm:px-6 sm:py-5">
          <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/20">
            <label htmlFor="export-filename-input" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">文件名称</label>
            <input
              id="export-filename-input"
              data-testid="export-filename-input"
              value={fileStem}
              onChange={(e) => { setUserEditedName(true); setFileStem(e.target.value); }}
              placeholder="输入导出文件名称（无需填写扩展名）"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">默认按优先级自动识别：您填写的文档标题 → YAML title → 第一个一级标题 → 原文件名 → 首行文本；手动修改后切换格式不会被覆盖。</p>
          </section>

          <section>
            <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">排版用途</div>
            <div data-testid="export-purpose-group" className="grid grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="purpose-formal-btn"
                onClick={() => updateLayoutPrefs({ exportPurpose: 'formal' })}
                className={`flex items-start gap-2 rounded-xl border-2 p-2.5 text-left transition-colors min-[360px]:gap-2.5 min-[360px]:p-3 ${purpose === 'formal' ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30' : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'}`}
              >
                <Monitor size={20} className={`mt-0.5 shrink-0 ${purpose === 'formal' ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>
                  <span className="block text-[13px] font-semibold min-[360px]:text-sm">打印／正式文档</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">沿用当前模板与 A4/信纸页面设置</span>
                </span>
              </button>
              <button
                type="button"
                data-testid="purpose-mobile-btn"
                onClick={() => updateLayoutPrefs({ exportPurpose: 'mobile' })}
                className={`flex items-start gap-2 rounded-xl border-2 p-2.5 text-left transition-colors min-[360px]:gap-2.5 min-[360px]:p-3 ${purpose === 'mobile' ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30' : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'}`}
              >
                <Smartphone size={20} className={`mt-0.5 shrink-0 ${purpose === 'mobile' ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>
                  <span className="block text-[13px] font-semibold min-[360px]:text-sm">手机阅读</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">适合 Android 与窄屏手机的阅读排版</span>
                </span>
              </button>
            </div>
            {purpose === 'mobile' && (
              <div data-testid="mobile-reading-options" className="mt-3 space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/20">
                <div>
                  <label htmlFor="mobile-font-size-select" className="mb-1.5 block text-xs font-semibold">手机版正文字号：{mobileFontSize} px</label>
                  <input
                    id="mobile-font-size-select"
                    data-testid="mobile-font-size-range"
                    type="range"
                    min={MIN_MOBILE_FONT_SIZE}
                    max={MAX_MOBILE_FONT_SIZE}
                    step={1}
                    value={mobileFontSize}
                    onChange={(e) => updateLayoutPrefs({ mobileFontSize: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500"><span>{MIN_MOBILE_FONT_SIZE} px（紧凑）</span><span>推荐 17–18 px</span><span>{MAX_MOBILE_FONT_SIZE} px（大字）</span></div>
                </div>
                {selected.includes('pdf') && (
                  <div>
                    <div className="mb-1.5 text-xs font-semibold">手机阅读 PDF 纸张预设（固定页面，不随屏幕重排）</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {(Object.keys(MOBILE_PDF_PRESETS) as MobilePdfPreset[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          data-testid={`pdf-preset-${key}`}
                          onClick={() => updateLayoutPrefs({ mobilePdfPreset: key })}
                          className={`rounded-lg border px-2.5 py-2 text-left text-xs ${mobilePdfPreset === key ? 'border-blue-500 bg-blue-100/80 font-semibold text-blue-900 dark:bg-blue-900/40 dark:text-blue-100' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
                        >
                          {MOBILE_PDF_PRESETS[key].label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{MOBILE_PDF_PRESETS[mobilePdfPreset].desc}。不会直接拿手机像素当纸张尺寸，而是使用通用毫米页面。</p>
                  </div>
                )}
                <div className="rounded-lg bg-white/80 p-2.5 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                  {purposeFormatNote}
                  <br />
                  {caps.pdfMode === 'browser-print'
                    ? purpose === 'mobile' && selected.includes('pdf')
                      ? '提示：浏览器打印窗口不一定识别自定义窄纸（如 105×190mm），若打印选项没有该尺寸，可在打印设置里手动填自定义纸张宽度，或选择 A5。桌面后端 PDF 可精确按毫米尺寸生成。'
                      : '离线打印 PDF 时，请在浏览器打印对话框中选择「另存为 PDF」并确认边距。'
                    : ''}
                  {isPureBrowser && purpose === 'mobile' && !selected.includes('pdf') && (
                    selected.includes('html') ? '当前包含 HTML：在手机浏览器或微信/QQ 浏览器中打开导出文件即可自适应阅读。' : ''
                  )}
                </div>
              </div>
            )}
          </section>

          <section>
            <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">核心导出格式（支持多选一键打包 ZIP）</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {FORMAT_OPTIONS.filter((f) => f.core).map((f) => {
                const checked = selected.includes(f.id);
                const Icon = f.id === 'pdf' ? FileText : f.id === 'docx' ? FileType2 : FileCode2;
                const desc = f.id === 'pdf' && caps.pdfMode === 'browser-print'
                  ? '离线打印为 PDF（调用系统「另存为 PDF」，矢量可选中）'
                  : f.id === 'docx' && !hasBackend
                    ? '纯前端生成 DOCX · OMML 优先，复杂化学公式高清图片降级'
                    : f.desc;
                return (
                  <div
                    key={f.id}
                    data-testid={`export-card-${f.id}`}
                    onClick={() => toggleMulti(f.id)}
                    className={`cursor-pointer rounded-xl border-2 p-3.5 transition-all sm:p-4 ${checked ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30' : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'}`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon size={22} className={f.id === 'pdf' ? 'text-red-500' : f.id === 'docx' ? 'text-blue-600' : 'text-emerald-600'} />
                      {checked ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} className="text-slate-300" />}
                    </div>
                    <div className="mt-2.5 text-sm font-bold">{f.label}</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{desc}</div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setSelected([f.id]); onTargetFormatChange?.(f.id); doExport([f.id]); }}
                      disabled={busy}
                      className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-blue-100 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {f.id === 'pdf' && caps.pdfMode === 'browser-print' ? <Printer size={11} /> : <Download size={11} />}
                      {f.id === 'pdf' && caps.pdfMode === 'browser-print' ? '直接打印 PDF' : '单独导出'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <button type="button" onClick={() => setShowExtended((v) => !v)} className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60">
              <span className="flex items-center gap-1.5">{showExtended ? <ChevronDown size={14} /> : <ChevronRight size={14} />} 更多导出格式（实验性功能 Beta）</span>
              <span className="text-[11px] font-normal text-slate-400">{showExtended ? '收起' : '展开'}</span>
            </button>
            {showExtended && (
              <div className="mt-2.5">
                <p className="mb-2.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                  部分扩展导出格式仍处于开发和完善阶段，可能存在排版差异、兼容性问题或转换异常。建议保留原始文档并检查导出结果。
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {FORMAT_OPTIONS.filter((f) => f.group === 'extended').map((f) => {
                    const enabled = supported(f.id);
                    const checked = selected.includes(f.id);
                    const reason = caps.unsupportedReasons[f.id];
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={!enabled}
                        onClick={() => toggleMulti(f.id)}
                        title={enabled ? f.desc : reason || f.desc}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${!enabled ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-950' : checked ? 'border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-950/30 dark:text-blue-200' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`}
                      >
                        <span className="font-medium">{f.label}</span>
                        <span className="font-mono text-[10px] text-slate-400">{enabled ? f.ext : '不支持'}</span>
                      </button>
                    );
                  })}
                </div>
                {!hasBackend && (
                  <div className="mt-2 text-[11px] text-slate-500">当前纯前端模式不支持 EPUB / RTF / LaTeX 完整源文件（需 Pandoc 引擎），其余格式均在浏览器本地生成。</div>
                )}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs font-semibold">导出安全与高级选项</div>
            <label className="mt-2.5 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={allowRemote} onChange={(e) => setAllowRemote(e.target.checked)} className="mt-0.5 accent-blue-600" />
              <span>允许访问外部网络图片资源（默认关闭以保护隐私与离线环境；关闭时外链图片保留文字占位提示）</span>
            </label>
            {hasBackend && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <input ref={refInputRef} type="file" accept=".docx" className="hidden" onChange={(e) => setRefDocx(e.target.files?.[0] || null)} />
                <button type="button" onClick={() => refInputRef.current?.click()} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                  上传 Word 自定义参考模板 (.docx)
                </button>
                <span className="text-slate-500">{refDocx ? `已选择：${refDocx.name}（单格式与多格式 ZIP 均生效）` : '可选：reference.docx'}</span>
                {refDocx && <button onClick={() => setRefDocx(null)} className="text-xs text-red-500 hover:underline">移除</button>}
              </div>
            )}
          </section>

          {showPrintGuide && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100">
              <div className="mb-1 font-semibold">如何将当前文档保存为 PDF</div>
              <ol className="list-decimal space-y-1 pl-4">
                <li>在弹出的系统打印对话框中，将「目标打印机」选择为 <strong>另存为 PDF / Microsoft Print to PDF</strong>。</li>
                <li>建议边距选择「默认」，取消勾选「页眉和页脚」避免浏览器网址水印。</li>
                <li>建议勾选「背景图形」，以保留代码块底色、提示框底色与水印效果。完成后点击「保存」并选择目录。</li>
              </ol>
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-2">
              {results.slice(-4).reverse().map((item, idx) => {
                const st = item.outcome.status;
                return (
                  <div key={idx} data-testid="export-result-card" className={`rounded-xl border p-3 text-xs ${st === 'saved' ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100' : st === 'failed' ? 'border-red-200 bg-red-50 text-red-900' : st === 'cancelled' ? 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/50' : 'border-blue-200 bg-blue-50/80 text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-100'}`}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 font-semibold">
                        {st === 'saved' ? <CheckCircle2 size={14} className="text-emerald-600" /> : st === 'failed' ? <AlertCircle size={14} className="text-red-500" /> : <Download size={14} />}
                        <span>{st === 'saved' ? '文件已成功写入磁盘' : st === 'cancelled' ? '已取消保存（未写入文件）' : st === 'failed' ? '文件保存失败' : '已触发浏览器下载（非原生另存为）'}</span>
                      </div>
                      <div className="mt-1 break-all font-medium">文件：{item.outcome.filename || item.filename}{item.outcome.size !== undefined ? `（${formatBytes(item.outcome.size)}）` : ''}</div>
                      {item.outcome.path && st === 'saved' && <div className="mt-0.5 break-all text-[11px] opacity-85">保存路径：{item.outcome.path}</div>}
                      {item.outcome.message && <div className="mt-1 text-[11px] opacity-85">{item.outcome.message}</div>}
                      {item.outcome.error && <div className="mt-1 text-[11px] text-red-700">{item.outcome.error}</div>}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {st === 'saved' && item.outcome.path && hasBackend && (
                        <>
                          <button onClick={() => openExportedPath(item.outcome.path!, false)} className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 shadow-sm hover:bg-emerald-100 dark:bg-slate-800 dark:text-emerald-200"><ExternalLink size={12} /> 打开文件</button>
                          <button onClick={() => openExportedPath(item.outcome.path!, true)} className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 shadow-sm hover:bg-emerald-100 dark:bg-slate-800 dark:text-emerald-200"><FolderOpen size={12} /> 打开所在文件夹</button>
                        </>
                      )}
                      {item.blob && (st === 'browser-download' || st === 'saved') && (
                        <button
                          onClick={async () => {
                            const shared = await shareOrSaveFile(item.blob!, item.outcome.filename || item.filename);
                            if (!shared) onNotify('info', '当前浏览器不支持系统级文件分享，请使用下载或另存为');
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-[11px] font-medium text-blue-700 shadow-sm hover:bg-blue-100 dark:bg-slate-800 dark:text-blue-200"
                        >
                          <Share2 size={12} /> 系统分享
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {notes.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="mb-1.5 flex items-center gap-1.5 font-semibold"><AlertCircle size={14} /> 资源与导出提示（未静默丢失内容）</div>
              <ul className="space-y-1">{notes.map((n, i) => <li key={i}>• {n}</li>)}</ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-xs text-slate-500">{progressText || `已勾选 ${selected.filter((x) => supported(x)).length} 种格式`}</span>
          <div className="flex w-full flex-wrap gap-2 min-[360px]:w-auto">
            <button onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">关闭</button>
            <button
              onClick={() => { onClose(); onOpenBatch(selected.length ? selected.filter((x) => supported(x)) : ['html']); }}
              className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Package size={14} /> 去批量转换
            </button>
            <button
              disabled={busy}
              data-testid="export-submit-btn"
              onClick={() => doExport(selected)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 min-[360px]:w-auto"
            >
              <Download size={14} /> {busy ? '正在转换…' : selected.filter((x) => supported(x)).length > 1 ? `一键全部导出 (${selected.filter((x) => supported(x)).length} 种)` : '立即导出'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
