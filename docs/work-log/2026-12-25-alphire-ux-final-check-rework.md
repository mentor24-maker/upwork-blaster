## 2026-12-25 — Check every Upwork Blaster screen against the Alphire UX rulebook (send-back fixes)

Review found that table headings on Saved Jobs and Portfolio split in the middle of a word ("Budge / t") at 1024 pixels wide, and that the rule table said "Met" for three rules that were not. Headings now break only between words, and the little sort arrows keep their size. The icon buttons got the small corner the rulebook asks for. The rule table now says plainly that headings reach three lines at 1024 wide, and it names what checks each fixed rule.

Two things were left over from the earlier ticket. On a phone, Portfolio's open edit form was cut off by the table's frame; it now fits the screen. Opening that form also made the table's columns about 45 pixels wider than needed, so Saved Jobs and Portfolio scrolled sideways at 1024; they fit again. New tests hold both fixes.

Still for a ticket of its own: budget sorting reads "$1-2k" as $1 and "800" (no dollar sign) as unreadable. Both come from the budget reader that scoring also uses, so it is not changed here.
