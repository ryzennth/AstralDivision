export const THEME_STORAGE_KEY = 'astral_division_theme_v1';
export const THEME_MODES = ['light', 'dark', 'system'];

export function getStoredThemeMode() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_MODES.includes(raw)) return raw;
  } catch {
    // ignore storage access errors
  }
  return 'dark';
}

export function saveThemeMode(mode) {
  const safe = THEME_MODES.includes(mode) ? mode : 'dark';
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, safe);
    } catch {
      // ignore storage access errors
    }
  }
  return safe;
}

export function resolveEffectiveTheme(mode) {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

export function applyDocumentTheme(mode) {
  const effective = resolveEffectiveTheme(mode);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = effective;
    root.dataset.themePreference = mode;
    root.classList.toggle('dark', effective === 'dark');
    root.classList.toggle('light', effective === 'light');
  }
  return effective;
}
