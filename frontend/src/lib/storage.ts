import { SavedTemplate, StyleSettings } from './types';
import type { ExportPurpose, MobilePdfPreset } from './mobileReading';

export const STORAGE_KEYS = {
  draft: 'mdstudio.draft.v1',
  history: 'mdstudio.history.v1',
  templates: 'mdstudio.templates.v1',
  prefs: 'mdstudio.prefs.v1',
};

export interface HistoryEntry {
  id: string;
  name: string;
  text: string;
  timestamp: number;
}

export interface SavedPrefs {
  templateId: string;
  settings: StyleSettings;
  uiTheme: 'light' | 'dark';
  exportPurpose?: ExportPurpose;
  mobilePdfPreset?: MobilePdfPreset;
  mobileFontSize?: number;
}

export function loadDraft(): string | null {
  try { return localStorage.getItem(STORAGE_KEYS.draft); } catch { return null; }
}

export function saveDraft(text: string): boolean {
  try { localStorage.setItem(STORAGE_KEYS.draft, text); return true; } catch { return false; }
}

export function getHistory(): HistoryEntry[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.history) || '[]'); } catch { return []; }
}

export function pushHistory(text: string, name = '未命名文档'): HistoryEntry[] {
  const list = getHistory();
  if (list.length && list[0].text === text) return list;
  const firstLine = text.split('\n').find((l) => l.trim().length > 0)?.replace(/^#+\s*/, '') || name;
  const entry: HistoryEntry = {
    id: Date.now().toString(36),
    name: firstLine.slice(0, 30) || name,
    text,
    timestamp: Date.now(),
  };
  const next = [entry, ...list].slice(0, 25);
  try { localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next)); }
  catch { localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next.slice(0, 5))); }
  return next;
}

export function clearHistory() { localStorage.removeItem(STORAGE_KEYS.history); }

export function loadCustomTemplates(): SavedTemplate[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.templates) || '[]'); } catch { return []; }
}

export function saveCustomTemplate(tpl: SavedTemplate): SavedTemplate[] {
  const list = loadCustomTemplates();
  const idx = list.findIndex((t) => t.id === tpl.id);
  if (idx >= 0) list[idx] = tpl; else list.unshift(tpl);
  localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(list.slice(0, 50)));
  return list;
}

export function deleteCustomTemplate(id: string): SavedTemplate[] {
  const list = loadCustomTemplates().filter((t) => t.id !== id);
  localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(list));
  return list;
}

export function loadPrefs(): Partial<SavedPrefs> {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs) || '{}'); } catch { return {}; }
}

export function savePrefs(prefs: SavedPrefs): boolean {
  try { localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs)); return true; } catch { return false; }
}

export function clearAllLocalData() {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
}
