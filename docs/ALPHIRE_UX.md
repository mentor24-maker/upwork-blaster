# Alphire UX in Upwork Blaster

Upwork Blaster's screens follow the Alphire UX rulebook, the one set of rules
for how every Alphire app looks and reads (on the Mini:
`/Users/daneofearth/WebApps/alphire-ux/docs/RULEBOOK.md`). Cite a rule as
"Alphire UX 4.1". The rulebook's text and files live in a private repository
and stay out of this one; only the base values are used here.

## Where the values live

| Where | What it holds |
|---|---|
| `app/globals.css`, above the line `==== Upwork Blaster's own values and styles` | alphire-ux's `css/tokens.css`, byte for byte: the colours, type, spacing and sizes every Alphire app shares. **Never edited here.** |
| `app/globals.css`, below that line | Upwork Blaster's own values (`--ub-…`, Alphire UX 2.6) and the classes the screens use: the page, the header, the title row, headings, muted text, cards, the tile grid, the four button kinds (`btn`, `btn-primary`, `btn-save`, `btn-danger`, `btn-sm`), the box style and sizes (`w-number`, `w-short`, `w-long`) and the form layouts (`field`, `field-beside`, `check`, `field-grid`) |
| `app/page_top.tsx` | The one title row every screen writes: trail, title (the only `<h1>`), the main button at the right, at most one line under it |
| `app/site_header.tsx`, `app/nav.ts` | The one header on every signed-in screen, and the list of its links |

`app/layout.tsx` loads the stylesheet once. No screen types a colour, and none
carries a `style=` of its own: it uses a class from `app/globals.css`.

`test/alphire_ux.test.mjs`, part of `npm run verify`, fails when:

- any value in the copied block changes (it names the value, from
  `test/fixtures/alphire_tokens.json`) or the block's SHA-256 (a fingerprint
  that changes when any byte does) is not the one recorded;
- a colour or a `style=` is written into a file under `app/` (or `lib/mode.ts`);
- a screen has no title row, or writes an `<h1>` beside it, or a title row's
  line under the title is longer than one sentence or 150 characters;
- a screen is in neither the header nor Home;
- a button, heading, summary, legend or label a screen writes out is not in
  Title Case (Alphire UX 1.1, 1.3);
- a `<button>` (or a link drawn as one) has no kind, has two, or a screen has
  more than one blue button or one outside the title row (3.1, 3.7);
- a box has no label that stays on the screen, is not one of the three sizes,
  or a checkbox is not first in its label (6.1, 6.4, 6.7);
- Approve This Exact Version is not below the draft and the answers.

GitHub's check cannot read the private alphire-ux repository, so the test
holds the commit the copy was taken from and the fingerprint instead.

## Taking newer values

1. From this repository's folder, on the Mini:

   ```bash
   git -C /Users/daneofearth/WebApps/alphire-ux fetch origin
   git -C /Users/daneofearth/WebApps/alphire-ux log -1 --format=%H origin/main -- css/tokens.css
   git -C /Users/daneofearth/WebApps/alphire-ux show origin/main:css/tokens.css > /tmp/alphire-tokens.css
   shasum -a 256 /tmp/alphire-tokens.css
   ```

2. Replace the top of `app/globals.css`, down to the line before the
   `==== Upwork Blaster's own values and styles` marker, with `/tmp/alphire-tokens.css`.
3. Put the commit and the fingerprint in `COPIED_FROM` at the top of
   `test/alphire_ux.test.mjs`, and regenerate `test/fixtures/alphire_tokens.json`
   (its `--name: value` pairs).
4. Run `npm run verify`, then open the screens.

A value that is wrong for every app is changed in alphire-ux first, then
copied here. The copy now in use is alphire-ux `d03515eb`.

## Where Upwork Blaster stands

UB-37 covered sections 1, 2 and 4, and 10.9. UB-38 covers buttons (3) and
forms (6). Messages (7) and lists and tables (8) are the next tickets of the
series; until then their colours are on the shared names and their design is
as it was.

