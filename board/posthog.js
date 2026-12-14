import { SNAPSHOT } from './snapshot.js';

const PROJECT_ID = process.env.POSTHOG_PROJECT_ID || '23249';
const HOST = (process.env.POSTHOG_HOST || 'https://eu.posthog.com').replace(/\/$/, '');

const CHANNEL = `
multiIf(
  domain = '' OR domain = '$direct', 'direct',
  domain = 'google.com' OR match(domain, '^google\\\\.[a-z]{2,3}(\\\\.[a-z]{2})?$'), 'search',
  domain = 'bing.com' OR endsWith(domain, '.bing.com'), 'search',
  domain = 'duckduckgo.com' OR endsWith(domain, '.duckduckgo.com'), 'search',
  domain = 'ecosia.org' OR endsWith(domain, '.ecosia.org'), 'search',
  domain = 'search.yahoo.com' OR endsWith(domain, '.search.yahoo.com'), 'search',
  domain = 'linkedin.com' OR endsWith(domain, '.linkedin.com') OR domain = 'lnkd.in' OR endsWith(domain, '.lnkd.in'), 'linkedin',
  domain = 'instagram.com' OR endsWith(domain, '.instagram.com'), 'instagram',
  domain = 'facebook.com' OR endsWith(domain, '.facebook.com') OR domain = 'fb.com' OR endsWith(domain, '.fb.com') OR domain = 'fb.me' OR endsWith(domain, '.fb.me'), 'facebook',
  domain = 'tiktok.com' OR endsWith(domain, '.tiktok.com'), 'tiktok',
  domain = 'youtube.com' OR endsWith(domain, '.youtube.com') OR domain = 'youtu.be' OR endsWith(domain, '.youtu.be'), 'youtube',
  domain = 'x.com' OR endsWith(domain, '.x.com') OR domain = 't.co' OR endsWith(domain, '.t.co') OR domain = 'twitter.com' OR endsWith(domain, '.twitter.com'), 'x',
  domain = 'relivo.io' OR endsWith(domain, '.relivo.io') OR domain = 'relivo.app' OR endsWith(domain, '.relivo.app') OR domain = 'getrelivo.io' OR endsWith(domain, '.getrelivo.io'), 'relivo',
  'other'
)`

const CANONICAL_DOMAIN = {
  linkedin: 'linkedin.com',
  instagram: 'instagram.com',
  facebook: 'facebook.com',
  tiktok: 'tiktok.com',
  youtube: 'youtube.com',
  x: 'x.com',
  direct: '$direct',
  search: 'google.com',
  relivo: 'relivo.io',
  other: 'other.example',
};

const PAGEVIEW_QUERY = `
SELECT host, ${CHANNEL} AS channel, sum(views) AS views
FROM (
  SELECT
    properties.$host AS host,
    replaceRegexpOne(ifNull(properties.$referring_domain, ''), '^www\\\\.', '') AS domain,
    count() AS views
  FROM events
  WHERE event = '$pageview'
    AND timestamp >= now() - INTERVAL 30 DAY
    AND properties.$host IN ('relivo.io', 'www.relivo.io', 'events.relivo.app', 'willemhimpe.com', 'www.willemhimpe.com')
  GROUP BY host, domain
)
GROUP BY host, channel
`;

const DEMO_QUERY = `
SELECT ${CHANNEL} AS channel, sum(views) AS views
FROM (
  SELECT
    replaceRegexpOne(ifNull(properties.$referring_domain, ''), '^www\\\\.', '') AS domain,
    count() AS views
  FROM events
  WHERE event = 'demo_clicked'
    AND timestamp >= now() - INTERVAL 30 DAY
  GROUP BY domain
)
GROUP BY channel
`;

async function hogql(query) {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  if (!key) return null;

  const response = await fetch(`${HOST}/api/projects/${PROJECT_ID}/query/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query } }),
  });

  if (!response.ok) {
    throw new Error(`PostHog query failed with ${response.status}`);
  }

  const payload = await response.json();
  return payload.results || [];
}

export async function loadSourceRows() {
  if (!process.env.POSTHOG_PERSONAL_API_KEY) {
    return {
      source: 'snapshot',
      asOf: SNAPSHOT.asOf,
      rangeLabel: SNAPSHOT.rangeLabel,
      pageviews: SNAPSHOT.pageviews,
      demos: SNAPSHOT.demos,
      includesPersonal: false,
    };
  }

  const [pageviews, demos] = await Promise.all([hogql(PAGEVIEW_QUERY), hogql(DEMO_QUERY)]);
  const today = new Date().toISOString().slice(0, 10);

  return {
    source: 'posthog',
    asOf: today,
    rangeLabel: 'Last 30 days',
    includesPersonal: true,
    pageviews: pageviews.map(([host, channel, views]) => ({
      host: String(host || ''),
      domain: CANONICAL_DOMAIN[channel] || 'other.example',
      views: Number(views) || 0,
    })),
    demos: demos.map(([channel, views]) => ({
      domain: CANONICAL_DOMAIN[channel] || 'other.example',
      views: Number(views) || 0,
    })),
  };
}
