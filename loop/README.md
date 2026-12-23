# loop/

One file copied from [Spirality](https://github.com/mentor24-maker/spirality):
`lib/projectConfig.mjs`, the reader for Upwork Blaster's own
`spirality.project.json`, byte for byte from Spirality's `main` at commit
`f935dbf` (Spirality SP-703). The app's shell scripts read their settings
through it (`scripts/project_config.mjs`, `scripts/lib/trackerFiles.mjs`), and
GitHub's checks run them without a copy of Spirality, so it stays here.

The ticket door is no longer copied. `npm run clickup` and `npm run doctor`
run Spirality's own door from Spirality's folder (`scripts/spirality.mjs`,
which finds the folder with `lib/spirality.cjs`: the release the lanes ran
last, else `~/WebApps/spirality`). Until SP-703 this folder held a copy of the
door from commit `b1600f2`, which fell so far behind that it refused the
`usageLimitSleep` setting (UB-36).

Do not edit the file here. When Spirality's settings reader learns a key this
copy refuses, copy `lib/projectConfig.mjs` again from a newer Spirality commit
and change the commit named above.
