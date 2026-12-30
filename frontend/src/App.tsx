import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FilePlus2, FolderOpen, Wand2, LayoutTemplate, Moon, Sun, Download, Layers,
  PanelLeft, PanelRight, Columns2, Maximize2, Minimize2, Undo2, Redo2, Search,
  Bold, Italic, Heading1, Code2, Link2, List, Table, Quote, Copy, Clipboard,
  Trash2, History, ChevronDown, BookOpen, Check, AlertTriangle, X, PenLine, Eye, Sparkles,
  SlidersHorizontal, ShieldCheck, Save, Upload, MoreHorizontal,
} from 'lucide-react';
import MarkdownEditor, { EditorHandle } from './components/MarkdownEditor';
import TemplateThumb from './components/TemplateThumb';
import { stripEmbeddedImagesForStats } from './lib/editorBase64';
import PreviewPane from './components/PreviewPane';
import SettingsPanel from './components/SettingsPanel';
import SmartFormatModal from './components/SmartFormatModal';
import ExportModal from './components/ExportModal';
import BatchPanel, { BatchFileItem } from './components/BatchPanel';
import MathInspectorModal from './components/MathInspectorModal';
import { useDialogA11y } from './components/useDialogA11y';
import { getThirdPartyNoticeGroups, MD_STUDIO_AUTHOR, MD_STUDIO_VERSION_LABEL, PROJECT_LICENSE_NAME } from './lib/notices';
import { TEMPLATES, getTemplate } from './lib/templates';
import { ExportFormat, SavedTemplate, StyleSettings, DEFAULT_SETTINGS } from './lib/types';
import {
  ExportPurpose, MobilePdfPreset, DEFAULT_MOBILE_FONT_SIZE, isExportPurpose, isMobilePdfPreset, clampMobileFontSize,
} from './lib/mobileReading';
import { SmartFormatResult, smartFormat, unwrapOuterFence } from './lib/smartFormat';
import { checkHealth } from './lib/api';
import { importFilesInBrowser } from './lib/browserFiles';
import {
  detectRuntimeMode, getRuntimeCapabilities, persistDesktopState, loadDesktopPersistedState, onDesktopBridgeReady,
  saveBlobToUser,
} from './lib/runtime';
import { analyzeMath } from './lib/mathEngine';
import {
  HistoryEntry, clearAllLocalData, clearHistory, deleteCustomTemplate, getHistory,
  loadCustomTemplates, loadDraft, loadPrefs, pushHistory, saveCustomTemplate, saveDraft, savePrefs,
} from './lib/storage';
import { EXAMPLE_DOCS, SAMPLE_MARKDOWN } from './lib/sampleData';

type ViewMode = 'edit' | 'split' | 'preview';
type Toast = { id: number; type: 'success' | 'error' | 'info'; text: string };

function makeSampleWithSvg() {
  return SAMPLE_MARKDOWN.replace(
    '## 表格与数据',
    '## 图片与插图\n\n![MD Studio 示例插图](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iMjIwIiB2aWV3Qm94PSIwIDAgODAwIDIyMCI+PHJlY3Qgd2lkdGg9IjgwMCIgaGVpZ2h0PSIyMjAiIHJ4PSIxNiIgZmlsbD0iI2VmZjZmZiIvPjx0ZXh0IHg9IjQwMCIgeT0iOTgiIGZvbnQtc2l6ZT0iMzIiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0iIzFlNDBhZiIgdGV4dC1hbmNob3I9Im1pZGRsZSI+TUQgU3R1ZGlvPC90ZXh0Pjx0ZXh0IHg9IjQwMCIgeT0iMTQ2IiBmb250LXNpemU9IjIwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZmlsbD0iIzM3NDE1MSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+5YaF572R5Yqf6IO95rWL6K+V5Zu+77yI5b2V57yT5Y+K5a+85Ye65YyF77yJPC90ZXh0Pjwvc3ZnPg==)\n\n## 表格与数据',
  );
}

