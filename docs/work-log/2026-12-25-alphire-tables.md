## 2026-12-25 — Give Upwork Blaster's saved jobs, portfolio and activity lists the Alphire table look

The long lists were stacks of text rows with no way to find one. Saved Jobs,
Portfolio and Activity are now tables with the same look as every other Alphire
app: a black heading row, even padding, and a frame that scrolls on its own so
the page never slides sideways. Each has a search box (Escape or the × empties
it) and a sort button in the headings that help. The Preferences versions and a
proposal's Version History use the same table, without search because they are
short.

Every fact that was shown is still shown, including “unknown” and the reasons
the AI could not read or score a job. Long text opens under its row. Row
actions are thin-line icons from Lucide, each with a name for screen readers:
open the Upwork post, show a row's details or its edit form, open what an
Activity line is about, and remove. A link like Saved Jobs, then a job, still
lands on that row even if a search was hiding it. Activity's search covers the
newest 500 lines and says so. The Inbox and Pipeline stay cards. Nothing about
saving, approving or sending changed.

Looked at in a real browser on another port with made-up Demo data, including a
40-character word in a title, client and note: no page scrolled sideways.

### Review fixes

- Saved Jobs: Budget now sorts by the dollar amount in the text ("$2k" is 2,000), with unreadable budgets last. Posted lost its sort button, because it holds words like "yesterday" that cannot sort sensibly. The job's title opens its Upwork post again, as the guide says.
- Search no longer removes rows from the page; it hides them. Text typed into an open Portfolio edit form therefore survives a search and clearing it.
- Portfolio's Features and Links columns have a minimum width, so words no longer break in the middle at 1024 pixels wide.

Second send-back fixed: searching Saved Jobs for "unknown" now finds every job that shows "unknown" in any column, not only the Type column. Long words in plain text cells (client, budget, what happened) now wrap inside their cell, with a minimum width so ordinary words stay whole. Chrome's own clear button in the search box is hidden, so only ours shows.
