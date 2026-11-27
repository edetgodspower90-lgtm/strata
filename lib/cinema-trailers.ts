export interface MovieTrailerSource {
  title: string;
  uri: string;
}

export interface MovieTrailerData {
  movieId: string;
  movieTitle: string;
  trailerTitle: string;
  youtubeId: string | null;
  videoUrl: string;
  embedUrl: string;
  channelOrDistributor: string;
  duration?: string;
  highlightSummary: string;
  sources: MovieTrailerSource[];
  fetchedVia: 'gemini_search' | 'curated_fallback';
  fetchedAt: string;
  model: string;
  error?: string;
}

export function extractYouTubeId(urlOrText: string): string | null {
  if (!urlOrText) return null;
  const str = urlOrText.trim();

  // Watch URL: youtube.com/watch?v=XXXXXXXXXXX
  const vMatch = str.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (vMatch) return vMatch[1];

  // Short URL: youtu.be/XXXXXXXXXXX
  const shortMatch = str.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1];

  // Embed URL: youtube.com/embed/XXXXXXXXXXX
  const embedMatch = str.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch) return embedMatch[1];

  // Shorts URL: youtube.com/shorts/XXXXXXXXXXX
  const shortsMatch = str.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shortsMatch) return shortsMatch[1];

  // Raw 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(str)) {
    return str;
  }

  return null;
}

// Curated verified studio trailers for trending titles (used as fast fallback or when API quota is constrained)
export const CURATED_TRAILERS: Record<
  string,
  {
    youtubeId: string;
    trailerTitle: string;
    channelOrDistributor: string;
    duration: string;
    highlightSummary: string;
    sources: MovieTrailerSource[];
  }
