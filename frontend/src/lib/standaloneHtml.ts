import { buildDocumentCss } from './styles';
import { RenderedDocument, StyleSettings } from './types';
import { buildMediaViewerJs } from './mediaViewer';
import { IMAGE_GUARD_SCRIPT } from './imageRules';
import { buildThirdPartyNoticeHtmlBlock } from './notices';
import { buildMobileReadingCss, clampMobileFontSize, ExportPurpose } from './mobileReading';

export const MERMAID_RESPONSIVE_JS = `(function(){
function setHint(host,show){
  if(!host||!host.parentNode)return;
  var next=host.nextElementSibling;
  var hint=(next&&next.classList&&next.classList.contains('mmd-hint'))?next:null;
  if(show){
    if(!hint){hint=document.createElement('div');hint.className='mmd-hint';hint.textContent='← 左右滑动查看完整图表 →';host.parentNode.insertBefore(hint,host.nextSibling);}
  }else if(hint&&hint.parentNode){hint.parentNode.removeChild(hint);}
}
function adjustMmd(){
  var blocks=document.querySelectorAll('.mermaid-block');
  if(!blocks.length)blocks=document.querySelectorAll('.mermaid-svg');
  var mobile=window.innerWidth<=640;
  Array.prototype.forEach.call(blocks,function(b){
    var svg=b.querySelector('svg');if(!svg)return;
    var host=b.classList.contains('mermaid-block')?b:(b.closest&&b.closest('.mermaid-block')||b);
    var vb=svg.viewBox&&svg.viewBox.baseVal;
    var w=vb&&vb.width?vb.width:parseFloat(svg.getAttribute('width')||'0');
    var contW=host.clientWidth||b.clientWidth||320;
    if(mobile&&w>0&&contW>0){
      var scale=contW/w;
      if(scale<0.72){
        host.style.setProperty('--mmd-mobile-min-w',Math.round(w*0.72)+'px');
        host.classList.add('mmd-wide');
        setHint(host,true);
      }else{
        host.style.removeProperty('--mmd-mobile-min-w');
        host.classList.remove('mmd-wide');
        setHint(host,false);
      }
    }else{
      host.style.removeProperty('--mmd-mobile-min-w');
      host.classList.remove('mmd-wide');
      setHint(host,false);
    }
  });
}
adjustMmd();
window.addEventListener('resize',adjustMmd,{passive:true});
setTimeout(adjustMmd,800);
setTimeout(adjustMmd,2000);
})();`;

