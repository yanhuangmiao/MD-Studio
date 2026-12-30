import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, dropCursor, rectangularSelection, crosshairCursor, highlightActiveLine } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { syntaxHighlighting, defaultHighlightStyle, HighlightStyle, indentOnInput, bracketMatching, foldGutter, foldKeymap } from '@codemirror/language';
import { searchKeymap, openSearchPanel, highlightSelectionMatches } from '@codemirror/search';
import { closeBrackets, closeBracketsKeymap, autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { tags as t } from '@lezer/highlight';
import { oneDark } from '@codemirror/theme-one-dark';
import { createBase64CollapseExtension } from '../lib/editorBase64';

export interface EditorHandle {
  undo: () => void;
  redo: () => void;
  openSearch: () => void;
  wrapSelection: (before: string, after: string) => void;
  insertText: (text: string) => void;
  replaceRange: (fromLine: number, toLine: number, newText: string) => void;
  focus: () => void;
  getView: () => EditorView | null;
  goToLine: (line: number) => void;
}

const lightHighlight = HighlightStyle.define([
  { tag: t.heading1, color: '#1d4ed8', fontWeight: '700', fontSize: '1.2em' },
  { tag: t.heading2, color: '#2563eb', fontWeight: '700' },
  { tag: t.heading3, color: '#3b82f6', fontWeight: '600' },
  { tag: t.heading, color: '#4f46e5', fontWeight: '600' },
  { tag: t.strong, fontWeight: '700', color: '#111827' },
  { tag: t.emphasis, fontStyle: 'italic', color: '#4b5563' },
  { tag: t.strikethrough, textDecoration: 'line-through' },
  { tag: t.link, color: '#2563eb', textDecoration: 'underline' },
  { tag: t.url, color: '#0891b2' },
  { tag: t.quote, color: '#059669' },
  { tag: t.monospace, color: '#be185d', fontFamily: 'Consolas, monospace' },
  { tag: t.meta, color: '#9333ea' },
  { tag: t.processingInstruction, color: '#7c3aed' },
]);

interface Props {
  value: string;
  onChange: (val: string) => void;
  dark?: boolean;
  onScrollFraction?: (fraction: number) => void;
  onCursorLine?: (line: number) => void;
  onInsertImageDataUrl?: (dataUrl: string, name: string) => void;
}

const MarkdownEditor = forwardRef<EditorHandle, Props>(function MarkdownEditor(
  { value, onChange, dark = false, onScrollFraction, onCursorLine, onInsertImageDataUrl },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const changeRef = useRef(onChange);
  const scrollRef = useRef(onScrollFraction);
  const cursorRef = useRef(onCursorLine);
  const imagePasteRef = useRef(onInsertImageDataUrl);
  changeRef.current = onChange;
  scrollRef.current = onScrollFraction;
  cursorRef.current = onCursorLine;
  imagePasteRef.current = onInsertImageDataUrl;

  useImperativeHandle(ref, () => ({
    undo: () => { if (viewRef.current) { undo(viewRef.current); viewRef.current.focus(); } },
    redo: () => { if (viewRef.current) { redo(viewRef.current); viewRef.current.focus(); } },
    openSearch: () => { if (viewRef.current) openSearchPanel(viewRef.current); },
    wrapSelection: (before: string, after: string) => {
      const view = viewRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      const selected = view.state.doc.sliceString(from, to);
      view.dispatch({ changes: { from, to, insert: before + selected + after }, selection: { anchor: from + before.length, head: to + before.length } });
      view.focus();
    },
    insertText: (text: string) => {
      const view = viewRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length } });
      view.focus();
    },
    replaceRange: (fromLine: number, toLine: number, newText: string) => {
      const view = viewRef.current;
      if (!view) return;
      const doc = view.state.doc;
      const f = doc.line(Math.max(1, Math.min(doc.lines, fromLine))).from;
      const tLine = Math.max(1, Math.min(doc.lines, toLine));
      const tPos = tLine === doc.lines ? doc.length : doc.line(tLine).to;
      view.dispatch({ changes: { from: f, to: tPos, insert: newText } });
      view.focus();
    },
    focus: () => viewRef.current?.focus(),
    getView: () => viewRef.current,
    goToLine: (line: number) => {
      const view = viewRef.current;
      if (!view) return;
      const doc = view.state.doc;
      const n = Math.max(1, Math.min(doc.lines, line));
      const info = doc.line(n);
      view.dispatch({ selection: { anchor: info.from, head: info.to }, effects: EditorView.scrollIntoView(info.from, { y: 'center' }) });
      view.focus();
    },
  }));

  useEffect(() => {
    if (!hostRef.current) return;
    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        markdown({ base: markdownLanguage }),
        createBase64CollapseExtension(),
        dark ? oneDark : syntaxHighlighting(lightHighlight),
        !dark ? syntaxHighlighting(defaultHighlightStyle, { fallback: true }) : [],
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ spellcheck: 'true', 'aria-label': 'Markdown 源码编辑器' }),
        keymap.of([
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          indentWithTab,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) changeRef.current(u.state.doc.toString());
          if (u.selectionSet && cursorRef.current) {
            cursorRef.current(u.state.doc.lineAt(u.state.selection.main.head).number);
          }
        }),
        EditorView.domEventHandlers({
          paste(e, view) {
            const items = Array.from(e.clipboardData?.items || []);
            const imgItem = items.find((it) => it.type.startsWith('image/'));
            if (!imgItem || !imagePasteRef.current) return false;
            const blob = imgItem.getAsFile();
            if (!blob) return false;
            e.preventDefault();
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') imagePasteRef.current?.(reader.result, `粘贴图片-${Date.now()}.png`);
            };
            reader.readAsDataURL(blob);
            return true;
          },
          scroll(_e, view) {
            const max = view.scrollDOM.scrollHeight - view.scrollDOM.clientHeight;
            if (max > 0 && scrollRef.current) scrollRef.current(view.scrollDOM.scrollTop / max);
          },
        }),
        EditorView.theme({
          '&': { height: '100%', fontSize: '13.5px' },
          '.cm-scroller': { fontFamily: '"JetBrains Mono", Consolas, "Microsoft YaHei", monospace', lineHeight: '1.7' },
          '.cm-content': { padding: '14px 0 120px' },
          '.tok-list': { color: dark ? '#c9d1d9' : '#1f2937' },
          '.cm-gutters': { backgroundColor: dark ? '#161922' : '#fafbfc', color: dark ? '#6b7280' : '#9ca3af', border: 'none' },
          '.cm-activeLineGutter': { backgroundColor: dark ? '#232938' : '#eef2ff', color: '#3b82f6' },
          '.cm-activeLine': { backgroundColor: dark ? 'rgba(255,255,255,0.03)' : 'rgba(59,130,246,0.04)' },
          '&.cm-focused': { outline: 'none' },
          '.cm-panels': { backgroundColor: dark ? '#1c2130' : '#f9fafb', color: dark ? '#e5e7eb' : '#111827' },
          '.cm-search input': { backgroundColor: dark ? '#11141c' : '#fff', color: dark ? '#fff' : '#111', border: '1px solid #d1d5db', borderRadius: '4px' },
          '.cm-search button': { backgroundColor: dark ? '#2a3245' : '#e5e7eb', color: 'inherit', border: 'none', borderRadius: '4px', padding: '2px 8px' },
        }),
      ],
    });
    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Recreate editor when dark theme changes
  }, [dark]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      const sel = view.state.selection.main;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
        selection: { anchor: Math.min(sel.head, value.length) },
      });
    }
  }, [value]);

  return <div ref={hostRef} style={{ height: '100%', overflow: 'hidden' }} />;
});

export default MarkdownEditor;

