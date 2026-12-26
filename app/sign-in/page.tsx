import { readAuthConfig } from '../../lib/session.ts';
import { signInStrip } from '../../lib/messages.ts';
import { MessageStrip } from '../message_strip.tsx';
import { PageTop } from '../page_top.tsx';

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const { error } = await searchParams;
  const message = signInStrip(error, readAuthConfig() !== null);
  return (
    <main>
      <MessageStrip message={message} />
      <PageTop
        title="Sign In"
        note="Upwork Blaster is a private helper for answering Upwork jobs."
        actions={
          <button type="submit" form="sign-in-form" className="btn btn-primary">
            Sign In
          </button>
        }
      />
      <form id="sign-in-form" method="post" action="/api/sign-in">
        <label className="field">
          <span className="field-label">Password</span>
          <input className="w-short" type="password" name="password" autoComplete="current-password" required autoFocus />
        </label>
      </form>
    </main>
  );
}
