'use client';

export interface MovieReview {
  id: string;
  movieId: string;
  movieTitle: string;
  userId: string;
  userName: string;
  userUsername: string;
  userAvatarUrl: string | null;
  rating: number; // 1 to 5
  verdictTag?: string;
  content: string;
  likesCount: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface MovieRatingStats {
  average: number;
  total: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const STORAGE_KEY = 'blip_cinema_reviews_v1';
const REVIEWS_EVENT = 'blip:cinema:reviews_changed';

export const VERDICT_TAGS = [
  'Cinematic Masterpiece',
  'Must Watch',
  'Stunning Visuals',
  'Great Performance',
  'Great Score & Sound',
  'Fun Popcorn Flick',
  'Mixed Feelings',
] as const;

// Realistic community starter reviews for top digital film releases
const SEEDED_REVIEWS: MovieReview[] = [
  {
    id: 'rev-seed-1',
    movieId: 'movie-6821732138',
    movieTitle: 'The Odyssey (2026)',
    userId: 'creator-elena',
    userName: 'Elena Rostova',
    userUsername: 'elena_visuals',
    userAvatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    rating: 5,
    verdictTag: 'Cinematic Masterpiece',
    content:
      'The scale and maritime cinematography here are awe-inspiring. Every wave and island encounter feels tactile, and the sound mix in Dolby Atmos gave me chills.',
    likesCount: 18,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: 'rev-seed-2',
    movieId: 'movie-6821732138',
    movieTitle: 'The Odyssey (2026)',
    userId: 'creator-marcus',
    userName: 'Marcus Vance',
    userUsername: 'marcus_vance',
    userAvatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    rating: 4,
    verdictTag: 'Stunning Visuals',
    content:
      'Incredible practical effects blended seamlessly with virtual production stages. Pacing slows slightly in act two, but the third act payoff is legendary.',
    likesCount: 7,
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
  },
  {
    id: 'rev-seed-3',
    movieId: 'movie-10459864',
    movieTitle: 'Spider-Man: Brand New Day',
    userId: 'creator-sophia',
    userName: 'Sophia Chen',
    userUsername: 'sophia_cinema',
    userAvatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    rating: 5,
    verdictTag: 'Must Watch',
    content:
      'Takes the web-slinging choreography back to gritty street level New York while elevating Peter Parker’s emotional stakes. Best suit design in years!',
    likesCount: 32,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'rev-seed-4',
    movieId: 'movie-1896844187',
    movieTitle: 'Disclosure Day',
    userId: 'creator-kai',
    userName: 'Kai Sterling',
    userUsername: 'kai_sound',
    userAvatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    rating: 5,
    verdictTag: 'Great Score & Sound',
    content:
      'Spielberg delivers a thought-provoking, suspenseful first-contact masterclass. Emily Blunt and Colin Firth command every scene.',
    likesCount: 24,
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
  },
  {
    id: 'rev-seed-5',
    movieId: 'movie-6803706922',
    movieTitle: 'Practical Magic 2',
    userId: 'creator-maya',
    userName: 'Maya Lin',
    userUsername: 'maya_design',
    userAvatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    rating: 4,
    verdictTag: 'Fun Popcorn Flick',
    content:
      'Sandra Bullock and Nicole Kidman’s chemistry remains completely timeless. Comfort cinema with lush autumn production design.',
    likesCount: 11,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
];

export function getAllReviews(): MovieReview[] {
  if (typeof window === 'undefined') return SEEDED_REVIEWS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEEDED_REVIEWS));
      return SEEDED_REVIEWS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEEDED_REVIEWS;
  } catch {
    return SEEDED_REVIEWS;
  }
}

export function saveReviews(reviews: MovieReview[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    window.dispatchEvent(new CustomEvent(REVIEWS_EVENT));
  } catch {
    // Ignore storage quota
  }
}

export function getMovieReviews(movieId: string): MovieReview[] {
  const all = getAllReviews();
  return all
    .filter((r) => r.movieId === movieId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getMovieRatingStats(movieId: string): MovieRatingStats {
  const reviews = getMovieReviews(movieId);
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (reviews.length === 0) {
    return {
      average: 0,
      total: 0,
      distribution,
    };
  }

  let totalScore = 0;
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[star] = (distribution[star] || 0) + 1;
    totalScore += r.rating;
  }

  const average = Number((totalScore / reviews.length).toFixed(1));
  return {
    average,
    total: reviews.length,
    distribution,
  };
}

export function saveMovieReview(input: {
  movieId: string;
  movieTitle: string;
  userId: string;
  userName: string;
  userUsername: string;
  userAvatarUrl: string | null;
  rating: number;
  verdictTag?: string;
  content: string;
}): MovieReview {
  const all = getAllReviews();
  const existingIndex = all.findIndex(
    (r) => r.movieId === input.movieId && r.userId === input.userId
  );

  let updatedReview: MovieReview;

  if (existingIndex >= 0) {
    updatedReview = {
      ...all[existingIndex],
      rating: input.rating,
      verdictTag: input.verdictTag,
      content: input.content,
      userName: input.userName,
      userUsername: input.userUsername,
      userAvatarUrl: input.userAvatarUrl,
      createdAt: new Date().toISOString(),
    };
    all[existingIndex] = updatedReview;
  } else {
    updatedReview = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      movieId: input.movieId,
      movieTitle: input.movieTitle,
      userId: input.userId,
      userName: input.userName,
      userUsername: input.userUsername,
      userAvatarUrl: input.userAvatarUrl,
      rating: input.rating,
      verdictTag: input.verdictTag,
      content: input.content,
      likesCount: 0,
      createdAt: new Date().toISOString(),
    };
    all.unshift(updatedReview);
  }

  saveReviews(all);
  return updatedReview;
}

export function deleteMovieReview(reviewId: string): void {
  const all = getAllReviews().filter((r) => r.id !== reviewId);
  saveReviews(all);
}

export function toggleLikeMovieReview(reviewId: string): void {
  const all = getAllReviews();
  const index = all.findIndex((r) => r.id === reviewId);
  if (index === -1) return;

  const current = all[index];
  const liked = Boolean(current.likedByMe);
  all[index] = {
    ...current,
    likedByMe: !liked,
    likesCount: liked ? Math.max(0, current.likesCount - 1) : current.likesCount + 1,
  };
  saveReviews(all);
}

export function subscribeToReviewChanges(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(REVIEWS_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(REVIEWS_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
