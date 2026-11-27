export interface TrackReactionState {
  liked: boolean;
  likesCount: number;
  note?: string;
}

const STORAGE_KEY = 'blip_music_reactions_v1';

type Listener = () => void;
const listeners = new Set<Listener>();

function readStore(): Record<string, TrackReactionState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TrackReactionState>;
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, TrackReactionState>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage limits
  }
  listeners.forEach((cb) => cb());
}

export function getTrackReaction(trackId: string): TrackReactionState {
  const store = readStore();
  return store[trackId] ?? { liked: false, likesCount: 0 };
}

export function toggleTrackLike(trackId: string): TrackReactionState {
  const store = readStore();
  const current = store[trackId] ?? { liked: false, likesCount: 0 };
  const nextLiked = !current.liked;
  const next: TrackReactionState = {
    ...current,
    liked: nextLiked,
    likesCount: Math.max(0, current.likesCount + (nextLiked ? 1 : -1)),
  };
  writeStore({ ...store, [trackId]: next });
  return next;
}

export function saveTrackNote(trackId: string, note: string): TrackReactionState {
  const store = readStore();
  const current = store[trackId] ?? { liked: false, likesCount: 0 };
  const next: TrackReactionState = {
    ...current,
    note: note.trim(),
  };
  writeStore({ ...store, [trackId]: next });
  return next;
}

export function subscribeToTrackReactions(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
