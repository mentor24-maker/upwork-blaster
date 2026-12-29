## 2026-12-29 — Replace every light grey border in Upwork Blaster with dark slate

Boxes, tables, dialogs and plain buttons were outlined in a pale grey that was hard to see. Upwork Blaster now uses the shared Alphire rulebook's newer values: those outlines are dark slate, easy to tell apart from the white page. The old pale-grey colour name is gone, and every place that used it now uses the dark one, so no outline vanished. A new check measures the contrast and fails if the pale grey ever comes back.

### Review fixes (same day)

Review found two spots the colour swap missed. The "Ranking Weights" box on Preferences had no border of its own, so the browser drew its pale grey groove; it now has the same 1px dark slate line as every other box. Home tiles also stopped showing a change on hover, because the hover colour had become the same slate as the resting line; they now darken to black on hover, like the plain buttons. Two new tests guard both. I also measured the real pages in Chrome this time (figures are in the pull request).

### Second review fixes (same day)

Review found two more pale lines: the thin dividing lines on the Proposal page, which the browser draws in its own washed-out grey. They now use the same dark slate line as every other border, and a new check guards it. The before and after pictures of a form, a table and a dialog (made-up demo data only) now sit in the `2026-12-29-light-grey-borders-shots` folder next to this entry.
