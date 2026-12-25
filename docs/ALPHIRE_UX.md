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
| `app/globals.css`, below that line | Upwork Blaster's own values (`--ub-…`, Alphire UX 2.6) and the classes the screens use: the page, the header, the title row, headings, muted text, cards, the tile grid |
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
  Title Case (Alphire UX 1.1, 1.3).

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

This ticket (UB-37) covers sections 1, 2 and 4, and 10.9. Buttons (3), forms
(6), messages (7) and lists and tables (8) are the next tickets of the series;
until then their colours are on the shared names and their design is as it was.

| Rule | Where it stands |
|---|---|
| 1.1, 1.3 Title Case | Met for what a screen writes out: buttons, headings, `<summary>`, legends, column headings, field labels, the names of the Copy buttons. Checked by `test/alphire_ux.test.mjs`. Exception (1.4): the five ranking-weight labels in `lib/preferences.ts` are sentences the scoring also writes into its reasons, so the Preferences form shows them as they are |
| 2.1 to 2.3 No typed-in colour; a new colour gets a name | Met. The colours no Alphire value covers are `--ub-error-bg`, `--ub-info-bg` and `--ub-demo-bg` |
| 2.4 Readable text | Met for the pairs the screens use; the pairs the rulebook leaves open (12.29) are not widened |
| 2.5 The system font, black on white | Met: `body` sets both |
| 4.1 to 4.3 One title row; plain title; trail only where pages nest; one line under it | Met on every screen. The trails: Saved Jobs › New Job; Inbox › Proposal; Inbox › Proposal › Final Review and Version History. Longer explanations sit below the title row as ordinary text; none was dropped |
| 4.4 Three heading levels | Met: `h2` is a section, `h3` a sub-section, `.card-title` a card or column |
| 10.9 A page of links is a grid of tiles | Met on Home |

### Exception: the Demo banner

While Demo mode is on, the banner keeps its own words, black on yellow, a heavy
black border and its place above everything (the header included), on every
screen, sign-in too. It must never look like an ordinary message: a person
reading made-up data as real is the mistake it exists to prevent. Its yellow
is `--ub-demo-bg`. In Demo mode the switch back to Manual lives in the banner;
in Manual mode the switch sits in the header beside Sign Out.

### Exception: one main button that is not beside its form

A form's main button (Save Job, Save as a New Version, Approve This Exact
Version, Sign In) sits in the title row at the right (3.7) and submits its form
through the button's `form="…"` attribute, so what a button saves is unchanged.
