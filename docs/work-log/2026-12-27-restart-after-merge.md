# The app restarts itself after a merge

2026-12-27. Asked for by Dane, after the wordmark (#45) merged at 3:15 PM and
the app went on serving the version it had built at 2:17 PM.

The Mini pulled merges by itself, but a running app keeps the code it started
with. Spirality already restarts a project's server after a pull (SP-442);
this project had never named its server. `spirality.project.json` now does, in
the `server` field: the job (`app`), the port (4280) and the paths whose
change needs a restart.

- The demo jobs and portfolio are imported from `test/e2e/fixtures/`, so that
  folder is on the list although it sits under `test/`.
- The lanes wait 20 seconds for the app to answer again. The builds logged
  from Dec 25 to Dec 27 took 3 to 10 seconds. A build that outgrows the wait
  logs `SERVER RESTART DID NOT COME BACK` even if the app then comes up.
- A restart stops the old app before the new build starts, so a merge that
  cannot be built would leave the app down. The review found the old check
  never built the app, so `npm run verify` now runs `next build` too (about 15
  seconds), and such a merge fails its check before it can merge.
- The build, intake and review lanes read the `server` setting once, when they
  start. Lanes already running (since Dec 24) keep an empty setting and would
  skip the restart silently, and the build lane pulled 3 of the last 9 merges.
  The README gives the three `launchctl kickstart` commands to run once after
  this merges, when no lane is mid-pass.
