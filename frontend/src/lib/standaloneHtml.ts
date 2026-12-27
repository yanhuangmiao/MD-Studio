import { buildDocumentCss } from './styles';
import { RenderedDocument, StyleSettings } from './types';
import { buildMediaViewerJs } from './mediaViewer';
import { IMAGE_GUARD_SCRIPT } from './imageRules';
import { buildThirdPartyNoticeHtmlBlock } from './notices';

export const MERMAID_RESPONSIVE_JS = `(function(){function adjustMmd(){var blocks=document.querySelectorAll('.mermaid-block, .mermaid-svg');var mobile=window.innerWidth<=640;blocks.forEach(function(b){var svg=b.querySelector('svg');if(!svg)return;var vb=svg.viewBox&&svg.viewBox.baseVal;var w=vb&&vb.width?vb.width:parseFloat(svg.getAttribute('width')||'0');var contW=b.clientWidth||320;if(mobile&&w>0&&contW>0){var scale=contW/w;if(scale<0.55){b.style.setProperty('--mmd-mobile-min-w',Math.round(w*0.55)+'px');}else{b.style.removeProperty('--mmd-mobile-min-w');}}else{b.style.removeProperty('--mmd-mobile-min-w');}});}adjustMmd();window.addEventListener('resize',adjustMmd,{passive:true});setTimeout(adjustMmd,800);})();`;

export const EXPORT_INTERACTIVE_JS = [
  '(function(){',
  'var bar=document.getElementById("read-progress"),topBtn=document.getElementById("back-top");',
  'var searchInput=document.getElementById("doc-search"),searchCount=document.getElementById("search-count");',
  'var tocLinks=Array.prototype.slice.call(document.querySelectorAll(".side-toc a"));',
  'var headings=Array.prototype.slice.call(document.querySelectorAll(".doc-body h1,.doc-body h2,.doc-body h3,.doc-body h4"));',
  'var marks=[],activeIdx=-1;',
  'function onScroll(){var doc=document.documentElement,max=doc.scrollHeight-window.innerHeight,pct=max>0?(window.scrollY/max)*100:100;',
  'if(bar)bar.style.width=pct.toFixed(2)+"%";if(topBtn)topBtn.style.display=window.scrollY>400?"flex":"none";',
  'var currentId="";for(var i=0;i<headings.length;i++){if(headings[i].getBoundingClientRect().top<=120)currentId=headings[i].id;}',
  'tocLinks.forEach(function(a){a.classList.toggle("active",a.getAttribute("href")==="#"+currentId);});}',
  'window.addEventListener("scroll",onScroll,{passive:true});onScroll();',
  'if(topBtn)topBtn.addEventListener("click",function(){window.scrollTo({top:0,behavior:"smooth"});});',
  'function copyText(txt,btn){function done(){if(btn){var old=btn.textContent;btn.textContent="已复制";setTimeout(function(){btn.textContent=old;},1500);}}if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(done).catch(function(){fallbackCopy(txt);done();});}else{fallbackCopy(txt);done();}}',
  'function fallbackCopy(txt){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.left="-9999px";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}document.body.removeChild(ta);}',
  'document.addEventListener("click",function(e){var t=e.target;var btn=t&&t.closest?t.closest(".code-copy-btn"):null;if(btn){e.preventDefault();e.stopPropagation();var wrap=btn.closest(".code-block-wrap");var code=wrap?wrap.getAttribute("data-code"):"";if(!code){var ce=wrap&&wrap.querySelector("code");code=ce?(ce.innerText||ce.textContent||""):"";}copyText(code,btn);}});',
  'document.addEventListener("dblclick",function(e){var t=e.target;var w=t&&t.closest?t.closest("[data-tex]"):null;if(w){copyText(w.getAttribute("data-tex")||"",null);var tip=document.createElement("div");tip.textContent="已复制 LaTeX 源码";tip.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:6px 14px;border-radius:6px;font-size:12px;z-index:99999;";document.body.appendChild(tip);setTimeout(function(){tip.remove();},1500);}});',
  'var themeBtn=document.getElementById("theme-toggle");',
  'if(themeBtn)themeBtn.addEventListener("click",function(){document.body.classList.toggle("reader-dark");try{localStorage.setItem("mdstudio-reader-dark",document.body.classList.contains("reader-dark")?"1":"0");}catch(e){}});',
  'try{if(localStorage.getItem("mdstudio-reader-dark")==="1")document.body.classList.add("reader-dark");}catch(e){}',
  'var tocToggle=document.getElementById("toc-toggle");',
  'if(tocToggle)tocToggle.addEventListener("click",function(){document.body.classList.toggle("toc-collapsed");});',
  'var tocInput=document.getElementById("toc-filter");',
  'if(tocInput)tocInput.addEventListener("input",function(){var q=tocInput.value.trim().toLowerCase();tocLinks.forEach(function(a){a.parentElement.style.display=!q||a.textContent.toLowerCase().indexOf(q)>=0?"":"none";});});',
  'function clearMarks(){marks.forEach(function(m){var p=m.parentNode;if(p){p.replaceChild(document.createTextNode(m.textContent||""),m);p.normalize();}});marks=[];}',
  'function highlightNext(){var q=searchInput?searchInput.value.trim():"";if(activeIdx>=0&&marks[activeIdx])marks[activeIdx].classList.remove("search-current");',
  'if(!q||!marks.length){activeIdx=-1;if(searchCount)searchCount.textContent="0";return;}',
  'activeIdx=(activeIdx+1)%marks.length;var m=marks[activeIdx];m.classList.add("search-current");m.scrollIntoView({block:"center",behavior:"smooth"});',
  'if(searchCount)searchCount.textContent=(activeIdx+1)+"/"+marks.length;}',
  'if(searchInput){searchInput.addEventListener("input",function(){clearMarks();var q=searchInput.value.trim();if(!q){if(searchCount)searchCount.textContent="";return;}',
  'var root=document.querySelector(".doc-body");if(!root)return;var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),nodes=[];',
  'while(walker.nextNode())nodes.push(walker.currentNode);',
  'nodes.forEach(function(node){var text=node.nodeValue||"",lower=text.toLowerCase(),needle=q.toLowerCase(),pos=0,found,frag=document.createDocumentFragment(),changed=false;',
  'while((found=lower.indexOf(needle,pos))!==-1){changed=true;frag.appendChild(document.createTextNode(text.slice(pos,found)));',
  'var mk=document.createElement("mark");mk.className="search-hit";mk.textContent=text.slice(found,found+q.length);frag.appendChild(mk);marks.push(mk);pos=found+q.length;}',
  'if(changed){frag.appendChild(document.createTextNode(text.slice(pos)));node.parentNode.replaceChild(frag,node);}});activeIdx=-1;highlightNext();});',
  'searchInput.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();highlightNext();}});}',
  'var printBtn=document.getElementById("print-btn");if(printBtn)printBtn.addEventListener("click",function(){window.print();});',
  'document.addEventListener("click",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&t.closest(".doc-body")){',
  'var ov=document.createElement("div");ov.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9999;display:flex;align-items:center;justify-content:center;cursor:zoom-out;padding:24px;";',
  'var im=document.createElement("img");im.src=t.src;im.style.maxWidth="96vw";im.style.maxHeight="94vh";ov.appendChild(im);',
  'ov.addEventListener("click",function(){document.body.removeChild(ov);});document.body.appendChild(ov);}});',
  '})();',
].join('');

