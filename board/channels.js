function hostIs(domain, root) {
  return domain === root || domain.endsWith(`.${root}`);
}

const SOCIAL = [
  { id: 'linkedin', label: 'LinkedIn', kind: 'social', roots: ['linkedin.com', 'lnkd.in'] },
  { id: 'instagram', label: 'Instagram', kind: 'social', roots: ['instagram.com'] },
  { id: 'facebook', label: 'Facebook', kind: 'social', roots: ['facebook.com', 'fb.com', 'fb.me'] },
  { id: 'tiktok', label: 'TikTok', kind: 'social', roots: ['tiktok.com'] },
  { id: 'youtube', label: 'YouTube', kind: 'social', roots: ['youtube.com', 'youtu.be'] },
  { id: 'x', label: 'X', kind: 'social', roots: ['x.com', 't.co', 'twitter.com'] },
];

const RELIVO = ['relivo.io', 'relivo.app', 'getrelivo.io'];

function isSearch(domain) {
  if (domain === 'google.com' || /^google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(domain)) return true;
  if (hostIs(domain, 'bing.com') || hostIs(domain, 'duckduckgo.com') || hostIs(domain, 'ecosia.org')) return true;
  return domain === 'search.yahoo.com' || domain.endsWith('.search.yahoo.com');
}

export function hostnameOf(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw || raw === '$direct' || raw === 'direct') return '';
  try {
    const withProtocol = raw.includes('://') ? raw : `https://${raw}`;
    return new URL(withProtocol).hostname.replace(/^www\./, '');
  } catch {
    return raw.replace(/^www\./, '').split('/')[0];
  }
}

export function classifyDomain(value) {
  const domain = hostnameOf(value);
  if (!domain) return { id: 'direct', label: 'Direct', kind: 'direct' };

  const social = SOCIAL.find((channel) => channel.roots.some((root) => hostIs(domain, root)));
  if (social) return { id: social.id, label: social.label, kind: 'social' };

  if (isSearch(domain)) return { id: 'search', label: 'Search', kind: 'search' };

  if (RELIVO.some((owned) => domain === owned || domain.endsWith(`.${owned}`))) {
    return { id: 'relivo', label: 'Relivo', kind: 'relivo' };
  }

  return { id: 'events', label: 'Other sites', kind: 'events' };
}

export function siteOf(host) {
  const domain = hostnameOf(host);
  if (domain === 'events.relivo.app' || domain.endsWith('.relivo.app')) return 'product';
  if (domain === 'relivo.io' || domain.endsWith('.relivo.io') || domain.endsWith('.getrelivo.io')) return 'marketing';
  if (domain === 'willemhimpe.com' || domain.endsWith('.willemhimpe.com')) return 'personal';
  return 'other';
}

const ORDER = [
  ...SOCIAL.map((channel) => channel.id),
  'direct',
  'search',
  'events',
  'relivo',
];

export function connectSources({ pageviews = [], demos = [], personal = [] }) {
  const rows = new Map();

  const ensure = (channel) => {
    if (!rows.has(channel.id)) {
      rows.set(channel.id, {
        id: channel.id,
        label: channel.label,
        kind: channel.kind,
        marketing: 0,
        product: 0,
        personal: 0,
        demos: 0,
      });
    }
    return rows.get(channel.id);
  };

  for (const channel of SOCIAL) ensure(channel);
  ensure({ id: 'direct', label: 'Direct', kind: 'direct' });
  ensure({ id: 'search', label: 'Search', kind: 'search' });
  ensure({ id: 'events', label: 'Other sites', kind: 'events' });

  for (const view of pageviews) {
    const channel = classifyDomain(view.domain);
    if (channel.id === 'relivo') continue;
    const row = ensure(channel);
    const site = siteOf(view.host);
    if (site === 'product') row.product += view.views;
    else if (site === 'personal') row.personal += view.views;
    else row.marketing += view.views;
  }

  for (const visit of personal) {
    const channel = classifyDomain(visit.domain);
    if (channel.id === 'relivo') continue;
    ensure(channel).personal += visit.views;
  }

  for (const demo of demos) {
    const channel = classifyDomain(demo.domain);
    if (channel.id === 'relivo') continue;
    ensure(channel).demos += demo.views;
  }

  const ordered = [...rows.values()]
    .filter((row) => row.id !== 'relivo')
    .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

  return { rows: ordered, improve: improvement(ordered) };
}

function improvement(rows) {
  const social = rows.filter((row) => row.kind === 'social');
  const silent = social.filter((row) => row.marketing + row.product + row.personal === 0);
  const active = social
    .filter((row) => row.marketing + row.product + row.personal > 0)
    .sort((a, b) => (b.marketing + b.product + b.personal) - (a.marketing + a.product + a.personal));
  const lead = active[0];

  if (!lead) {
    return 'None of the six social channels sent a visit in this window. The next post is the whole gap.';
  }

  const reached = lead.marketing + lead.product + lead.personal;
  const silentLabels = silent.map((row) => row.label);
  const silentSentence = silentLabels.length
    ? ` ${silentLabels.join(', ')} sent no visits.`
    : '';

  if (lead.demos === 0) {
    return `${lead.label} is the social source that arrives (${reached.toLocaleString('en-GB')} visits, ${lead.demos} demos). That is where to improve.${silentSentence}`;
  }

  return `${lead.label} sent ${reached.toLocaleString('en-GB')} visits and ${lead.demos} demo clicks. That is the social source to watch.${silentSentence}`;
}
