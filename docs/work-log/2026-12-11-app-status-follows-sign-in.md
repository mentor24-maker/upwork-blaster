## 2026-12-11 — Start the Upwork Blaster app on the Mini (#32)

The Upwork Blaster app now runs on the Mini all the time, at
http://mac-mini.local:4280, so Dane can open it from any device at home and
Phoebe can read her summary from it. It starts again by itself after a crash
or a restart. That was set up by hand on the Mini; this entry is about the
small repair that came with it.

The script that installs the app also has a health check that answers "is
the app up?". Since the app got its password, the front page sends anyone
who isn't signed in to the sign-in page, and the check never followed it. So
it said "no" about an app that was working. Now it follows the sign-in page
and says "yes" when the app is really up, and a new test makes sure it stays
that way.
