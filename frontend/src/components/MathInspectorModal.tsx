import React, { useMemo, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, MapPin } from 'lucide-react';
import { analyzeMath } from '../lib/mathEngine';
import { useDialogA11y } from './useDialogA11y';

interface Props {
  markdown: string;
  onGoToLine: (line: number) => void;
  onClose: () => void;
}

export default function MathInspectorModal({ markdown, onGoToLine, onClose }: Props) {
  const summary = useMemo(() => analyzeMath(markdown), [markdown]);
  const dialogRef = useDialogA11y(onClose);
  const [filter, setFilter] = useState<'all' | 'issue'>('issue');
  const list = filter === 'issue'
    ? summary.items.filter((i) => i.status === 'error' || i.compat !== 'native' || i.overflowRisk)
    : summary.items;

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="math-dialog-title" tabIndex={-1} className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl outline-none dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-6">
          <div>
            <h2 id="math-dialog-title" className="text-base font-bold">数学公式检查器</h2>
            <p className="mt-1 text-xs text-slate-500">
              公式 {summary.total} 个 · {summary.ok} 个可渲染 · {summary.warnings} 个兼容性提示 · {summary.failed} 个解析失败
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="关闭公式检查窗口"><X size={20} /></button>
        </div>
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200 sm:px-6">
          提示：「解析正常」仅表示当前渲染引擎能处理该语法，不代表公式的数学含义经过证明。带「Word 兼容提示」的公式在离线版 Word 中可能保留源码，在桌面版中优先原生 OMML、必要时高清图降级。
        </div>
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800 sm:px-6">
          <button onClick={() => setFilter('issue')} className={`rounded-lg px-3 py-1.5 font-medium ${filter === 'issue' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>仅看异常与提示</button>
          <button onClick={() => setFilter('all')} className={`rounded-lg px-3 py-1.5 font-medium ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>查看全部公式</button>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto p-4 sm:p-6">
          {list.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">当前筛选条件下没有异常或兼容性提示的公式。</div>
          ) : list.map((item) => (
            <div key={item.id} className={`rounded-xl border p-3 text-xs ${item.status === 'error' ? 'border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/20' : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.status === 'error' ? <AlertTriangle size={15} className="text-red-500" /> : item.compat === 'native' ? <CheckCircle2 size={15} className="text-emerald-600" /> : <AlertTriangle size={15} className="text-amber-500" />}
                  <span className="font-semibold">#{item.index} · 第 {item.line} 行</span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item.delimiter}</span>
                  {item.overflowRisk && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">超宽/超高风险</span>}
                  {item.degraded && <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] text-purple-800">降级显示</span>}
                </div>
                <button
                  onClick={() => { onGoToLine(item.line); onClose(); }}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                >
                  <MapPin size={11} /> 定位到源码
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-white/80 p-2 font-mono text-[11px] text-slate-800 dark:bg-slate-900/80 dark:text-slate-200">{item.tex}</pre>
              {item.error && <div className="mt-1.5 text-red-600 dark:text-red-400">失败原因：{item.error}</div>}
              {item.notes.length > 0 && <ul className="mt-1.5 space-y-0.5 text-amber-700 dark:text-amber-300">{item.notes.map((n, i) => <li key={i}>• {n}</li>)}</ul>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
