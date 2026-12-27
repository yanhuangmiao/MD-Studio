import React, { useMemo } from 'react';
import { getTemplate } from '../lib/templates';

/**
 * Lightweight CSS/SVG template thumbnail. Uses each template's real settings (fonts, accent swatch,
 * background, heading weight, alignment, indent, paper orientation) without mounting an editor or iframe.
 */
export default function TemplateThumb({ templateId, compact = false }: { templateId: string; compact?: boolean }) {
  const tpl = getTemplate(templateId);
  const s = tpl.settings;
  const style = useMemo(() => {
    const bg = (s.backgroundColor as string) || tpl.swatch[0];
    const text = (s.textColor as string) || tpl.swatch[1];
    const accent = tpl.swatch[2] || '#3b82f6';
    const headingFont = (s.headingFont as string) || '"Microsoft YaHei", sans-serif';
    const bodyFont = (s.bodyFont as string) || 'SimSun, serif';
    const lh = (s.lineHeight as number) || 1.7;
    const isDark = ['dark', 'tech-blue'].includes(tpl.id) || tpl.id === 'dark';
    const lineCol = isDark ? 'rgba(255,255,255,.28)' : 'rgba(17,24,39,.18)';
    return { bg, text, accent, headingFont, bodyFont, lh, isDark, lineCol };
  }, [tpl.id, tpl.swatch, tpl.settings]);

  const gov = tpl.id === 'gongwen';
  const mag = tpl.id === 'magazine';
  const book = tpl.id === 'book' || tpl.id === 'academic';
  const dark = tpl.id === 'dark';

  return (
    <svg viewBox="0 0 120 76" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="120" height="76" fill={style.bg} />
      <rect x="0.5" y="0.5" width="119" height="75" fill="none" stroke={dark ? 'rgba(255,255,255,.12)' : 'rgba(100,116,139,.18)'} strokeWidth="1" />
      {gov ? (
        <>
          <text x="60" y="18" textAnchor="middle" fontSize="9" fontWeight="700" fill="#c81e1e">公文标题示例</text>
          <line x1="14" y1="22" x2="106" y2="22" stroke="#c81e1e" strokeWidth="1.2" />
          {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="16" y1={29 + i * 7} x2={i % 2 ? 98 : 104} y2={29 + i * 7} stroke={style.lineCol} strokeWidth="2.2" />)}
        </>
      ) : dark ? (
        <>
          <rect x="8" y="8" width="104" height="12" rx="2" fill="#1e293b" />
          <rect x="12" y="12" width="38" height="3.5" fill="#60a5fa" />
          <text x="12" y="34" fontSize="8" fontWeight="700" fill="#e2e8f0"># 深色代码主题</text>
          <rect x="10" y="40" width="100" height="26" rx="3" fill="#0d1117" />
          <rect x="15" y="45" width="42" height="2.5" fill="#79c0ff" />
          <rect x="15" y="51" width="65" height="2.5" fill="#a5d6ff" />
          <rect x="15" y="57" width="30" height="2.5" fill="#7ee787" />
        </>
      ) : mag ? (
        <>
          <rect x="10" y="9" width="56" height="3" fill={style.accent} />
          <text x="10" y="25" fontSize="13" fontWeight="800" fill={style.text} style={{ fontFamily: style.headingFont }}>专题大标题</text>
          <rect x="10" y="32" width="44" height="30" fill={style.accent} opacity="0.22" />
          {[0, 1, 2, 3].map((i) => <line key={i} x1="60" y1={36 + i * 7} x2="110" y2={36 + i * 7} stroke={style.lineCol} strokeWidth="2.5" />)}
          <line x1="10" y1="67" x2="110" y2="67" stroke={style.accent} strokeWidth="1.2" />
        </>
      ) : (
        <>
          <rect x="10" y="10" width={tpl.id === 'minimal' ? 52 : 62} height={compact ? 5 : 6} rx="1" fill={style.text} />
          {tpl.id === 'github' || tpl.id === 'minimal' ? <line x1="10" y1="21" x2="110" y2="21" stroke={style.accent} strokeWidth="1.3" /> : null}
          <rect x="10" y="24" width="3" height="14" fill={tpl.id === 'notion' ? style.text : style.accent} />
          <rect x="13" y="24" width="24" height="14" fill={style.accent} opacity={tpl.id === 'notion' ? '0.45' : '0.14'} />
          <line x1="18" y1="29" x2="32" y2="29" stroke={tpl.id === 'notion' ? style.text : style.accent} strokeWidth="2" />
          <line x1="18" y1="34" x2="34" y2="34" stroke={style.lineCol} strokeWidth="2" />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={s.indent ? 16 : 10} y1={44 + i * 6.5} x2={i === 3 ? 86 : 110} y2={44 + i * 6.5} stroke={style.lineCol} strokeWidth="2.2" />)}
          {tpl.id === 'tech' || tpl.id === 'business' ? <rect x="10" y="2" width="100" height="3" fill={tpl.id === 'tech' ? '#2563eb' : style.accent} /> : null}
          {book ? <text x="60" y="73" textAnchor="middle" fontSize="5" fill={style.lineCol}>· 1 ·</text> : null}
        </>
      )}
    </svg>
  );
}
