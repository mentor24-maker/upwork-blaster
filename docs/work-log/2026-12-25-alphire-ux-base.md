## 2026-12-25 — Give Upwork Blaster the Alphire UX base values, one header and plain page titles

Upwork Blaster had no stylesheet: every screen carried its own typed-in colours (about 200 of them, some 20 different ones) and screens linked to each other only through a list on Home and "← Home" links. Now there is one stylesheet, `app/globals.css`, holding Alphire's shared colours, type and sizes under their shared names, and every screen uses it.

What you will notice: the same header on every signed-in screen (the app's name, links to Inbox, Saved Jobs, Pipeline, Preferences, Portfolio and Activity with the open one marked, the mode switch and Sign Out); one plain title per screen with its main button at the right; a small trail where screens nest (Saved Jobs › New Job, Inbox › Proposal › Final Review); Home as a grid of tiles; buttons, headings and labels in Title Case. Version History's hidden screen-reader words ("Removed: ", "Added: ") no longer show on the page. The Demo banner keeps its words, black on yellow and its place above everything, and is recorded as an exception.

Nothing a form saves changed, and the app still never sends anything to Upwork. A new test fails if one Alphire value changes (and names it), if a colour is typed into a screen, if a screen has no title row, or if a button or heading is not in Title Case. `docs/ALPHIRE_UX.md` says how to take newer values.

After review: the app installer's health check now looks for the page's `<title>` (the headings changed), a test ties that check to `app/layout.tsx`, the trail now ends with the open screen, and the user guide was brought in line with every screen's wording.
