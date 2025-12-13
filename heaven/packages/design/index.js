/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI DESIGN SYSTEM — Unified Visual Language
 *   "Consistency is the soul of design."
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════
// BRAND COLORS
// ═══════════════════════════════════════════════════════════════════════════════

export const COLORS = {
  // Core palette
  bg: '#050510',
  bgAlt: '#0a0a12',
  text: '#ffffff',
  textMuted: 'rgba(255, 255, 255, 0.7)',
  textDim: 'rgba(255, 255, 255, 0.5)',

  // Brand colors by service
  vox: '#ff3366',
  voxDark: '#cc2952',
  voxLight: '#ff5580',

  codemaster: '#00ff88',
  codemasterDark: '#00cc6d',
  codemasterLight: '#33ff9f',

  books: '#ff9500',
  booksDark: '#cc7700',
  booksLight: '#ffaa33',

  lab: '#00aaff',
  labDark: '#0088cc',
  labLight: '#33bbff',

  portal: '#8855ff',
  portalDark: '#6d44cc',
  portalLight: '#9f77ff',

  // Utility colors
  success: '#00ff88',
  error: '#ff3366',
  warning: '#ff9500',
  info: '#00aaff',

  // Gradients (CSS strings)
  gradientVox: 'linear-gradient(135deg, #ff3366, #ff6b6b)',
  gradientCodemaster: 'linear-gradient(135deg, #00ff88, #00cc6d)',
  gradientBooks: 'linear-gradient(135deg, #ff9500, #ffcc00)',
  gradientLab: 'linear-gradient(135deg, #00aaff, #00ff88)',
  gradientPortal: 'linear-gradient(135deg, #ff3366, #8855ff, #00ff88)',
  gradientGold: 'linear-gradient(135deg, #ffd700, #ffaa00)'
};

// ═══════════════════════════════════════════════════════════════════════════════
// TYPOGRAPHY
// ═══════════════════════════════════════════════════════════════════════════════

export const FONTS = {
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  mono: "'SF Mono', 'Monaco', 'Inconsolata', 'Roboto Mono', Consolas, monospace",
  playful: "'Comic Sans MS', 'Comic Sans', cursive, sans-serif"
};

export const TYPE_SCALE = {
  xs: '0.75rem',
  sm: '0.875rem',
  base: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  '3xl': '2rem',
  '4xl': '2.5rem',
  '5xl': '3rem',
  '6xl': '4rem',
  '7xl': '5rem'
};

// ═══════════════════════════════════════════════════════════════════════════════
// SPACING & SIZING
// ═══════════════════════════════════════════════════════════════════════════════

export const SPACING = {
  0: '0',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem'
};

export const BORDER_RADIUS = {
  none: '0',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '20px',
  '3xl': '30px',
  full: '50px',
  circle: '50%'
};

// ═══════════════════════════════════════════════════════════════════════════════
// CSS RESET & BASE STYLES
// ═══════════════════════════════════════════════════════════════════════════════

export const CSS_RESET = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html { font-size: 16px; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
  body { font-family: ${FONTS.system}; background: ${COLORS.bg}; color: ${COLORS.text}; min-height: 100vh; line-height: 1.5; }
  a { color: inherit; text-decoration: none; }
  img { max-width: 100%; height: auto; display: block; }
  button, input, textarea, select { font: inherit; color: inherit; background: none; border: none; outline: none; }
  button { cursor: pointer; }
  ul, ol { list-style: none; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
  }
`;

// ═══════════════════════════════════════════════════════════════════════════════
// ANIMATIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const ANIMATIONS = `
  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-20px); }
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.8; transform: scale(1.05); }
  }

  @keyframes twinkle {
    0%, 100% { opacity: 0.5; }
    50% { opacity: 1; }
  }

  @keyframes glow {
    0%, 100% { box-shadow: 0 0 5px currentColor, 0 0 10px currentColor; }
    50% { box-shadow: 0 0 20px currentColor, 0 0 30px currentColor; }
  }

  @keyframes slideUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes slideIn {
    from { opacity: 0; transform: translateX(-20px); }
    to { opacity: 1; transform: translateX(0); }
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes wave {
    0%, 100% { transform: scaleY(1); }
    50% { transform: scaleY(0.5); }
  }

  @keyframes bounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
  }

  .animate-float { animation: float 6s ease-in-out infinite; }
  .animate-pulse { animation: pulse 2s ease-in-out infinite; }
  .animate-twinkle { animation: twinkle 4s ease-in-out infinite; }
  .animate-glow { animation: glow 2s ease-in-out infinite; }
  .animate-slideUp { animation: slideUp 0.5s ease-out; }
  .animate-slideIn { animation: slideIn 0.5s ease-out; }
  .animate-fadeIn { animation: fadeIn 0.5s ease-out; }
  .animate-spin { animation: spin 1s linear infinite; }
  .animate-bounce { animation: bounce 1s ease-in-out infinite; }
