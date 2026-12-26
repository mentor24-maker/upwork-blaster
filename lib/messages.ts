/**
 * What just happened, said once (Alphire UX 7.1 to 7.3).
 *
 * Every form posts, then the server sends the reader back to a screen with a
 * short code in the address (`?saved=`, `?done=`, `?error=` and friends). Each
 * screen turns the codes into at most one Message here, and draws it only
 * through `app/message_strip.tsx`: one strip under the header, never a line of
 * the screen's own. A test (test/alphire_messages.test.mjs) fails when a screen
 * draws its own result line.
 *
 * The rules, written once:
 * - one message at a time, and a failure wins over a success on the same
 *   address (a Pursue whose workspace could not be opened is a failure);
 * - an `error` stays until its × is pressed or the next result replaces it;
 * - `success` and `info` close by themselves after four seconds;
 * - `saved` is the small card after a Save and closes after three seconds;
 * - once shown, the codes are taken out of the address, so reloading or
 *   opening an old address never shows an old result again;
 * - each message names its thing, and an error says what to do next.
 *
 * Standing facts (an approval's state, "Blocks approval", "Nothing is sent
 * from here") are not messages. They stay in the page.
 */

import { DECISION_LABELS, type DecisionKind } from './inbox.ts';
import { demoMessage } from './demo.ts';
import { jobFormMessage } from './jobs.ts';
import { portfolioFormMessage } from './portfolio.ts';
import { preferencesFormMessage } from './preferences.ts';
import { PIPELINE_LABELS, type PipelineStatus } from './pipeline.ts';
import { signInMessage } from './sign_in_messages.ts';

export { MESSAGE_SECONDS, RESULT_PARAMS, withoutResult, type Message, type MessageKind } from './message_rules.ts';
import type { Message } from './message_rules.ts';

type Param = string | string[] | undefined;
const one = (v: Param): string | undefined => (Array.isArray(v) ? v[0] : v);
const id = (v: Param): number | null => {
  const s = one(v);
  return s !== undefined && /^\d{1,12}$/.test(s) ? Number(s) : null;
};
const pick = (table: Record<string, string>, v: Param): string | null => {
  const s = one(v);
  return s !== undefined && Object.hasOwn(table, s) ? table[s] : null;
};
const quote = (title: string) => `“${title.length > 80 ? `${title.slice(0, 79).replace(/\s+\S*$/, '')}…` : title}”`;

/** A failure beats a success: only one message shows. */
function first(error: Message | null, ok: Message | null): Message | null {
  return error ?? ok;
}
const problem = (text: string | null, link?: Message['link']): Message | null =>
  text ? { kind: 'error', text, ...(link ? { link } : {}) } : null;

// ---- Sign In ----

export function signInStrip(error: Param, configured: boolean): Message | null {
  return problem(signInMessage(error, configured) ?? null);
}

// ---- Saved Jobs ----

const JOBS_ERRORS: Record<string, string> = {
  'bad-mode': 'The mode switch did not say Demo or Manual, so nothing changed. Press the switch again.',
  'bad-score': 'That button did not say which job to score again, so nothing changed. Reload Saved Jobs and press it again.',
  'score-not-saved':
    'Scoring again could not be saved, because the database would not take the change. Nothing about the job changed. Try again in a moment, and if it keeps happening check the disk space.',
  'not-found': 'That job is no longer saved, so it was not scored again. Reload Saved Jobs to see the jobs that are left.',
};

/** How a score reads in a message: `45`, `set apart`, or `no score yet`. */
function scoreWords(v: string | undefined): string | null {
  if (v === 'apart') return 'set apart';
  if (v === 'none') return 'no score yet';
  return v !== undefined && /^\d{1,3}$/.test(v) ? v : null;
}

/** The strip after Score Again: what the job scored before and now. */
function scoredMessage(a: { scored?: Param; was?: Param; now?: Param; error?: Param }, title: string | undefined): Message | null {
  if (id(a.scored) === null || title === undefined) return null;
  const was = scoreWords(one(a.was));
  if (was === null) return null;
  if (one(a.error) === 'score-failed') {
    return problem(
      was === 'no score yet'
        ? `Scoring ${quote(title)} again failed, so it still has no score. Press Score Again to try once more.`
        : `Scoring ${quote(title)} again failed, so its old score stays (${was}). Press Score Again to try once more.`,
    );
  }
  const now = scoreWords(one(a.now));
  if (now === null) return null;
  const head = `Scored ${quote(title)} again:`;
  if (was === now) return { kind: 'success', text: `${head} ${now}, no change.` };
  if (now === 'set apart') return { kind: 'success', text: `${head} ${was}, now set apart: it matches something you do not take.` };
  return { kind: 'success', text: `${head} ${was}, now ${now}.` };
}