| Rule | Where it stands |
|---|---|
| 1.1, 1.3 Title Case | Met for what a screen writes out: buttons, headings, `<summary>`, legends, column headings, field labels, the names of the Copy buttons. Checked by `test/alphire_ux.test.mjs`. Exception (1.4): the five ranking-weight labels in `lib/preferences.ts` are sentences the scoring also writes into its reasons, so the Preferences form shows them as they are |
| 2.1 to 2.3 No typed-in colour; a new colour gets a name | Met. The colours no Alphire value covers are `--ub-error-bg`, `--ub-info-bg` and `--ub-demo-bg` |
| 2.4 Readable text | Met for the pairs the screens use; the pairs the rulebook leaves open (12.29) are not widened |
| 2.5 The system font, black on white | Met: `body` sets both |
| 4.1 to 4.3 One title row; plain title; trail only where pages nest; one line under it | Met on every screen. The trails: Saved Jobs › New Job; Inbox › Proposal; Inbox › Proposal › Final Review and Version History. Longer explanations sit below the title row as ordinary text; none was dropped |
| 4.4 Three heading levels | Met: `h2` is a section, `h3` a sub-section, `.card-title` a card or column |
| 10.9 A page of links is a grid of tiles | Met on Home |
| 3.1 to 3.6 Four kinds, two sizes, hover, disabled, focus | Met: every button is `btn` plus at most one kind, drawn in `app/globals.css`. Green: every Save, Save Changes, Save Draft, Save Answer, Save Next Action, Save Job, Save as a New Version, Pursue, Approve This Exact Version, I Sent It, and the Add buttons that store what was typed (Add to Portfolio, Add Note, Add). Red: Remove. White: Pass, Revisit, Bring Back, Move, Compare, Copy, Write the Draft Again, Sign Out and both mode switches. `btn-sm` is drawn but no screen has a table row yet (tickets 3 and 4) |
| 3.7 One main action, in the title row | Met: the one blue button is the title row's link or Sign In (Add a Job on Saved Jobs and Inbox, Add an Entry, Final Review and Approval, Sign In). Save buttons that sit in the title row (Save Job, Save as a New Version) are green |
| 6.1 A permanent label on every box | Met. The draft and each answer, which had none, now have one. Examples inside an empty box (`placeholder`) are examples only |
| 6.2 Label beside a short setting, above a text box | Met: beside for Job Type, Connects to Apply, Status, Move To, Older and Newer; above for every text box |
| 6.4, 6.5 Three sizes, one style | Met: number, short and long boxes from the shared widths; one border, corner, padding and fill; no box is as wide as its form |
| 6.7 Checkbox on the left of its label | Met: Approved for Use and the Remove confirmation |
| 6.10 Label wrapping setting | Not built: the forms use the default, Up to Two Lines, by letting a label wrap between words |

### Exception: the Demo banner

While Demo mode is on, the banner keeps its own words, black on yellow, a heavy
black border and its place above everything (the header included), on every
screen, sign-in too. It must never look like an ordinary message: a person
reading made-up data as real is the mistake it exists to prevent. Its yellow
is `--ub-demo-bg`. In Demo mode the switch back to Manual lives in the banner;
in Manual mode the switch sits in the header beside Sign Out.

### Exception: a form's main button that is not beside its form

Save Job, Save as a New Version and Sign In sit in the title row at the right
(3.7) and submit their form through the button's `form="…"` attribute, so what
a button saves is unchanged.

### Exception: Approve This Exact Version

Alphire UX 4.1 puts a screen's main button in the title row. Approve This Exact
Version does not: it is the last thing on Final Review, below the draft and the
answers it approves. In the title row it let someone approve before reading
what they were approving, and approving one exact version is the point of the
screen. It is green (3.2), shows only when the proposal is not approved and
nothing blocks it, and `test/alphire_ux.test.mjs` fails if it moves above the
draft or the answers.
