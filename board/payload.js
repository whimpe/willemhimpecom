import { connectSources } from './channels.js';
import { AGENT_LANES, LIFE_GOALS } from './goals.js';
import { loadSourceRows } from './posthog.js';
import { personalVisitsSince } from './visits.js';

export async function boardPayload() {
  const sources = await loadSourceRows();
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const connection = connectSources({
    pageviews: sources.pageviews,
    demos: sources.demos,
    personal: personalVisitsSince(since),
  });

  return {
    authRequired: Boolean(process.env.BOARD_ACCESS_TOKEN),
    goals: LIFE_GOALS,
    agents: AGENT_LANES,
    connection: {
      source: sources.source,
      asOf: sources.asOf,
      rangeLabel: sources.rangeLabel,
      rows: connection.rows,
      improve: connection.improve,
      note: sources.source === 'snapshot'
        ? 'Read from the Relivo PostHog project. Set POSTHOG_PERSONAL_API_KEY on the server to keep this live.'
        : 'Live from the Relivo PostHog project, the same project relivo.io writes to.',
    },
  };
}