`;

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT STYLES
// ═══════════════════════════════════════════════════════════════════════════════

export const COMPONENTS = {
  // Starfield background
  starfield: `
    .stars {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background-image:
        radial-gradient(2px 2px at 20px 30px, rgba(255,255,255,0.3), transparent),
        radial-gradient(2px 2px at 40px 70px, rgba(255,255,255,0.2), transparent),
        radial-gradient(1px 1px at 90px 40px, rgba(255,255,255,0.3), transparent),
        radial-gradient(2px 2px at 130px 80px, rgba(255,255,255,0.2), transparent),
        radial-gradient(1px 1px at 160px 120px, rgba(255,255,255,0.4), transparent);
      background-size: 200px 200px;
      animation: twinkle 4s ease-in-out infinite;
    }
  `,

  // Container
  container: `
    .container {
      position: relative;
      z-index: 1;
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 ${SPACING[6]};
    }
    .container-sm { max-width: 640px; }
    .container-md { max-width: 768px; }
    .container-lg { max-width: 1024px; }
    .container-xl { max-width: 1280px; }
  `,

  // Buttons
  buttons: `
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: ${SPACING[2]};
      padding: ${SPACING[4]} ${SPACING[8]};
      border-radius: ${BORDER_RADIUS.full};
      font-weight: 600;
      font-size: ${TYPE_SCALE.base};
      transition: all 0.3s ease;
      cursor: pointer;
    }
    .btn:hover { transform: translateY(-3px); }
    .btn:active { transform: translateY(0); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

    .btn-primary { background: ${COLORS.vox}; color: white; }
    .btn-primary:hover { background: ${COLORS.voxDark}; box-shadow: 0 10px 30px -10px ${COLORS.vox}; }

    .btn-secondary { background: ${COLORS.codemaster}; color: ${COLORS.bg}; }
    .btn-secondary:hover { background: ${COLORS.codemasterDark}; box-shadow: 0 10px 30px -10px ${COLORS.codemaster}; }

    .btn-outline { background: transparent; border: 2px solid currentColor; }
    .btn-outline:hover { background: rgba(255,255,255,0.1); }

    .btn-sm { padding: ${SPACING[2]} ${SPACING[4]}; font-size: ${TYPE_SCALE.sm}; }
    .btn-lg { padding: ${SPACING[5]} ${SPACING[10]}; font-size: ${TYPE_SCALE.lg}; }
  `,

  // Cards
  cards: `
    .card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: ${BORDER_RADIUS['2xl']};
      padding: ${SPACING[8]};
      transition: all 0.4s ease;
    }
    .card:hover {
      transform: translateY(-5px);
      border-color: rgba(255, 255, 255, 0.2);
      box-shadow: 0 20px 60px -20px rgba(0, 0, 0, 0.5);
    }

    .card-vox:hover { border-color: ${COLORS.vox}; box-shadow: 0 20px 60px -20px ${COLORS.vox}40; }
    .card-codemaster:hover { border-color: ${COLORS.codemaster}; box-shadow: 0 20px 60px -20px ${COLORS.codemaster}40; }
    .card-books:hover { border-color: ${COLORS.books}; box-shadow: 0 20px 60px -20px ${COLORS.books}40; }
    .card-lab:hover { border-color: ${COLORS.lab}; box-shadow: 0 20px 60px -20px ${COLORS.lab}40; }
  `,

  // Forms
  forms: `
    .form-group { margin-bottom: ${SPACING[4]}; }

    .form-label {
      display: block;
      margin-bottom: ${SPACING[2]};
      font-weight: 500;
      color: ${COLORS.textMuted};
    }

    .form-input {
      width: 100%;
      padding: ${SPACING[4]};
      background: rgba(0, 0, 0, 0.3);
      border: 2px solid rgba(255, 255, 255, 0.1);
      border-radius: ${BORDER_RADIUS.xl};
      color: ${COLORS.text};
      font-size: ${TYPE_SCALE.base};
      transition: border-color 0.3s ease;
    }
    .form-input:focus { border-color: ${COLORS.codemaster}; }
    .form-input::placeholder { color: ${COLORS.textDim}; }
    .form-input.error { border-color: ${COLORS.error}; }

    .form-textarea { min-height: 120px; resize: vertical; }

    .form-select {
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='white' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 1rem center;
      padding-right: 2.5rem;
    }

    .form-error { color: ${COLORS.error}; font-size: ${TYPE_SCALE.sm}; margin-top: ${SPACING[1]}; }
  `,

  // Grid
  grid: `
    .grid { display: grid; gap: ${SPACING[6]}; }
    .grid-2 { grid-template-columns: repeat(2, 1fr); }
    .grid-3 { grid-template-columns: repeat(3, 1fr); }
    .grid-4 { grid-template-columns: repeat(4, 1fr); }
    .grid-auto { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }

    @media (max-width: 768px) {
      .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
    }
  `,

  // Utilities
  utilities: `
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .text-right { text-align: right; }

    .text-vox { color: ${COLORS.vox}; }
    .text-codemaster { color: ${COLORS.codemaster}; }
    .text-books { color: ${COLORS.books}; }
    .text-lab { color: ${COLORS.lab}; }
    .text-muted { color: ${COLORS.textMuted}; }
    .text-dim { color: ${COLORS.textDim}; }

    .bg-gradient-vox { background: ${COLORS.gradientVox}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .bg-gradient-codemaster { background: ${COLORS.gradientCodemaster}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .bg-gradient-books { background: ${COLORS.gradientBooks}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .bg-gradient-portal { background: ${COLORS.gradientPortal}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }

    .flex { display: flex; }
    .flex-col { flex-direction: column; }
    .items-center { align-items: center; }
    .justify-center { justify-content: center; }
    .justify-between { justify-content: space-between; }
    .gap-2 { gap: ${SPACING[2]}; }
    .gap-4 { gap: ${SPACING[4]}; }
    .gap-6 { gap: ${SPACING[6]}; }

    .hidden { display: none; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); border: 0; }
  `
};

// ═══════════════════════════════════════════════════════════════════════════════
// FULL STYLESHEET GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════

export function getStylesheet(service = 'portal') {
  return `
    ${CSS_RESET}
    ${ANIMATIONS}
    ${COMPONENTS.starfield}
    ${COMPONENTS.container}
    ${COMPONENTS.buttons}
    ${COMPONENTS.cards}
    ${COMPONENTS.forms}
    ${COMPONENTS.grid}
    ${COMPONENTS.utilities}
  `;
}

// ═══════════════════════════════════════════════════════════════════════════════
// HTML HEAD GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════

export function getHead({ title, description, service = 'portal', favicon = true, ogImage = null }) {
  const serviceColor = COLORS[service] || COLORS.portal;

  return `
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${description || 'NOIZY.AI — Where Sound is the Soul of Everything'}">
    <meta name="theme-color" content="${serviceColor}">
    <title>${title || 'NOIZY.AI'}</title>

    <!-- Open Graph -->
    <meta property="og:title" content="${title || 'NOIZY.AI'}">
    <meta property="og:description" content="${description || 'NOIZY.AI — Where Sound is the Soul of Everything'}">
    <meta property="og:type" content="website">
    ${ogImage ? `<meta property="og:image" content="${ogImage}">` : ''}

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title || 'NOIZY.AI'}">
    <meta name="twitter:description" content="${description || 'NOIZY.AI — Where Sound is the Soul of Everything'}">

    ${favicon ? `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌟</text></svg>">` : ''}

    <style>${getStylesheet(service)}</style>
  `;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE WRAPPER GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════

export function page({ title, description, service = 'portal', content, scripts = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getHead({ title, description, service })}
</head>
<body>
  <div class="stars"></div>
  ${content}
  ${scripts ? `<script>${scripts}</script>` : ''}
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FOOTER COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function footer({ service = 'portal', showGorunfree = true }) {
  const color = COLORS[service] || COLORS.codemaster;

  return `
    <footer style="text-align: center; padding: ${SPACING[12]} ${SPACING[6]}; border-top: 1px solid rgba(255,255,255,0.1);">
      <p style="color: ${COLORS.textDim}; margin-bottom: ${SPACING[2]};">
        Part of <a href="https://noizy.ai" style="color: ${color};">NOIZY.AI</a>
      </p>
      <p style="color: ${COLORS.textDim}; font-size: ${TYPE_SCALE.sm};">
        Built by Rob Plowman • 40 years of sound • GORUNFREE
      </p>
      ${showGorunfree ? `
        <div style="margin-top: ${SPACING[4]}; font-size: ${TYPE_SCALE['2xl']}; font-weight: 900; background: ${COLORS.gradientPortal}; -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
          GORUNFREE
        </div>
      ` : ''}
    </footer>
  `;
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  COLORS,
  FONTS,
  TYPE_SCALE,
  SPACING,
  BORDER_RADIUS,
  CSS_RESET,
  ANIMATIONS,
  COMPONENTS,
  getStylesheet,
  getHead,
  page,
  footer
};