export function jobsStrip(
  a: { saved: Param; demo: Param; error: Param; scored?: Param; was?: Param; now?: Param },
  savedTitle: string | undefined,
  scoredTitle?: string,
): Message | null {
  const demo = demoMessage(a.demo);
  const demoFailed = one(a.demo) === 'failed';
  const scored = scoredMessage(a, scoredTitle);
  return first(
    problem(pick(JOBS_ERRORS, a.error)) ?? (demoFailed ? problem(demo) : null) ?? (scored?.kind === 'error' ? scored : null),
    savedTitle !== undefined
      ? { kind: 'saved', text: `Saved ${quote(savedTitle)}.` }
      : scored
        ? scored
        : demo && !demoFailed
          ? { kind: 'success', text: demo }
          : null,
  );
}

// ---- New Job ----

export function newJobStrip(error: Param, existing: Param): Message | null {
  const existingId = id(existing);
  return problem(
    jobFormMessage(error),
    one(error) === 'duplicate' && existingId !== null ? { href: `/jobs#job-${existingId}`, label: 'See the saved job.' } : undefined,
  );
}

// ---- Inbox ----

const INBOX_ERRORS: Record<string, string> = {
  'bad-decision': 'That button did not say which job or which decision. Nothing was saved. Reload the Inbox and press it again.',
  'not-found': 'That job is no longer saved, so nothing was saved. Reload the Inbox to see the jobs that are left.',
};

export function inboxStrip(a: { error: Param; decided: Param }, decided: { decision: DecisionKind; title: string } | undefined): Message | null {
  const code = one(a.error);
  const error =
    code === 'no-workspace'
      ? problem(
          `You chose Pursue${decided ? ` for ${quote(decided.title)}` : ''} and it was saved, but its proposal workspace could not be opened. Press Pursue on that job again to try once more.`,
        )
      : problem(pick(INBOX_ERRORS, a.error));
  return first(error, decided ? { kind: 'success', text: `${DECISION_LABELS[decided.decision]}: ${quote(decided.title)}.` } : null);
}

// ---- Pipeline ----

const PIPELINE_ERRORS: Record<string, string> = {
  'bad-form': 'That form did not say what to change, so nothing was saved. Reload the Pipeline and try again.',
  'not-sent': 'Nothing was saved: that proposal is not on the board, because it was never marked “I sent it”. Mark it sent on its review screen first.',
};

/** `job` is the card the reader was working on, when the address names one on the board. */
/**
 * What an empty Pipeline column says (Alphire UX 7.4). Sent is filled by
 * "I sent it" on a review screen, never by "Move To", and any column may be
 * empty because its jobs moved on, so none of them says "yet".
 */
export function emptyColumn(status: PipelineStatus, label: string): string {
  if (status === 'sent') {
    return 'No job is in Sent right now. A job arrives here when you press “I sent it” on its review screen, and leaves when you move it to another column.';
  }
  return `No job is in ${label} right now. A job appears here when you choose ${label} in “Move To” on its card.`;
}

export function pipelineStrip(
  a: { done: Param; error: Param },
  job: { title: string; status: PipelineStatus } | undefined,
): Message | null {
  const which = job ? quote(job.title) : 'that job';
  const label = job ? PIPELINE_LABELS[job.status] : '';
  const error =
    one(a.error) === 'empty'
      ? problem(`Nothing was saved for ${which}: the note was empty. Type the note, then press Add Note.`)
      : problem(pick(PIPELINE_ERRORS, a.error));
  const ok = ((): Message | null => {
    switch (one(a.done)) {
      case 'moved':
        return { kind: 'success', text: `Moved ${which} to ${label}.` };
      case 'already':
        return { kind: 'info', text: `${job ? quote(job.title) : 'That job'} was already in ${label || 'that column'}. Nothing changed.` };
      case 'noted':
        return { kind: 'saved', text: `Note added to ${which}.` };
      case 'next':
        return { kind: 'saved', text: `Next action saved for ${which}.` };
      case 'cleared':
        return { kind: 'saved', text: `Next action cleared for ${which}.` };
      default:
        return null;
    }
  })();
  return first(error, ok);
}

