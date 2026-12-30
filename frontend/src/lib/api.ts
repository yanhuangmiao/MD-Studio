import { ExportFormat, StyleSettings } from './types';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';

export interface UploadResult {
  token: string;
  markdowns: { name: string; filename: string; text: string; sourcePath: string }[];
  imageCount: number;
  warnings: string[];
}

export interface ConvertResult {
  data: string;
  filename: string;
  mimeType: string;
  notes: string[];
  meta: Record<string, any>;
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data.detail === 'string') return data.detail;
    return JSON.stringify(data.detail || data);
  } catch {
    return `请求失败 (HTTP ${res.status})`;
  }
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function uploadFiles(files: File[]): Promise<UploadResult> {
  const form = new FormData();
  for (const f of files) form.append('files', f);
  const res = await fetch(`${API_BASE}/api/upload`, { method: 'POST', body: form });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export interface ConvertPayload {
  markdown: string;
  format: ExportFormat;
  templateId: string;
  settings: StyleSettings;
  options?: Record<string, any>;
  images?: Record<string, string>;
  filesToken?: string | null;
}

export async function convertDocument(payload: ConvertPayload, referenceDocx?: File | null): Promise<ConvertResult> {
  if (payload.format === 'docx' && referenceDocx) {
    const form = new FormData();
    form.append('markdown', payload.markdown);
    form.append('templateId', payload.templateId);
    form.append('settings', JSON.stringify(payload.settings));
    form.append('options', JSON.stringify(payload.options || {}));
    form.append('imagesJson', JSON.stringify(payload.images || {}));
    if (payload.filesToken) form.append('filesToken', payload.filesToken);
    form.append('referenceDocx', referenceDocx);
    const res = await fetch(`${API_BASE}/api/convert-docx`, { method: 'POST', body: form });
    if (!res.ok) throw new Error(await parseError(res));
    return res.json();
  }
  const res = await fetch(`${API_BASE}/api/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export function downloadBase64(dataB64: string, filename: string, mimeType = 'application/octet-stream') {
  const binary = atob(dataB64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

export interface BatchStartResult {
  jobId: string;
  total: number;
}

export interface BatchStatus {
  jobId: string;
  status: 'running' | 'completed';
  total: number;
  done: number;
  finishedTasks: number;
  results: { name: string; format: string; ok: boolean; filename?: string; error?: string; notes?: string[] }[];
}

export async function startBatch(payload: {
  items: { name: string; markdown: string }[];
  formats: ExportFormat[];
  templateId: string;
  settings: StyleSettings;
  filesToken?: string | null;
  images?: Record<string, string>;
}): Promise<BatchStartResult> {
  const res = await fetch(`${API_BASE}/api/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function getBatchStatus(jobId: string): Promise<BatchStatus> {
  const res = await fetch(`${API_BASE}/api/batch/${jobId}`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function fetchBatchZipBlob(jobId: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/batch/${jobId}/download`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.blob();
}

export async function downloadBatchZip(jobId: string) {
  const blob = await fetchBatchZipBlob(jobId);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MD-Studio-批量结果-${new Date().toISOString().slice(0, 10)}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function retryBatchFailed(jobId: string): Promise<{ jobId: string; retrying: number; status: string }> {
  const res = await fetch(`${API_BASE}/api/batch/${jobId}/retry-failed`, { method: 'POST' });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function convertMultiZipBackend(payload: {
  markdown: string;
  formats: ExportFormat[];
  templateId: string;
  settings: StyleSettings;
  options?: Record<string, any>;
  filesToken?: string | null;
  images?: Record<string, string>;
  referenceDocxB64?: string | null;
  zipStem: string;
}): Promise<{ blob: Blob; notes: string[] }> {
  const res = await fetch(`${API_BASE}/api/convert-zip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const blob = await res.blob();
  const hdr = res.headers.get('X-Export-Notes');
  return { blob, notes: hdr ? decodeURIComponent(hdr).split(' | ').filter(Boolean) : [] };
}
