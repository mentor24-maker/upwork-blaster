## 2026-12-25 — Read budgets like $1-2k and 800 correctly when sorting and scoring jobs

Upwork Blaster read two common budget styles wrongly. "$1-2k" was taken as $1 to $2,000, so Saved Jobs sorted it with the cheapest jobs, and a bare "800" was not read at all, so it sorted with the unreadable ones. The job score uses the same reader, so a fixed-price "$1-2k" was scored as if it were worth about $1,000 and landed one group too low, and "800" was scored as an unknown budget.

Now a "k" on the second number of a range also applies to the first when the first is smaller as written ("$1-2k" is $1,000 to $2,000; "$500-2k" stays $500 to $2,000). A budget that is only an amount or range with no "$" is read as dollars, and may end in USD, "/hr", "per hour", "hourly" or "fixed". Ordinary words ("3-5 days") and other currencies (€, £, EUR) are still not read as dollar amounts. Nothing saved or shown changes: the budget keeps the words it was typed with.

Jobs already scored keep their old score until they are scored again. A job is scored only when it is saved, so to refresh one, remove it from Saved Jobs and save it again.
