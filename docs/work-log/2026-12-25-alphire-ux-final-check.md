## 2026-12-25 — Check every Upwork Blaster screen against the Alphire UX rulebook

This is the last ticket of the five that move Upwork Blaster to the shared Alphire look. It makes no new design. It walks every screen again, rule by rule, fixes what was left over and writes down what is still different.

I opened every screen in a real browser at 1440 and 1024 pixels wide, in Demo and Manual mode, on made-up data: sign-in (with a wrong password), Home, the six main screens (with empty lists too), New Job with its empty-field message, a proposal, Final Review, Version History and the Remove dialog. No page scrolled sideways, nothing overlapped, and every screen had one title.

What was left over, and is fixed:
- On Portfolio and Saved Jobs at 1024 pixels the Actions column was pushed out of sight, because every table cell asked for more room than it needed and a column heading refused to wrap. Cells now ask for less and headings may wrap between words, so every table fits at 1024 with its edit and remove icons showing.
- Four styles nobody used were deleted, and one gap that was typed in as a number now uses the shared spacing value. A new test fails if a style is added that no screen uses.
- The user guide now matches the screens: the Demo banner, the message strip, search and sort on the lists, the icon for opening a job, and Remove being a dialog (the old tick-box is gone).

`docs/ALPHIRE_UX.md` now has a table with one row for every rule in sections 1 to 10: met, an exception, or not applicable, and what checks it. Where only the browser walk checked a rule, the table says so. A test fails if a rule has no row. Nothing was sent anywhere, and the live app's data and mode were never touched.

Not done here, for tickets of their own: the browser tab says "Upwork Blaster" on every screen instead of naming the screen, and the form and table label wrapping setting (6.10) is still not built.
