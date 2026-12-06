export type ThemeChoice = 'system' | 'light' | 'dark';
export type LibraryView = 'list' | 'grid';
export type LibrarySort = 'opened' | 'name' | 'size';
export type Preferences = {
  theme: ThemeChoice;
  libraryView: LibraryView;
  librarySort: LibrarySort;
  railExpanded: boolean;
  readerPanelWidth: number;
};

/** Must match the key read by the inline theme script in src/app/layout.tsx. */
export const PREFERENCES_KEY = 'pdf-studio-preferences';
export const MIN_PANEL_WIDTH = 180;
export const MAX_PANEL_WIDTH = 420;
export const defaultPreferences: Preferences = {theme: 'system', libraryView: 'list', librarySort: 'opened', railExpanded: false, readerPanelWidth: 240};

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => allowed.includes(value as T) ? value as T : fallback;

export function clampPanelWidth(width: number): number {
  return Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, Math.round(width)));
}

/** Accept anything read back from storage and return a complete, valid preference set. */
export function normalizePreferences(raw: unknown): Preferences {
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  return {
    theme: oneOf(value.theme, ['system', 'light', 'dark'], defaultPreferences.theme),
    libraryView: oneOf(value.libraryView, ['list', 'grid'], defaultPreferences.libraryView),
    librarySort: oneOf(value.librarySort, ['opened', 'name', 'size'], defaultPreferences.librarySort),
    railExpanded: typeof value.railExpanded === 'boolean' ? value.railExpanded : defaultPreferences.railExpanded,
    readerPanelWidth: typeof value.readerPanelWidth === 'number' && Number.isFinite(value.readerPanelWidth) ? clampPanelWidth(value.readerPanelWidth) : defaultPreferences.readerPanelWidth,
  };
}

export function loadPreferences(): Preferences {
  try {
    return normalizePreferences(JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}'));
  } catch {
    return defaultPreferences;
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    // Preferences are a convenience; the interface still works when storage is unavailable.
  }
}

export function resolveTheme(choice: ThemeChoice, systemPrefersDark: boolean): 'light' | 'dark' {
  return choice === 'system' ? (systemPrefersDark ? 'dark' : 'light') : choice;
}
