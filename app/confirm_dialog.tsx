'use client';
// The one confirm dialog (Alphire UX 9.1 to 9.3), for an action that removes
// something. The button opens it; the dialog names the thing, says what Remove
// does, and closes with Cancel, the corner × and Escape without touching
// anything. Only its red Remove button posts the form, and that post carries
// `confirm=1`, which the server checks too (app/api/portfolio/route.ts).
import { useId, useRef } from 'react';

export function ConfirmRemove({
  action,
  fields,
  name,
  what,
}: {
  /** Where the confirmed form posts. */
  action: string;
  /** The hidden fields that say which thing (and what to do). */
  fields: Record<string, string>;
  /** The thing's own name, shown in the dialog's title. */
  name: string;
  /** One plain sentence on what Remove does, shown under the title. */
  what: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" className="btn btn-danger" onClick={() => dialog.current?.showModal()}>
        Remove
      </button>
      <dialog ref={dialog} className="confirm-dialog" aria-labelledby={titleId}>
        <button type="button" className="btn btn-sm dialog-close" aria-label="Close" onClick={close}>
          ×
        </button>
        <h2 id={titleId} className="flush-top">
          Remove “{name}”?
        </h2>
        <p className="dialog-text">{what}</p>
        <form method="post" action={action} className="btn-row">
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <input type="hidden" name="confirm" value="1" />
          <button type="button" className="btn" onClick={close} autoFocus>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger">
            Remove
          </button>
        </form>
      </dialog>
    </>
  );
}
