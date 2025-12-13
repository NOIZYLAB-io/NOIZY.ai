# NOIZY.AI Image Assets

## Directory Structure

```
assets/images/
├── logos/              # Brand logos
│   ├── noizy-logo.svg
│   ├── noizy-logo-dark.svg
│   ├── noizy-icon.svg
│   └── apps/
│       ├── codemaster-logo.svg
│       ├── vox-logo.svg
│       ├── fishybooks-logo.svg
│       ├── lab-logo.svg
│       └── network-logo.svg
│
├── icons/              # UI icons
│   ├── navigation/
│   ├── actions/
│   └── status/
│
├── backgrounds/        # Background images
│   ├── starfield.svg
│   ├── gradient-dark.svg
│   └── patterns/
│
├── illustrations/      # App illustrations
│   ├── onboarding/
│   ├── empty-states/
│   └── features/
│
└── network/           # Network diagrams
    ├── topology.svg
    ├── switch-diagram.svg
    └── port-map.svg
```

## Brand Colors

```css
:root {
  /* Primary */
  --noizy-green: #00ff88;
  --noizy-pink: #ff3366;

  /* Secondary */
  --noizy-blue: #00aaff;
  --noizy-orange: #ff9900;
  --noizy-purple: #aa00ff;

  /* Neutrals */
  --noizy-bg: #0a0a0a;
  --noizy-card: #111111;
  --noizy-border: #222222;
  --noizy-text: #ffffff;
  --noizy-gray: #888888;
}
```

## Logo Usage

### Primary Logo
- Use on dark backgrounds
- Minimum size: 32px height
- Clear space: 1x logo height on all sides

### App Logos
Each NOIZY.AI app has its own logo variant:
- **CODEMASTER**: Green terminal aesthetic
- **NOIZYVOX**: Pink audio wave
- **FISHYBOOKS**: Orange book illustration
- **NOIZYLAB**: Blue circuit design
- **NETWORK**: Blue-green switch diagram

## Icon System

Icons use a consistent 24x24 base grid with:
- 2px stroke weight
- Rounded corners (2px radius)
- Accent color for interactive states

## Network Diagrams

### DGS-1210-10 Switch Visualization
- 10 port layout
- Color-coded by function:
  - Gray: WAN uplinks
  - Blue: Jumbo frame enabled
  - Orange: SFP ports
  - Green: Link up indicator

---

GORUNFREE — NOIZY.AI
