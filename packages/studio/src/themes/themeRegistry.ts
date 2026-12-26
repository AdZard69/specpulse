import { STUDIO_THEMES } from './presets.js';
import { bestContrastText, contrastRatio } from './contrast.js';

export type ThemeCategory = 'signature' | 'dark' | 'light' | 'sketch';
export type GridStyle = 'dots' | 'lines' | 'cross' | 'none';
export type RadiusStyle = 'rounded' | 'sharp' | 'sketch';
export type FontMode = 'sans' | 'mono' | 'sketch';

export interface StudioTheme {
  id: string;
  name: string;
  tagline: string;
  category: ThemeCategory;
  mermaidTheme: 'base' | 'dark' | 'default' | 'neutral';
  mermaidLook: 'classic' | 'handDrawn';
  tokens: {
    bg: string;
    bgGrid: string;
    panel: string;
    panel2: string;
    border: string;
    borderDashed: string;
    text: string;
    muted: string;
    accent: string;
    violet: string;
    green: string;
    amber: string;
    red: string;
  };
}

export interface StudioPrefs {
  themeId: string;
  gridStyle: GridStyle;
  radiusStyle: RadiusStyle;
  fontMode: FontMode;
  animateEdges: boolean;
}

export { STUDIO_THEMES, bestContrastText, contrastRatio };

export function isLightTheme(theme: StudioTheme): boolean {
  return contrastRatio('#ffffff', theme.tokens.bg) < contrastRatio('#0b0f14', theme.tokens.bg);
}

const PREFS_KEY = 'specpulse.studio.prefs.v1';

export const DEFAULT_PREFS: StudioPrefs = {
  themeId: 'jubi-obito',
  gridStyle: 'dots',
  radiusStyle: 'rounded',
  fontMode: 'sans',
  animateEdges: true
};

export function loadStudioPrefs(): StudioPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<StudioPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveStudioPrefs(prefs: StudioPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota failures
  }
}

export function getThemeById(themeId: string): StudioTheme {
  return STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];
}

export function getThemeCssVars(theme: StudioTheme, prefs: StudioPrefs): Record<string, string> {
  const radius =
    prefs.radiusStyle === 'sharp'
      ? '4px'
      : prefs.radiusStyle === 'sketch'
        ? '14px 10px 16px 11px'
        : '12px';

  const fontUi =
    prefs.fontMode === 'mono'
      ? "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
      : prefs.fontMode === 'sketch'
        ? "'Comic Sans MS', 'Chalkboard SE', 'Segoe Print', cursive, sans-serif"
        : 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif';

  const shadow =
    theme.category === 'sketch' || prefs.radiusStyle === 'sketch'
      ? `3px 4px 0 ${theme.tokens.border}`
      : theme.category === 'light'
        ? '0 6px 20px rgba(15, 23, 42, 0.08)'
        : '0 10px 30px rgba(0, 0, 0, 0.6)';

  return {
    '--bg': theme.tokens.bg,
    '--bg-grid': theme.tokens.bgGrid,
    '--panel': theme.tokens.panel,
    '--panel-2': theme.tokens.panel2,
    '--border': theme.tokens.border,
    '--border-dashed': theme.tokens.borderDashed,
    '--text': theme.tokens.text,
    '--muted': theme.tokens.muted,
    '--accent': theme.tokens.accent,
    '--violet': theme.tokens.violet,
    '--green': theme.tokens.green,
    '--amber': theme.tokens.amber,
    '--red': theme.tokens.red,
    '--on-accent': bestContrastText(theme.tokens.accent),
    '--node-radius': radius,
    '--font-ui': fontUi,
    '--shadow': shadow
  };
}
