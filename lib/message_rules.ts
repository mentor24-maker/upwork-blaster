/**
 * The part of the message rules the browser needs (app/message_strip.tsx): how
 * long each kind stays, and which address fields only carry a result. It
 * imports nothing, because anything it pulled in would be sent to the browser
 * too, and lib/messages.ts reaches the database. Wording lives there.
 */

export type MessageKind = 'error' | 'success' | 'info' | 'saved';
export type Message = { kind: MessageKind; text: string; link?: { href: string; label: string } };

/** Seconds a message stays before it closes by itself; an error never does. */
export const MESSAGE_SECONDS: Record<MessageKind, number | null> = { error: null, success: 4, info: 4, saved: 3 };

/** Every address field that only carries a result, taken out once the result is shown. */
export const RESULT_PARAMS = [
  'saved',
  'done',
  'error',
  'decided',
  'removed',
  'scored',
  'was',
  'now',
  'demo',
  'total',
  'existing',
  'id',
  'job',
  'q',
  'project',
] as const;

/** The address with the result fields taken out; the rest (and the #anchor) stays. */
export function withoutResult(href: string): string {
  const url = new URL(href, 'http://local.invalid');
  for (const p of RESULT_PARAMS) url.searchParams.delete(p);
  return `${url.pathname}${url.search}${url.hash}`;
}
