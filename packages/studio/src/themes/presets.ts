import type { StudioTheme } from './themeRegistry.js';

export const STUDIO_THEMES: StudioTheme[] = [
  {
    id: 'jubi-obito',
    name: 'JubiObito',
    tagline: 'Obsidian void, glacier silver & Rinnegan violet',
    category: 'signature',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#06090e', bgGrid: 'rgba(168, 203, 224, 0.08)', panel: '#0d1219', panel2: '#151d28',
      border: '#2a3748', borderDashed: '#6fa4c7',
      text: '#edf3f8', muted: '#9db1c7', accent: '#9fd0f0', violet: '#c4b0ff',
      green: '#5eead4', amber: '#fde047', red: '#fb7185'
    }
  },
  {
    id: 'bytebytego-dark',
    name: 'ByteByteGo Dark',
    tagline: 'Classic deep navy architecture board',
    category: 'signature',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#080d1a', bgGrid: 'rgba(148, 163, 184, 0.09)', panel: '#0f172a', panel2: '#17223a',
      border: '#2b3b55', borderDashed: '#38bdf8',
      text: '#f1f5f9', muted: '#9eb0c7', accent: '#56ccf2', violet: '#b8a5ff',
      green: '#4ade80', amber: '#fcd34d', red: '#fda4af'
    }
  },
  {
    id: 'github-dark',
    name: 'GitHub Primer Dark',
    tagline: 'WCAG AAA enterprise dark contrast standard',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#0d1117', bgGrid: 'rgba(139, 148, 158, 0.1)', panel: '#161b22', panel2: '#21262d',
      border: '#30363d', borderDashed: '#58a6ff',
      text: '#e6edf3', muted: '#9da7b3', accent: '#79c0ff', violet: '#d2a8ff',
      green: '#56d364', amber: '#e3b341', red: '#ff7b72'
    }
  },
  {
    id: 'github-light',
    name: 'GitHub Primer Light',
    tagline: 'Crisp WCAG AAA daylight developer palette',
    category: 'light',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#f6f8fa', bgGrid: 'rgba(31, 35, 40, 0.09)', panel: '#ffffff', panel2: '#eaeef2',
      border: '#d0d7de', borderDashed: '#0969da',
      text: '#1f2328', muted: '#57606a', accent: '#0550ae', violet: '#6639ba',
      green: '#116329', amber: '#7d4e00', red: '#cf222e'
    }
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    tagline: 'Slate-white crisp paper UML aesthetic',
    category: 'light',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#f1f5f9', bgGrid: 'rgba(15, 23, 42, 0.1)', panel: '#ffffff', panel2: '#e2e8f0',
      border: '#cbd5e1', borderDashed: '#475569',
      text: '#0f172a', muted: '#475569', accent: '#0369a1', violet: '#6d28d9',
      green: '#065f46', amber: '#92400e', red: '#be123c'
    }
  },
  {
    id: 'catppuccin-latte',
    name: 'Catppuccin Latte',
    tagline: 'Soft pastel daylight with zero harsh glare',
    category: 'light',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#eff1f5', bgGrid: 'rgba(76, 79, 105, 0.09)', panel: '#ffffff', panel2: '#e6e9ef',
      border: '#bcc0cc', borderDashed: '#1e66f5',
      text: '#383b54', muted: '#5c5f77', accent: '#1e50b5', violet: '#6f2dbd',
      green: '#2a6f28', amber: '#93540a', red: '#b40d2b'
    }
  },
  {
    id: 'sketch',
    name: 'Sketch Blueprint',
    tagline: 'Warm notebook ink & hand-drawn flows',
    category: 'sketch',
    mermaidTheme: 'base',
    mermaidLook: 'handDrawn',
    tokens: {
      bg: '#fdfbf2', bgGrid: 'rgba(30, 41, 59, 0.08)', panel: '#ffffff', panel2: '#f5efdc',
      border: '#1e293b', borderDashed: '#1e293b',
      text: '#111827', muted: '#374151', accent: '#1d4ed8', violet: '#6d28d9',
      green: '#166534', amber: '#92400e', red: '#b91c1c'
    }
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    tagline: 'Storm indigo with electric blue & teal',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#1a1b26', bgGrid: 'rgba(122, 162, 247, 0.1)', panel: '#222536', panel2: '#292e42',
      border: '#3b4261', borderDashed: '#7aa2f7',
      text: '#d5ddf8', muted: '#9aa7d6', accent: '#7dcfff', violet: '#c6a8ff',
      green: '#73daca', amber: '#f0bd65', red: '#ff7a93'
    }
  },
  {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    tagline: 'Low-fatigue pastel mauve & sapphire',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#181825', bgGrid: 'rgba(203, 166, 247, 0.09)', panel: '#1e1e2e', panel2: '#2b2b3d',
      border: '#45475a', borderDashed: '#cba6f7',
      text: '#dce2fb', muted: '#a8b0cc', accent: '#89b4fa', violet: '#cba6f7',
      green: '#a6e3a1', amber: '#fab387', red: '#f38ba8'
    }
  },
  {
    id: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    tagline: 'Retro warm charcoal, gold & aqua',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#1d2021', bgGrid: 'rgba(250, 189, 47, 0.09)', panel: '#282828', panel2: '#35312e',
      border: '#504945', borderDashed: '#fabd2f',
      text: '#f2e5bc', muted: '#bdae93', accent: '#8ec07c', violet: '#e39ab0',
      green: '#b8bb26', amber: '#fabd2f', red: '#ff7b66'
    }
  },
  {
    id: 'dracula',
    name: 'Dracula',
    tagline: 'Midnight purple, orchid & cyan glow',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#1e1f29', bgGrid: 'rgba(189, 147, 249, 0.09)', panel: '#282a36', panel2: '#343746',
      border: '#4d526b', borderDashed: '#bd93f9',
      text: '#f8f8f2', muted: '#a9b6d6', accent: '#8be9fd', violet: '#caa9fa',
      green: '#69ff94', amber: '#f1fa8c', red: '#ff7777'
    }
  },
  {
    id: 'nord',
    name: 'Nord Frost',
    tagline: 'Arctic polar slate & aurora teal',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#232832', bgGrid: 'rgba(136, 192, 208, 0.1)', panel: '#2e3440', panel2: '#3b4252',
      border: '#4c566a', borderDashed: '#88c0d0',
      text: '#eceff4', muted: '#b4c2d4', accent: '#88c0d0', violet: '#cfa8ca',
      green: '#a3be8c', amber: '#ebcb8b', red: '#f49aa2'
    }
  },
  {
    id: 'kanagawa',
    name: 'Kanagawa Wave',
    tagline: 'Sumi ink, wave blue & carp gold',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#16161d', bgGrid: 'rgba(126, 156, 216, 0.09)', panel: '#1f1f28', panel2: '#2a2a37',
      border: '#424256', borderDashed: '#7e9cd8',
      text: '#e6e1c8', muted: '#aab7d6', accent: '#8baae6', violet: '#b49cd8',
      green: '#98bb6c', amber: '#e6c384', red: '#ff7070'
    }
  },
  {
    id: 'rose-pine',
    name: 'Rose Pine',
    tagline: 'Soho dark plum, rose gold & iris',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#191724', bgGrid: 'rgba(235, 188, 186, 0.09)', panel: '#1f1d2e', panel2: '#2a273f',
      border: '#444061', borderDashed: '#ebbcba',
      text: '#e5e3f7', muted: '#a8a3c4', accent: '#9ccfd8', violet: '#c4a7e7',
      green: '#70c2cc', amber: '#f6c177', red: '#f287a4'
    }
  },
  {
    id: 'matrix',
    name: 'Matrix',
    tagline: 'CRT phosphor green on pitch black',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#030804', bgGrid: 'rgba(74, 222, 128, 0.1)', panel: '#08130b', panel2: '#0f2314',
      border: '#1d4d2a', borderDashed: '#4ade80',
      text: '#dcfce7', muted: '#86efac', accent: '#4ade80', violet: '#a7f3d0',
      green: '#6ee7b7', amber: '#d9f99d', red: '#fda4af'
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    tagline: 'Electric yellow, hot pink & laser cyan',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#0a0514', bgGrid: 'rgba(34, 211, 238, 0.1)', panel: '#120924', panel2: '#1d1035',
      border: '#3b2466', borderDashed: '#22d3ee',
      text: '#f8fafc', muted: '#b8c3ff', accent: '#38e4ff', violet: '#f788c6',
      green: '#4ade80', amber: '#fde047', red: '#ff7192'
    }
  },
  {
    id: 'lumon',
    name: 'Lumon',
    tagline: 'Sterile corporate teal & razor cyan',
    category: 'dark',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#061417', bgGrid: 'rgba(94, 234, 212, 0.09)', panel: '#0b2024', panel2: '#122f35',
      border: '#20515b', borderDashed: '#5eead4',
      text: '#e6f6fe', muted: '#94d5eb', accent: '#5eead4', violet: '#7dd3fc',
      green: '#4ade80', amber: '#fde047', red: '#fb7185'
    }
  },
  {
    id: 'everforest-light',
    name: 'Everforest Light',
    tagline: 'Warm sunlit parchment & moss accents',
    category: 'light',
    mermaidTheme: 'base',
    mermaidLook: 'classic',
    tokens: {
      bg: '#f4edd8', bgGrid: 'rgba(60, 71, 77, 0.09)', panel: '#fdf8eb', panel2: '#eae0c8',
      border: '#c7bd9f', borderDashed: '#5c6a72',
      text: '#2d353b', muted: '#4f5b62', accent: '#155e80', violet: '#963475',
      green: '#4c6b00', amber: '#875400', red: '#ba2623'
    }
  },
  {
    id: 'aquarelle-sketch',
    name: 'Aquarelle Sketch',
    tagline: 'Pastel studio wash with hand-drawn ink',
    category: 'sketch',
    mermaidTheme: 'base',
    mermaidLook: 'handDrawn',
    tokens: {
      bg: '#f2effd', bgGrid: 'rgba(49, 46, 129, 0.08)', panel: '#ffffff', panel2: '#e6e0fb',
      border: '#312e81', borderDashed: '#4338ca',
      text: '#1e1b4b', muted: '#4338ca', accent: '#3730a3', violet: '#6b21a8',
      green: '#065f46', amber: '#92400e', red: '#be123c'
    }
  }
];
