/**
 * Unified media viewer shared by workbench preview (injected into preview iframe) and exported HTML.
 * Preserves vector SVG and KaTeX DOM. Desktop wheel/drag/zoom controls; mobile pinch/drag/double-tap.
 * Does not modify page meta viewport (system accessibility zoom remains enabled).
 */
export const MEDIA_VIEWER_CSS = `
.mds-mv-overlay { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100dvh !important; background: rgba(15,23,42,.92) !important; z-index: 2147483646 !important; display: flex !important; flex-direction: column !important; font-family: -apple-system, "Noto Sans SC", "Microsoft YaHei", sans-serif !important; margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; text-align: left !important; text-indent: 0 !important; }
.mds-mv-bar { display: flex !important; flex-wrap: wrap !important; align-items: center !important; gap: 6px !important; padding: 8px 12px !important; background: rgba(17,24,39,.96) !important; color: #e5e7eb !important; border-bottom: 1px solid rgba(255,255,255,.12) !important; z-index: 3 !important; flex-shrink: 0 !important; }
.mds-mv-btn { background: #1f2937 !important; color: #f3f4f6 !important; border: 1px solid #374151 !important; border-radius: 7px !important; padding: 6px 10px !important; font-size: 12px !important; line-height: 1.3 !important; cursor: pointer !important; min-height: 34px !important; min-width: 34px !important; box-shadow: none !important; margin: 0 !important; }
.mds-mv-btn:hover { background: #374151 !important; }
.mds-mv-btn.primary { background: #2563eb !important; border-color: #3b82f6 !important; }
.mds-mv-btn.close { background: #dc2626 !important; border-color: #ef4444 !important; font-weight: 700 !important; margin-left: auto !important; }
.mds-mv-zoom-label { color: #cbd5e1 !important; font-size: 12px !important; min-width: 52px !important; text-align: center !important; background: transparent !important; }
.mds-mv-hint { width: 100% !important; font-size: 11px !important; color: #94a3b8 !important; display: none !important; }
.mds-mv-stage { position: relative !important; flex: 1 1 auto !important; overflow: hidden !important; touch-action: none !important; display: flex !important; align-items: center !important; justify-content: center !important; cursor: grab !important; user-select: none !important; -webkit-user-select: none !important; margin: 0 !important; padding: 0 !important; background: transparent !important; }
.mds-mv-canvas { position: absolute !important; left: 0 !important; top: 0 !important; transform-origin: 0 0 !important; display: flex !important; align-items: center !important; justify-content: center !important; will-change: transform !important; background: #ffffff !important; color: #111827 !important; border-radius: 8px !important; box-shadow: 0 8px 40px rgba(0,0,0,.4) !important; padding: 18px !important; margin: 0 !important; line-height: 1.6 !important; max-width: none !important; max-height: none !important; text-align: center !important; text-indent: 0 !important; }
.mds-mv-canvas.is-image { padding: 0 !important; background: transparent !important; box-shadow: none !important; }
.mds-mv-canvas img { display: block !important; max-width: none !important; max-height: none !important; height: auto !important; width: auto !important; margin: 0 !important; border-radius: 6px !important; box-shadow: 0 4px 28px rgba(0,0,0,.35) !important; background: #fff !important; pointer-events: none !important; }
.mds-mv-canvas svg { display: block !important; max-width: none !important; max-height: none !important; margin: 0 !important; }
.mds-mv-canvas .mermaid-svg, .mds-mv-canvas .mermaid-block { margin: 0 !important; padding: 0 !important; border: 0 !important; background: transparent !important; text-align: center !important; }
.mds-mv-canvas .katex-display-wrap, .mds-mv-canvas .katex-display, .mds-mv-canvas .katex { overflow: visible !important; margin: 0 !important; text-align: center !important; }
.mds-mv-latex-panel { display: none !important; position: absolute !important; left: 12px !important; right: 12px !important; bottom: 12px !important; max-height: 38% !important; overflow: auto !important; background: rgba(17,24,39,.97) !important; color: #e5e7eb !important; border: 1px solid #374151 !important; border-radius: 10px !important; padding: 10px 12px !important; font-size: 12px !important; z-index: 4 !important; }
.mds-mv-latex-panel pre { white-space: pre-wrap !important; word-break: break-all !important; margin: 6px 0 0 !important; font-size: 12px !important; background: transparent !important; color: #e5e7eb !important; }
.mds-mv-toast { position: fixed !important; bottom: 76px !important; left: 50% !important; transform: translateX(-50%) !important; background: #111827 !important; color: #fff !important; padding: 7px 16px !important; border-radius: 999px !important; font-size: 12px !important; z-index: 2147483647 !important; pointer-events: none !important; }
.mds-mv-menu { position: fixed !important; background: #ffffff !important; color: #111827 !important; border: 1px solid #d1d5db !important; border-radius: 10px !important; box-shadow: 0 10px 32px rgba(0,0,0,.18) !important; padding: 5px !important; z-index: 2147483647 !important; min-width: 180px !important; display: flex !important; flex-direction: column !important; gap: 2px !important; }
.mds-mv-menu button { border: 0 !important; background: transparent !important; text-align: left !important; padding: 8px 12px !important; font-size: 12px !important; border-radius: 6px !important; cursor: pointer !important; color: #111827 !important; }
.mds-mv-menu button:hover { background: #f1f5f9 !important; }
@media print { .mds-mv-overlay, .mds-mv-toast, .mds-mv-menu, .mds-mv-latex-panel { display: none !important; } }
@media (max-width: 640px) {
  .mds-mv-bar { gap: 4px !important; padding: 6px !important; }
  .mds-mv-btn { padding: 6px 8px !important; font-size: 11px !important; }
  .mds-mv-hint { display: block !important; }
}
`;

