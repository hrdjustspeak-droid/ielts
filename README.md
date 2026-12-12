# Teaching IELTS — Just Speak

HTML slide deck (78 slides), rebuilt from the Canva presentation "teaching ielts".

## Open

Open `index.html` in Chrome, Edge or Safari. Montserrat loads from Google Fonts, so it needs an internet connection; offline it falls back to the system font.

## Controls

| Key | Action |
| --- | --- |
| → / Space / Enter / PageDown | Next slide |
| ← / Backspace / PageUp | Previous slide |
| Home / End | First / last slide |
| F | Fullscreen |
| R | Reveal all answers (Answers slide) |

- Click a test paper or band-descriptor image to zoom; click again or press Esc to close.
- Answers start blurred; click a line to reveal it. Checklists can be ticked.
- Jump to a slide with `#n`, e.g. `index.html#44`.
- Add `?static` to the URL to turn off all motion (for review or printing).

## Design

- Brand colour `#00a982`, typeface Montserrat.
- Type and spacing scale on the golden ratio: 20 · 32 · 52 · 84 · 136 · 220 px (26 px half-step for dense tables), on a 1920×1080 stage that scales to fit.
- Motion follows Emil Kowalski's animation rules: transform/opacity only, strong ease-out `cubic-bezier(0.23, 1, 0.32, 1)`, 70 ms stagger, interruptible transitions, `prefers-reduced-motion` respected.

## Files

- `index.html` — slides
- `style.css` — design tokens and layout
- `deck.js` — navigation, stage scaling, the Task 1 bar chart, interactions
- `assets/img`, `assets/video` — images and the three speaking-test sample videos from the original deck
