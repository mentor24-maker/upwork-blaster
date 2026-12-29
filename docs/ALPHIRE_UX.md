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
copied here. The copy now in use is alphire-ux `645b647`.

## Where Upwork Blaster stands

UB-37 covered sections 1, 2 and 4, and 10.9. UB-38 covered buttons (3) and
forms (6). UB-39 covered messages (7) and the dialog (9). UB-40 covered lists and
tables (8) and the icons (10.1). UB-41 checked all of it again, rule by rule,
in the table that follows this one.

| Rule | Where it stands |
|---|---|
| 1.1, 1.3 Title Case | Met for what a screen writes out: buttons, headings, `<summary>`, legends, column headings, field labels, the names of the Copy buttons. Checked by `test/alphire_ux.test.mjs`. Exception (1.4): the five ranking-weight labels in `lib/preferences.ts` are sentences the scoring also writes into its reasons, so the Preferences form shows them as they are |
| 2.1 to 2.3 No typed-in colour; a new colour gets a name | Met. The colours no Alphire value covers are `--ub-error-bg`, `--ub-info-bg` and `--ub-demo-bg` |
| 2.4 Readable text | Met for the pairs the screens use; the pairs the rulebook leaves open (12.29) are not widened |
| 2.7 Dark borders | Met: every border and dividing line is `--border-strong`, `#475569` (UB-47) |
| 2.5 The system font, black on white | Met: `body` sets both |
| 4.1 to 4.3 One title row; plain title; trail only where pages nest; one line under it | Met on every screen. The trails: Saved Jobs › New Job; Inbox › Proposal; Inbox › Proposal › Final Review and Version History. Longer explanations sit below the title row as ordinary text; none was dropped |
| 4.4 Three heading levels | Met: `h2` is a section, `h3` a sub-section, `.card-title` a card or column |
| 10.9 A page of links is a grid of tiles | Met on Home |
| 3.1 to 3.6 Four kinds, two sizes, hover, disabled, focus | Met: every button is `btn` plus at most one kind, drawn in `app/globals.css`. Green: every Save, Save Changes, Save Draft, Save Answer, Save Next Action, Save Job, Save as a New Version, Pursue, Approve This Exact Version, I Sent It, and the Add buttons that store what was typed (Add to Portfolio, Add Note, Add). Red: Remove. White: Pass, Revisit, Bring Back, Move, Compare, Copy, Write the Draft Again, Sign Out and both mode switches. `btn-sm` is drawn but no screen uses it yet; a table row's actions are icon buttons (3.8, 3.10, below) |
| 3.7 One main action, in the title row | Met: the one blue button is the title row's link or Sign In (Add a Job on Saved Jobs and Inbox, Add an Entry, Final Review and Approval, Sign In). Save buttons that sit in the title row (Save Job, Save as a New Version) are green |
| 6.1 A permanent label on every box | Met. The draft and each answer, which had none, now have one. Examples inside an empty box (`placeholder`) are examples only |
| 6.2 Label beside a short setting, above a text box | Met: beside for Job Type, Connects to Apply, Status, Move To, Older and Newer; above for every text box |
| 6.4, 6.5 Three sizes, one style | Met: number, short and long boxes from the shared widths; one border, corner, padding and fill; no box is as wide as its form |
| 6.7 Checkbox on the left of its label | Met: Approved for Use (the Remove checkbox is gone, UB-39) |
| 7.1 One message, one strip | Met: `app/message_strip.tsx` draws it and nothing else does; `lib/messages.ts` holds the rule and every screen's wording; `test/alphire_messages.test.mjs` fails when a screen draws a result line of its own. An error stays until its × or the next result; success and information close after four seconds. The message is in the page the server sends, so it shows with no scripts. Once shown, the result is taken out of the address, so a reload or an old address shows nothing |
| 7.2 After a Save, a small card | Met in look and time (three seconds, nothing to close); the page does not jump, see the exception below |
| 7.3 An error says what happened and what to do | Met on every screen |
| 7.4 An empty list says what it holds and why it is empty | Met: Saved Jobs, Inbox, Portfolio, and each Pipeline column (the bare “None.” is gone) |
| 9.1 to 9.3 Dialog | Met: `app/confirm_dialog.tsx`, as wide as its text (at most 56ch of text, at most 75vw including its padding, so it fits a phone), white, closes with Cancel, its corner × and Escape. Only its red Remove takes anything away |
| 8.1 to 8.4 One table look, in a wrap | Met: `app/data_table.tsx` draws every table (heading row black on white, padding from the shared values, a `.table-wrap` that scrolls inside itself with the heading row fixed). Saved Jobs, Portfolio, Activity, the Preferences versions and a proposal's Version History use it. No table has a pixel `min-width`; a name, link or note wraps anywhere, and what still does not fit scrolls inside the wrap, never the page |
| 8.6, 8.7 Search and sort | Met on Saved Jobs, Portfolio and Activity: a search box (Escape or the × clears it) and a sort button in each useful heading, with `aria-sort` on the heading cell. A link such as `/jobs#job-12` clears a search that hides its row, then scrolls to it. The Preferences versions and Version History are short and fixed in order, so they have neither. Activity's search covers the lines shown (the newest 500) and says so when there are more. The Inbox gets no sort: its rank order is the point |
| 3.8, 3.10, 10.1 Row actions are Lucide icons | Met: stroke width 1, each with an `aria-label`: open the Upwork post, show or hide a row's details or edit form, open what an Activity line is about, Remove (the same dialog as before) |
| 8.5 Long text opens under its row | Met: `<details>` in a second row under the entry; Portfolio's Edit form opens the same way, and still opens by itself after a failed save |
| Inbox and Pipeline | Stay cards in the shared card style (a ranked list and columns, not a growing table) |
| 6.10 Label wrapping setting | Not built. Forms let a label wrap between words. Exception for table headings: at 1024 wide, "Saved (Mountain Time)" and "Last Saved (Mountain Time)" take three lines, because a heading never breaks inside a word (7.6) and the table must fit its frame. Measured in a browser on made-up data |