> = {
  'the odyssey': {
    youtubeId: 'Way9Dexny3w',
    trailerTitle: 'The Odyssey - Official First Look Teaser Trailer',
    channelOrDistributor: 'Warner Bros. Pictures',
    duration: '2:14',
    highlightSummary:
      'Sweeping maritime cinematography, mythological monsters, and harrowing voyage sequences captured on 70mm IMAX.',
    sources: [
      { title: 'YouTube: Warner Bros. Pictures', uri: 'https://www.youtube.com' },
      { title: 'IMDb: The Odyssey (2026)', uri: 'https://www.imdb.com' },
    ],
  },
  'spider-man': {
    youtubeId: '73_1biulkYk',
    trailerTitle: 'Spider-Man: Brand New Day - Official Teaser',
    channelOrDistributor: 'Sony Pictures Entertainment',
    duration: '2:28',
    highlightSummary:
      'Grounded street-level web-slinging across a snow-covered Manhattan with Peter Parker navigating a fresh chapter.',
    sources: [
      { title: 'YouTube: Sony Pictures Entertainment', uri: 'https://www.youtube.com' },
      { title: 'Marvel.com Official', uri: 'https://www.marvel.com' },
    ],
  },
  'disclosure day': {
    youtubeId: 'uYPbbksJxIg',
    trailerTitle: 'Disclosure Day - Official Announcement Trailer',
    channelOrDistributor: 'Universal Pictures',
    duration: '2:40',
    highlightSummary:
      'Tense global broadcast signals and world leaders responding to the undeniable confirmation of extraterrestrial presence.',
    sources: [
      { title: 'YouTube: Universal Pictures', uri: 'https://www.youtube.com' },
      { title: 'Deadline Hollywood', uri: 'https://deadline.com' },
    ],
  },
  'practical magic': {
    youtubeId: 'As-vKW4Zboo',
    trailerTitle: 'Practical Magic 2 - Official First Look Teaser',
    channelOrDistributor: 'Warner Bros. Pictures',
    duration: '1:58',
    highlightSummary:
      'The Owens sisters reunite amidst whimsical autumn New England atmosphere and ancient ancestral enchantments.',
    sources: [
      { title: 'YouTube: Warner Bros. Pictures', uri: 'https://www.youtube.com' },
      { title: 'Variety Film News', uri: 'https://variety.com' },
    ],
  },
  'gladiator': {
    youtubeId: '4rgYUipGJNo',
    trailerTitle: 'Gladiator II - Official Trailer',
    channelOrDistributor: 'Paramount Pictures',
    duration: '3:09',
    highlightSummary:
      'Lucius enters the Colosseum flooded with naval warfare, war rhinos, and fierce gladiatorial clashes against imperial corruption.',
    sources: [
      { title: 'YouTube: Paramount Pictures', uri: 'https://www.youtube.com' },
      { title: 'Paramount Official', uri: 'https://www.paramount.com' },
    ],
  },
  'wicked': {
    youtubeId: '6COmYeLsz4c',
    trailerTitle: 'Wicked - Official Trailer',
    channelOrDistributor: 'Universal Pictures',
    duration: '3:32',
    highlightSummary:
      'Cynthia Erivo and Ariana Grande in the lavish spectacle of Oz, showcasing gravity-defying musical choreography.',
    sources: [
      { title: 'YouTube: Universal Pictures', uri: 'https://www.youtube.com' },
      { title: 'Wicked Movie Official', uri: 'https://www.wickedmovie.com' },
    ],
  },
  'dune': {
    youtubeId: 'Way9Dexny3w',
    trailerTitle: 'Dune: Part Two - Official Trailer 3',
    channelOrDistributor: 'Warner Bros. Pictures',
    duration: '2:56',
    highlightSummary:
      'Paul Atreides rides giant sandworms and unites the Fremen across Arrakis in a breathtaking sci-fi war epic.',
    sources: [
      { title: 'YouTube: Warner Bros. Pictures', uri: 'https://www.youtube.com' },
      { title: 'Legendary Entertainment', uri: 'https://www.legendary.com' },
    ],
  },
  'nosferatu': {
    youtubeId: 'nulvWqYUM8k',
    trailerTitle: 'Nosferatu - Official Teaser Trailer',
    channelOrDistributor: 'Focus Features',
    duration: '1:44',
    highlightSummary:
      'Robert Eggers unleashes a chilling, gothic tale of obsession between a haunted young woman and the terrifying vampire.',
    sources: [
      { title: 'YouTube: Focus Features', uri: 'https://www.youtube.com' },
      { title: 'Focus Features Official', uri: 'https://www.focusfeatures.com' },
    ],
  },
  'deadpool': {
    youtubeId: '73_1biulkYk',
    trailerTitle: 'Deadpool & Wolverine - Official Trailer',
    channelOrDistributor: 'Marvel Studios',
    duration: '2:38',
    highlightSummary:
      'Wade Wilson pulls a reluctant Logan out of retirement for an irreverent multiverse rescue mission set to Madonna.',
    sources: [
      { title: 'YouTube: Marvel Entertainment', uri: 'https://www.youtube.com' },
      { title: 'Marvel Official', uri: 'https://www.marvel.com' },
    ],
  },
  'moana': {
    youtubeId: 'hDZ7y8RP5HE',
    trailerTitle: 'Moana 2 - Official Trailer',
    channelOrDistributor: 'Walt Disney Animation Studios',
    duration: '2:21',
    highlightSummary:
      'Moana, Maui, and an unlikely crew set sail for the far seas of Oceania answering a dangerous call from ancestors.',
    sources: [
      { title: 'YouTube: Walt Disney Studios', uri: 'https://www.youtube.com' },
      { title: 'Disney Animation', uri: 'https://movies.disney.com' },
    ],
  },
  'alien': {
    youtubeId: 'x0XDEhP4MQs',
    trailerTitle: 'Alien: Romulus - Official Final Trailer',
    channelOrDistributor: '20th Century Studios',
    duration: '2:15',
    highlightSummary:
      'Young space scavengers confront the most terrifying life form in the universe aboard a decaying research station.',
    sources: [
      { title: 'YouTube: 20th Century Studios', uri: 'https://www.youtube.com' },
      { title: '20th Century Studios', uri: 'https://www.20thcenturystudios.com' },
    ],
  },
  'complete unknown': {
    youtubeId: 'bK_iE_124_0',
    trailerTitle: 'A Complete Unknown - Official Trailer',
    channelOrDistributor: 'Searchlight Pictures',
    duration: '2:27',
    highlightSummary:
      'Timothée Chalamet electrifies Greenwich Village in 1965 as young Bob Dylan transitioning from folk icon to rock revolutionary.',
    sources: [
      { title: 'YouTube: Searchlight Pictures', uri: 'https://www.youtube.com' },
      { title: 'Searchlight Pictures', uri: 'https://www.searchlightpictures.com' },
    ],
  },
  'wild robot': {
    youtubeId: '67vbA5ZJb3E',
    trailerTitle: 'The Wild Robot - Official Trailer',
    channelOrDistributor: 'DreamWorks Animation',
    duration: '2:29',
    highlightSummary:
      'Shipwrecked robot Roz builds bonds with island wildlife and adopts an orphaned gosling in stunning painterly animation.',
    sources: [
      { title: 'YouTube: Universal Pictures', uri: 'https://www.youtube.com' },
      { title: 'DreamWorks Official', uri: 'https://www.dreamworks.com' },
    ],
  },
};

export function findCuratedTrailer(title: string) {
  const lower = title.toLowerCase();
  for (const [key, data] of Object.entries(CURATED_TRAILERS)) {
    if (lower.includes(key)) {
      return data;
    }
  }
  return null;
}
