
import React, { useState, useRef, useEffect } from 'react';
import { Reveal } from './ui/Reveal';
import { Mic, PlayCircle, ExternalLink, Clock, User, ChevronLeft, ChevronRight, Grid, Rows } from 'lucide-react';
import { Episode } from '../types';

const spotifyUrl = "https://open.spotify.com/show/2YRpgs8Y98hzXCrldER2ep";
const RSS_FEED_URL = "/api/podcast-feed";

const getFirstNamespacedAttribute = (element: Element, tagName: string, attributeName: string) => {
  const value = element.getElementsByTagName(tagName)[0]?.getAttribute(attributeName);
  return value?.trim() || '';
};

const getFirstEmbeddedImage = (item: Element) => {
  const htmlFields = [
    item.getElementsByTagName('content:encoded')[0]?.textContent,
    item.querySelector('description')?.textContent,
  ];

  for (const html of htmlFields) {
    if (!html) continue;

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const image = doc.querySelector('img')?.getAttribute('src')?.trim();

    if (image) {
      return image;
    }
  }

  return '';
};

const getEpisodeImage = (item: Element, defaultImage: string) => {
  return (
    getFirstNamespacedAttribute(item, 'itunes:image', 'href') ||
    getFirstNamespacedAttribute(item, 'media:thumbnail', 'url') ||
    getFirstNamespacedAttribute(item, 'media:thumbnail', 'href') ||
    getFirstNamespacedAttribute(item, 'media:content', 'url') ||
    getFirstNamespacedAttribute(item, 'media:content', 'href') ||
    getFirstEmbeddedImage(item) ||
    defaultImage
  );
};

const parseRSSFeed = async (): Promise<Episode[]> => {
  const response = await fetch(RSS_FEED_URL);

  if (!response.ok) {
    throw new Error(`Podcast RSS request failed with ${response.status}`);
  }

  const text = await response.text();
  const parser = new DOMParser();
  const xml = parser.parseFromString(text, 'text/xml');

  if (xml.querySelector('parsererror')) {
    throw new Error('Podcast RSS response was not valid XML');
  }

  const channelImage = xml.querySelector('channel > image > url')?.textContent;
  const channelItunesImage = xml.getElementsByTagName('itunes:image')[0]?.getAttribute('href');
  const defaultImage = channelItunesImage || channelImage || '';
  const items = Array.from(xml.querySelectorAll('item'));

  const allEpisodes = items.map((item, index) => {
    const title = item.querySelector('title')?.textContent?.replace(/^E\d+:\s*/i, '').trim() || 'Untitled episode';
    const link = item.querySelector('link')?.textContent?.trim() || spotifyUrl;
    const guid = item.querySelector('guid')?.textContent?.trim();
    const duration = item.getElementsByTagName('itunes:duration')[0]?.textContent?.trim() || '';
    const image = getEpisodeImage(item, defaultImage);
    const pubDateStr = item.querySelector('pubDate')?.textContent || '';
    const pubDate = new Date(pubDateStr);

    return {
      episode: {
        id: guid || link || String(index),
        title,
        guest: "Louis Debaere & Willem Himpe",
        duration,
        image,
        link
      },
      pubDate
    };
  });

  allEpisodes.sort((a, b) => {
    const dateA = Number.isNaN(a.pubDate.getTime()) ? 0 : a.pubDate.getTime();
    const dateB = Number.isNaN(b.pubDate.getTime()) ? 0 : b.pubDate.getTime();
    return dateB - dateA;
  });

  const episodes = allEpisodes.map(({ episode }) => episode);

  if (episodes.length === 0) {
    throw new Error('Podcast RSS feed did not include any episodes');
  }

  return episodes;
};

const PodcastLoadingState = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
    {Array.from({ length: 3 }).map((_, index) => (
      <div
        key={index}
        className="h-[460px] rounded-[2rem] border border-white/10 bg-white/5 animate-pulse"
      />
    ))}
  </div>
);