## Rule by rule: sections 1 to 10

UB-41 walked every screen in a real browser at 1440 and 1024 pixels wide (sign-in with an error, Home, the six main screens, New Job with its empty-field message, a proposal, its Final Review and Version History, in Demo and Manual mode, with empty lists and the Remove dialog), then wrote this table. “Looked at in the browser walk” means no test holds it. A listed exception is explained below the table.

| Rule | Where it stands | What checks it |
|---|---|---|
| 1.1 | Met | Title Case on buttons, headings, summaries, legends, column headings, labels, the Copy names; the tab title “Upwork Blaster” is a name. `test/alphire_ux.test.mjs` |
| 1.2 | Met | Sentences stay sentences; names and the AI’s words stay as written. Read in the browser walk (UB-41) |
| 1.3 | Met | The word-by-word check in `test/alphire_ux.test.mjs` |
| 1.4 | Met | The check fails on purpose when it reads fewer than 25 names. `test/alphire_ux.test.mjs`. Exception: the five weight labels (above) |
| 2.1 | Met | No colour or `style=` outside `app/globals.css`, `test/alphire_ux.test.mjs`. Sizes in rules use the shared steps; the ones written out are widths and limits the screen sets (page width, `56ch`, `75vw`, a column’s narrowest width) and border widths |
| 2.2 | Met | The copied block is byte for byte, `test/alphire_ux.test.mjs` |
| 2.3 | Met | `--ub-error-bg`, `--ub-info-bg`, `--ub-demo-bg` are named; `test/alphire_ux.test.mjs` |
| 2.4 | Met | The header's menu links are black on a white-to-green fade (`--ub-brand-green`, UB-45); black holds 4.5 to 1 until about 85% of the way across, and the links sit well left of that. Every other pair is a shared one. Looked at in the browser walk (UB-41); no test measures contrast here |
| 2.5 | Met | `body` sets the system font, black on white. Looked at in the browser walk |
| 2.6 | Met | Own values are `--ub-…`; `test/alphire_ux.test.mjs` fails if one redefines a shared value |
| 2.7 | Met | Borders and dividing lines are `--border-strong` (`#475569`, UB-47), 4.5 to 1 or better against white, the input fill and the hover fill; `--border-light` is gone and no rule uses it. `test/alphire_ux.test.mjs` measures the ratio and fails if `--border-light` returns |
| 3.1 | Met | Every button is `btn` plus at most one kind, `test/alphire_ux.test.mjs` |
| 3.2 | Met | Green, red and white buttons are named in `test/alphire_ux.test.mjs` |
| 3.3 | Met | `.btn` and `.btn-sm` heights, `test/alphire_ux.test.mjs`. No screen uses `btn-sm` outside the strip’s × |
| 3.4 | Met | Drawn in `app/globals.css`; looked at in the browser walk |
| 3.5 | Met | Disabled is a colour; a test fails if a button rule uses `opacity`. `test/alphire_ux.test.mjs` |
| 3.6 | Met | `.btn:focus-visible`, `test/alphire_ux.test.mjs` |
| 3.7 | Met | One blue button, in the title row, `test/alphire_ux.test.mjs` |
| 3.8 | Met | Icon buttons are squares with the 4px corner (`--radius-sm`) and carry an `aria-label`; `test/alphire_ux.test.mjs`, `test/alphire_tables.test.mjs` |
| 3.9 | Not applicable | No dialog offers a choice; its only action is Remove (red) |
| 3.10 | Met | Row actions are icons, `test/alphire_tables.test.mjs` |
| 3.11 | Met | `icon-btn` and `sort-btn` are listed with reasons in `test/alphire_ux.test.mjs` |
| 4.1 | Met | One title row, one `<h1>`, `test/alphire_ux.test.mjs`. Exception: Approve This Exact Version (above) |
| 4.2 | Met | Plain titles; a trail only on the three nested screens. Looked at in the browser walk |
| 4.3 | Met | One sentence of 150 characters or fewer, `test/alphire_ux.test.mjs` |
| 4.4 | Met | `h2`, `h3` and `.card-title` are the three levels; nothing is bigger than the title. Looked at in the browser walk |
| 4.5 | Met | No spaced capitals and no pill heading. The status tags on Portfolio rows are labels, not headings |
| 4.6 | Not applicable | No screen has a toolbar row; Saved Jobs, Portfolio and Activity put their search directly under the title row |
| 5.1 to 5.3 | Not applicable | No screen has tabs. The header’s links are a menu with `aria-current`, not tabs |
| 6.1 | Met | Every box has a label that stays, `test/alphire_ux.test.mjs` |
| 6.2 | Met | Beside for short settings, above for text boxes. Looked at in the browser walk |
| 6.3 | Met | The labels’ column is the shared `field-grid`; `test/alphire_ux.test.mjs` |
| 6.4 | Met | Three sizes, none as wide as its form, `test/alphire_ux.test.mjs` |
| 6.5 | Met | One box style, `test/alphire_ux.test.mjs`; no glow, the message says it |
| 6.6 | Met | No overlap and nothing pushed out of view at 1440 and 1024 (UB-41 browser walk) |
| 6.7 | Met | Checkbox first in its label, `test/alphire_ux.test.mjs` |
| 6.8 | Met | No label holds a button or two boxes, `test/alphire_ux.test.mjs` |
| 6.9 | Met | Job Type, Status and Move To are lists; the Remove checkbox became a dialog (UB-39); the search clears with × or Escape. Looked at in the browser walk |
| 6.10 | Exception | Not built. Form labels wrap between words. Table headings at 1024 wide reach three lines ("Saved (Mountain Time)"), the price of never splitting a word and fitting the frame; at 1440 they take two. Measured in a browser |
| 7.1 | Met (one exception) | The one strip, `test/alphire_messages.test.mjs`. Exception: the strip stays by the work (above) |
| 7.2 | Met (one exception) | The small card after a Save, `test/alphire_messages.test.mjs`. Exception: the strip stays by the work |
| 7.3 | Met | Each screen’s wording is tested in `test/alphire_messages.test.mjs` |
| 7.4 | Met | Every empty list says what it would hold, `test/alphire_messages.test.mjs` |
| 7.5 | Met | Pass and Revisit are two buttons named for what they do; Remove asks first, `test/alphire_messages.test.mjs` |
| 7.6 | Met | Table headings and the sort arrows break only between words (`overflow-wrap: normal` on `th`, arrows never shrink). A long unbroken value in a cell (a web address) may wrap anywhere: that is its only way to fit. `test/alphire_ux.test.mjs`, looked at in the browser at 1440 and 1024 |
| 7.7 | Met | No button leads to its own screen; the dialog’s way out is Cancel. `test/alphire_messages.test.mjs` |
| 7.8 | Met | Every screen is in the header or on Home, `test/alphire_ux.test.mjs`; no replaced screen is left |
| 8.1 | Met | One table look, `test/alphire_tables.test.mjs` |
| 8.2 | Not applicable | No table has a filter row; the search sits above the table |
| 8.3 | Met | Every table is in `.table-wrap`, `test/alphire_tables.test.mjs` |
| 8.4 | Met | No page scrolls sideways at 1440 or 1024; every table fits at 1024 as well (UB-41 browser walk); no pixel `min-width`, `test/alphire_tables.test.mjs` |
| 8.5 | Met | A name wraps and is never cut; row actions are icons in the last column. `test/alphire_tables.test.mjs` |
| 8.6 | Met | Search and sort on Saved Jobs, Portfolio and Activity, `test/alphire_tables.test.mjs` |
| 8.7 | Met | A sort button with `aria-sort`, `test/alphire_tables.test.mjs` |
| 8.8 | Met | The five lists are one shared table, `test/alphire_tables.test.mjs` |
| 8.9 | Met | No `style=` anywhere under `app/` or in `lib/mode.ts`, `test/alphire_ux.test.mjs` |
| 9.1 | Met | `app/confirm_dialog.tsx`, as wide as its text, `test/alphire_messages.test.mjs` |
| 9.2 | Met | The dialog holds no form with scrolling and no table |
| 9.3 | Met | White, closes with ×, Cancel and Escape (tried in the browser walk), `test/alphire_messages.test.mjs` |
| 10.1 | Met | Lucide, stroke width 1, `test/alphire_tables.test.mjs` |
| 10.2 | Met | No `!important` in `app/globals.css`. Looked for in the UB-41 walk; no test |
| 10.3 | Met | Cells and names wrap anywhere, `test/alphire_tables.test.mjs` |
| 10.4 | Met | The one `@media` rule only adds room for a taller strip |
| 10.5 | Met | Every section that opens is a `<details>` |
| 10.6 | Met | Every control is a `<button>` or a link; the one image is the wordmark in the header (UB-45), a link to Home with the text alternative "Upwork Blaster" |
| 10.7 | Met | A style written for a table cell does not reach a job post the reader pasted, which sits in a `pre-wrap` block of its own |
| 10.8 | Met | Focus, selection and hover are drawn for every control. Looked at in the browser walk |
| 10.9 | Met | Home is a grid of tiles, `test/alphire_ux.test.mjs` |
| 10.10 | Not decided | Phones are out of this series; nothing new that would have to be undone was added |