export function buildMediaViewerJs(options: { hostInParent?: boolean; allowRemote?: boolean } = {}): string {
  const hostInParent = options.hostInParent !== false;
  const allowRemote = options.allowRemote ? 'true' : 'false';
  const cssLiteral = JSON.stringify(MEDIA_VIEWER_CSS);
  return `(function(){
if (window.__mdStudioViewerInstalled) return;
window.__mdStudioViewerInstalled = true;
var ALLOW_REMOTE = ${allowRemote};
function safeImg(src){src=String(src||'').trim();if(/^\\x6aavascript:|^vbscript:|^file:/i.test(src))return false;if(/^data:/i.test(src))return /^data:image\\/(png|jpeg|jpg|gif|webp|bmp|x-icon|vnd\\.microsoft\\.icon|svg\\+xml|avif);(?:charset=utf-8;)?base64,/i.test(src);if(/^blob:/i.test(src))return true;if(/^https?:\\/\\//i.test(src))return ALLOW_REMOTE||/^http:\\/\\/127\\.0\\.0\\.1:/i.test(src);if(src.indexOf('//')===0)return ALLOW_REMOTE;return true;}
var overlay=null,stage=null,canvas=null,zoomLabel=null,latexPanel=null;
var scale=1,tx=0,ty=0,baseScale=1,naturalW=600,naturalH=400;
var pointers=new Map(),pinchStart=null,panStart=null,keyHandler=null;
function getHostDoc(){if(${hostInParent?'true':'false'}){try{if(window.parent&&window.parent!==window&&window.parent.document){return window.parent.document;}}catch(e){}}return document;}
function getKatexCss(){var out=[];var styles=document.querySelectorAll('style');for(var i=0;i<styles.length;i++){var t=styles[i].textContent||'';if(t.indexOf('.katex')>=0&&t.indexOf('@font-face')>=0)out.push(t);}return out.join('\\n');}
function showToast(msg){var d=getHostDoc(),t=d.createElement('div');t.className='mds-mv-toast';t.textContent=msg;d.body.appendChild(t);setTimeout(function(){t.remove();},1800);}
function fallbackCopy(txt){try{var d=getHostDoc(),ta=d.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;left:-9999px;top:0;opacity:0;';d.body.appendChild(ta);ta.focus();ta.select();var ok=d.execCommand('copy');d.body.removeChild(ta);return ok;}catch(e){return false;}}
function copyText(txt,okMsg){
  if(latexPanel){var pre=latexPanel.querySelector('pre');if(pre)pre.textContent=txt;}
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(function(){showToast(okMsg||'已复制');}).catch(function(){if(fallbackCopy(txt))showToast(okMsg||'已复制');else showToast('复制受限：可点击「查看源码」手动复制');});}
  else{if(fallbackCopy(txt))showToast(okMsg||'已复制');else showToast('复制受限：可点击「查看源码」手动复制');}
}
function applyTransform(){if(!canvas)return;canvas.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';if(zoomLabel)zoomLabel.textContent=Math.round(scale*100)+'%';}
function fitToStage(mode){
  if(!stage||!canvas)return;var sw=stage.clientWidth||800,sh=stage.clientHeight||600;
  var crect=canvas.getBoundingClientRect(),curScale=scale||1;var cw=crect.width/curScale,ch=crect.height/curScale;
  naturalW=Math.max(40,cw||naturalW);naturalH=Math.max(40,ch||naturalH);
  if(mode==='original'){baseScale=1;}else{var maxUp=naturalW<900?3.2:1.6;baseScale=Math.min((sw-32)/naturalW,(sh-32)/naturalH);baseScale=Math.min(baseScale,maxUp);baseScale=Math.max(baseScale,0.04);}
  scale=baseScale;tx=(sw-naturalW*scale)/2;ty=(sh-naturalH*scale)/2;applyTransform();
}
function zoomAt(factor,cx,cy){
  var ns=Math.max(0.05,Math.min(12,scale*factor));
  var rect=stage.getBoundingClientRect();
  var x=(cx===undefined?rect.left+rect.width/2:cx)-rect.left;
  var y=(cy===undefined?rect.top+rect.height/2:cy)-rect.top;
  var ratio=ns/scale;tx=x-(x-tx)*ratio;ty=y-(y-ty)*ratio;scale=ns;applyTransform();
}
function closeMenu(){var d=getHostDoc(),m=d.querySelector('.mds-mv-menu');if(m)m.remove();}
function close(){
  closeMenu();if(!overlay)return;try{overlay.remove();}catch(e){}
  overlay=null;stage=null;canvas=null;zoomLabel=null;latexPanel=null;
  if(keyHandler){try{getHostDoc().removeEventListener('keydown',keyHandler,true);}catch(e){}try{document.removeEventListener('keydown',keyHandler,true);}catch(e){}try{window.removeEventListener('keydown',keyHandler,true);}catch(e){}keyHandler=null;}
}
function bindGestures(){
  stage.addEventListener('wheel',function(e){e.preventDefault();zoomAt(e.deltaY<0?1.15:0.87,e.clientX,e.clientY);},{passive:false});
  stage.addEventListener('pointerdown',function(e){
    if(stage.setPointerCapture){try{stage.setPointerCapture(e.pointerId);}catch(err){}}
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1){panStart={x:e.clientX-tx,y:e.clientY-ty};}
    else if(pointers.size===2){var pts=Array.from(pointers.values());pinchStart={dist:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)||1,scale:scale,mx:(pts[0].x+pts[1].x)/2,my:(pts[0].y+pts[1].y)/2,tx:tx,ty:ty};}
  });
  stage.addEventListener('pointermove',function(e){
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2&&pinchStart){
      var pts=Array.from(pointers.values());var dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)||1;
      var mx=(pts[0].x+pts[1].x)/2,my=(pts[0].y+pts[1].y)/2;
      var ns=Math.max(0.05,Math.min(12,pinchStart.scale*(dist/pinchStart.dist)));
      var r=stage.getBoundingClientRect(),lx=pinchStart.mx-r.left,ly=pinchStart.my-r.top,ratio=ns/pinchStart.scale;
      tx=(mx-r.left)-(lx-pinchStart.tx)*ratio;ty=(my-r.top)-(ly-pinchStart.ty)*ratio;scale=ns;applyTransform();
    }else if(pointers.size===1&&panStart){tx=e.clientX-panStart.x;ty=e.clientY-panStart.y;applyTransform();}
  });
  function endPointer(e){pointers.delete(e.pointerId);if(pointers.size<2)pinchStart=null;if(pointers.size===1){var p=Array.from(pointers.values())[0];panStart={x:p.x-tx,y:p.y-ty};}else panStart=null;}
  stage.addEventListener('pointerup',endPointer);stage.addEventListener('pointercancel',endPointer);
  stage.addEventListener('dblclick',function(e){e.preventDefault();if(scale>baseScale*1.3){fitToStage('contain');}else{zoomAt(2,e.clientX,e.clientY);}});
}
function openPayload(payload){
  closeMenu();close();
  var hostDoc=getHostDoc();
  overlay=hostDoc.createElement('div');overlay.className='mds-mv-overlay';overlay.setAttribute('data-testid','media-viewer-overlay');
  var bar=hostDoc.createElement('div');bar.className='mds-mv-bar';
  var title=hostDoc.createElement('span');title.style.cssText='font-size:12px;font-weight:600;margin-right:4px;color:#e5e7eb;max-width:24vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';title.textContent=payload.title||'媒体查看';
  bar.appendChild(title);
  function btn(label,titleTip,fn,cls){var b=hostDoc.createElement('button');b.type='button';b.className='mds-mv-btn '+(cls||'');b.textContent=label;b.title=titleTip||label;b.addEventListener('click',function(ev){ev.stopPropagation();fn(b);});bar.appendChild(b);return b;}
  btn('−','缩小',function(){zoomAt(0.8);});
  zoomLabel=hostDoc.createElement('span');zoomLabel.className='mds-mv-zoom-label';zoomLabel.textContent='100%';bar.appendChild(zoomLabel);
  btn('＋','放大',function(){zoomAt(1.25);});
  btn('100%','原始比例',function(){fitToStage('original');});
  btn('适应窗口','适应当前屏幕',function(){fitToStage('contain');});
  if(payload.tex){
    btn('复制 LaTeX','复制原始公式（不含分隔符）',function(){copyText(payload.tex,'已复制 LaTeX 源码');},'primary');
    var delim=payload.display?'$$':'$';
    btn('复制带符号','复制含分隔符的公式',function(){copyText(delim+'\\n'+payload.tex+'\\n'+delim,'已复制带分隔符公式');});
    btn('查看源码','展开/收起 LaTeX 源码文本',function(){
      if(latexPanel.style.display==='block'){latexPanel.style.display='none';return;}
      latexPanel.style.display='block';var pre=latexPanel.querySelector('pre');if(pre)pre.textContent=payload.tex;
    });
  }
  var closeBtn=btn('关闭 Esc','关闭查看器（返回原阅读位置）',close,'close');closeBtn.setAttribute('data-testid','media-viewer-close');
  var hint=hostDoc.createElement('div');hint.className='mds-mv-hint';hint.textContent='滚轮缩放 · 拖动平移 · 双击切换放大/适应 · 双指捏合缩放 · Esc 关闭';bar.appendChild(hint);
  overlay.appendChild(bar);
  stage=hostDoc.createElement('div');stage.className='mds-mv-stage';
  canvas=hostDoc.createElement('div');canvas.className='mds-mv-canvas'+(payload.kind==='image'?' is-image':'');
  if(payload.kind==='image'){canvas.appendChild(payload.node);naturalW=payload.width||800;naturalH=payload.height||600;canvas.style.width=naturalW+'px';canvas.style.height=naturalH+'px';}
  else{canvas.appendChild(payload.node);canvas.style.width=(payload.width||800)+'px';canvas.style.height=(payload.height||300)+'px';naturalW=payload.width||800;naturalH=payload.height||300;}
  stage.appendChild(canvas);overlay.appendChild(stage);
  if(payload.tex){latexPanel=hostDoc.createElement('div');latexPanel.className='mds-mv-latex-panel';var pre=hostDoc.createElement('pre');pre.textContent=payload.tex;latexPanel.appendChild(pre);stage.appendChild(latexPanel);}
  hostDoc.body.appendChild(overlay);
  if(!hostDoc.getElementById('mds-mv-style')){var st=hostDoc.createElement('style');st.id='mds-mv-style';st.textContent=${cssLiteral}+ '\\n' + getKatexCss();hostDoc.head.appendChild(st);}
  bindGestures();
  keyHandler=function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}};
  hostDoc.addEventListener('keydown',keyHandler,true);
  if(document!==hostDoc){document.addEventListener('keydown',keyHandler,true);}
  window.addEventListener('keydown',keyHandler,true);
  requestAnimationFrame(function(){
    if(!canvas)return;
    var r=canvas.getBoundingClientRect();naturalW=r.width/(scale||1)||naturalW;naturalH=r.height/(scale||1)||naturalH;
    fitToStage('contain');
  });
}
function openTarget(el){
  if(!el)return;
  if(el.tagName==='IMG'){
    var src=el.getAttribute('src')||'';
    if(!safeImg(src)){showToast('该图片源不允许预览');return;}
    var im=document.createElement('img');im.src=src;im.alt=el.getAttribute('alt')||'';
    var doOpen=function(){openPayload({kind:'image',node:im,width:im.naturalWidth||800,height:im.naturalHeight||600,title:el.getAttribute('alt')||'图片预览'});};
    if(im.complete&&im.naturalWidth)doOpen();else{im.onload=doOpen;im.onerror=function(){doOpen();};}
    return;
  }
  var mWrap=el.closest?el.closest('.mermaid-block, .mermaid-svg, .mermaid-diagram'):null;
  var isMath=el.closest&&el.closest('[data-tex], .katex');
  var svg=null;
  if(!isMath){svg=(mWrap?(el.tagName&&el.tagName.toLowerCase()==='svg'?el:mWrap.querySelector('svg')):(el.tagName&&el.tagName.toLowerCase()==='svg'&&el.classList.contains('mermaid-svg-svg')?el:null));}
  if(svg){
    var clone=svg.cloneNode(true);
    var vb=svg.viewBox&&svg.viewBox.baseVal;var w=vb&&vb.width?vb.width:900,h=vb&&vb.height?vb.height:480;
    var factor=w<640?Math.max(1.4,900/w):1;
    var pw=Math.round(w*factor),ph=Math.round(h*factor);
    clone.setAttribute('width',String(pw));clone.setAttribute('height',String(ph));
    clone.style.maxWidth='none';clone.style.maxHeight='none';clone.style.width=pw+'px';clone.style.height=ph+'px';clone.style.flexShrink='0';
    openPayload({kind:'svg',node:clone,width:pw,height:ph,title:'矢量图表'});
    return;
  }
  var mathEl=(el.closest&&el.closest('[data-tex]'))||el;
  var tex=mathEl.getAttribute&&mathEl.getAttribute('data-tex');
  if(tex){
    if(mathEl.classList.contains('math-error-block')||mathEl.classList.contains('math-error-inline')){copyText(tex,'已复制公式源码');return;}
    var cloneM=mathEl.cloneNode(true);
    cloneM.querySelectorAll('.math-src').forEach(function(n){n.remove();});
    cloneM.style.display='inline-block';cloneM.style.width='auto';cloneM.style.overflow='visible';
    openPayload({kind:'math',node:cloneM,tex:tex,display:mathEl.getAttribute('data-display')==='1',width:Math.max(420,(mathEl.getBoundingClientRect().width||600)+60),height:Math.max(90,mathEl.getBoundingClientRect().height||120),title:'数学公式'});
  }
}
document.addEventListener('click',function(e){
  var t=e.target;if(!t||!t.closest)return;
  if(t.closest('.code-copy-btn, a, button, input, label, .no-viewer, .mds-mv-overlay'))return;
  if(!t.closest('#preview-root, .doc-body, .reader-main'))return;
  var target=t.closest('[data-tex], img, .mermaid-block, .mermaid-svg, .mermaid-diagram, svg.mermaid-svg-svg');
  if(target){e.preventDefault();openTarget(target);}
});
document.addEventListener('dblclick',function(e){
  var t=e.target;if(!t||!t.closest)return;
  if(t.closest('.mds-mv-overlay'))return;
  var m=t.closest('[data-tex]');if(!m||m.classList.contains('math-error-block')||m.classList.contains('math-error-inline'))return;
  if(t.closest('.doc-body, .reader-main, #preview-root')){e.preventDefault();e.stopPropagation();copyText(m.getAttribute('data-tex')||'','已复制 LaTeX 源码');}
},true);
document.addEventListener('contextmenu',function(e){
  var t=e.target;if(!t||!t.closest||!t.closest('.doc-body, .reader-main, #preview-root'))return;
  var m=t.closest('[data-tex]');if(!m||!m.getAttribute('data-tex'))return;
  e.preventDefault();closeMenu();
  var d=getHostDoc(),menu=d.createElement('div');menu.className='mds-mv-menu';
  var tex=m.getAttribute('data-tex'),disp=m.getAttribute('data-display')==='1';
  function item(label,fn){var b=d.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',function(ev){ev.stopPropagation();closeMenu();fn();});menu.appendChild(b);}
  item('放大查看公式',function(){openTarget(m);});
  item('复制 LaTeX 源码',function(){copyText(tex,'已复制 LaTeX 源码');});
  item('复制含分隔符公式',function(){var dm=disp?'$$':'$';copyText(dm+'\\n'+tex+'\\n'+dm,'已复制带分隔符公式');});
  menu.style.left=Math.min(e.clientX,window.innerWidth-210)+'px';menu.style.top=Math.min(e.clientY,window.innerHeight-140)+'px';
  d.body.appendChild(menu);
  setTimeout(function(){d.addEventListener('click',function once(){closeMenu();d.removeEventListener('click',once);});},20);
});
window.MDStudioMediaViewer={open:openTarget,close:close,copyLatex:copyText};
})();`;
}