export function buildReaderCss(): string {
  return `
body { background: #f4f5f7; color: #1f2328; font-family: -apple-system, "Noto Sans SC", "Microsoft YaHei", sans-serif; }
.reader-topbar { position: sticky; top: 0; z-index: 50; display: flex; align-items: center; gap: 10px; padding: 10px 20px; background: rgba(255,255,255,.92); backdrop-filter: blur(10px); border-bottom: 1px solid #e5e7eb; flex-wrap: wrap; }
.reader-topbar button, .reader-topbar input { font-size: 13px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #374151; padding: 6px 10px; outline: none; }
.reader-topbar button { cursor: pointer; }
.reader-topbar button:hover { background: #f3f4f6; }
.reader-topbar input { width: 170px; }
#search-count { font-size: 12px; color: #6b7280; min-width: 32px; }
#read-progress { position: fixed; top: 0; left: 0; height: 3px; background: #2563eb; width: 0; z-index: 100; }
.reader-layout { display: flex; max-width: 1380px; margin: 0 auto; gap: 28px; padding: 28px 24px 80px; align-items: flex-start; }
.side-toc { position: sticky; top: 76px; width: 248px; flex-shrink: 0; max-height: calc(100vh - 100px); overflow: auto; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 14px 12px; font-size: 13px; }
.side-toc .side-toc-head { font-weight: 700; padding: 4px 8px 10px; color: #111827; }
.side-toc input { width: 100%; box-sizing: border-box; border: 1px solid #e5e7eb; border-radius: 6px; padding: 6px 8px; font-size: 12px; margin-bottom: 8px; }
.side-toc ul { list-style: none; margin: 0; padding: 0; }
.side-toc a { display: block; color: #4b5563; text-decoration: none; padding: 4px 8px; border-radius: 6px; line-height: 1.45; word-break: break-word; }
.side-toc a:hover, .side-toc a.active { background: #eff6ff; color: #1d4ed8; }
.reader-main { flex: 1; min-width: 0; }
.doc-page { border-radius: 12px; box-shadow: 0 4px 24px rgba(0,0,0,0.05); }
#back-top { position: fixed; right: 28px; bottom: 28px; width: 42px; height: 42px; border-radius: 50%; border: 1px solid #d1d5db; background: #fff; color: #374151; font-size: 18px; cursor: pointer; display: none; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,.12); z-index: 60; }
mark.search-hit { background: #fde047; color: inherit; padding: 0 2px; }
mark.search-current { background: #f59e0b; color: #fff; }
body.toc-collapsed .side-toc { display: none; }
body.reader-dark { background: #0f141d; color: #e5e7eb; }
body.reader-dark .reader-topbar, body.reader-dark .side-toc { background: #171d29; border-color: #2a3346; color: #d1d5db; }
body.reader-dark .reader-topbar button, body.reader-dark .reader-topbar input, body.reader-dark .side-toc input { background: #222b3b; color: #e5e7eb; border-color: #374151; }
body.reader-dark .side-toc .side-toc-head { color: #f3f4f6; }
body.reader-dark .side-toc a { color: #b6c0d1; }
body.reader-dark .side-toc a:hover, body.reader-dark .side-toc a.active { background: #1e3a5f; color: #93c5fd; }
body.reader-dark .doc-page { background: #161b26 !important; color: #d8dee9 !important; box-shadow: none; }
body.reader-dark .doc-body h1, body.reader-dark .doc-body h2, body.reader-dark .doc-body h3, body.reader-dark .doc-body h4, body.reader-dark .doc-body strong { color: #f3f4f6; }
body.reader-dark .doc-body table th, body.reader-dark .doc-body table td { border-color: #2d3748; }
body.reader-dark .doc-body table th { background: #1f2735; }
body.reader-dark .doc-body pre { background: #0d1117 !important; color: #c9d1d9; }
@media (max-width: 980px) { .side-toc { display: none; } .reader-layout { padding: 16px 10px 60px; } .doc-page { padding: 28px 22px !important; } }
@media print {
  .reader-topbar, .side-toc, #back-top, #read-progress { display: none !important; }
  .reader-layout { display: block; padding: 0; max-width: none; }
  .doc-page { box-shadow: none !important; border-radius: 0 !important; }
}
`;
}