### Not one of the four button kinds (Alphire UX 3.11)

Two controls draw themselves by a rule of their own, and `test/alphire_ux.test.mjs` lists them by name (`NOT_A_KIND`):
`icon-btn`, a square icon button for a table row's action or the search's clear control (it must carry an `aria-label`), and
`sort-btn`, the sort button inside a table heading (8.7), drawn in the heading's colours with a focus ring.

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

### Exception: the strip stays by the work

Alphire UX 7.1 and 7.2 scroll the page to the top and show the message there.
Upwork Blaster does not: after a form the reader stays by the job, card or
question they were working on (the address carries `#job-…`, `#q-…` or
`#draft`), and the strip, drawn first in the page, sticks to the top of the
window so it is in view there. A jump to the top on every row save was sent
back on Spirality. The strip is still in normal flow and never covers the
work: anchored places keep a margin below it (`scroll-margin-top`), taller on
a narrow screen where the strip wraps to more lines. After a Pass on the Inbox
the reader lands on the job that takes the passed one's place (the closed
Passed list would open and carry them to the bottom).

### Exception: Copy's result stays beside its button

“Copied.” and “Could not copy: select the text below and copy it by hand.” show
beside the Copy button, not on the strip. The failure tells the reader what to
do with the text just below it, so it must be next to that text.

### Standing facts are not messages

These stay in the page, not on the strip, and take only the shared message
colours: Approved, “Your approval is gone”, “Your approval is on hold”,
“Blocks approval”, “needs an answer”, “Sent by Dane”, “Nothing is sent from
here”, and a job the AI could not read or score. They describe how something
stands, not what just happened, and they must still be there after a reload.