export const EXPORT_INTERACTIVE_JS = [
  '(function(){',
  'var bar=document.getElementById("read-progress"),topBtn=document.getElementById("reader-top-btn");',
  'var searchInput=document.getElementById("doc-search"),searchCount=document.getElementById("search-count");',
  'var tocLinks=Array.prototype.slice.call(document.querySelectorAll(".side-toc a"));',
  'var headings=Array.prototype.slice.call(document.querySelectorAll(".doc-body h1,.doc-body h2,.doc-body h3,.doc-body h4"));',
  'var marks=[],activeIdx=-1;',
  'function onScroll(){var doc=document.documentElement,max=doc.scrollHeight-window.innerHeight,pct=max>0?(window.scrollY/max)*100:100;',
  'if(bar)bar.style.width=pct.toFixed(2)+"%";',
  'var currentId="";for(var i=0;i<headings.length;i++){if(headings[i].getBoundingClientRect().top<=120)currentId=headings[i].id;}',
  'tocLinks.forEach(function(a){a.classList.toggle("active",a.getAttribute("href")==="#"+currentId);});}',
  'window.addEventListener("scroll",onScroll,{passive:true});onScroll();',
  'if(topBtn)topBtn.addEventListener("click",function(){window.scrollTo({top:0,behavior:"smooth"});if(readerBar){readerBar.classList.remove("more-open");}if(moreToggle){moreToggle.setAttribute("aria-expanded","false");}});',
  'function copyText(txt,btn){function done(){if(btn){var old=btn.textContent;btn.textContent="已复制";setTimeout(function(){btn.textContent=old;},1500);}}if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(done).catch(function(){fallbackCopy(txt);done();});}else{fallbackCopy(txt);done();}}',
  'function fallbackCopy(txt){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.left="-9999px";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}document.body.removeChild(ta);}',
  'document.addEventListener("click",function(e){var t=e.target;var btn=t&&t.closest?t.closest(".code-copy-btn"):null;if(btn){e.preventDefault();e.stopPropagation();var wrap=btn.closest(".code-block-wrap");var code=wrap?wrap.getAttribute("data-code"):"";if(!code){var ce=wrap&&wrap.querySelector("code");code=ce?(ce.innerText||ce.textContent||""):"";}copyText(code,btn);}});',
  'document.addEventListener("dblclick",function(e){var t=e.target;var w=t&&t.closest?t.closest("[data-tex]"):null;if(w){copyText(w.getAttribute("data-tex")||"",null);var tip=document.createElement("div");tip.textContent="已复制 LaTeX 源码";tip.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:6px 14px;border-radius:6px;font-size:12px;z-index:99999;";document.body.appendChild(tip);setTimeout(function(){tip.remove();},1500);}});',
  'var themeBtn=document.getElementById("theme-toggle");',
  'var readerBar=document.querySelector(".reader-topbar");',
  'var moreToggle=document.getElementById("reader-more-toggle");',
  'if(moreToggle&&readerBar){moreToggle.addEventListener("click",function(e){e.stopPropagation();var open=readerBar.classList.toggle("more-open");moreToggle.setAttribute("aria-expanded",open?"true":"false");});document.addEventListener("click",function(e){if(readerBar.classList.contains("more-open")&&!readerBar.contains(e.target)){readerBar.classList.remove("more-open");moreToggle.setAttribute("aria-expanded","false");}});}',
  'if(themeBtn)themeBtn.addEventListener("click",function(){document.body.classList.toggle("reader-dark");try{localStorage.setItem("mdstudio-reader-dark",document.body.classList.contains("reader-dark")?"1":"0");}catch(e){}if(readerBar)readerBar.classList.remove("more-open");});',
  'try{if(localStorage.getItem("mdstudio-reader-dark")==="1")document.body.classList.add("reader-dark");}catch(e){}',
  'var tocToggle=document.getElementById("toc-toggle");',
  'if(tocToggle)tocToggle.addEventListener("click",function(){document.body.classList.toggle("toc-collapsed");});',
  'document.addEventListener("click",function(e){if(document.body.classList.contains("mobile-reader")&&!document.body.classList.contains("toc-collapsed")){var t=e.target;if(t===document.body||t.closest&&t.closest(".side-toc a, .doc-body a[href^=\\"#\\"]")){document.body.classList.add("toc-collapsed");}}});',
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
  'var printBtn=document.getElementById("print-btn");if(printBtn)printBtn.addEventListener("click",function(){if(readerBar)readerBar.classList.remove("more-open");window.print();});',
  '})();',
].join('');

