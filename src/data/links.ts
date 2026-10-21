// This link already appears in both the utility menu and footer.
// The build origin remains hey.himu.me until the canonical release.
export const links = {
  home: { href: 'https://himu.me', label: 'himu.me' },
  github: { href: 'https://github.com/HimuCodes', label: 'GitHub' },
  linkedin: { href: 'https://www.linkedin.com/in/himanshutiwari17/', label: 'LinkedIn' },
  resume: { href: 'https://links.himu.me/resume.pdf', label: 'résumé' },
  soundcloud: {
    href: 'https://soundcloud.com/himumusic',
    label: 'SoundCloud',
    // The complete catalogue, alongside the two named releases.
    tracks: { href: 'https://soundcloud.com/himumusic/tracks', label: 'All tracks', type: 'Complete catalogue' },
  },
} as const;
