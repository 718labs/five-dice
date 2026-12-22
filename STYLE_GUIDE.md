# Five Dice — Style Guide & Design Tokens

## Brand Identity

- **Name:** Five Dice
- **Logo (`public/logo.svg`):** Flat vector mark depicting five rounded ivory dice (`#F8FAFC`) with Felt Emerald (`#10B981`) and Warm Amber (`#F59E0B`) pips on a Deep Slate (`#0F172A`) rounded square canvas. No text inside the mark.
- **Voice:** Crisp, focused, tactile, and friendly. Clear scoring cues without clutter.

## Color Palette

| Token | CSS Variable | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Deep Slate | `--color-bg` | `#0F172A` | App background, primary button text |
| Elevated Slate | `--color-surface` | `#1E293B` | Cards, scorecards, secondary button fill, ghost hover |
| Border | `--color-border` | `#334155` | Hairline dividers, card borders, input borders |
| Felt Emerald | `--color-primary` | `#10B981` | Primary CTA, active player badge, emerald pips |
| Felt Emerald Hover | `--color-primary-hover` | `#059669` | Primary button hover |
| Felt Emerald Active | `--color-primary-active` | `#047857` | Primary button pressed state |
| Felt Emerald Focus | `--color-primary-focus` | `#34D399` | 2px accessible focus ring |
| Warm Amber | `--color-accent` | `#F59E0B` | Upper bonus progress/earned, winner highlight, NEW badge, amber pips |
| Ivory | `--color-ivory` | `#F8FAFC` | Die faces and primary text |
| Muted Slate | `--color-muted` | `#94A3B8` | Secondary labels, captions, empty states |
| Crimson | `--color-error` | `#EF4444` | Zero/bust preview scores, destructive confirmation |

## Typography

| Role | Family | Weight | Size / Line-Height | Extra |
| :--- | :--- | :--- | :--- | :--- |
| Display | Space Grotesk | 700 (Bold) | `32px / 1.15` | Hero wordmark, final grand total |
| H1 | Space Grotesk | 700 (Bold) | `24px / 1.25` | Screen titles |
| H2 | Space Grotesk | 700 (Bold) | `20px / 1.3` | Section headers |
| Body | Inter | 400 (Regular) | `16px / 1.5` | Standard prose, player names, buttons |
| Scores | JetBrains Mono | 500 (Medium) | `18px / 1.2` | `font-variant-numeric: tabular-nums` |
| Caption | Inter | 400 (Regular) | `12px / 1.4` | Mode badges, turn metadata, hints |

## Button States

- **Primary:** `#10B981` fill, `#0F172A` text. Hover `#059669`. Active `transform: scale(0.97)` + `#047857`. Focus `2px solid #34D399` ring. Disabled `opacity: 0.4`.
- **Secondary:** `#1E293B` fill, `1px solid #334155` border, `#F8FAFC` text. Hover subtle border brighten.
- **Ghost:** Transparent background, `#F8FAFC` or `#94A3B8` text. Hover `#1E293B`.

## Spacing & Radius

- **Spacing (4px base):** `xs: 4px`, `sm: 8px`, `md: 12px`, `lg: 16px`, `xl: 24px`, `2xl: 32px`, `3xl: 48px`.
- **Radius:** `sm: 6px`, `md: 12px`, `lg: 16px`, `full: 9999px`.

## Icons

- Uniform `2px` stroke width.
- `stroke-linecap="round"` and `stroke-linejoin="round"`.
- Designed on a `24px × 24px` grid (`viewBox="0 0 24 24"`).
