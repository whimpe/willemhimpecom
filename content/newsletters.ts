export interface NewsletterIssue {
  id: string;
  title: string;
  date: string;
  dateLabel: string;
  kind: 'Founder letter' | 'Relivo article';
  summary: string;
  href: string;
}

/**
 * Published issues and founder updates that can be opened today.
 * Older Relivo blog URLs from 2023–2024 now return 404, so they are omitted.
 */
export const newsletterIssues: NewsletterIssue[] = [
  {
    id: 'event-photos-marketing-channel',
    title: 'Your event photos are a marketing channel. Most teams treat them as an afterthought.',
    date: '2026-07-14',
    dateLabel: '14 July 2026',
    kind: 'Relivo article',
    summary:
      'How to turn delivery day into the highest-performing campaign of the year, because photos are the one event asset every attendee actually wants.',
    href: 'https://relivo.io/blog/event-photos-marketing-channel',
  },
  {
    id: 'same-day-photo-delivery-workflow',
    title: 'How to deliver event photos the same evening, without burning out your photographer',
    date: '2026-06-23',
    dateLabel: '23 June 2026',
    kind: 'Relivo article',
    summary:
      'A same-day delivery workflow: what to shoot, when to upload, and how to automate everything after the shutter clicks.',
    href: 'https://relivo.io/blog/same-day-photo-delivery-workflow',
  },
  {
    id: 'gdpr-event-photography-guide',
    title: 'GDPR and event photography: a practical guide for organizers',
    date: '2026-06-02',
    dateLabel: '2 June 2026',
    kind: 'Relivo article',
    summary:
      'Consent, facial recognition and data retention explained in plain language, so personal galleries stay usable and lawful.',
    href: 'https://relivo.io/blog/gdpr-event-photography-guide',
  },
  {
    id: 'measure-event-photo-engagement',
    title: 'The five metrics that prove your event photography paid off',
    date: '2026-05-19',
    dateLabel: '19 May 2026',
    kind: 'Relivo article',
    summary:
      'Gallery opens, downloads, shares, reach and captured contacts: what each number means and what a good result looks like.',
    href: 'https://relivo.io/blog/measure-event-photo-engagement',
  },
  {
    id: 'recap-2025',
    title: 'RECAP: 2025 was fun! But 2026 needs to be better and faster!',
    date: '2026-01-02',
    dateLabel: '2 January 2026',
    kind: 'Founder letter',
    summary:
      'A year-end founder letter on Relivo’s growth, the move from BDR to Account Executive, and a signup for Relivo’s quarterly financial newsletter.',
    href: 'https://www.linkedin.com/posts/willem-himpe_relivo-mendix-startuplife-activity-7412873247224094720-sRfg',
  },
];
