# Upwork Blaster

Built by the Alphire Spirality loop. `npm run verify` is the definition of done; CI runs it on every pull request.

The build plan: [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md).

How to set it up and use it, in plain language: [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md).

## Running it

The app is a Next.js site. On the Mini it runs as a launchd service (macOS's
built-in way to keep a program running), at **http://mac-mini.local:4280**,
reachable only on the home network.

```bash
./scripts/install_app_service.sh               # build the app, install and start the service
./scripts/install_app_service.sh --status      # installed? loaded? running? answering?
./scripts/install_app_service.sh --uninstall   # stop it and remove it
```

Run the installer from the main checkout. The service starts at login and
after a reboot, starts again by itself if it stops, and rebuilds the app when
the checkout has moved since its last build, so
`launchctl kickstart -k gui/$(id -u)/com.upwork-blaster.app` puts the latest
merged work live. Its log is `~/loop-logs/upwork-blaster-app.log`.

After a merge nobody has to run that: Spirality's lanes restart the app when
their pull changes a path listed under `server.watch` in
`spirality.project.json`. A new folder or file the app loads belongs in that
list; `test/server_watch.test.mjs` fails when an import is missing from it.
The relay's log (`~/loop-logs/upwork-blaster-relay.log`) says
`server restarted for <old>..<new>`, or `SERVER RESTART ...` when it failed.

`npm run verify` also builds the app, so a merge that cannot be built fails
its check instead of taking the running app down (a restart stops the old app
before the new build starts).

**One-time step after this setting merges, and after any later change to
`server` in `spirality.project.json`:** the build, intake and review lanes read
that setting once, when they start, so lanes that were already running do not
see it and would skip the restart without a word. A working session (not Dane)
restarts them, when no lane is in the middle of a pass, because it stops a
running pass:

```
launchctl kickstart -k gui/$(id -u)/com.upwork-blaster.loop-build
launchctl kickstart -k gui/$(id -u)/com.upwork-blaster.loop-intake
launchctl kickstart -k gui/$(id -u)/com.upwork-blaster.loop-review
```

The relay starts fresh each time and needs nothing.

To work on it: `npm run dev` (live reload, on port 4281 so it never collides with the service), and
`npm run verify` for the type check and every test.

## Signing in

Every page asks for one password first. It and the key that signs the
sign-in cookie live in Doppler (project `upwork-blaster`, config `dev`),
never in this repository:

- `APP_PASSWORD`: what you type on the sign-in page.
- `APP_SESSION_SECRET`: a long random key.

Changing either one signs every browser out (after the restart below), so
if you think the password has leaked, changing it is enough.

The service reads both through `doppler run` when it starts, so after
changing either one, restart it with the `kickstart` line above. If either is
missing the app still starts but lets nobody in. For `npm run dev`, run it as
`doppler run --project upwork-blaster --config dev -- npm run dev`.
