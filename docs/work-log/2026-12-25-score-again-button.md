## 2026-12-25 — Add a Score Again button to Upwork Blaster's saved jobs

Each row on Saved Jobs now has a small circular-arrows button, "Score Again",
next to the link to the Upwork post. Pressing it scores that job again with
your current preferences and the fields already saved, so it costs nothing and
makes no AI call.

Why it mattered: a job is scored once, when it is saved. After the budget
reading was corrected (UB-42), jobs saved earlier kept their old, wrong score,
and nothing in the app could fix that. Now one press gives a job its right
score, and the Inbox orders it by the new one.

The message at the top names the job and its old and new score, for example
*Scored "Bakery site" again: 45, now 60.* It also says when nothing changed,
when the job is now set apart, and when scoring failed (the old score stays).
The old score is kept as history, and a decision already made on the job,
its proposal, or its Pipeline place never changes. The button needs a signed-in
session, and a job that no longer exists is refused in plain words.

### Review fixes (2026-12-26)

The reviewer pressed the button in a running copy of the app and found five things, all now fixed:

- When scoring a job again fails but it still has an earlier score, the job's row now says "Its earlier score still counts" instead of "This job is not scored", so the row and the message at the top agree.
- A job that never had a score and fails again now reads "it still has no score" instead of "its old score stays (no score yet)".
- A job you chose to pursue, then set apart by a new exclusion, keeps its "Pursuing since" line and proposal link on the Set Aside card in the Inbox.
- If the database cannot save even the failure note (locked, disk full), pressing the button now returns to Saved Jobs with a plain message instead of an error page.
- Two tests that could not fail now record a real decision, proposal and Pipeline move and compare the rows, and require "set apart".
