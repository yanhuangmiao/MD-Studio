import React, { useMemo } from 'react';
import * as Diff from 'diff';
import { X, Check, AlertTriangle, Sparkles, Undo2, FileDiff } from 'lucide-react';
import { SmartFormatResult } from '../lib/smartFormat';
import { useDialogA11y } from './useDialogA11y';

interface Props {
  before: string;
  result: SmartFormatResult;
  onApply: (newText: string, newTitle?: string | null) => void;
  onClose: () => void;
}

export default function SmartFormatModal({ before, result, onApply, onClose }: Props) {
  const diffParts = useMemo(() => Diff.diffLines(before, result.text), [before, result.text]);
  const dialogRef = useDialogA11y(onClose);
  const addCount = diffParts.filter((d) => d.added).reduce((s, d) => s + (d.count || 0), 0);
  const delCount = diffParts.filter((d) => d.removed).reduce((s, d) => s + (d.count || 0), 0);
  const unchanged = before === result.text;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="smart-format-dialog-title" tabIndex={-1} className="flex h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white text-slate-800 shadow-2xl outline-none dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white"><Sparkles size={18} /></div>
            <div>
              <h2 id="smart-format-dialog-title" className="text-base font-bold">智能排版 · 差异预览</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">本地规则处理 · 不修改代码块、数学公式或正文语义 · 应用后可随时撤销</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label="关闭智能排版预览"><X size={20} /></button>
        </div>

        <div className="grid max-h-[210px] shrink-0 grid-cols-1 gap-3 overflow-y-auto border-b border-slate-200 bg-slate-50 p-4 md:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">已自动执行的修复 ({result.changes.length})</div>
            {result.changes.length ? (
              <ul className="space-y-1.5">
                {result.changes.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                    <span>{c.description}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-slate-400">未检测到需要自动修复的格式问题。</p>}
            <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-200" /> 新增 {addCount} 行</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-200" /> 移除 {delCount} 行</span>
              {result.title && <span>识别主标题：「{result.title.slice(0, 18)}」</span>}
            </div>
          </div>
          <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle size={14} /> 需人工确认的建议（未擅自改动）
            </div>
            {result.suggestions.length ? (
              <ul className="space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
                {result.suggestions.map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            ) : <p className="text-xs text-amber-700/70 dark:text-amber-300/60">无异常符号或未闭合结构提示。</p>}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed">
          {unchanged ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <FileDiff size={36} className="mb-3 opacity-50" />
              文本已经很规范，没有需要自动修改的地方
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800">
              {diffParts.map((part, idx) => {
                if (!part.added && !part.removed) {
                  return <div key={idx} className="whitespace-pre-wrap px-4 py-1 text-slate-600 dark:text-slate-300">{part.value.replace(/\n$/, '')}</div>;
                }
                return (
                  <pre key={idx} className={`m-0 overflow-x-auto whitespace-pre-wrap px-4 py-1.5 ${part.added ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-red-50 text-red-800 line-through decoration-red-300 dark:bg-red-950/40 dark:text-red-200'}`}>
                    {part.added ? '+ ' : '- '}{part.value.replace(/\n$/, '')}
                  </pre>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <Undo2 size={14} /> 提示：应用后可使用 Ctrl+Z 或底部状态栏「撤销智能排版」一键还原
          </span>
          <div className="flex items-center gap-2.5">
            <button onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">取消</button>
            <button
              disabled={unchanged}
              onClick={() => onApply(result.text, result.title)}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check size={15} /> {unchanged ? '无需修改' : '确认应用智能排版'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