// ---- Preferences ----

export function preferencesStrip(
  a: { error: Param; total: Param },
  justSaved: { version: number } | undefined,
): Message | null {
  return first(problem(preferencesFormMessage(a.error, a.total)), justSaved ? { kind: 'saved', text: `Saved as version ${justSaved.version}.` } : null);
}

// ---- Portfolio ----

export function portfolioStrip(
  a: { error: Param; removed: Param; project: Param },
  savedProject: string | undefined,
): Message | null {
  const gone = one(a.removed) === '1' ? one(a.project) : undefined;
  return first(
    problem(portfolioFormMessage(a.error)),
    savedProject !== undefined
      ? { kind: 'saved', text: `Saved ${quote(savedProject)}.` }
      : one(a.removed) === '1'
        ? { kind: 'success', text: gone ? `Removed ${quote(gone)} from the portfolio.` : 'The entry was removed from the portfolio.' }
        : null,
  );
}

// ---- Proposal workspace ----

const PROPOSAL_ERRORS: Record<string, string> = {
  'bad-form': 'That form did not say what to save. Nothing was saved. Reload this screen and try again.',
  'blank-question': 'Nothing was added: the question box was empty. Type the question, then press Add.',
  'long-question': 'Nothing was added: that question is longer than 500 characters. Shorten it, then press Add.',
  'blank-draft': 'Nothing was saved: the draft box was empty, and saving it would have erased the draft. Type the draft, then press Save Draft.',
  'long-draft': 'Nothing was saved: the draft is longer than 10,000 characters. Shorten it, then press Save Draft.',
  'long-answer': 'Nothing was saved: that answer is longer than 5,000 characters. Shorten it, then press Save Answer.',
  'too-many': 'Nothing was added: a proposal can hold at most 20 questions. Answer or reuse one that is already there.',
};

export function proposalStrip(a: { saved: Param; error: Param }, question: string | undefined): Message | null {
  const ok = ((): Message | null => {
    switch (one(a.saved)) {
      case 'answer':
        return { kind: 'saved', text: question ? `Answer saved for ${quote(question)}.` : 'Answer saved.' };
      case 'question':
        return { kind: 'saved', text: question ? `Question added: ${quote(question)}.` : 'Question added.' };
      case 'draft':
        return { kind: 'saved', text: 'Draft saved. The claim check found nothing unproven in it.' };
      case 'draft-flagged':
        return { kind: 'info', text: 'Draft saved. The claim check flagged something in it: read the box headed “Blocks approval” beside the draft.' };
      default:
        return null;
    }
  })();
  return first(problem(pick(PROPOSAL_ERRORS, a.error)), ok);
}

// ---- Final review ----

const REVIEW_ERRORS: Record<string, string> = {
  'bad-form': 'That approval did not say which version it was for. Nothing was approved. Reload this screen and try again.',
  changed:
    'Nothing was approved: the proposal changed after this screen was opened, so the version you clicked on is not the one saved. Read it again below, then approve it.',
  blocked: 'Nothing was approved: something below still blocks approval. Fix what is marked “Blocks approval”, then approve it.',
  'not-approved': 'Nothing was marked sent: this proposal is not approved right now, so there is no approved version to have sent. Approve it first.',
  'changed-sent':
    'Nothing was marked sent: the proposal changed after this screen was opened, so the version you clicked on is not the one approved now. Read it again below.',
};

export function reviewStrip(a: { done: Param; error: Param }, jobTitle: string): Message | null {
  const ok = ((): Message | null => {
    switch (one(a.done)) {
      case 'approved':
        return { kind: 'success', text: `Approved ${quote(jobTitle)}. This exact version is the one you will send.` };
      case 'already':
        return { kind: 'info', text: `This exact version of ${quote(jobTitle)} was already approved. Nothing changed.` };
      case 'sent':
        return { kind: 'success', text: `Marked ${quote(jobTitle)} as sent by you. The app sent nothing; this records your word that you sent it in Upwork.` };
      case 'already-sent':
        return { kind: 'info', text: `You had already marked this version of ${quote(jobTitle)} as sent. Nothing changed.` };
      default:
        return null;
    }
  })();
  return first(problem(pick(REVIEW_ERRORS, a.error)), ok);
}
