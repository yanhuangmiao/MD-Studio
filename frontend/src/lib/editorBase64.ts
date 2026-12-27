import { EditorView, Decoration, WidgetType, ViewUpdate } from '@codemirror/view';
import { EditorState, RangeSet, Range, StateField, StateEffect } from '@codemirror/state';

export interface Base64ChipInfo {
  from: number;
  to: number;
  alt: string;
  mime: string;
  estimatedBytes: number;
}

const IMAGE_RE = /!\[([^\]\n]*)\]\(\s*(data:image\/(png|jpeg|jpg|gif|webp|bmp|svg\+xml);base64,[a-zA-Z0-9+/=\s]{1200,})\s*\)/gi;

export function findLongBase64Images(text: string): Base64ChipInfo[] {
  const out: Base64ChipInfo[] = [];
  IMAGE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = IMAGE_RE.exec(text))) {
    const src = m[2];
    const b64 = src.slice(src.indexOf(',') + 1).replace(/\s+/g, '');
    out.push({
      from: m.index,
      to: m.index + m[0].length,
      alt: m[1] || '内嵌图片',
      mime: m[3].toLowerCase(),
      estimatedBytes: Math.floor((b64.length * 3) / 4),
    });
  }
  return out;
}

function formatKb(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function extLabel(mime: string): string {
  if (mime === 'svg+xml') return 'SVG';
  if (mime === 'jpeg' || mime === 'jpg') return 'JPG';
  return mime.toUpperCase();
}

class Base64ChipWidget extends WidgetType {
  constructor(readonly alt: string, readonly mime: string, readonly sizeBytes: number) {
    super();
  }
  eq(other: Base64ChipWidget): boolean {
    return other.alt === this.alt && other.mime === this.mime && other.sizeBytes === this.sizeBytes;
  }
  toDOM(): HTMLElement {
    const span = document.createElement('span');
    span.className = 'cm-base64-chip';
    span.title = '图片编码已折叠显示（原稿完整保留）。点击展开查看，展开后可重新折叠或编辑。';
    span.textContent = `[图片] ${this.alt}.${extLabel(this.mime)} · 已嵌入 ${formatKb(this.sizeBytes)} · 展开`;
    span.style.cssText = 'display:inline-flex;align-items:center;max-width:100%;padding:2px 10px;margin:1px 2px;border-radius:6px;background:rgba(59,130,246,.11);color:#2563eb;border:1px solid rgba(59,130,246,.28);font-size:12px;font-family:inherit;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;user-select:none;';
    return span;
  }
  ignoreEvent(): boolean {
    return false;
  }
}

class Base64RefoldWidget extends WidgetType {
  toDOM(): HTMLElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cm-base64-refold-btn';
    btn.textContent = '折叠图片编码';
    btn.title = '重新折叠为图片标签（原稿内容不变）';
    btn.style.cssText = 'display:inline-flex;align-items:center;margin-left:6px;padding:1px 8px;border-radius:5px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-size:11px;cursor:pointer;user-select:none;';
    return btn;
  }
  ignoreEvent(): boolean {
    return false;
  }
}

function computeDecorations(state: EditorState, expanded: Set<number>): RangeSet<Decoration> {
  const text = state.doc.toString();
  const items = findLongBase64Images(text);
  const ranges: Range<Decoration>[] = [];
  for (const it of items) {
    if (expanded.has(it.from)) {
      ranges.push(Decoration.mark({ class: 'cm-base64-expanded' }).range(it.from, it.to));
      ranges.push(Decoration.widget({ widget: new Base64RefoldWidget(), side: 1 }).range(it.to));
    } else {
      ranges.push(Decoration.replace({ widget: new Base64ChipWidget(it.alt, it.mime, it.estimatedBytes) }).range(it.from, it.to));
    }
  }
  return Decoration.set(ranges, true);
}

export function createBase64CollapseExtension() {
  const toggleEffect = StateEffect.define<{ from: number; expand: boolean }>();
  const expandedField = StateField.define<Set<number>>({
    create() { return new Set(); },
    update(value: Set<number>, tr) {
      let next: Set<number> | null = null;
      for (const eff of tr.effects) {
        if (eff.is(toggleEffect)) {
          if (!next) next = new Set(value);
          if (eff.value.expand) next.add(eff.value.from); else next.delete(eff.value.from);
        }
      }
      return next || value;
    },
  });
  const decorationsField = StateField.define<RangeSet<Decoration>>({
    create(state) { return computeDecorations(state, new Set()); },
    update(deco, tr: ViewUpdate['state'] extends never ? never : import('@codemirror/state').Transaction) {
      if (!tr.docChanged && !tr.effects.some((e) => e.is(toggleEffect))) return deco;
      return computeDecorations(tr.state, tr.state.field(expandedField));
    },
    provide: (f) => EditorView.decorations.from(f),
  });
  return [
    expandedField,
    decorationsField,
    EditorView.domEventHandlers({
      mousedown(event) {
        const target = event.target as HTMLElement | null;
        const btn = target?.closest('.cm-base64-refold-btn') as HTMLElement | null;
        if (btn) {
          event.preventDefault();
        }
        return false;
      },
      click(event, view) {
        const target = event.target as HTMLElement | null;
        if (!target) return false;
        const refoldBtn = target.closest('.cm-base64-refold-btn') as HTMLElement | null;
        if (refoldBtn) {
          const items = findLongBase64Images(view.state.doc.toString());
          const expandedSet = view.state.field(expandedField);
          const btnRect = refoldBtn.getBoundingClientRect();
          const pos = view.posAtCoords({ x: btnRect.left, y: btnRect.top - 2 });
          const hit = items.find((x) => expandedSet.has(x.from) && x.to <= (pos ?? Infinity) + 2 && (pos == null || pos - x.to < 40000))
            || items.filter((x) => expandedSet.has(x.from)).slice(-1)[0];
          if (hit) {
            view.dispatch({ effects: toggleEffect.of({ from: hit.from, expand: false }) });
            return true;
          }
          return false;
        }
        const chip = target.closest('.cm-base64-chip') as HTMLElement | null;
        if (chip) {
          const pos = view.posAtDOM(chip);
          const hit = findLongBase64Images(view.state.doc.toString()).find((x) => x.from <= pos && x.to >= pos)
            || findLongBase64Images(view.state.doc.toString())[0];
          if (hit) {
            view.dispatch({ effects: toggleEffect.of({ from: hit.from, expand: true }), selection: { anchor: hit.to } });
            event.preventDefault();
            return true;
          }
        }
        return false;
      },
      dblclick(event, view) {
        const target = event.target as HTMLElement | null;
        if (!target || !target.closest('.cm-content')) return false;
        const pos = view.posAtDOM(target);
        if (pos == null) return false;
        const all = findLongBase64Images(view.state.doc.toString());
        const hit = all.find((x) => x.from <= pos && x.to >= pos && view.state.field(expandedField).has(x.from));
        if (hit) {
          view.dispatch({ effects: toggleEffect.of({ from: hit.from, expand: false }) });
          event.preventDefault();
          return true;
        }
        return false;
      },
    }),
  ];
}

/** Strip embedded base64 image data for reading stats so 1 MB of image data never counts as words. */
export function stripEmbeddedImagesForStats(md: string): string {
  return md.replace(/(!\[[^\]\n]*\]\(\s*)data:image\/[a-z0-9.+-]+;base64,[a-zA-Z0-9+/=\s]+(\s*(?:"[^"]*")?\s*\))/gi, '$1embedded-image$2');
}
