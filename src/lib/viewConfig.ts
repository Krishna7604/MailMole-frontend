import { usePreferences } from './api/preferences';

// ViewConfig v1 DSL (mirrors backend src/modules/mole/types/view-config.ts).
// The backend owns validation; here we resolve stored (possibly partial or
// legacy) configs over these defaults so old rows keep rendering.
export type ThemeMode = 'light' | 'dark';
export type AccentName = 'indigo' | 'violet' | 'teal' | 'rose' | 'sky';

export const ACCENT_NAMES: AccentName[] = ['indigo', 'violet', 'teal', 'rose', 'sky'];

export interface ViewConfig {
  density: 'comfortable' | 'compact';
  theme: ThemeMode;
  accent: AccentName;
  sidebar: { hidden: string[] };
  mailbox: { previewLines: 1 | 2; showAvatars: boolean };
  dashboard: { showBrief: boolean };
}

export const DEFAULT_VIEW_CONFIG: ViewConfig = {
  density: 'comfortable',
  theme: 'light',
  accent: 'indigo',
  sidebar: { hidden: [] },
  mailbox: { previewLines: 1, showAvatars: true },
  dashboard: { showBrief: true },
};

export function resolveViewConfig(stored: unknown): ViewConfig {
  const s = (stored ?? {}) as Partial<ViewConfig>;
  return {
    density: s.density === 'compact' ? 'compact' : 'comfortable',
    theme: s.theme === 'dark' ? 'dark' : 'light',
    accent: (ACCENT_NAMES as string[]).includes(s.accent ?? '') ? (s.accent as AccentName) : 'indigo',
    sidebar: {
      hidden: Array.isArray(s.sidebar?.hidden)
        ? s.sidebar.hidden.filter((h): h is string => typeof h === 'string')
        : [],
    },
    mailbox: {
      previewLines: s.mailbox?.previewLines === 2 ? 2 : 1,
      showAvatars: s.mailbox?.showAvatars !== false,
    },
    dashboard: {
      showBrief: s.dashboard?.showBrief !== false,
    },
  };
}

/** Route key for sidebar.hidden matching (href '/app/ai-mailbox' → 'ai-mailbox'). */
export function routeKey(href: string): string {
  return href.replace(/^\/app\/?/, '') || 'dashboard';
}

export const useViewConfig = (): ViewConfig => {
  const { data } = usePreferences();
  if (!data) return DEFAULT_VIEW_CONFIG;
  return resolveViewConfig(data.viewConfig);
};