export function buildReaderCss(): string {
  return `
html { color-scheme: light dark; }
body { background: #f4f5f7; color: #1f2328; font-family: -apple-system, "Noto Sans SC", "Microsoft YaHei", sans-serif; color-scheme: light dark; }
.reader-topbar { position: sticky; top: 0; z-index: 50; display: flex; align-items: center; gap: 10px; padding: 10px 20px; background: rgba(255,255,255,.92); backdrop-filter: blur(10px); border-bottom: 1px solid #e5e7eb; flex-wrap: nowrap; }
.reader-topbar button, .reader-topbar input { font-size: 13px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #374151; padding: 6px 10px; outline: none; }
.reader-topbar button { cursor: pointer; }
.reader-topbar button:hover { background: #f3f4f6; }
.reader-title { flex: 1 1 auto; min-width: 0; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reader-more-toggle { display: none; flex-shrink: 0; }
.reader-tools { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.reader-tools input { width: 170px; }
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
mark.search-hit { background: #fde047; color: inherit; padding: 0 2px; }
mark.search-current { background: #f59e0b; color: #fff; }
body.toc-collapsed .side-toc { display: none; }
body.reader-dark { background: #0f141d; color: #e5e7eb; color-scheme: dark; }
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
body.reader-dark .doc-body a { color: #7cb7ff !important; text-decoration-color: #4b6b91 !important; }
body.reader-dark .doc-body blockquote { background: #1a2230 !important; color: #cbd5e1 !important; border-left-color: #4b6b91 !important; }
body.reader-dark .doc-body blockquote p, body.reader-dark .doc-body blockquote li, body.reader-dark .doc-body blockquote strong, body.reader-dark .doc-body blockquote em { color: inherit !important; }
body.reader-dark .doc-body hr { border-color: #2d3748 !important; }
body.reader-dark .doc-body .hljs-keyword, body.reader-dark .doc-body .hljs-selector-tag, body.reader-dark .doc-body .hljs-literal, body.reader-dark .doc-body .hljs-section, body.reader-dark .doc-body .hljs-doctag, body.reader-dark .doc-body .hljs-type, body.reader-dark .doc-body .hljs-name { color: #ff7b72; }
body.reader-dark .doc-body .hljs-string, body.reader-dark .doc-body .hljs-title, body.reader-dark .doc-body .hljs-attr, body.reader-dark .doc-body .hljs-attribute, body.reader-dark .doc-body .hljs-symbol, body.reader-dark .doc-body .hljs-bullet, body.reader-dark .doc-body .hljs-addition, body.reader-dark .doc-body .hljs-template-tag, body.reader-dark .doc-body .hljs-template-variable { color: #a5d6ff; }
body.reader-dark .doc-body .hljs-comment, body.reader-dark .doc-body .hljs-quote, body.reader-dark .doc-body .hljs-meta { color: #8b949e; }
body.reader-dark .doc-body .hljs-number, body.reader-dark .doc-body .hljs-regexp, body.reader-dark .doc-body .hljs-variable, body.reader-dark .doc-body .hljs-property, body.reader-dark .doc-body .hljs-params { color: #79c0ff; }
body.reader-dark .doc-body .hljs-built_in, body.reader-dark .doc-body .hljs-class .hljs-title { color: #ffa657; }
body.reader-dark .doc-body .hljs-tag { color: #7ee787; }
body.reader-dark .doc-body .hljs-subst { color: #c9d1d9; }
body.reader-dark .mermaid-block .mermaid-raw summary { color: #334155 !important; }
body.reader-dark .table-scroll { border-color: #2d3748; }
body.reader-dark .mermaid-block { background: #f8fafc !important; border: 1px solid #334155; border-radius: 10px; padding: 10px; }
body.reader-dark .mermaid-block svg text,
body.reader-dark .mermaid-block svg foreignObject div,
body.reader-dark .mermaid-block svg foreignObject span,
body.reader-dark .mermaid-block svg foreignObject p { color: #111827 !important; fill: #111827 !important; }
body.reader-dark .mermaid-block svg .edgeLabel,
body.reader-dark .mermaid-block svg .edgeLabel span { color: #111827 !important; }
body.reader-dark .mmd-hint { color: #94a3b8; }
.doc-body .table-scroll { max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.mermaid-block { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.mermaid-svg { max-width: 100%; overflow-x: visible; }
.mmd-hint { margin: -0.4em 0 0.9em; text-align: center; font-size: 11px; line-height: 1.4; color: #6b7280; }
@media (max-width: 980px) { .side-toc { display: none; } .reader-layout { padding: 18px 14px 64px; } .doc-page { padding: 22px 18px !important; } }
@media (max-width: 640px) {
  .reader-topbar { padding: 8px 10px; gap: 6px; }
  .reader-topbar button { min-height: 36px; padding: 6px 9px; white-space: nowrap; }
  .reader-title { font-size: 13px; }
  .reader-more-toggle { display: inline-flex; align-items: center; justify-content: center; }
  .reader-tools { display: none; position: absolute; right: 10px; top: calc(100% + 6px); flex-direction: column; align-items: stretch; gap: 8px; min-width: 210px; padding: 10px; border: 1px solid #e5e7eb; border-radius: 10px; background: #fff; box-shadow: 0 8px 28px rgba(15,23,42,.18); z-index: 80; }
  .reader-topbar.more-open .reader-tools { display: flex; }
  .reader-tools input { width: 100%; }
  .reader-tools #search-count { min-width: 0; }
  body.reader-dark .reader-tools { background: #171d29; border-color: #2a3346; }
  .reader-layout { padding: 14px 10px 60px; }
  .doc-page { padding: 18px 14px !important; border-radius: 10px; }
  .doc-body .table-scroll { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border: 1px solid #e5e7eb; border-radius: 8px; }
  .doc-body .table-scroll table { width: max-content !important; min-width: 100% !important; max-width: none !important; table-layout: auto !important; font-size: 0.88em !important; }
  .doc-body .table-scroll th, .doc-body .table-scroll td { min-width: 4em; max-width: 16em; padding: 7px 9px !important; word-break: break-word !important; overflow-wrap: anywhere !important; }
  .doc-body a { word-break: break-word; overflow-wrap: anywhere; }
  .doc-body img { max-width: 100% !important; height: auto !important; }
  .doc-body pre { font-size: 12.5px; }
  .mermaid-block { padding: 8px 4px; }
  .mermaid-block svg { max-width: 100% !important; height: auto !important; }
}
@media print {
  .reader-topbar, .side-toc, #read-progress, .mmd-hint { display: none !important; }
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
  purpose?: ExportPurpose;
  mobileFontSize?: number;
}): string {
  const { doc, settings, templateId } = opts;
  const isMobilePurpose = opts.purpose === 'mobile';
  const readerCss = opts.interactive === false ? '' : buildReaderCss();
  const docCss = buildDocumentCss(settings, templateId, opts.interactive === false, { mobilePurpose: opts.purpose === 'mobile' });
  const mobileCss = isMobilePurpose ? buildMobileReadingCss(clampMobileFontSize(opts.mobileFontSize || settings.bodySize)) : '';
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sideToc = (opts.interactive !== false && doc.toc.length)
    ? `<aside class="side-toc"><div class="side-toc-head">目录导航</div><input id="toc-filter" placeholder="筛选章节..." /><ul>${doc.toc
        .map((t) => `<li><a href="#${t.id}" style="padding-left:${8 + (t.level - 1) * 12}px">${escape(t.text)}</a></li>`)
        .join('')}</ul></aside>`
    : '';
  const topbar =
    opts.interactive === false
      ? ''
      : `<div id="read-progress"></div><header class="reader-topbar no-print"><button id="toc-toggle" type="button">目录</button><strong class="reader-title">${escape(doc.meta.title)}</strong><button id="reader-more-toggle" type="button" aria-expanded="false" aria-controls="reader-tools">更多</button><div id="reader-tools" class="reader-tools"><input id="doc-search" placeholder="文档内搜索 (Enter 下一个)" /><span id="search-count"></span><button id="theme-toggle" type="button">深浅色</button><button id="reader-top-btn" type="button">顶部</button><button id="print-btn" type="button">打印</button></div></header>`;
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
<meta name="color-scheme" content="light dark">
<meta name="generator" content="MD Studio - Markdown 智能文档工坊">
<meta name="license" content="GPL-3.0-only">
<title>${escape(doc.meta.title)}</title>
${buildThirdPartyNoticeHtmlBlock()}
${opts.katexCssInline ? `<style>${opts.katexCssInline}</style>` : opts.externalCssHref ? `<link rel="stylesheet" href="${opts.externalCssHref}">` : ''}
<style>${docCss}</style>
${opts.cssExtra ? `<style>${opts.cssExtra}</style>` : ''}
${readerCss ? `<style>${readerCss}</style>` : ''}
${mobileCss ? `<style id="mds-mobile-reading-style">${mobileCss}</style>` : ''}
</head>
<body class="${isMobilePurpose ? 'mobile-reader toc-collapsed' : ''}">
${topbar}
<div class="reader-layout">
${sideToc}
<main class="reader-main">${doc.html}</main>
</div>
<script>${opts.interactive === false ? '' : EXPORT_INTERACTIVE_JS + IMAGE_GUARD_SCRIPT + MERMAID_RESPONSIVE_JS}</script>
${opts.interactive === false ? '' : `<script>${buildMediaViewerJs({ hostInParent: false, allowRemote: opts.allowRemote })}</script>`}
${mermaidInit}
${mermaidSizingScript}
</body>
</html>`;
}