export default function App() {
  const [runtimeMode, setRuntimeMode] = useState(() => detectRuntimeMode());
  const caps = useMemo(() => getRuntimeCapabilities(), [runtimeMode]);
  // Pure-browser conversion modes (single-file HTML and Android WebView) never call Python /api endpoints.
  const isOffline = runtimeMode === 'offline' || runtimeMode === 'android';
  useEffect(() => {
    if (runtimeMode === 'offline') return;
    return onDesktopBridgeReady(() => {
      setRuntimeMode('desktop-webview');
    });
  }, [runtimeMode]);
  const prefs = useMemo(loadPrefs, []);
  const [markdown, setMarkdown] = useState<string>(() => loadDraft() ?? makeSampleWithSvg());
  const [fileName, setFileName] = useState('未命名文档.md');
  const [templateId, setTemplateId] = useState<string>(prefs.templateId || 'minimal');
  const [settings, setSettings] = useState<StyleSettings>({ ...DEFAULT_SETTINGS, ...(prefs.settings || {}) });
  const [customTemplates, setCustomTemplates] = useState<SavedTemplate[]>(loadCustomTemplates);
  const [uiTheme, setUiTheme] = useState<'light' | 'dark'>(prefs.uiTheme || 'light');
  const initialPurpose: ExportPurpose = isExportPurpose(prefs.exportPurpose)
    ? prefs.exportPurpose
    : (detectRuntimeMode() === 'android' ? 'mobile' : 'formal');
  const [exportPurpose, setExportPurpose] = useState<ExportPurpose>(initialPurpose);
  const [mobilePdfPreset, setMobilePdfPreset] = useState<MobilePdfPreset>(isMobilePdfPreset(prefs.mobilePdfPreset) ? prefs.mobilePdfPreset : 'phone-105');
  const [mobileFontSize, setMobileFontSize] = useState<number>(clampMobileFontSize(prefs.mobileFontSize || DEFAULT_MOBILE_FONT_SIZE));

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [leftWidth, setLeftWidth] = useState(430);
  const [rightWidth, setRightWidth] = useState(300);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [saveState, setSaveState] = useState('草稿已加载');
  const [cursorLine, setCursorLine] = useState(1);
  const [editorSyncFrac, setEditorSyncFrac] = useState<number | undefined>(undefined);
  const editorProgScrollUntilRef = useRef(0);
  const [syncScrollEnabled, setSyncScrollEnabled] = useState(true);
  const [lastFormatBackup, setLastFormatBackup] = useState<string | null>(null);

  const [smartResult, setSmartResult] = useState<{ before: string; result: SmartFormatResult } | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [exportInitialFormat, setExportInitialFormat] = useState<ExportFormat>('pdf');
  const [showBatch, setShowBatch] = useState(false);
  const [batchPresetItems, setBatchPresetItems] = useState<BatchFileItem[] | undefined>(undefined);
  const [batchInitialFormats, setBatchInitialFormats] = useState<ExportFormat[] | undefined>(undefined);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSampleMenu, setShowSampleMenu] = useState(false);
  const [historyList, setHistoryList] = useState<HistoryEntry[]>(getHistory);
  const [targetFormat, setTargetFormat] = useState<ExportFormat>(isOffline ? 'html' : 'pdf');
  const [previewZoom, setPreviewZoom] = useState<number | 'fit'>('fit');
  const [previewZoomSelect, setPreviewZoomSelect] = useState<string>('fit');
  const [fitNonce, setFitNonce] = useState(0);
  const templateMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [showMathInspector, setShowMathInspector] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const aboutDialogRef = useDialogA11y(() => setShowAboutModal(false), showAboutModal);
  const noticeGroups = useMemo(() => getThirdPartyNoticeGroups(), []);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview' | 'settings'>('edit');
  const [lastDir, setLastDir] = useState<string>('');
  const [projectRestored, setProjectRestored] = useState(runtimeMode !== 'desktop-webview');
  const [isNarrowViewport, setIsNarrowViewport] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);
  const isMobileLayout = runtimeMode !== 'desktop-webview' && isNarrowViewport;

  const [images, setImages] = useState<Record<string, string>>({});
  const [filesToken, setFilesToken] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [health, setHealth] = useState<{ ok: boolean; pandoc?: { available: boolean; version: string }; browser?: { available: boolean } } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const editorRef = useRef<EditorHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{ target: 'left' | 'right'; startX: number; startW: number } | null>(null);

  const notify = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), type === 'error' ? 6500 : 3800);
  }, []);

  const persistTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isOffline && runtimeMode === 'desktop-webview' && !projectRestored) return;
    document.documentElement.classList.toggle('dark-ui', uiTheme === 'dark');
    const ok = savePrefs({ templateId, settings, uiTheme, exportPurpose, mobilePdfPreset, mobileFontSize });
    if (!ok) setSaveState('浏览器禁止本地持久化，请手动导出 .md 或备份 JSON');
  }, [uiTheme, templateId, settings, isOffline, runtimeMode, projectRestored, exportPurpose, mobilePdfPreset, mobileFontSize]);

  useEffect(() => {
    if (!isOffline && runtimeMode === 'desktop-webview' && !projectRestored) return;
    setSaveState('正在保存草稿…');
    const timer = setTimeout(() => {
      const ok = saveDraft(markdown);
      setSaveState(ok ? '草稿已自动保存 ' + new Date().toLocaleTimeString('zh-CN', { hour12: false }) : '本地存储已满/受限，请立即导出备份');
      if (String(runtimeMode) === 'desktop-webview' || String(runtimeMode) === 'android') {
        if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = window.setTimeout(async () => {
          const okD = await persistDesktopState({ draft: markdown, prefs: { templateId, settings, uiTheme, exportPurpose, mobilePdfPreset, mobileFontSize }, lastDir });
          if (!okD) setSaveState('草稿已存浏览器，桌面文件同步失败');
        }, 500);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [markdown, isOffline, runtimeMode, projectRestored, templateId, settings, uiTheme, lastDir, exportPurpose, mobilePdfPreset, mobileFontSize]);

  // Android native bridge integration: file picker results, shared intents, native print, back button.
  useEffect(() => {
    if (runtimeMode !== 'android') return;
    const onOpened = (ev: Event) => {
      const d = (ev as CustomEvent).detail || {};
      pushHistory(markdown, fileName);
      if (typeof d.text === 'string') {
        setMarkdown(d.text);
        setFileName(d.name || '手机导入文档.md');
      } else if (d.dataBase64) {
        // Handle imported image or zip bytes via Blob
        const bin = atob(d.dataBase64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const file = new File([bytes], d.name || 'import.zip', { type: d.mime || 'application/octet-stream' });
        handleIncomingFiles([file]);
        return;
      }
      setMobileTab('edit');
      notify('success', `已从系统打开文档：${d.name || ''}`);
    };
    const onShareIncoming = (ev: Event) => {
      const d = (ev as CustomEvent).detail || {};
      if (typeof d.text === 'string') {
        // Do NOT auto-overwrite unsaved user draft: insert or confirm
        const nonEmpty = markdown.trim().length > 0;
        if (nonEmpty && !confirm('收到其他应用分享的内容。是否追加到当前文档末尾？\n（点「取消」将另存为新文档打开，不会丢失原稿）')) {
          setMarkdown(d.text);
          setFileName(d.name || '分享导入.md');
        } else if (nonEmpty) {
          setMarkdown((m) => m + '\n\n---\n\n' + d.text);
        } else {
          setMarkdown(d.text);
        }
        setMobileTab('edit');
        notify('success', '已接收系统分享内容（原稿未被静默覆盖）');
      }
    };
    const onBridgeReady = () => {
      setProjectRestored(false);
      loadDesktopPersistedState().then((saved) => {
        if (saved?.draft) setMarkdown(saved.draft);
        if (isExportPurpose(saved?.prefs?.exportPurpose)) setExportPurpose(saved.prefs.exportPurpose);
        setProjectRestored(true);
      }).catch(() => setProjectRestored(true));
    };
    window.addEventListener('mdstudio-open-file', onOpened);
    window.addEventListener('mdstudio-share-text', onShareIncoming);
    window.addEventListener('mdstudio-android-ready', onBridgeReady);
    return () => {
      window.removeEventListener('mdstudio-open-file', onOpened);
      window.removeEventListener('mdstudio-share-text', onShareIncoming);
      window.removeEventListener('mdstudio-android-ready', onBridgeReady);
    };
  }, [runtimeMode]);

  // Restore desktop persisted state from Python JSON storage (survives port/origin changes and WebView cache clears)
  useEffect(() => {
    const onResize = () => setIsNarrowViewport(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    let cancelled = false;
    (async () => {
      if (runtimeMode === 'android') {
        try {
          const saved = await loadDesktopPersistedState();
          if (!cancelled && saved?.draft) setMarkdown(saved.draft);
        } catch {}
        setProjectRestored(true);
      } else if (runtimeMode === 'desktop-webview' || window.pywebview?.api) {
        if (runtimeMode !== 'desktop-webview') setRuntimeMode('desktop-webview');
        const loadIfReady = async () => {
          const saved = await loadDesktopPersistedState();
          if (cancelled) return;
          if (saved) {
            if (typeof saved.draft === 'string' && saved.draft.trim()) setMarkdown(saved.draft);
            if (saved.prefs?.settings) {
              setSettings({ ...DEFAULT_SETTINGS, ...saved.prefs.settings });
              if (saved.prefs.templateId) setTemplateId(saved.prefs.templateId);
              if (saved.prefs.uiTheme) setUiTheme(saved.prefs.uiTheme);
              if (isExportPurpose(saved.prefs.exportPurpose)) setExportPurpose(saved.prefs.exportPurpose);
              if (isMobilePdfPreset(saved.prefs.mobilePdfPreset)) setMobilePdfPreset(saved.prefs.mobilePdfPreset);
              if (saved.prefs.mobileFontSize) setMobileFontSize(clampMobileFontSize(saved.prefs.mobileFontSize));
            }
            if (saved.lastDir) setLastDir(saved.lastDir);
          }
          setProjectRestored(true);
        };
        if (window.pywebview?.api) {
          await loadIfReady();
        } else {
          let attempts = 0;
          const poll = window.setInterval(async () => {
            attempts++;
            if (window.pywebview?.api) {
              window.clearInterval(poll);
              setRuntimeMode('desktop-webview');
              await loadIfReady();
            } else if (attempts > 20) {
              window.clearInterval(poll);
              if (!cancelled) setProjectRestored(true);
            }
          }, 150);
        }
      } else {
        setProjectRestored(true);
      }
    })();
    return () => { cancelled = true; window.removeEventListener('resize', onResize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runtimeMode]);

  const mathSummary = useMemo(() => analyzeMath(markdown), [markdown]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (markdown.trim().length > 20) setHistoryList(pushHistory(markdown, fileName));
    }, 180000);
    return () => clearInterval(timer);
  }, [markdown, fileName]);

  useEffect(() => {
    if (isOffline) {
      setHealth({ ok: true, pandoc: { available: false, version: '离线前端引擎' }, browser: { available: true } });
      return;
    }
    checkHealth().then((h) => setHealth(h)).catch(() => setHealth({ ok: false }));
    const timer = window.setInterval(() => {
      checkHealth().then((h) => setHealth(h)).catch(() => setHealth({ ok: false }));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [isOffline]);

  const quickDownloadMarkdown = useCallback(() => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.md') ? fileName : fileName + '.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [markdown, fileName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); quickDownloadMarkdown(); }
      if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); setExportInitialFormat('pdf'); setShowExport(true); }
      if (e.key === 'Escape') { setShowTemplateMenu(false); setShowMoreMenu(false); setShowSampleMenu(false); setShowHistory(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickDownloadMarkdown]);

  useEffect(() => {
    if (!showTemplateMenu && !showMoreMenu && !showSampleMenu && !showHistory) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (templateMenuRef.current && templateMenuRef.current.contains(t)) return;
      if (moreMenuRef.current && moreMenuRef.current.contains(t)) return;
      if (t?.closest('[data-menu-dropdown]')) return;
      setShowTemplateMenu(false);
      setShowMoreMenu(false);
      setShowSampleMenu(false);
      setShowHistory(false);
    };
    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, [showTemplateMenu, showMoreMenu, showSampleMenu, showHistory]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const delta = e.clientX - st.startX;
      if (st.target === 'left') setLeftWidth(Math.max(260, Math.min(760, st.startW + delta)));
      else setRightWidth(Math.max(250, Math.min(440, st.startW - delta)));
    };
    const onUp = () => { dragStateRef.current = null; document.body.style.cursor = ''; document.body.style.userSelect = ''; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, []);

  const startDrag = (target: 'left' | 'right', e: React.MouseEvent) => {
    dragStateRef.current = { target, startX: e.clientX, startW: target === 'left' ? leftWidth : rightWidth };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const selectTemplate = (id: string, customSettings?: StyleSettings) => {
    const tpl = getTemplate(id);
    setTemplateId(id);
    setSettings(customSettings ? { ...DEFAULT_SETTINGS, ...customSettings } : { ...DEFAULT_SETTINGS, ...tpl.settings });
    setShowTemplateMenu(false);
  };

  const updateSettings = (patch: Partial<StyleSettings>) => setSettings((prev) => ({ ...prev, ...patch }));
  const resetSettings = () => { setSettings({ ...DEFAULT_SETTINGS, ...getTemplate(templateId).settings }); notify('info', '已恢复当前模板的默认排版参数'); };

  const handleNew = () => { pushHistory(markdown, fileName); setMarkdown(''); setFileName('未命名文档.md'); setLastFormatBackup(null); editorRef.current?.focus(); };

  const handleIncomingFiles = async (files: File[]) => {
    if (!files.length) return;
    pushHistory(markdown, fileName);
    const pureImageOnly = files.every((f) => /^image\//.test(f.type) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f.name));
    if (pureImageOnly) {
      const res = await importFilesInBrowser(files);
      setImages((prev) => ({ ...prev, ...res.images }));
      const first = Object.keys(res.images)[0] || files[0].name;
      editorRef.current?.insertText('\n![' + files[0].name + '](' + first + ')\n');
      notify('success', '已插入 ' + files.length + ' 张本地图片');
      return;
    }
    try {
      // Parse Markdown, ZIP and images locally in the browser (works in offline, browser and desktop modes)
      const res = await importFilesInBrowser(files);
      if (Object.keys(res.images).length) setImages((prev) => ({ ...prev, ...res.images }));
      // Keep backend upload store populated in desktop/browser mode for batch token fallback
      if (!isOffline && files.some((f) => /\.zip$/i.test(f.name))) {
        try {
          const form = new FormData();
          for (const f of files) form.append('files', f);
          const up = await fetch('/api/upload', { method: 'POST', body: form }).then((r) => r.json());
          if (up?.token) setFilesToken(up.token);
        } catch {}
      }
      if (res.markdowns.length === 1) {
        setMarkdown(res.markdowns[0].text);
        setFileName(res.markdowns[0].filename);
        setLastFormatBackup(null);
        if (isMobileLayout) setMobileTab('edit');
      } else if (res.markdowns.length > 1) {
        setMarkdown(res.markdowns[0].text);
        setFileName(res.markdowns[0].filename);
        setBatchPresetItems(res.markdowns.map((m, i) => ({ id: Date.now() + '-' + i, name: m.name, filename: m.filename, markdown: m.text })));
        setBatchInitialFormats(isOffline ? ['html', 'docx'] : ['pdf', 'docx']);
        setShowBatch(true);
      }
      if (res.warnings.length) notify('info', res.warnings.join('；'));
      notify('success', '已导入 ' + res.markdowns.length + ' 个文档，合并 ' + Object.keys(res.images).length + ' 个图片资源');
      if (res.markdowns.length === 1 && Object.keys(res.images).length === 0) {
        const relImgs = res.markdowns[0].text.match(/!\[[^\]]*\]\(\s*(?!(?:data:|https?:\/\/))([^)\s]+)/gi) || [];
        if (relImgs.length) {
          notify('info', '检测到文档引用了本地相对路径图片。浏览器安全限制无法自动读取同目录文件，请再次点击「打开」同时勾选这些图片文件（或将 .md 与图片打包为 ZIP 上传），导出前图片将以占位提示保留。');
        }
      }
    } catch (e: any) {
      notify('error', '文件导入失败：' + (e?.message || e));
    }
  };

  const exportProjectBackup = async () => {
    const payload = {
      format: 'md-studio-project', version: 1,
      markdown, fileName, templateId, settings, images, savedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const outcome = await saveBlobToUser(blob, `${fileName.replace(/\.(md|markdown|txt)$/i, '')}-项目备份.json`, { preferPicker: true });
    notify(outcome.status === 'failed' ? 'error' : 'info', outcome.status === 'failed' ? `备份失败：${outcome.error}` : '项目备份包含正文、模板设置和已导入图片，可用于恢复。');
  };

  const importProjectBackup = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== 'md-studio-project' || typeof data.markdown !== 'string') throw new Error('不是有效的 MD Studio 项目备份文件');
      setMarkdown(data.markdown);
      if (data.fileName) setFileName(data.fileName);
      if (data.templateId) setTemplateId(data.templateId);
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      if (data.images && typeof data.images === 'object') setImages((prev) => ({ ...prev, ...data.images }));
      notify('success', '已从项目 JSON 备份恢复文档、模板与图片');
    } catch (e: any) {
      notify('error', `项目备份导入失败：${e.message || e}`);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) { notify('info', '剪贴板为空'); return; }
      if (editorRef.current) editorRef.current.insertText(text); else setMarkdown((m) => m + '\n' + text);
      notify('success', '已从剪贴板粘贴 ' + text.length + ' 字符');
    } catch {
      editorRef.current?.focus();
      notify('info', '浏览器限制直接读取剪贴板，请在编辑器中按 Ctrl+V 粘贴');
    }
  };

  const runSmartFormat = () => setSmartResult({ before: markdown, result: smartFormat(markdown) });
  const unwrapInfo = useMemo(() => unwrapOuterFence(markdown), [markdown]);
  const removeOuterFenceConfirmed = () => {
    if (!unwrapInfo.unwrapped) return;
    const ok = window.confirm('检测到整篇内容被 ```markdown 外层代码围栏包裹。\n\n是否确认移除外层围栏（保留内部全部正文不变）？此操作可撤销。');
    if (!ok) return;
    setLastFormatBackup(markdown);
    setMarkdown(unwrapInfo.text);
    notify('success', '已移除外层 Markdown 代码围栏。如需还原，点击底部状态栏「撤销智能排版」或 Ctrl+Z。');
  };
  const applySmartFormat = (newText: string, newTitle?: string | null) => {
    setLastFormatBackup(markdown);
    pushHistory(markdown, fileName);
    setMarkdown(newText);
    if (newTitle && fileName === '未命名文档.md') setFileName(newTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 50) + '.md');
    setSmartResult(null);
    notify('success', '智能排版已应用。如需还原，点击底部状态栏「撤销智能排版」或 Ctrl+Z。');
  };
  const undoSmartFormat = () => {
    if (lastFormatBackup !== null) { setMarkdown(lastFormatBackup); setLastFormatBackup(null); notify('info', '已撤销上一次智能排版'); }
  };
  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try { await document.documentElement.requestFullscreen(); setIsFullscreen(true); } catch { setIsFullscreen(true); }
    } else {
      try { await document.exitFullscreen(); } catch {}
      setIsFullscreen(false);
    }
  };

  const stats = useMemo(() => {
    const cleaned = stripEmbeddedImagesForStats(markdown);
    const cjk = (cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
    const latin = (cleaned.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
    const words = cjk + latin;
    return { words, chars: markdown.length, minutes: Math.max(1, Math.ceil(cjk / 400 + latin / 200)) };
  }, [markdown]);

  const currentTemplateName = getTemplate(templateId).name;
  const effectiveLeftOpen = isMobileLayout ? mobileTab === 'edit' : (leftOpen && viewMode !== 'preview');
  const effectivePreviewOpen = isMobileLayout ? mobileTab === 'preview' : (viewMode === 'preview' || viewMode === 'split');
  const effectiveRightOpen = isMobileLayout ? mobileTab === 'settings' : rightOpen;
  const openExportDialog = (fmt?: ExportFormat) => {
    const defaultFmt: ExportFormat = fmt || (isOffline ? (targetFormat === 'pdf' ? 'html' : targetFormat) : 'pdf');
    setExportInitialFormat(defaultFmt);
    setShowExport(true);
  };
  const openFilePicker = () => {
    const bridge = (window as any).MDStudioAndroidBridge;
    if (runtimeMode === 'android' && bridge?.pickFile) bridge.pickFile();
    else fileInputRef.current?.click();
  };
  const templateMenuDropdown = showTemplateMenu ? (
    <div
      data-testid="top-template-dropdown"
      data-menu-dropdown="template"
      className={`absolute top-[calc(100%+6px)] z-[1200] max-h-[min(76dvh,660px)] w-[min(420px,calc(100vw-16px))] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-3 shadow-2xl ${isMobileLayout ? 'right-2' : 'left-0'}`}
    >
      <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold text-[var(--text-primary)]">
        <span>选择排版模板</span>
        <span className="font-normal text-[10px] text-[var(--text-muted)]">共 {TEMPLATES.length} 套内置模板</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            data-template-id={t.id}
            onClick={() => selectTemplate(t.id)}
            className={'group relative flex flex-col overflow-hidden rounded-lg border text-left transition-all ' + (templateId === t.id ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/40 dark:bg-blue-950/30' : 'border-[var(--border-subtle)] hover:border-blue-300')}
          >
            <div className="relative h-14 w-full overflow-hidden"><TemplateThumb templateId={t.id} compact /></div>
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="truncate text-xs font-medium">{t.name}</span>
              {templateId === t.id && <Check size={13} className="shrink-0 text-blue-600" />}
            </div>
          </button>
        ))}
      </div>
      {customTemplates.length > 0 && (
        <div className="mt-3 border-t border-[var(--border-subtle)] pt-2">
          <div className="mb-1.5 px-1 text-[11px] font-semibold text-[var(--text-muted)]">个人模板</div>
          <div className="space-y-1">
            {customTemplates.map((ct) => (
              <button key={ct.id} onClick={() => { selectTemplate(ct.basedOn, ct.settings); }} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[var(--hover-bg)]">
                <span>{ct.name}</span>
                {settings.bodySize === ct.settings.bodySize && settings.maxWidth === ct.settings.maxWidth ? <Check size={12} className="text-blue-600" /> : null}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div
      className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setIsDragOver(false); }}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(false); if (e.dataTransfer.files) handleIncomingFiles(Array.from(e.dataTransfer.files)); }}
    >
      {isDragOver && (
        <div className="pointer-events-none fixed inset-0 z-[2000] flex items-center justify-center bg-blue-600/10 p-6 backdrop-blur-[2px]">
          <div className="rounded-3xl border-2 border-dashed border-blue-500 bg-white/95 px-12 py-10 text-center shadow-2xl dark:bg-slate-900/95">
            <FolderOpen className="mx-auto mb-3 text-blue-600" size={38} />
            <div className="text-lg font-bold">松开鼠标导入文档</div>
            <p className="mt-1 text-sm text-slate-500">支持 .md / .markdown / .txt / ZIP 包与本地图片</p>
          </div>
        </div>
      )}

      {isMobileLayout ? (
        <header className="relative z-[1100] flex shrink-0 items-center gap-1 border-b border-[var(--border-subtle)] px-2 py-1.5" style={{ background: 'var(--toolbar-bg)', backdropFilter: 'blur(10px)' }}>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-black tracking-tighter text-white shadow-sm dark:bg-blue-600">M<span className="text-blue-400 dark:text-white">↓</span></div>
          <span className="min-w-0 flex-1 truncate px-1 text-[13px] font-semibold" title={fileName}>{fileName}</span>
          <div className="shrink-0" ref={templateMenuRef}>
            <button
              onClick={() => setShowTemplateMenu((v) => !v)}
              data-testid="top-template-menu-btn"
              aria-haspopup="true"
              aria-expanded={showTemplateMenu}
              aria-label={`选择排版模板（当前：${currentTemplateName}）`}
              title={`选择排版模板（当前：${currentTemplateName}）`}
              className={'icon-btn ' + (showTemplateMenu ? 'text-blue-600' : '')}
            >
              <LayoutTemplate size={18} />
            </button>
            {templateMenuDropdown}
          </div>
          <div className="relative shrink-0" ref={moreMenuRef}>
            <button
              onClick={() => setShowMoreMenu((v) => !v)}
              data-testid="mobile-more-btn"
              aria-haspopup="true"
              aria-expanded={showMoreMenu}
              aria-label="更多操作"
              title="更多操作"
              className={'icon-btn ' + (showMoreMenu ? 'text-blue-600' : '')}
            >
              <MoreHorizontal size={19} />
            </button>
            {showMoreMenu && (
              <div data-testid="mobile-more-menu" data-menu-dropdown="more" className="absolute right-0 top-[calc(100%+6px)] z-[1200] max-h-[min(72dvh,520px)] w-60 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-1.5 shadow-2xl">
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); openFilePicker(); }}><FolderOpen size={16} />打开文件</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); handlePasteClipboard(); }}><Clipboard size={16} />粘贴剪贴板</button>
                <button className="mobile-menu-item font-semibold text-blue-600 dark:text-blue-400" onClick={() => { setShowMoreMenu(false); runSmartFormat(); }}><Wand2 size={16} />智能排版</button>
                <div className="my-1 h-px bg-[var(--border-subtle)]" />
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); handleNew(); }}><FilePlus2 size={16} />新建文档</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); exportProjectBackup(); }}><Save size={16} />导出项目备份</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); backupInputRef.current?.click(); }}><Upload size={16} />导入项目备份</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); setBatchPresetItems(undefined); setBatchInitialFormats(undefined); setShowBatch(true); }}><Layers size={16} />批量转换</button>
                <div className="my-1 h-px bg-[var(--border-subtle)]" />
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); setUiTheme((t) => (t === 'light' ? 'dark' : 'light')); }}>{uiTheme === 'light' ? <Moon size={16} /> : <Sun size={16} />}{uiTheme === 'light' ? '切换到深色主题' : '切换到浅色主题'}</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); toggleFullscreen(); }}>{isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}{isFullscreen ? '退出全屏' : '全屏显示'}</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); setShowMathInspector(true); }}><ShieldCheck size={16} />公式检查</button>
                <button className="mobile-menu-item" onClick={() => { setShowMoreMenu(false); setShowAboutModal(true); }}><Sparkles size={16} />关于与开源许可</button>
              </div>
            )}
          </div>
        </header>
      ) : (
      <header className="relative z-[1100] flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] px-3 py-2" style={{ background: 'var(--toolbar-bg)', backdropFilter: 'blur(10px)' }}>
        <div className="mr-2 flex items-center gap-2 pr-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-black tracking-tighter text-white shadow-sm dark:bg-blue-600">M<span className="text-blue-400 dark:text-white">↓</span></div>
          <div className="hidden xl:block">
            <div className="text-[13px] font-bold leading-none tracking-tight">MD Studio</div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">Markdown 智能文档工坊</div>
          </div>
        </div>

        <button onClick={handleNew} title="新建空白文档" className="btn-top hidden sm:inline-flex"><FilePlus2 size={15} /><span className="hidden sm:inline">新建</span></button>
        <button onClick={openFilePicker} title="打开文件（可多选或 ZIP）" className="btn-top"><FolderOpen size={15} /><span className="hidden sm:inline">打开文件</span></button>
        <div className="relative hidden md:block">
          <button onClick={exportProjectBackup} title="导出项目 JSON 备份（含正文、模板设置和图片）" className="btn-top"><Save size={14} /><span className="hidden xl:inline">备份</span></button>
          <button onClick={() => backupInputRef.current?.click()} title="导入项目 JSON 备份" className="btn-top ml-0.5 px-2"><Upload size={14} /></button>
        </div>

        <div className="mx-1 h-5 w-px bg-[var(--border-subtle)]" />
        <button onClick={runSmartFormat} title="本地规则自动修复 Markdown 格式（带差异确认与撤销）" className="btn-top hidden font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40 md:inline-flex">
          <Wand2 size={15} /> <span className={isMobileLayout ? 'hidden' : ''}>智能排版</span>
        </button>
        {unwrapInfo.unwrapped && (
          <button onClick={removeOuterFenceConfirmed} data-testid="unwrap-outer-fence-btn" title="移除外层包裹的 markdown 代码围栏（需确认，可撤销）" className="btn-top font-semibold text-amber-600 hover:bg-amber-50">
            <span className={isMobileLayout ? 'hidden' : ''}>移除外层围栏</span>
          </button>
        )}

        <div className="relative shrink-0" ref={templateMenuRef}>
          <button
            onClick={() => setShowTemplateMenu((v) => !v)}
            data-testid="top-template-menu-btn"
            aria-haspopup="true"
            aria-expanded={showTemplateMenu}
            title="选择排版模板（点击展开 12 套内置模板与个人模板）"
            className={'btn-top ' + (showTemplateMenu ? 'bg-[var(--hover-bg)] text-blue-600' : '')}
          >
            <LayoutTemplate size={15} /> <span className="hidden md:inline">{currentTemplateName}</span><span className="md:hidden">模板</span> <ChevronDown size={12} className={showTemplateMenu ? 'rotate-180 transition-transform' : 'transition-transform'} />
          </button>
          {templateMenuDropdown}
        </div>

        <button onClick={() => setUiTheme((t) => (t === 'light' ? 'dark' : 'light'))} title="切换界面深浅色主题" className="btn-top">
          {uiTheme === 'light' ? <Moon size={15} /> : <Sun size={15} />} <span className="hidden lg:inline">{uiTheme === 'light' ? '深色主题' : '浅色主题'}</span>
        </button>
        <div className="mx-1 hidden h-5 w-px bg-[var(--border-subtle)] sm:block" />
        <button onClick={() => { setBatchPresetItems(undefined); setBatchInitialFormats(undefined); setShowBatch(true); }} title="批量自动转换多个文件" className="btn-top hidden sm:inline-flex">
          <Layers size={15} /> <span className="hidden md:inline">批量转换</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <div className="mr-1 hidden items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--panel-subtle)] p-0.5 lg:flex">
            <button onClick={() => { setViewMode('edit'); setLeftOpen(true); }} className={'rounded-md px-2 py-1 text-[11px] font-medium ' + (viewMode === 'edit' ? 'bg-[var(--panel-bg)] text-blue-600 shadow-sm' : 'text-[var(--text-muted)]')}><PenLine size={12} className="mr-1 inline" />编辑</button>
            <button onClick={() => { setViewMode('split'); setLeftOpen(true); }} className={'rounded-md px-2 py-1 text-[11px] font-medium ' + (viewMode === 'split' ? 'bg-[var(--panel-bg)] text-blue-600 shadow-sm' : 'text-[var(--text-muted)]')}><Columns2 size={12} className="mr-1 inline" />分屏</button>
            <button onClick={() => setViewMode('preview')} className={'rounded-md px-2 py-1 text-[11px] font-medium ' + (viewMode === 'preview' ? 'bg-[var(--panel-bg)] text-blue-600 shadow-sm' : 'text-[var(--text-muted)]')}><Eye size={12} className="mr-1 inline" />预览</button>
          </div>

          {!isMobileLayout && <button onClick={() => setLeftOpen((v) => !v)} title={leftOpen ? '隐藏编辑面板' : '显示编辑面板'} className={'icon-btn ' + (leftOpen ? 'text-blue-600' : '')}><PanelLeft size={16} /></button>}
          {!isMobileLayout && <button onClick={() => setRightOpen((v) => !v)} title={rightOpen ? '隐藏右侧设置面板' : '显示右侧设置面板'} className={'icon-btn ' + (rightOpen ? 'text-blue-600' : '')}><PanelRight size={16} /></button>}
          <button onClick={toggleFullscreen} title="全屏模式" className="icon-btn hidden sm:inline-flex">{isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>

          <button onClick={() => openExportDialog()} data-testid="top-export-btn" className="ml-1 flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700">
            <Download size={14} /> 导出
          </button>
        </div>
      </header>
      )}
      <input ref={fileInputRef} type="file" multiple accept=".md,.markdown,.txt,.zip,image/*" className="hidden" onChange={(e) => { if (e.target.files) handleIncomingFiles(Array.from(e.target.files)); e.target.value = ''; }} />
      <input ref={backupInputRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { if (e.target.files?.[0]) importProjectBackup(e.target.files[0]); e.target.value = ''; }} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {effectiveLeftOpen && (
          <>
            <section style={{ width: isMobileLayout ? '100%' : viewMode === 'edit' ? '100%' : leftWidth }} className="flex min-w-0 flex-1 flex-col overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--editor-bg)] lg:flex-none">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-2.5 py-1.5">
                <input value={fileName} onChange={(e) => setFileName(e.target.value)} aria-label="文档文件名" className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-xs font-semibold outline-none hover:bg-[var(--hover-bg)] focus:bg-[var(--input-bg)]" />
                <div className="flex items-center gap-0.5">
                  <button onClick={() => editorRef.current?.undo()} title="撤销 (Ctrl+Z)" className="icon-btn"><Undo2 size={14} /></button>
                  <button onClick={() => editorRef.current?.redo()} title="重做 (Ctrl+Y)" className="icon-btn"><Redo2 size={14} /></button>
                  <button onClick={() => editorRef.current?.openSearch()} title="查找与替换 (Ctrl+F)" className="icon-btn"><Search size={14} /></button>
                </div>
              </div>

              <div className="editor-toolbar flex shrink-0 flex-wrap items-center gap-0.5 border-b border-[var(--border-subtle)] bg-[var(--panel-subtle)] px-2 py-1">
                <button onClick={() => editorRef.current?.wrapSelection('**', '**')} title="粗体" className="icon-btn"><Bold size={13} /></button>
                <button onClick={() => editorRef.current?.wrapSelection('*', '*')} title="斜体" className="icon-btn"><Italic size={13} /></button>
                <button onClick={() => editorRef.current?.wrapSelection('==', '==')} title="高亮" className="icon-btn text-[11px] font-bold">H</button>
                <button onClick={() => editorRef.current?.insertText('\n## 二级标题\n')} title="插入二级标题" className="icon-btn"><Heading1 size={14} /></button>
                <button onClick={() => editorRef.current?.wrapSelection('`', '`')} title="行内代码" className="icon-btn"><Code2 size={13} /></button>
                <button onClick={() => editorRef.current?.wrapSelection('[', '](https://example.com)')} title="超链接" className="icon-btn"><Link2 size={13} /></button>
                <button onClick={() => editorRef.current?.insertText('\n- 列表项\n')} title="无序列表" className="icon-btn"><List size={14} /></button>
                <button onClick={() => editorRef.current?.insertText('\n| 列1 | 列2 | 列3 |\n|---|---|---|\n| 内容 | 内容 | 内容 |\n')} title="表格" className="icon-btn"><Table size={13} /></button>
                <button onClick={() => editorRef.current?.insertText('\n> 引用内容\n')} title="引用块" className="icon-btn"><Quote size={13} /></button>
                <div className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />
                <button onClick={handlePasteClipboard} title="从剪贴板读取" className="icon-btn"><Clipboard size={13} /></button>
                <button onClick={() => { navigator.clipboard?.writeText(markdown).then(() => notify('success', '已复制全部内容')); }} title="复制全部内容" className="icon-btn"><Copy size={13} /></button>
                <button onClick={() => { pushHistory(markdown, fileName); setMarkdown(''); }} title="清空编辑器（自动保存历史快照）" className="icon-btn hover:text-red-500"><Trash2 size={13} /></button>

                <div className="relative">
                  <button onClick={() => setShowSampleMenu((v) => !v)} className="icon-btn px-1.5 text-xs font-medium text-blue-600 dark:text-blue-400" title="示例文档">
                    <BookOpen size={13} className="mr-1 inline" />示例 <ChevronDown size={10} className="inline" />
                  </button>
                  {showSampleMenu && (
                    <div data-menu-dropdown="sample" className="absolute left-0 top-full z-50 mt-1 w-52 max-w-[85vw] rounded-lg border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-1 shadow-lg">
                      {EXAMPLE_DOCS.map((d, i) => (
                        <button key={i} onClick={() => { pushHistory(markdown, fileName); setMarkdown(d.get()); setFileName(d.label + '.md'); setShowSampleMenu(false); notify('success', '已载入示例：' + d.label); }} className="w-full rounded-md px-3 py-2 text-left text-xs hover:bg-[var(--hover-bg)]">{d.label}</button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative ml-auto">
                  <button onClick={() => { setHistoryList(getHistory()); setShowHistory((v) => !v); }} title="本地历史记录" className="icon-btn"><History size={14} /></button>
                  {showHistory && (
                    <div data-menu-dropdown="history" className="absolute right-0 top-full z-50 mt-1 max-h-80 w-72 max-w-[88vw] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] p-2 shadow-xl">
                      <div className="flex items-center justify-between px-2 py-1.5 text-xs font-semibold">
                        <span>本地历史快照 ({historyList.length})</span>
                        <button onClick={() => { clearHistory(); setHistoryList([]); }} className="text-[11px] font-normal text-red-500 hover:underline">清空</button>
                      </div>
                      {historyList.length === 0 ? <div className="py-6 text-center text-xs text-[var(--text-muted)]">暂无历史快照</div> : historyList.map((h) => (
                        <button key={h.id} onClick={() => { setMarkdown(h.text); setShowHistory(false); notify('success', '已恢复历史版本'); }} className="block w-full rounded-lg px-2.5 py-2 text-left hover:bg-[var(--hover-bg)]">
                          <div className="truncate text-xs font-medium">{h.name}</div>
                          <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">{new Date(h.timestamp).toLocaleString('zh-CN')} · {h.text.length} 字符</div>
                        </button>
                      ))}
                      <div className="mt-2 border-t border-[var(--border-subtle)] px-2 pt-2">
                        <button onClick={() => { setShowAboutModal(true); setShowHistory(false); }} data-testid="about-licenses-btn" className="mb-1 w-full rounded-md py-1.5 text-[11px] text-[var(--text-muted)] hover:bg-[var(--hover-bg)]">关于 MD Studio 与开源许可</button>
                        <button onClick={() => { if (confirm('确定清除本地草稿、历史记录、自定义模板和偏好设置吗？当前编辑器内容不受影响。')) { clearAllLocalData(); notify('info', '本地存储数据已清理'); setShowHistory(false); } }} className="w-full rounded-md py-1.5 text-[11px] text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30">清理全部本地数据</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-hidden">
                <MarkdownEditor
                  ref={editorRef}
                  value={markdown}
                  onChange={setMarkdown}
                  dark={uiTheme === 'dark'}
                  onCursorLine={setCursorLine}
                  onInsertImageDataUrl={(dataUrl) => {
                    const alt = '粘贴图片 ' + new Date().toLocaleTimeString('zh-CN', { hour12: false });
                    editorRef.current?.insertText('\n![' + alt + '](' + dataUrl + ')\n');
                    notify('success', '已将剪贴板图片内嵌插入到文档中');
                  }}
                  onScrollFraction={(frac) => {
                    if (Date.now() < editorProgScrollUntilRef.current) return;
                    if (syncScrollEnabled && viewMode === 'split') setEditorSyncFrac(frac);
                  }}
                />
              </div>
            </section>
            {!isMobileLayout && viewMode === 'split' && <div onMouseDown={(e) => startDrag('left', e)} className="group relative z-20 w-1.5 shrink-0 cursor-col-resize bg-transparent transition-colors hover:bg-blue-400/40" title="拖动调整编辑器宽度" />}
          </>
        )}

        {effectivePreviewOpen && (
          <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#eef0f4]">
            <div data-testid="preview-toolbar" className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--panel-bg)] px-2 py-1.5 sm:px-3">
              <div className="flex min-w-0 items-center gap-1.5 text-xs sm:gap-2">
                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold"><Eye size={13} className="text-blue-600" /><span className="hidden sm:inline">实时排版预览</span><span className="sm:hidden">预览</span></span>
                <span className="max-w-[96px] truncate rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 sm:max-w-none">{currentTemplateName}</span>
                <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">{settings.pageSize} · {settings.orientation === 'landscape' ? '横向' : '纵向'}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-[var(--text-muted)] sm:gap-2">
                {!isMobileLayout && (
                  <button onClick={() => setSyncScrollEnabled((v) => !v)} title="编辑器与预览滚动联动" className={'whitespace-nowrap rounded-md px-2 py-0.5 ' + (syncScrollEnabled ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/40' : 'bg-[var(--hover-bg)]')}>滚动联动</button>
                )}
                <select
                  value={previewZoomSelect}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPreviewZoomSelect(v);
                    if (v === 'fit') { setPreviewZoom('fit'); setFitNonce((n) => n + 1); }
                    else setPreviewZoom(Number(v));
                  }}
                  aria-label="预览缩放"
                  title="预览缩放不影响导出文档字号与纸张"
                  className="max-w-[128px] rounded-md border border-[var(--border-subtle)] bg-[var(--input-bg)] px-1.5 py-0.5 text-[11px] sm:max-w-none"
                >
                  <option value="fit">适应窗口宽度</option>
                  {[0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2].map((z) => <option key={z} value={String(z)}>{Math.round(z * 100)}%</option>)}
                </select>
                {!isMobileLayout && previewZoomSelect !== 'fit' && previewZoomSelect !== '1' && (
                  <button onClick={() => { setPreviewZoom(1); setPreviewZoomSelect('1'); }} className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 hover:text-blue-600" title="恢复 100%">100%</button>
                )}
                {!isMobileLayout && <button onClick={quickDownloadMarkdown} className="hidden hover:text-blue-600 sm:inline">快速保存 .md (Ctrl+S)</button>}
              </div>
            </div>
            <div className="min-h-0 flex-1">
              <PreviewPane
                markdown={markdown}
                settings={settings}
                templateId={templateId}
                syncFraction={editorSyncFrac}
                syncEnabled={syncScrollEnabled}
                fitNonce={fitNonce}
                images={images}
                zoom={previewZoom}
                onScrollFraction={(frac) => {
                  if (!syncScrollEnabled || viewMode !== 'split') return;
                  const edView = editorRef.current?.getView();
                  if (!edView) return;
                  const sc = edView.scrollDOM;
                  const max = sc.scrollHeight - sc.clientHeight;
                  if (max > 0) {
                    editorProgScrollUntilRef.current = Date.now() + 200;
                    sc.scrollTop = frac * max;
                  }
                }}
              />
            </div>
          </main>
        )}

        {effectiveRightOpen && (
          <>
            {!isMobileLayout && <div onMouseDown={(e) => startDrag('right', e)} className="group relative z-20 w-1.5 shrink-0 cursor-col-resize bg-transparent transition-colors hover:bg-blue-400/40" title="拖动调整设置面板宽度" />}
            <aside style={{ width: isMobileLayout ? '100%' : rightWidth }} className="w-full flex-1 shrink-0 overflow-hidden border-l border-[var(--border-subtle)] lg:w-auto lg:flex-none">
              <SettingsPanel
                templateId={templateId}
                settings={settings}
                customTemplates={customTemplates}
                targetFormat={targetFormat}
                onSelectTemplate={selectTemplate}
                onChange={updateSettings}
                onReset={resetSettings}
                onSaveTemplate={(name) => {
                  const tpl: SavedTemplate = { id: 'custom-' + Date.now(), name, basedOn: templateId, settings: { ...settings }, createdAt: new Date().toISOString() };
                  setCustomTemplates(saveCustomTemplate(tpl));
                  notify('success', '个人模板「' + name + '」已保存到本地');
                }}
                onDeleteTemplate={(id) => setCustomTemplates(deleteCustomTemplate(id))}
              />
            </aside>
          </>
        )}
      </div>

      {isMobileLayout && (
        <nav className="flex shrink-0 items-center gap-1 border-t border-[var(--border-subtle)] bg-[var(--panel-bg)] px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5" aria-label="移动端主操作">
          <div className="flex min-w-0 flex-1 items-center justify-around rounded-lg bg-[var(--panel-subtle)] p-0.5">
            {([['edit', '编辑', PenLine], ['preview', '预览', Eye], ['settings', '排版', SlidersHorizontal]] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                data-testid={`mobile-tab-${key}`}
                onClick={() => { setMobileTab(key); setShowMoreMenu(false); }}
                className={`flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-[11px] font-medium whitespace-nowrap ${mobileTab === key ? 'bg-[var(--panel-bg)] text-blue-600 shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
          <button onClick={() => openExportDialog()} data-testid="mobile-export-btn" className="flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white shadow-sm">
            <Download size={15} /> 导出
          </button>
        </nav>
      )}

      {isMobileLayout ? (
        mobileTab !== 'preview' ? (
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--panel-bg)] px-3 py-1 text-[10.5px] text-[var(--text-muted)]">
            <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
              <span>字数 {stats.words.toLocaleString()}</span>
              <span>· {stats.minutes} 分钟</span>
              {lastFormatBackup !== null && (
                <button onClick={undoSmartFormat} className="flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"><Undo2 size={10} />撤销排版</button>
              )}
            </div>
            <button
              onClick={() => setShowMathInspector(true)}
              data-testid="math-inspector-btn"
              title="点击打开公式检查器"
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[var(--hover-bg)] px-2 py-0.5"
            >
              <ShieldCheck size={11} className={mathSummary.failed ? 'text-red-500' : 'text-emerald-600'} />
              公式 {mathSummary.total}{mathSummary.failed ? ` · ${mathSummary.failed} 失败` : ''}
            </button>
          </footer>
        ) : null
      ) : (
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--panel-bg)] px-3.5 py-1.5 text-[11px] text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>第 {cursorLine} 行</span>
          <span>字数 <strong className="font-semibold text-[var(--text-primary)]">{stats.words.toLocaleString()}</strong></span>
          <span>字符 <strong className="font-semibold text-[var(--text-primary)]">{stats.chars.toLocaleString()}</strong></span>
          <span>预计阅读 {stats.minutes} 分钟</span>
          {lastFormatBackup !== null && (
            <button onClick={undoSmartFormat} className="flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200"><Undo2 size={11} /> 撤销智能排版</button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="hidden md:inline">{saveState}</span>
          <button
            onClick={() => setShowMathInspector(true)}
            data-testid="math-inspector-btn"
            title="点击打开公式检查器（查看解析状态与兼容性提示并定位源码）"
            className="flex items-center gap-1 rounded-md bg-[var(--hover-bg)] px-2 py-0.5 hover:text-blue-600"
          >
            <ShieldCheck size={12} className={mathSummary.failed ? 'text-red-500' : 'text-emerald-600'} />
            公式 {mathSummary.total} 个 · {mathSummary.ok} 可解析 · {mathSummary.warnings ? `其中 ${mathSummary.warnings} 条兼容提示 · ` : ''}{mathSummary.failed} 失败
          </button>
          <span>模板：<strong className="font-medium text-[var(--text-primary)]">{currentTemplateName}</strong></span>
          <span className="flex items-center gap-1.5">
            <span className={'h-1.5 w-1.5 rounded-full ' + (isOffline || health?.ok ? 'bg-emerald-500' : health?.ok === false ? 'bg-red-500' : 'bg-amber-400')} />
            {isOffline ? caps.label + '（无需后端，全部本地运行）' : health?.ok ? (runtimeMode === 'desktop-webview' ? 'Windows 桌面版 · 原生另存为已启用' : '本地引擎就绪（Pandoc / Chromium）') : health?.ok === false ? <span className="text-red-500">后端未连接（请运行 start.bat 启动本地服务）</span> : '正在检测后端引擎…'}
          </span>
        </div>
      </footer>
      )}

      {smartResult && <SmartFormatModal before={smartResult.before} result={smartResult.result} onApply={applySmartFormat} onClose={() => setSmartResult(null)} />}
      {showMathInspector && <MathInspectorModal markdown={markdown} onGoToLine={(line) => { setMobileTab('edit'); setViewMode('edit'); editorRef.current?.goToLine(line); }} onClose={() => setShowMathInspector(false)} />}
      {showAboutModal && (
        <div className="fixed inset-0 z-[2500] flex items-center justify-center bg-black/40 p-4" onClick={() => setShowAboutModal(false)}>
          <div ref={aboutDialogRef} role="dialog" aria-modal="true" aria-labelledby="about-dialog-title" tabIndex={-1} className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--panel-bg)] shadow-2xl outline-none" onClick={(e) => e.stopPropagation()} data-testid="about-licenses-modal">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div>
                <h2 id="about-dialog-title" className="text-sm font-bold">MD Studio {MD_STUDIO_VERSION_LABEL}</h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">Markdown 智能文档工坊 · 单文件本地运行</p>
              </div>
              <button onClick={() => setShowAboutModal(false)} className="rounded-lg p-1.5 hover:bg-[var(--hover-bg)]" aria-label="关闭关于窗口"><X size={16} /></button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs leading-relaxed">
              <p className="text-[var(--text-primary)]">“你的文档，留在你的设备。” 本工具所有核心 Markdown 解析、公式、图表与文档生成均在当前浏览器本地完成，不上传文档、不依赖云端转换服务。</p>
              <p className="text-xs text-[var(--text-muted)]">作者：<strong className="text-[var(--text-primary)]">{MD_STUDIO_AUTHOR}</strong></p>
              <div className="rounded-xl bg-[var(--panel-subtle)] p-3 text-[11px] text-[var(--text-muted)]">
                <div>软件许可证：<strong>{PROJECT_LICENSE_NAME}</strong>（GNU General Public License v3，完整文本见发行页 LICENSE 或仓库 LICENSE 文件）。</div>
                <div className="mt-1">第三方版权声明与许可证全文已内嵌于本文件 HTML 的非执行数据块 <code>#mdstudio-third-party-notices</code> 中。内嵌 KaTeX 字体采用 SIL OFL 1.1（保留字体名称 KaTeX_*），mhchem 采用 Apache-2.0。</div>
              </div>
              {noticeGroups.map((g) => (
                <div key={g.label}>
                  <div className="mb-1.5 font-semibold text-[var(--text-primary)]">{g.label}（{g.items.length} 项）</div>
                  <div className="rounded-xl border border-[var(--border-subtle)] p-2.5 font-mono text-[11px] text-[var(--text-muted)] leading-5">
                    {g.items.map((i) => `${i.name}${i.version ? ' @' + i.version : ''}`).join('、')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {showExport && (
        <ExportModal
          markdown={markdown} settings={settings} templateId={templateId} images={images} filesToken={filesToken}
          fileName={fileName} initialFormat={exportInitialFormat} onTargetFormatChange={setTargetFormat}
          onClose={() => setShowExport(false)} onNotify={notify}
          exportPurpose={exportPurpose} mobilePdfPreset={mobilePdfPreset} mobileFontSize={mobileFontSize}
          onChangeLayoutPrefs={(patch) => {
            if (patch.exportPurpose) setExportPurpose(patch.exportPurpose);
            if (patch.mobilePdfPreset) setMobilePdfPreset(patch.mobilePdfPreset);
            if (patch.mobileFontSize) setMobileFontSize(patch.mobileFontSize);
          }}
          onOpenBatch={(formats) => { setBatchInitialFormats(formats); setBatchPresetItems(undefined); setShowBatch(true); }}
        />
      )}
      {showBatch && (
        <BatchPanel
          key={batchPresetItems ? batchPresetItems.length : 'empty'}
          initialFormats={batchInitialFormats}
          initialItems={batchPresetItems}
          currentMarkdown={markdown}
          currentName={fileName.replace(/\.(md|markdown|txt)$/i, '')}
          settings={settings}
          images={images}
          onClose={() => setShowBatch(false)}
          onNotify={notify}
        />
      )}

      <div className="pointer-events-none fixed bottom-14 right-3 z-[3000] flex w-[calc(100vw-24px)] max-w-sm flex-col gap-2 sm:right-4">
        {toasts.map((t) => (
          <div key={t.id} className={'pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs shadow-lg backdrop-blur-md ' + (t.type === 'success' ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-100' : t.type === 'error' ? 'border-red-200 bg-red-50/95 text-red-900 dark:border-red-800 dark:bg-red-950/95 dark:text-red-100' : 'border-blue-200 bg-white/95 text-slate-800 dark:border-blue-800 dark:bg-slate-900/95 dark:text-slate-100')}>
            {t.type === 'success' ? <Check size={15} className="mt-0.5 shrink-0 text-emerald-600" /> : t.type === 'error' ? <AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-500" /> : <Sparkles size={15} className="mt-0.5 shrink-0 text-blue-500" />}
            <span className="flex-1 leading-relaxed">{t.text}</span>
            <button onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} className="opacity-60 hover:opacity-100"><X size={13} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
