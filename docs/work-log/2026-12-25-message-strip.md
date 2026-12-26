## 2026-12-25 — Show Upwork Blaster's results in one message strip and ask before removing

Every screen used to print what had just happened its own way: plain text under the title, or on the Pipeline inside a card far down the page. Now there is one strip at the top of the screen, drawn by one piece of code, and every screen's wording lives in one file (`lib/messages.ts`).

What you will notice: an error (red) stays until you press its × or something else happens; a success or an information message (green, blue) goes away by itself after four seconds; after a Save a small green card says so and goes after three. Each message names its thing: "Moved “Sales dashboard” to Replied.", "Saved “Example App”.", "Removed “Example App” from the portfolio." After a form you stay by the job, card or question you were working on, and the strip sticks to the top of the window so you still see it. Reloading, or opening an old address, no longer shows an old message: the result is taken out of the address once it is shown. Errors now say what to do next. An empty list says what it would hold and why it is empty; the Pipeline's bare "None." is gone.

Two faults fixed on the way: a refused mode switch used to send you to Saved Jobs, which never showed it, and a Pursue whose proposal workspace could not be opened printed a success and a failure together. Now the strip shows the failure alone.

Removing a portfolio entry no longer uses a checkbox. Remove opens a dialog that names the entry; Cancel, the corner × and Escape leave it alone, and only the red Remove takes it away. The ticket said the server already refused an unconfirmed removal; it did not (only the browser's checkbox did). Now the server refuses any removal that did not come from the dialog.

Things that are facts, not news, stay where they were: Approved, "Your approval is gone", "on hold", "Blocks approval", "needs an answer", "Sent by Dane", "Nothing is sent from here", and a job the AI could not read or score. Copy's "could not copy" stays beside its button. Nothing about when an approval is given, cancelled or held changed, and the app still never sends anything to Upwork. `docs/ALPHIRE_UX.md` records the two exceptions and a new test file, `test/alphire_messages.test.mjs`, fails if a screen draws a result line of its own.

**Rework after review.** Opening the Remove dialog on a scrolled page threw the page upward, because a style rule overrode the browser's own fixed placement; that rule is gone, and in a real browser the page stayed put on open and on Escape. Several forms still sent you to the top (Pass on an Inbox job, adding a 21st question, a refused answer, Portfolio saves, approving, marking sent, Preferences and the new-job form); every one now lands beside its job, entry, question or form. The Sent column on the Pipeline no longer says no job is there "yet" (a job may have left it) and says jobs arrive by "I sent it". The flagged-draft message now points at the box that is actually headed "Blocks approval", and a long entry name no longer runs under the dialog's ×.

### Second round of review notes

- Passing a job on the Inbox now lands you on the job that takes its place (the next one down, or the one above if it was last). Before, the page jumped to the closed "Passed" list at the bottom.
- A blank or over-long question, answer or draft now takes you back to that box with a message that names it and the button to press, instead of jumping to the top with advice that did not fit. The add-question box also refuses to send when empty.
- The Remove dialog now fits a phone: its padding counts inside its width.
- On a narrow screen a jump leaves more room under the message strip, so the strip never covers the place you jumped to.
