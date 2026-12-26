'use client';
// The one message strip (Alphire UX 7.1 and 7.2), the only place a screen says
// what just happened. The message is in the page the server sends, so it shows
// with no scripts; the script only (a) takes the result out of the address once
// shown, so a reload or an old address never shows it again, and (b) gives an
// error its × . A success, information or Save card closes by itself: the
// stylesheet does that (`.message-strip[data-seconds]`), so it closes with no
// script too. Rules: lib/message_rules.ts (wording: lib/messages.ts).
import { useEffect, useState } from 'react';
import { MESSAGE_SECONDS, withoutResult, type Message } from '../lib/message_rules.ts';

export function MessageStrip({ message }: { message: Message | null }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const clean = withoutResult(window.location.href);
    if (clean !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(window.history.state, '', clean);
    }
  }, []);
  if (!message || !open) return null;
  const seconds = MESSAGE_SECONDS[message.kind];
  return (
    <div
      className={`message-strip message-${message.kind === 'saved' ? 'success' : message.kind}`}
      data-message={message.kind}
      data-seconds={seconds ?? undefined}
      role={message.kind === 'error' ? 'alert' : 'status'}
    >
      <span>
        {message.text}
        {message.link ? (
          <>
            {' '}
            <a href={message.link.href}>{message.link.label}</a>
          </>
        ) : null}
      </span>
      {message.kind === 'error' ? (
        <button type="button" className="btn btn-sm message-close" aria-label="Close" onClick={() => setOpen(false)}>
          ×
        </button>
      ) : null}
    </div>
  );
}
