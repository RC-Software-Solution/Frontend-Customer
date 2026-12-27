# RC Customer · Heritage style direction (prototype stage)

Written with the ui-style-direction skill. Visual reference: `plugin-prototypes.html` (Light/Dark switch). Not yet applied to the app; no tokens changed in `theme/index.ts`.

**Feeling:** quiet, warm, premium. Cream paper and forest green; one bold sans; hairlines, not shadows.

## Colour
| Role | Light | Dark | Contrast (light / dark) |
|---|---|---|---|
| Ground | #FBF7EE | #0E1710 | |
| Card | #FFFFFF | #17231A | |
| Text | #0A0A0F | #EDEBE3 | 18.5 / 15.3 |
| Muted text | #6B614F | #9DB1A1 | 5.7 / 8.0 |
| Green fill (buttons, arrow, cart) | #69bf70, label #0A0A0F | same | 8.7 |
| Green text / icons | #2E7D32 | #69bf70 | 4.8 / 8.1 |
| Destructive | #B3321F | #FF9B8F | 5.8 / 9.0 |
| Hairline (decorative) | #e4dac6 | #243428 | never the only cue |
| Input border | #8a7f69 | #5d7563 | 3.7 / 3.6 (3:1 needed) |

Status chips (text on chip, light / dark): pending #8A5300 on #FFF3D6 / #F5C46B on #3A2D10; preparing #0B5CAD on #E3F0FD / #8CC4FF on #10294A; delivering #5B2EA6 on #EFE7FB / #C7ADFA on #2A1D4A; delivered #1B5E20 on #E4F4E6 / #8ED996 on #163820; cancelled #4F4F4F on #EEEEEE / #C9C9C9 on #2B2B2B; delivery failed #A12622 on #FDE8E7 / #FF9C96 on #4A1816. All 5.7:1 or better. Each chip has a dot and a word.

## Type
Inter only (free stand-in for Uber Move, which is proprietary). Bold 34 tight (screen title), Bold 22 (card label), Bold 17 (prices), Regular 15 body, 13 secondary, 12 caps eyebrow (0.14em). At most one eyebrow per screen.

## Shape (one set of variables)
`--r-card` 20 (cards, photo cards, tab bar) · `--r-ctl` 14 (buttons, inputs, steppers, banners, cart bar) · `--r-tag` 8 (chips, badges) · `--r-thumb` 10 (dish thumbnails) · 50% only where width = height (avatar, cart button, arrow button, icon discs).

## Components
Primary button 52 high, green fill, dark label. Secondary outlined ink. Destructive outlined danger. Meal tabs: text with 2 px green underline. Photo card: photo, then a solid label row (no gradient). Stepper / Add / Edit / Cancel / back: 44 high minimum. Tab bar 68 high. Unread notification: tint + bold + dot.

## Never
1. Pill buttons, blur, or a gradient.
2. White text on #69bf70, or green text lighter than #2E7D32 on cream.
3. Status by colour alone, or more than one eyebrow per screen.
