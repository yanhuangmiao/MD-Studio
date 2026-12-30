import React, { useState } from 'react';
import { Check, RotateCcw, Save, Trash2, Bookmark } from 'lucide-react';
import { TEMPLATES, getTemplate } from '../lib/templates';
import TemplateThumb from './TemplateThumb';
import { ExportFormat, SavedTemplate, StyleSettings } from '../lib/types';

interface Props {
  templateId: string;
  settings: StyleSettings;
  customTemplates: SavedTemplate[];
  targetFormat: ExportFormat;
  onSelectTemplate: (id: string, settings?: StyleSettings) => void;
  onChange: (patch: Partial<StyleSettings>) => void;
  onReset: () => void;
  onSaveTemplate: (name: string) => void;
  onDeleteTemplate: (id: string) => void;
}

const BODY_FONTS = [
  { label: '思源宋体 / 宋体（衬线）', value: '"Noto Serif SC", "Source Han Serif SC", "SimSun", serif' },
  { label: '思源黑体 / 微软雅黑（无衬线）', value: '"Noto Sans SC", "Microsoft YaHei", sans-serif' },
  { label: '微软雅黑', value: '"Microsoft YaHei", "Noto Sans SC", sans-serif' },
  { label: '宋体（SimSun）', value: 'SimSun, "Songti SC", serif' },
  { label: '仿宋（FangSong · 公文常用）', value: 'FangSong, STFangsong, serif' },
  { label: '楷体（KaiTi）', value: 'KaiTi, STKaiti, serif' },
  { label: '黑体（SimHei）', value: 'SimHei, sans-serif' },
  { label: 'Times New Roman + 宋体', value: '"Times New Roman", SimSun, serif' },
];

const FONT_REASON: Partial<Record<ExportFormat, string>> = {
  md: '原始 Markdown 文件仅保存纯文本源码，不应用字体与页面排版样式。',
  txt: 'TXT 纯文本不包含字体和页面格式信息，排版样式不会写入导出文件。',
  'md-clean': '美化后的 Markdown 仅整理源码结构，页面排版设置不会写入文件。',
  tex: 'LaTeX 使用独立排版宏包，网页字体与背景设置不适用（可在 .tex 中自行配置）。',
  rtf: 'RTF 导出由 Pandoc 原生引擎处理，主要支持基础字体与段落样式。',
  html: '自定义参数会在导出 HTML 时内嵌到样式表中。',
  pdf: 'PDF 完全应用全部页面与排版参数。',
  docx: 'Word 通过 Pandoc 参考模板写入标题层级、正文样式、页眉页脚与页码。',
  epub: 'EPUB 电子书支持正文基本排版，电子书阅读器可能覆盖字体设置。',
  png: '长图导出完整保留当前预览视觉样式。',
  jpg: '长图导出完整保留当前预览视觉样式。',
};

