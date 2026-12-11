## 2026-12-11 — Give Phoebe a read-only key to read the Upwork Blaster (#31)

Phoebe, Dane's assistant app, can now ask Upwork Blaster what is waiting on
him: which jobs still need a yes or no, which proposals still need his
approval, what he has sent, and what the next step is on each job he is
following. She uses a key of her own, not his password, and that key opens
just this one read-only list. Nothing else in the app, and nothing that
changes anything.

It always shows his real jobs, even when the app is in Demo mode, and it
never writes to the database. The key never shows up in a log, the Activity
page or the export.

One thing the ticket expected that the app doesn't have: a due date on a next
step. Next steps are plain text ("Call Tuesday 10am"), so the list says "no
due date" for now. A proper date field would be a separate change.

To turn it on, Dane makes up one long random string and puts it in Doppler
under the same name, `UPWORK_BLASTER_READ_KEY`, for both upwork-blaster and
phoebe. How it works is written up in `docs/phoebe-read-key.md`.
