## How to work with Dane

Upwork Blaster is built by the loop [Spirality](https://github.com/mentor24-maker/spirality)
defines (`docs/LOOP_ENGINEERING.md`), and these rules are Spirality's, learned
the hard way:

- **Plain language, always.** Explain a technical term the first time it
  matters.
- **Coach in the moment, kindly.** When Dane is about to do something risky,
  say so in one sentence and offer the safer step.
- **Agent sessions run the commands, not Dane.** Hand something to him only
  for a **real secret value**, a **billing screen**, a **browser login**, or
  a **decision that is genuinely his**, and say which.
- **An agent session is never a "person".**
- **Housekeeping is silent.**
- **Show, don't just tell.** Paste what matters; test steps are a link or an
  exact command plus what he should see.
- **Times in Mountain time**, never UTC.
- **Name tickets by their exact title.**
- **"Done" means verified.**

## Where the work is tracked

Every piece of work on this repository is a ticket in the **Upwork Blaster** project
of **the tracker**, the ticket system that runs on the Mini
(`http://mac-mini.local:4180`, ids like `UB-12`). Work for another project
goes in that project's queue, and a change to the loop itself (the ticket door,
which `npm run clickup` runs from Spirality's folder, the skills' shared steps) is Spirality work, filed in Spirality's
project; never mixed.

- Every ticket touch goes through `npm run clickup -- <command>`. The name
  stayed: it talks to whichever tracker `spirality.project.json` names, and
  Doppler (project `upwork-blaster`) supplies the token. Off the Mini, put
  `TRACKER_API_URL=http://mac-mini.local:4180` in front of it. Never the
  claude.ai connector. A session started by hand signs in as `hand-run`,
  never as Dane.
- A pull request's title is the ticket's name, byte for byte, and its body
  carries the ticket link (`pr-opened` prints the exact line it accepts).
  `npm run verify` is the definition of done. It is Upwork Blaster's own `verify` script (`node --test`). CI's `verify` check runs `npm run verify` on every
  pull request.
- Two statuses are Dane's: `Needs your input` and `Ready to launch`. Only
  `ask` may set them, and no loop takes a ticket back out of them.

## Loop rules

1. **`main` never changes unchecked.** Branches, pull requests, a green
   `verify` check, Dane's word. A hook refuses edits on `main`
   (`scripts/hooks/block_edits_on_main.cjs`).
2. **Secret keys never reach the repository or a log.** This repository is public.
3. **Every write to the tracker is read back.**
4. **A step that fails says so.** Never a success line over a failed write.
5. **One topic, one folder.** A separate git worktree per thread.

`npm run clickup` and `npm run doctor` run Spirality's own ticket door from
Spirality's folder (`scripts/spirality.mjs`). `loop/` holds only a copy of
Spirality's settings reader and is never edited here (`loop/README.md`).

## How the screens look

Upwork Blaster's screens follow the Alphire UX rulebook; `docs/ALPHIRE_UX.md`
says where the shared values live (`app/globals.css`), how to take newer ones,
and the exceptions. No screen types a colour or carries a `style=`: it uses a
class from that stylesheet, and `test/alphire_ux.test.mjs` fails when one does.
