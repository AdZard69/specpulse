export type ThemeCategory = 'signature' | 'dark' | 'light' | 'sketch';
export type GridStyle = 'dots' | 'lines' | 'cross' | 'none';
export type RadiusStyle = 'rounded' | 'sharp' | 'sketch';
export type FontMode = 'sans' | 'mono' | 'sketch';

export interface StudioTheme {
  id: string;
  name: string;
  tagline: string;
  category: ThemeCategory;
  mermaidTheme: 'dark' | 'default' | 'neutral';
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

export const STUDIO_THEMES: StudioTheme[] = [
  {
    id: 'jubi-obito',
    name: 'JubiObito',
    tagline: 'Obsidian void, glacier silver & Rinnegan violet',
    category: 'signature',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#050709', bgGrid: 'rgba(168, 203, 224, 0.065)', panel: '#0b0f14', panel2: '#121923',
      border: 'rgba(168, 203, 224, 0.22)', borderDashed: 'rgba(159, 208, 240, 0.45)',
      text: '#e9f1f7', muted: '#8a9bb0', accent: '#9fd0f0', violet: '#b69ef5',
      green: '#5eead4', amber: '#facc15', red: '#f43f5e'
    }
  },
  {
    id: 'bytebytego-dark',
    name: 'ByteByteGo Dark',
    tagline: 'Classic deep navy architecture board',
    category: 'signature',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#080d1a', bgGrid: 'rgba(148, 163, 184, 0.08)', panel: '#0f172a', panel2: '#162036',
      border: 'rgba(148, 163, 184, 0.22)', borderDashed: 'rgba(56, 189, 248, 0.45)',
      text: '#f1f5f9', muted: '#94a3b8', accent: '#38bdf8', violet: '#a78bfa',
      green: '#34d399', amber: '#fbbf24', red: '#fb7185'
    }
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    tagline: 'Crisp high-contrast paper UML look',
    category: 'light',
    mermaidTheme: 'default',
    mermaidLook: 'classic',
    tokens: {
      bg: '#f8fafc', bgGrid: 'rgba(15, 23, 42, 0.07)', panel: '#ffffff', panel2: '#f1f5f9',
      border: '#cbd5e1', borderDashed: '#64748b',
      text: '#0f172a', muted: '#475569', accent: '#0284c7', violet: '#7c3aed',
      green: '#059669', amber: '#d97706', red: '#e11d48'
    }
  },
  {
    id: 'sketch',
    name: 'Sketch Blueprint',
    tagline: 'Warm notebook ink & hand-drawn flows',
    category: 'sketch',
    mermaidTheme: 'neutral',
    mermaidLook: 'handDrawn',
    tokens: {
      bg: '#fffdf5', bgGrid: 'rgba(30, 41, 59, 0.06)', panel: '#fffbeb', panel2: '#fef3c7',
      border: '#1e293b', borderDashed: '#1e293b',
      text: '#1e293b', muted: '#475569', accent: '#2563eb', violet: '#7c3aed',
      green: '#16a34a', amber: '#d97706', red: '#dc2626'
    }
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    tagline: 'Storm indigo with electric neon blue',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#1a1b26', bgGrid: 'rgba(122, 162, 247, 0.08)', panel: '#1f2335', panel2: '#24283b',
      border: 'rgba(122, 162, 247, 0.25)', borderDashed: 'rgba(187, 154, 247, 0.45)',
      text: '#c0caf5', muted: '#7aa2f7', accent: '#7dcfff', violet: '#bb9af7',
      green: '#73daca', amber: '#e0af68', red: '#f7768e'
    }
  },
  {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    tagline: 'Pastel mauve, sapphire & warm espresso',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#181825', bgGrid: 'rgba(203, 166, 247, 0.07)', panel: '#1e1e2e', panel2: '#313244',
      border: 'rgba(180, 190, 254, 0.24)', borderDashed: 'rgba(203, 166, 247, 0.45)',
      text: '#cdd6f4', muted: '#a6adc8', accent: '#89b4fa', violet: '#cba6f7',
      green: '#a6e3a1', amber: '#fab387', red: '#f38ba8'
    }
  },
  {
    id: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    tagline: 'Retro warm charcoal, gold & aqua',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#1d2021', bgGrid: 'rgba(250, 189, 47, 0.07)', panel: '#282828', panel2: '#3c3836',
      border: 'rgba(235, 219, 178, 0.2)', borderDashed: 'rgba(250, 189, 47, 0.45)',
      text: '#ebdbb2', muted: '#a89984', accent: '#83a598', violet: '#d3869b',
      green: '#b8bb26', amber: '#fabd2f', red: '#fb4934'
    }
  },
  {
    id: 'dracula',
    name: 'Dracula',
    tagline: 'Midnight purple, orchid & cyan glow',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#1e1f29', bgGrid: 'rgba(189, 147, 249, 0.07)', panel: '#282a36', panel2: '#343746',
      border: 'rgba(189, 147, 249, 0.26)', borderDashed: 'rgba(139, 233, 253, 0.45)',
      text: '#f8f8f2', muted: '#8be9fd', accent: '#8be9fd', violet: '#bd93f9',
      green: '#50fa7b', amber: '#f1fa8c', red: '#ff5555'
    }
  },
  {
    id: 'nord',
    name: 'Nord Frost',
    tagline: 'Arctic polar slate & aurora teal',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#242933', bgGrid: 'rgba(136, 192, 208, 0.08)', panel: '#2e3440', panel2: '#3b4252',
      border: 'rgba(136, 192, 208, 0.24)', borderDashed: 'rgba(129, 161, 193, 0.45)',
      text: '#eceff4', muted: '#9fb2c9', accent: '#88c0d0', violet: '#b48ead',
      green: '#a3be8c', amber: '#ebcb8b', red: '#bf616a'
    }
  },
  {
    id: 'kanagawa',
    name: 'Kanagawa Wave',
    tagline: 'Sumi ink, wave blue & carp gold',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#16161d', bgGrid: 'rgba(126, 156, 216, 0.07)', panel: '#1f1f28', panel2: '#2a2a37',
      border: 'rgba(220, 215, 186, 0.2)', borderDashed: 'rgba(126, 156, 216, 0.45)',
      text: '#dcd7ba', muted: '#9cabca', accent: '#7e9cd8', violet: '#957fb8',
      green: '#76946a', amber: '#e6c384', red: '#e82424'
    }
  },
  {
    id: 'rose-pine',
    name: 'Rose Pine',
    tagline: 'Soho dark plum, rose gold & iris',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#191724', bgGrid: 'rgba(235, 188, 186, 0.07)', panel: '#1f1d2e', panel2: '#26233a',
      border: 'rgba(196, 167, 231, 0.22)', borderDashed: 'rgba(235, 188, 186, 0.45)',
      text: '#e0def4', muted: '#908caa', accent: '#9ccfd8', violet: '#c4a7e7',
      green: '#31748f', amber: '#f6c177', red: '#eb6f92'
    }
  },
  {
    id: 'matrix',
    name: 'Matrix',
    tagline: 'CRT phosphor green on pitch black',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#020603', bgGrid: 'rgba(34, 197, 94, 0.09)', panel: '#061009', panel2: '#0b1d10',
      border: 'rgba(74, 222, 128, 0.28)', borderDashed: 'rgba(34, 197, 94, 0.5)',
      text: '#dcfce7', muted: '#4ade80', accent: '#22c55e', violet: '#86efac',
      green: '#4ade80', amber: '#bef264', red: '#fb7185'
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    tagline: 'Electric yellow, hot pink & laser cyan',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#0a0514', bgGrid: 'rgba(34, 211, 238, 0.08)', panel: '#120924', panel2: '#1d1035',
      border: 'rgba(34, 211, 238, 0.28)', borderDashed: 'rgba(253, 224, 71, 0.45)',
      text: '#f8fafc', muted: '#a5b4fc', accent: '#22d3ee', violet: '#f472b6',
      green: '#34d399', amber: '#fde047', red: '#fb7185'
    }
  },
  {
    id: 'forest-night',
    name: 'Forest Night',
    tagline: 'Deep pine canopy & sage emerald',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#09120e', bgGrid: 'rgba(110, 231, 183, 0.07)', panel: '#0f1c16', panel2: '#172921',
      border: 'rgba(110, 231, 183, 0.22)', borderDashed: 'rgba(167, 243, 208, 0.42)',
      text: '#ecfdf5', muted: '#86efac', accent: '#6ee7b7', violet: '#a7f3d0',
      green: '#34d399', amber: '#fbbf24', red: '#f87171'
    }
  },
  {
    id: 'lumon',
    name: 'Lumon',
    tagline: 'Sterile corporate teal & razor cyan',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#061417', bgGrid: 'rgba(94, 234, 212, 0.07)', panel: '#0b2024', panel2: '#122f35',
      border: 'rgba(94, 234, 212, 0.25)', borderDashed: 'rgba(186, 230, 253, 0.45)',
      text: '#e0f2fe', muted: '#7dd3fc', accent: '#5eead4', violet: '#67e8f9',
      green: '#34d399', amber: '#fde047', red: '#fb7185'
    }
  },
  {
    id: 'crimson-gold',
    name: 'Crimson Gold',
    tagline: 'Deep obsidian wine & imperial gold',
    category: 'dark',
    mermaidTheme: 'dark',
    mermaidLook: 'classic',
    tokens: {
      bg: '#100709', bgGrid: 'rgba(245, 158, 11, 0.07)', panel: '#1a0c10', panel2: '#271217',
      border: 'rgba(245, 158, 11, 0.26)', borderDashed: 'rgba(244, 63, 94, 0.48)',
      text: '#fef2f2', muted: '#fca5a5', accent: '#f59e0b', violet: '#fb7185',
      green: '#34d399', amber: '#fbbf24', red: '#f43f5e'
    }
  },
  {
    id: 'everforest-light',
    name: 'Everforest Light',
    tagline: 'Warm sunlit parchment & moss accents',
    category: 'light',
    mermaidTheme: 'default',
    mermaidLook: 'classic',
    tokens: {
      bg: '#fdf6e3', bgGrid: 'rgba(92, 106, 114, 0.08)', panel: '#f8f0dc', panel2: '#efe5cc',
      border: '#c5bc9f', borderDashed: '#708089',
      text: '#3c474d', muted: '#708089', accent: '#3a94c5', violet: '#df69ba',
      green: '#8da101', amber: '#dfa000', red: '#f85552'
    }
  },
  {
    id: 'aquarelle-sketch',
    name: 'Aquarelle Sketch',
    tagline: 'Pastel studio wash with hand-drawn ink',
    category: 'sketch',
    mermaidTheme: 'neutral',
    mermaidLook: 'handDrawn',
    tokens: {
      bg: '#f5f3ff', bgGrid: 'rgba(79, 70, 229, 0.06)', panel: '#ffffff', panel2: '#ede9fe',
      border: '#312e81', borderDashed: '#4338ca',
      text: '#1e1b4b', muted: '#4f46e5', accent: '#4f46e5', violet: '#9333ea',
      green: '#059669', amber: '#d97706', red: '#e11d48'
    }
  }
];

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
    '--node-radius': radius,
    '--font-ui': fontUi,
    '--shadow': shadow
  };
}
