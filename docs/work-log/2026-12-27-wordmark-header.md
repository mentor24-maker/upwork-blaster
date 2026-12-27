## 2026-12-27 — Add the wordmark to the website header

The Upwork Blaster wordmark (the green "up" logo and the name) now sits at the
top left of the header on every signed-in screen, in place of the plain text
name. Clicking it still opens Home, and a screen reader still hears "Upwork
Blaster".

The header's background now fades from white on the left to the logo's green
on the right. The page below the header is unchanged. Because grey and blue
menu words get hard to read as the green deepens, the menu links are now
black, and the open section is shown in bold with a black underline instead of
blue. Sign Out and the mode switch stay white buttons, and the keyboard focus
outline has a white and blue double ring so it shows on both ends of the fade.

Only the wordmark picture you attached at 800 by 125 is in the repository
(`app/wordmark.png`), kept as it is with its see-through background: it shows
36 pixels tall, about 230 wide, and is more than twice that size, so it stays
sharp. The logo's green is now a named value, `--ub-brand-green`. A new test
checks the wordmark, its text alternative, the fade and the black links.
