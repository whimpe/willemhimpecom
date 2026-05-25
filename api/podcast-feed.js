const PODCAST_RSS_URL = 'https://anchor.fm/s/d4838a40/podcast/rss';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const response = await fetch(PODCAST_RSS_URL);

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch podcast feed' });
    }

    const text = await response.text();

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(text);
  } catch (error) {
    console.error('Failed to fetch RSS feed:', error);
    return res.status(500).json({ error: 'Failed to fetch podcast feed' });
  }
}