const PodcastErrorState = () => (
  <div className="rounded-[2rem] border border-white/10 bg-white/5 p-10 text-center">
    <p className="text-white font-semibold">Podcast episodes are loading from Spotify.</p>
    <p className="mt-2 text-sm text-gray-400">
      The RSS feed is temporarily unavailable. Try refreshing in a moment.
    </p>
    <a
      href={spotifyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1DB954] px-6 py-3 font-semibold text-black transition-all hover:bg-[#1ed760]"
    >
      Open Spotify
      <ExternalLink size={16} />
    </a>
  </div>
);

export const Podcast: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const visibleEpisodes = isExpanded ? episodes : episodes.slice(0, 5);

  useEffect(() => {
    let isMounted = true;

    parseRSSFeed()
      .then((eps) => {
        if (!isMounted) return;
        setEpisodes(eps);
        setHasError(false);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error('Failed to fetch RSS feed:', error);
        setHasError(true);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 400;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const EpisodeCard = ({ ep, i }: { ep: Episode; i: number }) => (
    <a 
      href={ep.link} 
      target="_blank" 
      rel="noopener noreferrer"
      className="block group bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden hover:border-white/20 transition-all duration-500 cursor-pointer"
    >
      <div className="relative aspect-square overflow-hidden">
        {ep.image ? (
          <img
            src={ep.image}
            alt={ep.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-end bg-gradient-to-br from-[#1DB954] via-[#0f3d28] to-black p-8 transition-transform duration-700 group-hover:scale-110">
            <Mic size={36} className="mb-4 text-white" />
            <span className="font-mono text-xs uppercase tracking-[0.35em] text-white/70">Unquestioned</span>
            <span className="mt-2 text-2xl font-bold leading-tight text-white">{ep.title}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="bg-white text-black p-4 rounded-full transform scale-75 group-hover:scale-100 transition-transform duration-300">
            <PlayCircle size={32} />
          </div>
        </div>
      </div>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 uppercase tracking-wider">
          <div className="flex items-center gap-1.5">
            <Clock size={12} className="text-white/60" />
            {ep.duration}
          </div>
          <div className="flex items-center gap-1.5">
            <User size={12} className="text-white/60" />
            {ep.guest}
          </div>
        </div>
        <h3 className="text-lg font-semibold text-white group-hover:text-[#1DB954] transition-colors leading-snug">
          {ep.title}
        </h3>
        <div className="pt-4 border-t border-white/5 flex items-center justify-between">
          <span className="text-xs text-gray-500">{i === 0 ? 'Newest Episode' : `Episode ${episodes.length - i}`}</span>
          <span className="text-xs text-white font-medium group-hover:text-[#1DB954] transition-colors">Listen Now →</span>
        </div>
      </div>
    </a>
  );

  return (
    <section id="podcast" className="py-32 bg-black border-t border-white/10 scroll-mt-32">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
          <div>
            <Reveal>
              <div className="flex items-center gap-3 mb-4 text-white">
                <Mic size={20} />
                <span className="uppercase tracking-widest text-xs font-bold">Unquestioned Podcast</span>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                Sharing experiences from<br />
                <span className="text-gray-500 italic">startups and big tech.</span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.2} direction="left">
            <div className="flex gap-3">
               <button
                onClick={() => setIsExpanded(!isExpanded)}
                disabled={episodes.length === 0}
                className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 border border-white/10 text-white font-medium hover:bg-white/10 transition-all"
               >
                 {isExpanded ? <Rows size={16} /> : <Grid size={16} />}
                 {isExpanded ? 'Scroll View' : 'Show All'}
               </button>
               <a 
                href={spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-2 px-6 py-3 rounded-full bg-[#1DB954] text-black font-semibold hover:bg-[#1ed760] transition-all transform hover:scale-105"
               >
                 Listen on Spotify
                 <ExternalLink size={16} />
               </a>
            </div>
          </Reveal>
        </div>

        {isLoading && <PodcastLoadingState />}
        {!isLoading && hasError && <PodcastErrorState />}

        {/* Scroll View */}
        {!isLoading && !hasError && !isExpanded && (
          <div className="relative">
            {/* Scroll Buttons */}
            <button 
              onClick={() => scroll('left')}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-12 h-12 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/20 transition-all hidden md:flex"
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={() => scroll('right')}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-12 h-12 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/20 transition-all hidden md:flex"
            >
              <ChevronRight size={24} />
            </button>

            {/* Scrollable Container */}
            <div 
              ref={scrollRef}
              className="flex gap-6 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {visibleEpisodes.map((ep, i) => (
                <div key={ep.id} className="flex-shrink-0 w-[340px] md:w-[380px] snap-start">
                  <EpisodeCard ep={ep} i={i} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expanded Grid View */}
        {!isLoading && !hasError && isExpanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {visibleEpisodes.map((ep, i) => (
              <Reveal key={ep.id} delay={0.1 + (i * 0.05)} width="100%">
                <EpisodeCard ep={ep} i={i} />
              </Reveal>
            ))}
          </div>
        )}

        <Reveal width="100%" className="mt-16 text-center">
          <p className="text-gray-500 text-sm italic">
            A podcast where a senior developer and a startup founder discuss tech trends and share experiences.
          </p>
        </Reveal>
      </div>
    </section>
  );
};
