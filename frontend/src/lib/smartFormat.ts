import { protectCodeAndMath, analyzeMath } from './mathEngine';

export interface FormatChange {
  type: string;
  description: string;
  detail?: string;
}

export interface SmartFormatResult {
  text: string;
  changes: FormatChange[];
  suggestions: string[];
  title: string | null;
  hadOuterFence: boolean;
  hasToc: boolean;
}

export function unwrapOuterFence(text: string): { text: string; unwrapped: boolean } {
  const trimmed = text.trim();
  const m = trimmed.match(/^(`{3,}|~{3,})(?:markdown|md)?\s*\r?\n([\s\S]*?)\r?\n\1$/i);
  if (m) return { text: m[2], unwrapped: true };
  return { text, unwrapped: false };
}

function normalizeSpaces(text: string): string {
  return text
    .replace(/([\u4e00-\u9fff])([A-Za-z])/g, '$1 $2')
    .replace(/([A-Za-z])([\u4e00-\u9fff])/g, '$1 $2')
    .replace(/([\u4e00-\u9fff])(\d{4,})/g, '$1 $2');
}

function countTablePipes(line: string): number {
  const prot = protectCodeAndMath(line, { includeMath: true });
  const s = prot.text.replace(/\\\|/g, '');
  return (s.match(/\|/g) || []).length;
}

export function smartFormat(source: string): SmartFormatResult {
  const changes: FormatChange[] = [];
  const suggestions: string[] = [];
  // Never strip outer fences or delete content automatically inside smartFormat;
  // removing an AI outer ```markdown fence is a separate explicit user-confirmed action.
  let text = source.replace(/\r\n?/g, '\n');
  const unwrapped = unwrapOuterFence(text);
  const hadOuterFence = unwrapped.unwrapped;
  let outerWrapPrefix = '';
  let outerWrapSuffix = '';
  if (hadOuterFence) {
    suggestions.push('检测到整篇文档被 ```markdown 外层代码围栏包裹，可点击工具栏「移除外层围栏」在确认后单独移除（智能排版默认不删除围栏）。');
    // Format the inner content while preserving the outer fence lines verbatim (never silently delete user content).
    const leading = text.slice(0, text.search(/\S/));
    const trimmedInner = text.trim();
    const firstNl = trimmedInner.indexOf('\n');
    outerWrapPrefix = leading + trimmedInner.slice(0, firstNl + 1);
    const lastNl = trimmedInner.lastIndexOf('\n');
    outerWrapSuffix = trimmedInner.slice(lastNl);
    text = trimmedInner.slice(firstNl + 1, lastNl);
  }

  // Detect unclosed code fence before tokenization (unclosed fences are still protected up to EOF).
  let fenceOpenLine = -1;
  {
    let open = false, ch = '', len = 0;
    const origLines = text.split('\n');
    for (let i = 0; i < origLines.length; i++) {
      const m = origLines[i].match(/^[ \t]*(`{3,}|~{3,})(.*)$/);
      if (!m) continue;
      if (!open) { open = true; ch = m[1][0]; len = m[1].length; fenceOpenLine = i + 1; }
      else if (m[1][0] === ch && m[1].length >= len && m[2].trim() === '') { open = false; fenceOpenLine = -1; }
    }
  }

  const prot = protectCodeAndMath(text, { includeMath: true });
  const rawLines = prot.text.split('\n');
  const lines: string[] = [];
  let headingSpaceFixed = 0;
  let listIndentFixed = 0;
  let blankCollapsed = 0;
  let mixedSpacingFixed = 0;
  let headingNormalized = 0;
  const unclosedMathLines: number[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (/@@MDSP\d+@@/.test(line)) {
      lines.push(line);
      continue;
    }

    const singleDollars = (line.replace(/\$\$/g, '').match(/(?<!\\)\$/g) || []).length;
    const lineHasUnclosedMath = singleDollars % 2 === 1;
    if (lineHasUnclosedMath) unclosedMathLines.push(i + 1);

    let processed = line;
    const headingMatch = processed.match(/^(#{1,6})([^#\s].*)$/);
    if (headingMatch) {
      processed = `${headingMatch[1]} ${headingMatch[2]}`;
      headingSpaceFixed++;
    }
    const hTrim = processed.match(/^ {4,}(#{1,6}\s+.*)$/);
    if (hTrim && !/^( {4,})(?:[-*+]|\d+\.)/.test(processed)) {
      processed = hTrim[1];
      headingNormalized++;
    }
    const tightList = processed.match(/^( {0,16})([-*+]|\d+\.)([^\s\-.#*+\d][^\n]*)$/);
    if (tightList && !/^\d+\.$/.test(tightList[2] + tightList[3])) {
      processed = `${tightList[1]}${tightList[2]} ${tightList[3]}`;
      listIndentFixed++;
    }
    if (processed !== line && headingMatch && hTrim) headingNormalized++;
    const beforeTrailingHash = processed;
    processed = processed.replace(/^(#{1,6}\s+.*\S)\s+#+\s*$/, '$1');
    if (processed !== beforeTrailingHash) headingNormalized++;

    // Idempotent list indent: preserve 2-space levels; only normalize odd indentation to nearest lower even, cap 16.
    const listMatch = processed.match(/^( +)([-*+]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      const spaces = listMatch[1].length;
      let target = spaces % 2 === 1 ? spaces - 1 : spaces;
      if (target > 16) target = 16;
      if (target !== spaces) {
        processed = ' '.repeat(target) + listMatch[2] + ' ' + listMatch[3];
        listIndentFixed++;
      }
    }

    if (!lineHasUnclosedMath) {
      const segments = processed.split(/(@@MDSP\d+@@|`+[^`]*`+|https?:\/\/\S+|\[[^\]]*\]\([^)]*\)|<[^>]+>)/g);
      for (let s = 0; s < segments.length; s += 2) {
        const before = segments[s];
        segments[s] = normalizeSpaces(before);
        if (segments[s] !== before) mixedSpacingFixed++;
      }
      processed = segments.join('');
      if (/\S {3,}$/.test(processed)) processed = processed.replace(/\s+$/, '');
    }

    const prevIsTokenOrBlank = lines.length === 0 || lines[lines.length - 1].trim() === '' || /@@MDSP\d+@@/.test(lines[lines.length - 1]);
    const nextIsToken = i + 1 < rawLines.length && /@@MDSP\d+@@/.test(rawLines[i + 1]);
    if (processed.trim() === '' && !prevIsTokenOrBlank && !nextIsToken) {
      let prevBlank = 0;
      for (let j = lines.length - 1; j >= 0 && lines[j].trim() === ''; j--) prevBlank++;
      if (prevBlank >= 1) {
        blankCollapsed++;
        continue;
      }
    }
    if (processed.trim() === '') {
      // At most keep 2 consecutive blank lines
      let prevBlank = 0;
      for (let j = lines.length - 1; j >= 0 && lines[j].trim() === ''; j--) prevBlank++;
      if (prevBlank >= 2) { blankCollapsed++; continue; }
    }
    lines.push(processed);
  }

  let formatted = prot.restore(lines.join('\n'));

  if (fenceOpenLine > 0) {
    suggestions.push(`第 ${fenceOpenLine} 行开始的代码块未闭合。为避免误删正文，未自动补全围栏，代码块内部保持原文。`);
  }
  if (unclosedMathLines.length) {
    suggestions.push(`第 ${unclosedMathLines.slice(0, 10).join('、')} 行可能包含未闭合的 $ 公式分隔符，已跳过这些行的文本间距修改以保护公式。`);
  }

  const finalLines = formatted.split('\n');
  let tableFixes = 0;
  let inTableFence = false;
  for (let i = 0; i < finalLines.length - 1; i++) {
    if (/^\s*```/.test(finalLines[i])) { inTableFence = !inTableFence; continue; }
    if (inTableFence) continue;
    const header = finalLines[i].trim();
    const sep = finalLines[i + 1].trim();
    if (!header.includes('|') || !/^\|?[\s:|-]+\|[\s:|-]*$/.test(sep)) continue;
    const hCols = countTablePipes(header) - (header.startsWith('|') ? 1 : 0) - (header.endsWith('|') && !header.endsWith('\\|') ? 1 : 0) + 1;
    const sepCols = countTablePipes(sep) - (sep.startsWith('|') ? 1 : 0) - (sep.endsWith('|') && !sep.endsWith('\\|') ? 1 : 0) + 1;
    if (sepCols !== hCols) {
      const sepCells = sep.replace(/^\||\|$/g, '').split('|').map((c) => {
        const t = c.trim();
        if (t.startsWith(':') && t.endsWith(':')) return ':---:';
        if (t.endsWith(':')) return '---:';
        if (t.startsWith(':')) return ':---';
        return '---';
      });
      while (sepCells.length < hCols) sepCells.push('---');
      finalLines[i + 1] = '| ' + sepCells.slice(0, hCols).join(' | ') + ' |';
      tableFixes++;
    }
  }
  formatted = finalLines.join('\n');

  if (headingSpaceFixed) changes.push({ type: '标题空格', description: `修复 ${headingSpaceFixed} 处标题 # 后缺少空格的问题` });
  if (headingNormalized) changes.push({ type: '标题格式', description: `统一 ${headingNormalized} 处标题缩进或尾部 # 符号` });
  if (listIndentFixed) changes.push({ type: '列表缩进', description: `规范 ${listIndentFixed} 处奇数/异常列表缩进（2 空格层级保持不变）` });
  if (blankCollapsed) changes.push({ type: '空行清理', description: `合并 ${blankCollapsed} 处多余空行` });
  if (tableFixes) changes.push({ type: '表格分隔行', description: `修复 ${tableFixes} 处表头与分隔行列数不一致的表格` });
  if (mixedSpacingFixed) changes.push({ type: '中英文混排', description: `优化 ${mixedSpacingFixed} 处中英文与数字之间的间距` });

  const mathSummary = analyzeMath(source);
  if (mathSummary.failed > 0) {
    suggestions.push(`检测到 ${mathSummary.failed} 处数学公式语法错误（如第 ${mathSummary.items.filter((i) => i.status === 'error').slice(0, 5).map((i) => i.line).join('、')} 行），已原样保留，请手动检查。`);
  }

  text = formatted.replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  if (hadOuterFence) {
    text = outerWrapPrefix + text.replace(/\n$/, '') + outerWrapSuffix;
  }

  const plainHeadings = text.split('\n').filter((l) => !l.trim().startsWith('$$'));
  const h1 = plainHeadings.find((l) => /^#\s+\S/.test(l));
  const title = h1 ? h1.replace(/^#\s+/, '').replace(/[*_`~]/g, '').trim() : null;
  const hasToc = /(^|\n)#{1,4}\s*(目录|contents)\s*(\n|$)/i.test(text);
  if (!hasToc && plainHeadings.filter((l) => /^#{1,3}\s/.test(l)).length >= 3) {
    suggestions.push('文档包含多个章节标题，当前尚未插入目录。可在右侧「内容设置」勾选「生成目录」。');
  }

  return { text, changes, suggestions, title, hadOuterFence, hasToc };
}