export function assembleStandaloneHtml(opts: {
  doc: RenderedDocument;
  settings: StyleSettings;
  templateId: string;
  cssExtra?: string;
  katexCssInline?: string;
  externalCssHref?: string;
  mermaidScriptInline?: string;
  interactive?: boolean;
  allowRemote?: boolean;
}): string {
  const { doc, settings, templateId } = opts;
  const readerCss = opts.interactive === false ? '' : buildReaderCss();
  const docCss = buildDocumentCss(settings, templateId, opts.interactive === false);
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sideToc = (opts.interactive !== false && doc.toc.length)
    ? `<aside class="side-toc"><div class="side-toc-head">目录导航</div><input id="toc-filter" placeholder="筛选章节..." /><ul>${doc.toc
        .map((t) => `<li><a href="#${t.id}" style="padding-left:${8 + (t.level - 1) * 12}px">${escape(t.text)}</a></li>`)
        .join('')}</ul></aside>`
    : '';
  const topbar =
    opts.interactive === false
      ? ''
      : `<div id="read-progress"></div><header class="reader-topbar no-print"><button id="toc-toggle" type="button">目录</button><strong style="font-size:14px;max-width:34vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escape(doc.meta.title)}</strong><div style="flex:1"></div><input id="doc-search" placeholder="文档内搜索 (Enter 下一个)" /><span id="search-count"></span><button id="theme-toggle" type="button">深浅色</button><button id="print-btn" type="button">打印</button></header>`;
  const mermaidInit = opts.mermaidScriptInline
    ? `<script>${opts.mermaidScriptInline.replace(/<\/script>/gi, '<\\/script>')}</script><script>(function(){if(!window.mermaid)return;mermaid.initialize({startOnLoad:false,securityLevel:'strict'});var els=document.querySelectorAll('.mermaid-block');els.forEach(function(block,i){var pre=block.querySelector('pre');var src=pre?(pre.textContent||''):(block.getAttribute('data-mermaid-source')||'');window.mermaid.render('mmd-'+Date.now()+'-'+i,src).then(function(r){block.innerHTML=r.svg;}).catch(function(e){});});})();</script>`
    : '';

  // Also run Mermaid sizing for pre-rendered SVG blocks (common in desktop/offline exports)
  const mermaidSizingScript = `<script>${MERMAID_RESPONSIVE_JS}</script>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="generator" content="MD Studio - Markdown 智能文档工坊">
<meta name="license" content="GPL-3.0-only">
<title>${escape(doc.meta.title)}</title>
${buildThirdPartyNoticeHtmlBlock()}
${opts.katexCssInline ? `<style>${opts.katexCssInline}</style>` : opts.externalCssHref ? `<link rel="stylesheet" href="${opts.externalCssHref}">` : ''}
<style>${docCss}</style>
${opts.cssExtra ? `<style>${opts.cssExtra}</style>` : ''}
${readerCss ? `<style>${readerCss}</style>` : ''}
</head>
<body>
${topbar}
<div class="reader-layout">
${sideToc}
<main class="reader-main">${doc.html}</main>
</div>
<button id="back-top" type="button" title="返回顶部" class="no-print">↑</button>
<script>${opts.interactive === false ? '' : EXPORT_INTERACTIVE_JS + IMAGE_GUARD_SCRIPT + MERMAID_RESPONSIVE_JS}</script>
${opts.interactive === false ? '' : `<script>${buildMediaViewerJs({ hostInParent: false, allowRemote: opts.allowRemote })}</script>`}
${mermaidInit}
${mermaidSizingScript}
</body>
</html>`;
}
