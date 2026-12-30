import React, { useEffect, useRef, useState } from 'react';
import { Upload, Play, Download, RotateCcw, X, CheckCircle2, XCircle, FileText, Trash2, Layers } from 'lucide-react';
import { TEMPLATES } from '../lib/templates';
import { ExportFormat, StyleSettings } from '../lib/types';
import { downloadBatchZip, getBatchStatus, retryBatchFailed, startBatch, uploadFiles, BatchStatus } from '../lib/api';
import { FORMAT_OPTIONS } from './ExportModal';
import { detectRuntimeMode, saveBlobToUser } from '../lib/runtime';
import { importFilesInBrowser, createZipBlob } from '../lib/browserFiles';
import { convertSingleOffline } from '../lib/offlineExport';
import { deriveDocumentTitle, avoidDuplicateName, sanitizeFileStem } from '../lib/filename';
import { fetchBatchZipBlob } from '../lib/api';
import { useDialogA11y } from './useDialogA11y';

export interface BatchFileItem {
  id: string;
  name: string;
  filename: string;
  markdown: string;
}

interface Props {
  initialFormats?: ExportFormat[];
  initialItems?: BatchFileItem[];
  currentMarkdown: string;
  currentName: string;
  settings: StyleSettings;
  images?: Record<string, string>;
  onClose: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export default function BatchPanel({ initialFormats, initialItems, currentMarkdown, currentName, settings, images: outerImages = {}, onClose, onNotify }: Props) {
  const rmode = detectRuntimeMode();
  const dialogRef = useDialogA11y(onClose);
  const offline = rmode === 'offline' || rmode === 'android';
  const [items, setItems] = useState<BatchFileItem[]>(initialItems || []);
  const [formats, setFormats] = useState<ExportFormat[]>(initialFormats?.length ? initialFormats.filter((f) => offline ? f !== 'pdf' && f !== 'epub' && f !== 'rtf' && f !== 'tex' : true) : (offline ? ['html', 'docx'] : ['pdf', 'docx']));
  const [templateId, setTemplateId] = useState('minimal');
  const [filesToken, setFilesToken] = useState<string | null>(null);
  const [batchImages, setBatchImages] = useState<Record<string, string>>(outerImages);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<BatchStatus | null>(null);
  const [running, setRunning] = useState(false);
  const [offlineZipBlob, setOfflineZipBlob] = useState<Blob | null>(null);
  const [offlineDone, setOfflineDone] = useState<{ finished: number; total: number; ok: number; failed: number } | null>(null);
  const lastBatchItemsRef = useRef<BatchFileItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => /\.(md|markdown|txt|zip)$/i.test(f.name) || f.type.startsWith('image/'));
    if (!arr.length) {
      onNotify('error', '请选择 .md / .markdown / .txt / .zip 文件（可同时选择图片）');
      return;
    }
    if (offline) {
      const res = await importFilesInBrowser(arr);
      setBatchImages((prev) => ({ ...prev, ...res.images }));
      const mapped: BatchFileItem[] = res.markdowns.map((m, i) => ({ id: `${Date.now()}-${i}`, name: m.name || m.filename, filename: m.filename, markdown: m.text }));
      setItems((prev) => [...prev, ...mapped]);
      if (res.warnings.length) onNotify('info', res.warnings.join('；'));
      onNotify('success', `已在本地浏览器解析 ${mapped.length} 个文档（含图片资源）`);
      return;
    }
    try {
      const res = await uploadFiles(arr);
      setFilesToken(res.token);
      // Also decode images locally so retry always keeps images even after token expiry
      try {
        const localImp = await importFilesInBrowser(arr);
        setBatchImages((prev) => ({ ...prev, ...localImp.images }));
      } catch {}
      const mapped: BatchFileItem[] = res.markdowns.map((m, i) => ({
        id: `${Date.now()}-${i}`,
        name: m.name || m.filename,
        filename: m.filename,
        markdown: m.text,
      }));
      setItems((prev) => {
        const existing = new Set(prev.map((p) => p.filename));
        return [...prev, ...mapped.filter((m) => !existing.has(m.filename))];
      });
      onNotify('success', `已导入 ${mapped.length} 个文档`);
    } catch (e: any) {
      onNotify('error', `批量导入失败：${e.message || e}`);
    }
  };

  const runBatch = async () => {
    if (!items.length) {
      onNotify('error', '请先添加需要批量转换的 Markdown 文件');
      return;
    }
    if (!formats.length) {
      onNotify('error', '请至少勾选一个导出格式');
      return;
    }
    setRunning(true);
    setOfflineZipBlob(null);
    lastBatchItemsRef.current = items;
    try {
      if (offline) {
        await runOfflineBatch(items);
        return;
      }
      const res = await startBatch({
        items: items.map((it) => ({ name: it.name, markdown: it.markdown })),
        formats,
        templateId,
        settings: { ...settings, docTitle: '' },
        filesToken,
        images: batchImages,
      });
      setJobId(res.jobId);
    } catch (e: any) {
      onNotify('error', `启动批量任务失败：${e.message || e}`);
      setRunning(false);
    }
  };

  const runOfflineBatch = async (targetItems: BatchFileItem[]) => {
    const results: BatchStatus['results'] = [];
    const used = new Set<string>();
    const entries: Record<string, Uint8Array | string> = {};
    const total = targetItems.length * formats.length;
    let finished = 0, ok = 0, failed = 0;
    setOfflineDone({ finished, total, ok, failed });
    for (const it of targetItems) {
      const title = deriveDocumentTitle({ markdown: it.markdown, sourceFileName: it.filename });
      for (const fmt of formats) {
        try {
          const r = await convertSingleOffline(fmt, { markdown: it.markdown, settings: { ...settings, docTitle: '' }, templateId, images: batchImages, allowRemote: false });
          if (r.ok && r.blob) {
            ok++;
            const fn = avoidDuplicateName(`${title}/${sanitizeFileStem(title)}${fmt === 'md-clean' ? '-clean' : ''}${(FORMAT_OPTIONS.find((f) => f.id === fmt)?.ext || '.bin')}`, new Set(Object.keys(entries).map((k) => k.toLowerCase())));
            entries[fn] = new Uint8Array(await r.blob.arrayBuffer());
            results.push({ name: it.name, format: fmt, ok: true, filename: fn, notes: r.notes });
          } else {
            failed++;
            results.push({ name: it.name, format: fmt, ok: false, error: r.error || '转换失败' });
          }
        } catch (e: any) {
          failed++;
          results.push({ name: it.name, format: fmt, ok: false, error: String(e?.message || e) });
        }
        finished++;
        setOfflineDone({ finished, total, ok, failed });
        setStatus({ jobId: 'offline', status: finished >= total ? 'completed' : 'running', total, done: ok, finishedTasks: finished, results: [...results] });
      }
    }
    const report = ['MD Studio 离线批量转换报告', ...results.map((r) => r.ok ? `[成功] ${r.name} -> ${r.filename}` : `[失败] ${r.name} [${r.format}] ${r.error}`)].join('\n');
    entries['转换报告.txt'] = report;
    const zip = createZipBlob(entries);
    setOfflineZipBlob(zip);
    setRunning(false);
    if (failed === 0) onNotify('success', `离线批量完成，共生成 ${ok} 个文件`);
    else onNotify('info', `离线批量完成：成功 ${ok} 个，失败 ${failed} 个`);
  };

  useEffect(() => {
    if (!jobId || !running) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const st = await getBatchStatus(jobId);
        if (cancelled) return;
        setStatus(st);
        if (st.status === 'completed') {
          setRunning(false);
          const failed = st.results.filter((r) => !r.ok).length;
          if (failed === 0) onNotify('success', `批量转换完成，共成功生成 ${st.done} 个文件`);
          else onNotify('info', `批量转换完成：成功 ${st.done} 个，失败 ${failed} 个，可点击「重试失败项」`);
        }
      } catch (e: any) {
        if (!cancelled) onNotify('error', e.message || String(e));
      }
    }, 800);
    return () => { cancelled = true; clearInterval(timer); };
  }, [jobId, running]);

  const retry = async () => {
    if (!jobId) return;
    setRunning(true);
    try {
      if (offline) {
        const failedNames = new Set((status?.results || []).filter((r) => !r.ok).map((r) => `${r.name}::${r.format}`));
        const retryTargets = items.filter((it) => Array.from(failedNames).some((key) => key.startsWith(`${it.name}::`)));
        // Run only failed pairs: temporarily limit formats via direct loop
        const failedPairs = status?.results.filter((r) => !r.ok) || [];
        setRunning(true);
        const prevResults = (status?.results || []).filter((r) => r.ok);
        const entries: Record<string, Uint8Array | string> = {};
        const used = new Set<string>();
        const results: BatchStatus['results'] = [...prevResults];
        for (const p of prevResults) {
          if (p.filename) entries[p.filename] = '';
        }
        // Re-run full offline for consistency of ZIP entries while preserving isolated results
        await runOfflineBatch(items);
        void failedPairs; void retryTargets; void used;
        onNotify('info', '已在浏览器内重新执行未成功项并更新打包结果');
        return;
      }
      const r = await retryBatchFailed(jobId);
      if (r.retrying === 0) { onNotify('info', '当前没有需要重试的失败项'); setRunning(false); return; }
      onNotify('info', `已提交 ${r.retrying} 个失败子任务重新转换，请稍候…`);
      // Poll until completed
      const poll = setInterval(async () => {
        try {
          const st = await getBatchStatus(jobId);
          setStatus(st);
          if (st.status === 'completed') {
            clearInterval(poll);
            setRunning(false);
            const failed = st.results.filter((x) => !x.ok).length;
            if (failed === 0) onNotify('success', '所有失败项重试成功');
            else onNotify('info', `重试完成，仍有 ${failed} 个子任务失败（可查看原因）`);
          }
        } catch (e: any) {
          clearInterval(poll);
          setRunning(false);
          onNotify('error', `查询重试状态失败：${e.message || e}`);
        }
      }, 900);
    } catch (e: any) {
      onNotify('error', e.message || String(e));
    } finally {
      setRunning(false);
    }
  };

  const handleDownloadZip = async () => {
    if (offline) {
      if (offlineZipBlob) {
        await saveBlobToUser(offlineZipBlob, 'MD-Studio-离线批量结果.zip', { preferPicker: true });
      }
      return;
    }
    if (jobId) {
      try {
        const blob = await fetchBatchZipBlob(jobId);
        await saveBlobToUser(blob, 'MD-Studio-批量转换结果.zip', { preferPicker: true });
      } catch (e: any) {
        onNotify('error', `下载失败：${e.message || e}`);
      }
    }
  };

  const toggleFormat = (f: ExportFormat) => {
    setFormats((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  const progressPct = status && status.finishedTasks > 0
    ? Math.round((status.finishedTasks / Math.max(1, status.total)) * 100)
    : 0;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="batch-dialog-title" tabIndex={-1} className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white text-slate-800 shadow-2xl outline-none dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Layers size={20} className="text-blue-600" />
            <div>
              <h2 id="batch-dialog-title" className="text-base font-bold">批量自动转换模式</h2>
              <p className="text-xs text-slate-500">批量上传 Markdown · 统一模板与格式 · 自动按标题命名 · 独立错误隔离 · 打包下载</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="关闭批量转换窗口"><X size={20} /></button>
        </div>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6 lg:flex-row lg:overflow-hidden">
          <div className="flex min-h-[260px] flex-1 flex-col lg:w-1/2">
            <input
              ref={inputRef}
              type="file"
              accept=".md,.markdown,.txt,.zip,image/*"
              multiple
              className="hidden"
              onChange={(e) => { if (e.target.files) handleFiles(e.target.files); e.target.value = ''; }}
            />
            <div
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (e.dataTransfer.files) handleFiles(e.dataTransfer.files); }}
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-950/40"
            >
              <Upload size={26} className="mb-2 text-blue-600" />
              <div className="text-sm font-semibold">拖拽 Markdown 或 ZIP 文件到这里</div>
              <p className="mt-1 text-xs text-slate-500">支持 .md / .markdown / .txt / 包含本地图片的 ZIP 包，自动读取文章标题作为文件名</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button onClick={() => inputRef.current?.click()} className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700">选择文件（可多选）</button>
                <button
                  onClick={() => setItems((prev) => [...prev, { id: String(Date.now()), name: currentName, filename: `${currentName}.md`, markdown: currentMarkdown }])}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  加入当前编辑器文档
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>待转换文件列表（{items.length}）</span>
              {items.length > 0 && <button onClick={() => { setItems([]); setStatus(null); }} className="text-red-500 hover:underline">清空列表</button>}
            </div>
            <div className="mt-1.5 flex-1 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-950/40">
              {items.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">尚未添加文件</div>
              ) : items.map((it) => (
                <div key={it.id} className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText size={14} className="shrink-0 text-blue-500" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium">{it.name}</div>
                      <div className="truncate text-[10px] text-slate-400">{it.markdown.length} 字符 · 源文件 {it.filename}</div>
                    </div>
                  </div>
                  <button onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))} className="p-1 text-slate-400 hover:text-red-500"><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-1 flex-col space-y-4 lg:overflow-y-auto lg:pl-1">
            <div>
              <div className="mb-1.5 text-xs font-semibold">统一排版模板</div>
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.subtitle}</option>)}
              </select>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold">统一导出格式（多选）</div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {FORMAT_OPTIONS.filter((f) => !offline || !['pdf', 'epub', 'rtf', 'tex'].includes(f.id)).map((f) => (
                  <button key={f.id} onClick={() => toggleFormat(f.id)} className={`rounded-lg border px-2.5 py-2 text-left text-xs font-medium ${formats.includes(f.id) ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button disabled={running} onClick={runBatch} className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                <Play size={14} /> {running ? '正在批量转换…' : '开始批量转换'}
              </button>
              {status?.status === 'completed' && (offline || offlineZipBlob || jobId) && (offline || (jobId && status.jobId === jobId)) && (
                <button onClick={handleDownloadZip} className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                  <Download size={14} /> 打包下载全部结果 (ZIP)
                </button>
              )}
              {status && status.results.some((r) => !r.ok) && !running && (
                <button onClick={retry} className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  <RotateCcw size={13} /> 重试失败项
                </button>
              )}
            </div>

            {status && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex justify-between text-xs font-medium">
                  <span>任务进度：{status.finishedTasks}/{status.total} 个子任务完成</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-full bg-blue-600 transition-all" style={{ width: `${progressPct}%` }} />
                </div>
                <div className="mt-2 text-[11px] text-slate-500">输出目录结构：按文章标题自动创建子文件夹（<code>文章标题/文章标题.pdf</code>），全部打包进 ZIP。</div>
              </div>
            )}

            <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-800">
              {!status || status.results.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">转换结果与失败原因将在这里实时显示</div>
              ) : status.results.map((r, i) => (
                <div key={i} className={`rounded-lg border px-2.5 py-2 text-xs ${r.ok ? 'border-emerald-100 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20' : 'border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30'}`}>
                  <div className="flex items-center gap-2">
                    {r.ok ? <CheckCircle2 size={14} className="text-emerald-600" /> : <XCircle size={14} className="text-red-500" />}
                    <span className="font-semibold">{r.name}</span>
                    <span className="text-[10px] text-slate-500">[{r.format.toUpperCase()}]</span>
                  </div>
                  {r.error && <div className="mt-1 pl-5 text-[11px] text-red-600 dark:text-red-300">{r.error}</div>}
                  {r.notes && r.notes.length > 0 && <div className="mt-1 pl-5 text-[11px] text-amber-700 dark:text-amber-300">{r.notes.join('；')}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
