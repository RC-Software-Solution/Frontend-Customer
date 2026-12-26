# Performance baseline — 2026-10-26

Device: SM-A057F (Android 15), Expo Go, dev server (`__DEV__` on). **Relative comparison only:** dev mode
is slower than a release build, so compare like with like.

| Metric | Baseline | Budget / target |
|---|---|---|
| Referenced raster assets | 5614 KB | ≤ 1500 KB |
| Janky frames (median of 3 runs) | 2.38 % | no worse than baseline |
| 90th / 95th / 99th percentile frame time | 23 / 24 / 28 ms | no worse than baseline |

Re-measure at the Phase-3 gate and in Task 25.

## Final (Task 25, 2026-10-26)

| Metric | Baseline | Final |
|---|---|---|
| Referenced raster assets | 5614 KB | 1000 KB |
| Janky frames, 3 runs | 2.38 % (median) | 1.33 / 1.64 / 1.53 %, median 1.53 % |
| 90th / 95th / 99th percentile frame time | 23 / 24 / 28 ms | 21 / 21 / 22 ms |

Same device and method as the baseline (dev server, `scripts/perf-frames.sh`).

## Heritage redesign (2026-12-26)

Same phone and script, `main` and the redesign measured one after the other (battery 0-4 %, charging).

| Metric | `main` | Redesign |
|---|---|---|
| Referenced raster assets | 1000 KB (October figure) | 792 KB |
| Janky frames, `scripts/perf-frames.sh` | 1.35 / 1.65 / 1.75 % | 4.94 / 4.74 / 5.03 % (an earlier set: 5.99 / 5.27 / 5.28 %) |
| 90th / 95th / 99th percentile, last run | 21 / 21 / 22 ms | 22 / 22 / 24 ms |
| Janky frames, Home when it really scrolls (density 540) | 2.44 / 2.70 % | 2.49 / 2.22 % |
| Janky frames, Profile when it really scrolls (density 540) | 1.96 / 2.23 % | 2.68 / 1.98 % |

The higher script figure comes from Home and Profile. On this phone the redesign's content is slightly taller than
the screen, so a swipe moves it a few pixels and draws about 8 frames, the first of which are slow. `main` fits the
screen exactly, so the same swipe draws nothing. `main` behaves the same way once it overflows slightly (Home at
density 440: 30-42 % of 64 frames; redesign at 420: 52 % of 64). Orders, Notifications and tab switches are equal.