export default function SettingsPanel({
  templateId, settings, customTemplates, targetFormat, onSelectTemplate, onChange, onReset, onSaveTemplate, onDeleteTemplate,
}: Props) {
  const [tab, setTab] = useState<'templates' | 'font' | 'para' | 'page' | 'content'>('templates');
  const [tplName, setTplName] = useState('');
  const isPlainTextFormat = targetFormat === 'txt' || targetFormat === 'md' || targetFormat === 'md-clean';

  return (
    <div className="flex h-full flex-col bg-[var(--panel-bg)] text-[var(--text-primary)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
        <span className="text-xs font-semibold tracking-wide">排版与导出设置</span>
        <button onClick={onReset} title="恢复当前模板默认参数" className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]">
          <RotateCcw size={12} /> 恢复默认
        </button>
      </div>

      <div className="grid grid-cols-5 border-b border-[var(--border-subtle)] bg-[var(--panel-subtle)] px-1 pt-1">
        {([['templates', '模板'], ['font', '字体'], ['para', '段落'], ['page', '页面'], ['content', '内容']] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-t-md py-2 text-xs font-medium transition-colors ${tab === key ? 'bg-[var(--panel-bg)] text-blue-600 shadow-[0_-1px_0_var(--border-subtle)_inset]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {isPlainTextFormat && tab !== 'templates' && (
        <div className="mx-3 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
          <strong>当前导出格式说明：</strong>{FONT_REASON[targetFormat]}
        </div>
      )}

      <div className={`flex-1 overflow-y-auto p-3.5 ${isPlainTextFormat ? 'opacity-50 pointer-events-none' : ''}`}>
        {tab === 'templates' && (
          <div className="space-y-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">内置专业模板（12 套）</div>
            <div className="grid grid-cols-2 gap-2.5">
              {TEMPLATES.map((t) => {
                return (
                  <button
                    key={t.id}
                    onClick={() => onSelectTemplate(t.id)}
                    className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all hover:-translate-y-0.5 ${templateId === t.id ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-sm' : 'border-[var(--border-subtle)] hover:border-blue-300'}`}
                  >
                    <div className="relative h-20 w-full overflow-hidden">
                      <TemplateThumb templateId={t.id} />
                      {templateId === t.id && (
                        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                          <Check size={12} />
                        </span>
                      )}
                    </div>
                    <div className="bg-[var(--panel-bg)] px-2.5 py-2">
                      <div className="text-xs font-semibold leading-tight">{t.name}</div>
                      <div className="mt-0.5 truncate text-[10px] text-[var(--text-muted)]">{t.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">个人模板</div>
              {customTemplates.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                  调好右侧字体/页面参数后，可保存为自己的模板复用
                </div>
              ) : (
                <div className="space-y-1.5">
                  {customTemplates.map((ct) => (
                    <div key={ct.id} className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-2.5 py-2">
                      <button onClick={() => onSelectTemplate(ct.basedOn, ct.settings)} className="flex items-center gap-2 text-xs font-medium hover:text-blue-600">
                        <Bookmark size={13} className="text-blue-500" /> {ct.name}
                      </button>
                      <button onClick={() => onDeleteTemplate(ct.id)} title="删除此个人模板" className="rounded p-1 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex gap-1.5">
                <input value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="个人模板名称" className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs outline-none focus:border-blue-400" />
                <button
                  onClick={() => { if (tplName.trim()) { onSaveTemplate(tplName.trim()); setTplName(''); } }}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Save size={12} /> 保存
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'font' && (
          <div className="space-y-3.5">
            <SelectField label="正文字体" value={settings.bodyFont} options={BODY_FONTS} onChange={(v) => onChange({ bodyFont: v })} />
            <SelectField label="标题字体" value={settings.headingFont} options={BODY_FONTS.map((b) => ({ ...b, value: b.value }))} onChange={(v) => onChange({ headingFont: v })} />
            <TextField label="英文字体" value={settings.latinFont} onChange={(v) => onChange({ latinFont: v })} placeholder="Times New Roman" />
            <TextField label="代码字体" value={settings.codeFont} onChange={(v) => onChange({ codeFont: v })} placeholder="Consolas" />
            <SliderField label="正文字号" value={settings.bodySize} min={12} max={24} step={0.5} unit="px" onChange={(v) => onChange({ bodySize: v })} />
            <SliderField label="一级标题字号" value={settings.h1Size} min={20} max={48} step={1} unit="px" onChange={(v) => onChange({ h1Size: v })} />
            <SliderField label="二级标题字号" value={settings.h2Size} min={16} max={36} step={1} unit="px" onChange={(v) => onChange({ h2Size: v })} />
            <SliderField label="三级标题字号" value={settings.h3Size} min={14} max={30} step={1} unit="px" onChange={(v) => onChange({ h3Size: v })} />
            <SliderField label="字重" value={settings.fontWeight} min={300} max={700} step={100} unit="" onChange={(v) => onChange({ fontWeight: v })} />
            <ColorField label="字体颜色" value={settings.textColor} onChange={(v) => onChange({ textColor: v })} />
            <SliderField label="字符间距" value={settings.letterSpacing} min={0} max={3} step={0.1} unit="px" onChange={(v) => onChange({ letterSpacing: v })} />
            <div className="rounded-lg bg-[var(--panel-subtle)] p-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              字体回退：系统会自动回退到已安装的中文字体。未安装“思源黑体/思源宋体”时自动使用微软雅黑或宋体显示。商业字体不会被非法打包。
            </div>
          </div>
        )}

        {tab === 'para' && (
          <div className="space-y-3.5">
            <SliderField label="行间距" value={settings.lineHeight} min={1.2} max={2.6} step={0.05} unit="倍" onChange={(v) => onChange({ lineHeight: v })} />
            <SliderField label="段前间距" value={settings.spaceBefore} min={0} max={30} step={1} unit="px" onChange={(v) => onChange({ spaceBefore: v })} />
            <SliderField label="段后间距" value={settings.spaceAfter} min={0} max={40} step={1} unit="px" onChange={(v) => onChange({ spaceAfter: v })} />
            <SliderField label="内容最大宽度" value={settings.maxWidth} min={520} max={1200} step={20} unit="px" onChange={(v) => onChange({ maxWidth: v })} />
            <SliderField label="正文字母与汉字字距" value={settings.letterSpacing} min={0} max={3} step={0.1} unit="px" onChange={(v) => onChange({ letterSpacing: v })} />
            <div>
              <div className="mb-1.5 text-xs font-medium">对齐方式</div>
              <div className="grid grid-cols-3 gap-2">
                {([['left', '左对齐'], ['justify', '两端对齐'], ['center', '居中']] as const).map(([val, label]) => (
                  <button key={val} onClick={() => onChange({ align: val })} className={`rounded-lg border px-2 py-1.5 text-xs ${settings.align === val ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' : 'border-[var(--border-subtle)]'}`}>{label}</button>
                ))}
              </div>
            </div>
            <ToggleField label="段落首行缩进 2 字符" checked={settings.indent} onChange={(v) => onChange({ indent: v })} hint="中文文档常用；关闭后按普通段落排版" />
            <ToggleField label="代码块长行自动换行" checked={settings.codeWrap} onChange={(v) => onChange({ codeWrap: v })} hint="防止导出 PDF 时代码超出页面右边界" />
            <div>
              <div className="mb-1.5 text-xs font-medium">代码配色主题</div>
              <div className="grid grid-cols-2 gap-2">
                {(['light', 'dark'] as const).map((theme) => (
                  <button key={theme} onClick={() => onChange({ codeTheme: theme })} className={`rounded-lg border px-3 py-2 text-xs font-medium ${settings.codeTheme === theme ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-[var(--border-subtle)]'}`} style={theme === 'dark' ? { background: settings.codeTheme === 'dark' ? '#1e293b' : undefined, color: settings.codeTheme === 'dark' ? '#e2e8f0' : undefined } : {}}>
                    {theme === 'light' ? '浅色代码主题' : '深色代码主题'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'page' && (
          <div className="space-y-3.5">
            <SelectField label="纸张尺寸" value={settings.pageSize} options={[
              { label: 'A4 标准纸张 (210×297mm)', value: 'A4' },
              { label: 'A3 大幅纸张 (297×420mm)', value: 'A3' },
              { label: 'Letter 美式信纸', value: 'Letter' },
              { label: '自定义尺寸 (mm)', value: 'custom' },
            ]} onChange={(v) => onChange({ pageSize: v as any })} />
            {settings.pageSize === 'custom' && (
              <div className="grid grid-cols-2 gap-2.5">
                <NumberField label="宽 (mm)" value={settings.customWidth} onChange={(v) => onChange({ customWidth: v })} min={50} max={1000} />
                <NumberField label="高 (mm)" value={settings.customHeight} onChange={(v) => onChange({ customHeight: v })} min={50} max={1500} />
              </div>
            )}
            <div>
              <div className="mb-1.5 text-xs font-medium">纸张方向</div>
              <div className="grid grid-cols-2 gap-2">
                {(['portrait', 'landscape'] as const).map((o) => (
                  <button key={o} onClick={() => onChange({ orientation: o })} className={`rounded-lg border py-1.5 text-xs ${settings.orientation === o ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' : 'border-[var(--border-subtle)]'}`}>{o === 'portrait' ? '纵向' : '横向'}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField label="上边距 (mm)" value={settings.marginTop} onChange={(v) => onChange({ marginTop: v })} min={5} max={80} />
              <NumberField label="下边距 (mm)" value={settings.marginBottom} onChange={(v) => onChange({ marginBottom: v })} min={5} max={80} />
              <NumberField label="左边距 (mm)" value={settings.marginLeft} onChange={(v) => onChange({ marginLeft: v })} min={5} max={80} />
              <NumberField label="右边距 (mm)" value={settings.marginRight} onChange={(v) => onChange({ marginRight: v })} min={5} max={80} />
            </div>
            <ColorField label="页面背景颜色" value={settings.backgroundColor} onChange={(v) => onChange({ backgroundColor: v })} />
            <TextField label="页眉文字（PDF/Word）" value={settings.headerText} onChange={(v) => onChange({ headerText: v })} placeholder="留空则不显示页眉" />
            <TextField label="页脚文字（PDF/Word）" value={settings.footerText} onChange={(v) => onChange({ footerText: v })} placeholder="如：内部资料 · 请勿外传" />
            <ToggleField label="显示页码" checked={settings.pageNumbers} onChange={(v) => onChange({ pageNumbers: v })} hint="Word 中以原生 PAGE 域写入，支持自动更新" />
            <TextField label="水印文字" value={settings.watermark} onChange={(v) => onChange({ watermark: v })} placeholder="如：内部资料（留空关闭）" />
            <ToggleField label="一级标题前自动分页" checked={settings.pageBreakBeforeH1} onChange={(v) => onChange({ pageBreakBeforeH1: v })} />
            <div className="rounded-lg bg-[var(--panel-subtle)] p-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              分页保护已内置：标题不单独留在页底、图片/短代码/公式避免跨页切割、长表格自动重复表头、正文控制孤行寡行。
              <br />「手机阅读」排版用途可在「导出」窗口中选择；开启后导出的 PDF/Word 会自动采用窄页面，不受此处 A4 尺寸限制。
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="space-y-3">
            <ToggleField label="生成封面" checked={settings.cover} onChange={(v) => onChange({ cover: v })} hint="独立封面页，包含标题、作者与日期" />
            {settings.cover && <TextField label="封面副标题" value={settings.subtitle} onChange={(v) => onChange({ subtitle: v })} placeholder="可选副标题" />}
            <ToggleField label="自动生成目录" checked={settings.toc} onChange={(v) => onChange({ toc: v })} hint="HTML/PDF 直接渲染目录；Word 插入可更新 TOC 域" />
            <SelectField label="目录层级" value={String(settings.tocDepth)} options={[{ label: '到二级标题 (H1-H2)', value: '2' }, { label: '到三级标题 (H1-H3)', value: '3' }, { label: '到四级标题 (H1-H4)', value: '4' }, { label: '全部六级标题', value: '6' }]} onChange={(v) => onChange({ tocDepth: Number(v) })} />
            <ToggleField label="标题自动编号（1 / 1.1 / 1.1.1）" checked={settings.headingNumbers} onChange={(v) => onChange({ headingNumbers: v })} />
            <ToggleField label="图片自动编号" checked={settings.figureNumbers} onChange={(v) => onChange({ figureNumbers: v })} />
            <ToggleField label="表格自动编号" checked={settings.tableNumbers} onChange={(v) => onChange({ tableNumbers: v })} />
            <ToggleField label="代码块显示行号" checked={settings.codeLineNumbers} onChange={(v) => onChange({ codeLineNumbers: v })} />
            <ToggleField label="显示文档日期" checked={settings.showDate} onChange={(v) => onChange({ showDate: v })} />
            <ToggleField label="显示文档统计（字数/阅读时长）" checked={settings.showStats} onChange={(v) => onChange({ showStats: v })} />
            <TextField label="作者信息" value={settings.author} onChange={(v) => onChange({ author: v })} placeholder="自动读取 YAML author 或手动填写" />
            <TextField label="自定义文档标题" value={settings.docTitle} onChange={(v) => onChange({ docTitle: v })} placeholder="留空则自动识别第一个一级标题" />
          </div>
        )}
      </div>
    </div>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: { label: string; value: string }[]; onChange: (v: string) => void }) {
  const inOptions = options.some((o) => o.value === value);
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium">{label}</span>
      <select value={inOptions ? value : '__custom__'} onChange={(e) => e.target.value !== '__custom__' && onChange(e.target.value)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs outline-none focus:border-blue-400">
        {!inOptions && <option value="__custom__">自定义（{value.slice(0, 16)}…）</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs outline-none focus:border-blue-400" />
    </label>
  );
}

function NumberField({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium">{label}</span>
      <input type="number" value={value} min={min} max={max} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs outline-none focus:border-blue-400" />
    </label>
  );
}

function SliderField({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs font-medium">
        <span>{label}</span>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">{value}{unit}</span>
      </div>
      <input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-blue-600" />
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] text-[var(--text-muted)]">{value}</span>
        <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#ffffff'} onChange={(e) => onChange(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent p-0.5" />
      </div>
    </div>
  );
}

function ToggleField({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-xs font-medium leading-snug">{label}</div>
        {hint && <div className="mt-0.5 text-[10.5px] leading-snug text-[var(--text-muted)]">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'left-4.5 translate-x-0.5' : 'left-0.5'}`} />
      </button>
    </div>
  );
}
