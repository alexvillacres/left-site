# Left landing page

Standalone marketing site for Left, separate from the app codebase.

```sh
npm install
npm run dev
```

The hero gauge lives in `src/hero/`:

- `sequence.ts` holds the sample numbers and the steps (income → expenses → savings → spendable → ÷ 31 → purchases).
- `engine.ts` runs the choreography with Motion and Emil Kowalski's ease-in-out, `cubic-bezier(0.77, 0, 0.175, 1)`.
- `HeroGauge.tsx` holds the markup and scales the 1440×1024 Figma frame to fit. In dev it shows controls to replay, jump to a step (← → keys work too), slow it down, and compare expenses in orange.
