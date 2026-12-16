# Left landing page

Standalone marketing site for Left, separate from the app codebase.

```sh
npm install
npm run dev
```

The hero gauge lives in `src/hero/`:

- `sequence.ts` holds the sample numbers and the steps (income → expenses → savings → daily spend → purchases → next day) and how long autoplay holds each one.
- `engine.ts` runs the choreography with Motion and Emil Kowalski's ease-in-out, `cubic-bezier(0.77, 0, 0.175, 1)`.
- `HeroGauge.tsx` holds the markup and scales the 1440×1024 Figma frame to fit. The guide tabs (dots on phones) jump to a step; ← → keys work too. Autoplay stops once a step is picked.

Design tokens (colors, type sizes, radii, spacing, timings) live in `src/tokens.css`; every stylesheet uses them. Positions inside the dial stage are Figma frame coordinates and stay as px.

Pages: `/` (landing), `/support/` and `/privacy/` (Vite multi-page build, see `vite.config.ts`).
