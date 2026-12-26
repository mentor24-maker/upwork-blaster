import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { isSignedInToken, SESSION_COOKIE } from '../lib/session.ts';
import { currentMode, ModeBar } from '../lib/mode.ts';
import { SiteHeader } from './site_header.tsx';
import './globals.css';

export const metadata: Metadata = {
  title: 'Upwork Blaster',
  description: 'A private helper for answering Upwork jobs, run on the Mini.',
};

// Reads the cookie first, always: that is what makes every page render per
// visit rather than once at build time, when no browser and no keys exist.
async function signedIn(): Promise<boolean> {
  return isSignedInToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const isIn = await signedIn();
  const mode = currentMode();
  return (
    <html lang="en">
      <body>
        {/* The Demo banner shows above everything, on every page, sign-in included, while Demo is on (lib/mode.ts). */}
        {mode === 'demo' ? <ModeBar mode={mode} canSwitch={isIn} /> : null}
        {isIn ? (
          <SiteHeader>
            {/* In Manual mode the mode switch sits here; in Demo mode it sits in the banner above. */}
            {mode === 'manual' ? <ModeBar mode={mode} canSwitch /> : null}
            <form method="post" action="/api/sign-out" className="inline-form">
              <button type="submit" className="btn">
                Sign Out
              </button>
            </form>
          </SiteHeader>
        ) : null}
        <div className="page">{children}</div>
      </body>
    </html>
  );
}
