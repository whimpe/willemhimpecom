import { SNAPSHOT } from './snapshot.js';

const PROJECT_ID = process.env.POSTHOG_PROJECT_ID || '23249';
const HOST = (process.env.POSTHOG_HOST || 'https://eu.posthog.com').replace(/\/$/, '');

const PAGEVIEW_QUERY = `
SELECT properties.$host AS host, properties.$referring_domain AS domain, count() AS views
FROM events
WHERE event = '$pageview'
  AND timestamp >= now() - INTERVAL 30 DAY
  AND (
    properties.$host = 'relivo.io'
    OR properties.$host = 'www.relivo.io'
    OR properties.$host = 'events.relivo.app'
  )
GROUP BY host, domain
ORDER BY views DESC
LIMIT 200
`;

const DEMO_QUERY = `
SELECT properties.$referring_domain AS domain, count() AS views
FROM events
WHERE event = 'demo_clicked'
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY domain
ORDER BY views DESC
LIMIT 50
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
    };
  }

  const [pageviews, demos] = await Promise.all([hogql(PAGEVIEW_QUERY), hogql(DEMO_QUERY)]);
  const today = new Date().toISOString().slice(0, 10);

  return {
    source: 'posthog',
    asOf: today,
    rangeLabel: 'Last 30 days',
    pageviews: pageviews.map(([host, domain, views]) => ({
      host: String(host || ''),
      domain: String(domain || '$direct'),
      views: Number(views) || 0,
    })),
    demos: demos.map(([domain, views]) => ({
      domain: String(domain || '$direct'),
      views: Number(views) || 0,
    })),
  };
}
