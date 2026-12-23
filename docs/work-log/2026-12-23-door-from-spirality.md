# 2026-12-23: the ticket door runs from Spirality (SP-703)

`loop/` held Spirality's ticket door from commit `b1600f2`. It refused `usageLimitSleep`, so UB-36's one-line change failed `npm run verify`. `npm run clickup` and `npm run doctor` now run Spirality's own door through `scripts/spirality.mjs` (copied from PressPlay), the door copy and its tests are gone, and only `loop/lib/projectConfig.mjs` is kept, re-copied from Spirality `f935dbf`. Verify passes with and without the flag (290 tests).
