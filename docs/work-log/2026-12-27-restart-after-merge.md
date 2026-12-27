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
- A build that fails leaves the app down, and launchd keeps trying. That was
  already so for a restart by hand.
