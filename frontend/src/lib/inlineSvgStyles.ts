export function inlineSvgStyles(svgHtml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgHtml, 'text/html');
  const svgs = Array.from(doc.querySelectorAll('svg'));
  for (const svg of svgs) {
    const styleTags = Array.from(svg.querySelectorAll('style'));
    for (const tag of styleTags) {
      const cssText = tag.textContent || '';
      tag.remove();
      const sheetHost = document.createElement('style');
      sheetHost.textContent = cssText;
      document.head.appendChild(sheetHost);
      try {
        const rules = Array.from(sheetHost.sheet?.cssRules || []);
        const applyRules = (list: CSSRule[]) => {
          for (const rule of list as CSSRule[]) {
            if (rule.type === CSSRule.KEYFRAMES_RULE || rule.type === CSSRule.FONT_FACE_RULE) continue;
            if (rule.type !== CSSRule.STYLE_RULE && 'cssRules' in rule) {
              applyRules(Array.from((rule as CSSGroupingRule).cssRules));
              continue;
            }
            const sr = rule as CSSStyleRule;
            if (!sr.selectorText) continue;
            for (const sel of sr.selectorText.split(',')) {
              const cleanSel = sel.trim();
              if (!cleanSel || !/^[#.\w\s\-:>~,[\]()/+*"'=]+$/.test(cleanSel)) continue;
              try {
                const targets = Array.from(doc.querySelectorAll(cleanSel)).filter((el) => svg.contains(el));
                for (const el of targets) {
                  const cur = el.getAttribute('style') || '';
                  el.setAttribute('style', cur ? `${cur};${sr.style.cssText}` : sr.style.cssText);
                }
              } catch {
                continue;
              }
            }
          }
        };
        applyRules(rules);
      } catch {
        continue;
      } finally {
        sheetHost.remove();
      }
    }
  }
  return Array.from(svgs).map((s) => s.outerHTML).join('');
}
