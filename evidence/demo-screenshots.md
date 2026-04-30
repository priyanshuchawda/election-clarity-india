# Demo Screenshot Evidence

Captured on 2026-04-30 from the local app using `pnpm dev` and Playwright Chromium.

These screenshots are static judging evidence for the implemented UI state. They do
not prove live Google API availability, authenticated production deployment, or
assistive-technology behavior; those are covered by separate tests and evidence
documents.

| Route        | Viewport    | Artifact                                                            | Evidence focus                                                                  |
| ------------ | ----------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `/`          | 1440 x 1000 | [home desktop](./screenshots/home-desktop-2026-04-30.png)           | Homepage product framing and task-first entry points.                           |
| `/timeline`  | 390 x 844   | [timeline mobile](./screenshots/timeline-mobile-2026-04-30.png)     | Narrow viewport fit, loaded jurisdiction controls, and official timeline state. |
| `/simulator` | 1440 x 1000 | [simulator desktop](./screenshots/simulator-desktop-2026-04-30.png) | Assistant session controls, answer preferences, and output region layout.       |

Regenerate with:

```bash
pnpm dev
SCREENSHOT_BASE_URL=http://127.0.0.1:3000 node scripts/capture-demo-screenshots.mjs
```
