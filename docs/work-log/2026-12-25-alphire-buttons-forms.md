## 2026-12-25 — Draw Upwork Blaster's buttons and forms in the Alphire kinds

Every button in Upwork Blaster used to be the browser's plain grey button, and every box was the browser's own too. Now they follow the shared Alphire look. There are four kinds of button: white for everyday actions (Pass, Revisit, Move, Copy, Sign Out), green for Save and go-ahead (every Save, Pursue, Approve This Exact Version, I Sent It), red for Remove, and blue for the one main action at the top right of a screen (Add a Job, Add an Entry, Final Review and Approval, Sign In). Every box has the same border, corners and fill, and is the size of what goes in it: a small one for a number, a medium one for a name, a long one for a sentence or a paragraph. Each box has a label that stays on the screen. That includes the draft and each screening answer, which had none. A short setting such as Job Type keeps its label beside it, and a checkbox sits on the left of its words.

On Preferences the five ranking weights now line up as one group with the running total under them. The total still updates while you type, and a total that is not 100 is still stopped before it is sent, with everything you typed kept.

One change to where something sits: **Approve This Exact Version** is back at the bottom of Final Review, below the draft and the answers it approves. The earlier ticket had moved it to the top right, which let someone approve before reading. The reason is written down in `docs/ALPHIRE_UX.md` as an exception, and a test fails if the button moves above the draft or the answers.

Four labels in the User Guide now match the screen's capital letters.

Nothing a form sends changed: same field names, same hidden fields, same limits. New checks in `npm run verify` fail for a button with no kind, a second blue button on a screen, a box with no label or no size, or a checkbox that is not first in its label.
