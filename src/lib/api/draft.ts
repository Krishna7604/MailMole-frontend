import { apiClient } from './client';

export type DraftMode = 'generate' | 'rephrase' | 'suggest' | 'quick-reply';

export interface DraftResult {
  text?: string;
  options?: string[];
  refused?: string;
}

// AI reply writer (see backend AiDraftService). Refused kinds: 'restricted'
// (never touches a provider), 'suspicious-content'.
export async function requestDraft(
  threadId: number,
  opts: { mode: DraftMode; text?: string },
): Promise<DraftResult> {
  return apiClient.post<DraftResult>(`/threads/${threadId}/draft`, opts);
}

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain-text model output → safe paragraph HTML for the composer. */
export function draftTextToHtml(text: string): string {
  const paras = text
    .split(/\n\s*\n/)
    .map((p) => escapeHtml(p.trim()).replace(/\n/g, '<br/>'))
    .filter((p) => p.length > 0);
  return paras.length > 0 ? paras.map((p) => `<p>${p}</p>`).join('') : '';
}
