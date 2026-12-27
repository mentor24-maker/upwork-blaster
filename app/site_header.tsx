'use client';
// The one header on every signed-in screen (Alphire UX 10.9 for the links, 4.1
// for the title row below it): the wordmark picture (a link to Home, text
// alternative "Upwork Blaster"), a link to each section with
// aria-current on the open one, then whatever the layout hands in (the mode
// switch and Sign Out). It is a client component only to read the address.
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { NAV_LINKS, sectionOf } from './nav.ts';
import wordmark from './wordmark.png';

export function SiteHeader({ children }: { children?: ReactNode }) {
  const open = sectionOf(usePathname());
  return (
    <header className="site-header">
      <a className="brand" href="/">
        <img src={wordmark.src} width={wordmark.width / 2} height={wordmark.height / 2} alt="Upwork Blaster" />
      </a>
      <nav className="site-nav" aria-label="Main">
        {NAV_LINKS.map((l) => (
          <a key={l.href} href={l.href} aria-current={open === l.href ? 'page' : undefined}>
            {l.label}
          </a>
        ))}
      </nav>
      <div className="site-actions">{children}</div>
    </header>
  );
}
