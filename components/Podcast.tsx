import React, { useEffect, useState } from 'react';
import { Episode } from '../types';

const spotifyUrl = 'https://open.spotify.com/show/2YRpgs8Y98hzXCrldER2ep';
const RSS_FEED_URL = '/api/podcast-feed';

const parseRSSFeed = async (): Promise<Episode[]> => {
  const response = await fetch(RSS_FEED_URL);

  if (!response.ok) {
    throw new Error(`Podcast RSS request failed with ${response.status}`);
  }

  const text = await response.text();
  const xml = new DOMParser().parseFromString(text, 'text/xml');

  if (xml.querySelector('parsererror')) {
    throw new Error('Podcast RSS response was not valid XML');
  }

  const items = Array.from(xml.querySelectorAll('item'));
  const episodes = items.map((item, index) => {
    const title = item.querySelector('title')?.textContent?.replace(/^E\d+:\s*/i, '').trim() || 'Untitled episode';
    const link = item.querySelector('link')?.textContent?.trim() || spotifyUrl;
    const guid = item.querySelector('guid')?.textContent?.trim();
    const duration = item.getElementsByTagName('itunes:duration')[0]?.textContent?.trim() || '';
    const pubDate = new Date(item.querySelector('pubDate')?.textContent || '');

    return {
      episode: {
        id: guid || link || String(index),
        title,
        guest: 'Louis Debaere & Willem Himpe',
        duration,
        image: '',
        link,
      },
      pubDate,
    };
  });

  episodes.sort((a, b) => {
    const dateA = Number.isNaN(a.pubDate.getTime()) ? 0 : a.pubDate.getTime();
    const dateB = Number.isNaN(b.pubDate.getTime()) ? 0 : b.pubDate.getTime();
    return dateB - dateA;
  });

  if (episodes.length === 0) {
    throw new Error('Podcast RSS feed did not include any episodes');
  }

  return episodes.map(({ episode }) => episode);
};

export const Podcast: React.FC = () => {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    parseRSSFeed()
      .then((items) => {
        if (!isMounted) return;
        setEpisodes(items.slice(0, 6));
        setHasError(false);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error('Failed to fetch RSS feed:', error);
        setHasError(true);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return <p className="text-sm text-white/40">Loading recent episodes.</p>;
  }

  if (hasError) {
    return (
      <p className="text-sm leading-6 text-white/50">
        Episodes are temporarily unavailable.{' '}
        <a href={spotifyUrl} target="_blank" rel="noopener noreferrer" className="text-white underline-offset-4 hover:underline">
          Open Spotify
        </a>
      </p>
    );
  }

  return (
    <div>
      <ul className="divide-y divide-white/10 border-y border-white/10">
        {episodes.map((episode) => (
          <li key={episode.id}>
            <a
              href={episode.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-baseline justify-between gap-4 py-4"
            >
              <span className="text-[15px] leading-6 text-white">{episode.title}</span>
              {episode.duration ? <span className="shrink-0 text-xs text-white/40">{episode.duration}</span> : null}
            </a>
          </li>
        ))}
      </ul>
      <a
        href={spotifyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-block text-sm text-white/55 hover:text-white"
      >
        All episodes on Spotify
      </a>
    </div>
  );
};
