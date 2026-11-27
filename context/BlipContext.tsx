'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AudienceSetting,
  BlipNotification,
  BlipPost,
  BlipSettings,
  BlipStory,
  BlipWorld,
  ContentReport,
  Conversation,
  CreateModalPreset,
  CreatorSummary,
  GlobalAudioTrack,
  IrAdvancedSettings,
  IrCategory,
  IrEnvironmentId,
  IrParticipationMode,
  IrRoom,
  IrRoomType,
  NavSection,
  NotificationType,
  PostMediaType,
  ProfileLink,
  ThemeMode,
  UserProfile,
  WorldCategory,
} from '@/types/blip';
import {
  importUserStorageFromSupabase,
  removeProfileAsset,
  uploadProfileAsset,
  type StoredStorageFile,
} from '@/lib/storage-adapter';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import { useSupabase } from '@/hooks/use-supabase';
import {
  fetchConversationsForUser,
  fetchSupabaseSnapshot,
  syncAddComment,
  syncClearNotifications,
  syncCreateIrRoom,
  syncCreatePost,
  syncCreateStory,
  syncCreateWorld,
  syncDeletePost,
  syncMarkAllNotificationsRead,
  syncMarkNotificationRead,
  syncProfileUpdate,
  syncSavePostToWorld,
  syncSendMessage,
  syncSettingsUpdate,
  syncStartConversation,
  syncToggleBookmark,
  syncToggleFollow,
  syncToggleJoinWorld,
  syncToggleLike,
} from '@/lib/supabase-sync';

interface BlipState {
  profile: UserProfile;
  creators: CreatorSummary[];
  posts: BlipPost[];
  stories: BlipStory[];
  worlds: BlipWorld[];
  irRooms: IrRoom[];
  conversations: Conversation[];
  notifications: BlipNotification[];
  settings: BlipSettings;
}

interface CreatePostInput {
  mediaType: PostMediaType;
  mediaUrl: string | null;
  caption: string;
  hashtags: string[];
  audience: AudienceSetting;
  worldId?: string;
  irRoomId?: string;
  isReel?: boolean;
  audioTrack?: string;
  thumbnailUrl?: string | null;
  pollOptions?: string[];
}

interface CreateWorldInput {
  name: string;
  category: WorldCategory;
  description: string;
  coverUrl: string | null;
}

interface CreateIrRoomInput {
  title: string;
  category: IrCategory;
  roomType: IrRoomType;
  description: string;
  environment?: IrEnvironmentId;
  capacity?: number;
  participationMode?: IrParticipationMode;
  coverUrl?: string | null;
  allowParticipantMic?: boolean;
  allowStageControl?: boolean;
  advancedSettings?: IrAdvancedSettings;
  stageMediaUrl?: string | null;
  stageMediaType?: 'video' | 'audio' | 'youtube';
  stageLabel?: string | null;
}

interface LaunchIrMediaRoomInput {
  title: string;
  category: IrCategory;
  description: string;
  roomType?: IrRoomType;
  mediaUrl?: string | null;
  mediaType?: 'video' | 'audio' | 'youtube';
  stageLabel?: string;
}

interface CreateStoryInput {
  mediaUrl: string | null;
  textOverlay: string;
  accentTone: 'violet' | 'blue' | 'indigo';
}

interface BlipContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  selectedWorldId: string | null;
  setSelectedWorldId: (id: string | null) => void;
  worldsCategoryFilter: 'All' | WorldCategory;
  setWorldsCategoryFilter: (cat: 'All' | WorldCategory) => void;
  activeIrRoomId: string | null;
  setActiveIrRoomId: (id: string | null) => void;
  showIntro: boolean;
  dismissIntro: () => void;
  replayIntro: () => void;
  isCreateModalOpen: boolean;
  openCreateModal: (presetWorldId?: string, presetMediaType?: CreateModalPreset) => void;
  closeCreateModal: () => void;
  createPresetWorldId: string | undefined;
  createPresetMediaType: CreateModalPreset | undefined;
  isLoadingFeed: boolean;
  feedError: string | null;
  refreshSection: () => Promise<void>;
  clearFeedError: () => void;
  isLoggedOut: boolean;
  logout: () => void;
  signBackIn: () => void;
  supabaseReady: boolean;
  supabaseUserId: string | null;
  supabaseUserEmail: string | null;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithSupabase: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signUpWithSupabase: (
    email: string,
    password: string,
    displayName: string,
    username: string
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  resendConfirmationEmail: (email: string) => Promise<{ error: string | null }>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  profile: UserProfile;
  creators: CreatorSummary[];
  posts: BlipPost[];
  reports: ContentReport[];
  stories: BlipStory[];
  worlds: BlipWorld[];
  irRooms: IrRoom[];
  conversations: Conversation[];
  notifications: BlipNotification[];
  settings: BlipSettings;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  updateProfile: (updates: Partial<UserProfile>) => void;
  updateProfileLinks: (links: ProfileLink[]) => void;
  saveCroppedProfileImage: (dataUrl: string, kind: 'avatar' | 'banner') => Promise<void>;
  removeProfileImage: (kind: 'avatar' | 'banner') => Promise<void>;
  toggleFollowCreator: (creatorId: string) => void;
  createPost: (input: CreatePostInput) => void;
  deletePost: (postId: string) => void;
  toggleLikePost: (postId: string) => void;
  toggleRepostPost: (postId: string) => void;
  toggleBookmarkPost: (postId: string) => void;
  savePostToWorld: (postId: string, worldId: string) => void;
  sharePost: (postId: string) => void;
  votePollOption: (postId: string, optionId: string) => void;
  reportPost: (postId: string, reason: string, details?: string) => void;
  undoReportPost: (postId: string) => void;
  addComment: (postId: string, content: string, parentId?: string) => void;
  createStory: (input: CreateStoryInput) => void;
  markStoryViewed: (storyId: string) => void;
  createWorld: (input: CreateWorldInput) => BlipWorld;
  toggleJoinWorld: (worldId: string) => void;
  createIrRoom: (input: CreateIrRoomInput) => IrRoom;
  updateIrRoom: (roomId: string, updates: Partial<IrRoom>) => void;
  launchIrMediaRoom: (input: LaunchIrMediaRoomInput) => IrRoom;
  activeTrack: GlobalAudioTrack | null;
  isTrackPlaying: boolean;
  playTrack: (track: GlobalAudioTrack) => void;
  toggleTrackPlayPause: () => void;
  stopTrack: () => void;
  startConversation: (
    name: string,
    username: string,
    participantId?: string
  ) => Conversation;
  sendMessage: (
    conversationId: string,
    text: string,
    attachmentUrl?: string | null,
    attachmentType?: 'image' | 'video' | null
  ) => void;
  markConversationRead: (conversationId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  updateSettings: (updates: Partial<BlipSettings>) => void;
  setTheme: (theme: ThemeMode) => void;
  storageFiles: StoredStorageFile[];
  importStorageAssets: () => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const DEFAULT_PROFILE: UserProfile = {
  id: 'local-kaito',
  displayName: 'Kaito',
  username: 'kaito',
  bio: 'Visual creator · Anime, tech and Internet Reality explorer ⚡',
  avatarUrl: null,
  bannerUrl: null,
  links: [
    { id: 'l-1', label: 'Discord', url: 'https://discord.gg' },
    { id: 'l-2', label: 'STRATA', url: 'https://strata.tech' },
  ],
  followersCount: 1420,
  followingCount: 38,
  joinedAt: '2026-01-15T00:00:00.000Z',
};

const DEFAULT_SETTINGS: BlipSettings = {
  theme: 'dark',
  feedStyle: 'pulse',
  reducedMotion: false,
  compactFeed: false,
  accountPrivate: false,
  allowMessagesFrom: 'everyone',
  showActivityStatus: true,
  twoFactorEnabled: false,
  notifyLikes: true,
  notifyComments: true,
  notifyFollowers: true,
  notifyMentions: true,
  notifyMessages: true,
  notifyWorlds: true,
};

const SEED_CREATORS: CreatorSummary[] = [
  {
    id: 'creator-atomic',
    displayName: 'ATOMIC',
    username: 'amextheraven',
    bio: 'Visual artist · Cyberpunk anime aesthetics and neon storytelling ⚡',
    avatarUrl: null,
    followersCount: 125400,
    followingCount: 42,
    postsCount: 184,
    isFollowing: true,
    isVerified: true,
  },
  {
    id: 'creator-jayden',
    displayName: 'Jayden Sports',
    username: 'jaydensports',
    bio: 'Sports Analyst · Football enthusiast and athlete coverage ⚽',
    avatarUrl: null,
    followersCount: 94200,
    followingCount: 65,
    postsCount: 312,
    isFollowing: true,
    isVerified: true,
  },
  {
    id: 'creator-anime',
    displayName: 'Anime Universe',
    username: 'anime_universe',
    bio: '1.8M members · The definitive anime and manga collective on BLIP 🌌',
    avatarUrl: null,
    followersCount: 1800000,
    followingCount: 120,
    postsCount: 1420,
    isFollowing: false,
    isVerified: true,
  },
  {
    id: 'creator-strata',
    displayName: 'STRATA Tech',
    username: 'stratatech',
    bio: 'A STRATA Company · Building Internet Reality (IR) and spatial tech',
    avatarUrl: null,
    followersCount: 340000,
    followingCount: 15,
    postsCount: 95,
    isFollowing: false,
    isVerified: true,
  },
];

const SEED_POSTS: BlipPost[] = [
  {
    id: 'post-atomic-1',
    authorId: 'creator-atomic',
    authorName: 'ATOMIC',
    authorUsername: 'amextheraven',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'photo',
    mediaUrl: '/assets/aistudio/BLIP_Neon_Anime_Social_Dashboard_25b98847.png',
    caption: 'The journey never ends... ⚡ #BLIP #Anime #ATOMIC',
    hashtags: ['BLIP', 'Anime', 'ATOMIC'],
    audience: 'public',
    likesCount: 12500,
    likedByMe: true,
    bookmarkedByMe: false,
    sharesCount: 1100,
    comments: [
      {
        id: 'c-1',
        authorName: 'Anime Universe',
        authorUsername: 'anime_universe',
        authorAvatarUrl: null,
        content: 'Phenomenal art style as always! 💜',
        createdAt: '2026-11-25T00:00:00.000Z',
      },
      {
        id: 'c-2',
        authorName: 'Jayden Sports',
        authorUsername: 'jaydensports',
        authorAvatarUrl: null,
        content: 'Electric energy 🔥',
        createdAt: '2026-11-24T23:30:00.000Z',
      },
    ],
    createdAt: '2026-11-25T00:20:00.000Z',
  },
  {
    id: 'post-jayden-1',
    authorId: 'creator-jayden',
    authorName: 'Jayden Sports',
    authorUsername: 'jaydensports',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'photo',
    mediaUrl: PLATFORM_ASSETS.irGamingArena.src,
    caption: "Football is more than a game. It's a lifestyle. ⚽ #Football #GOAT",
    hashtags: ['Football', 'GOAT'],
    audience: 'public',
    likesCount: 8700,
    likedByMe: false,
    bookmarkedByMe: true,
    sharesCount: 902,
    comments: [
      {
        id: 'c-3',
        authorName: 'Kaito',
        authorUsername: 'kaito',
        authorAvatarUrl: null,
        content: 'Two legends of the pitch 🙌',
        createdAt: '2026-11-24T22:15:00.000Z',
      },
    ],
    createdAt: '2026-11-24T23:00:00.000Z',
  },
  {
    id: 'post-anime-1',
    authorId: 'creator-anime',
    authorName: 'Anime Universe',
    authorUsername: 'anime_universe',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'text',
    mediaUrl: null,
    caption: 'Which anime has the best MC? 👀 Drop your hot takes below! #Anime #Discussion #BLIP',
    hashtags: ['Anime', 'Discussion', 'BLIP'],
    audience: 'public',
    likesCount: 6200,
    likedByMe: false,
    bookmarkedByMe: false,
    sharesCount: 430,
    comments: [
      {
        id: 'c-4',
        authorName: 'ATOMIC',
        authorUsername: 'amextheraven',
        authorAvatarUrl: null,
        content: 'Lelouch and Guts, no debate.',
        createdAt: '2026-11-24T21:40:00.000Z',
      },
    ],
    createdAt: '2026-11-24T22:00:00.000Z',
  },
  {
    id: 'post-strata-1',
    authorId: 'creator-strata',
    authorName: 'STRATA Tech',
    authorUsername: 'stratatech',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'photo',
    mediaUrl: '/blip-banner.jpg',
    caption: 'Welcome to BLIP: The Next Chapter of Social Media. Internet Reality stages, dual feed architecture, and vibrant community worlds. #STRATATech #BLIPLaunch #IRRooms',
    hashtags: ['STRATATech', 'BLIPLaunch', 'IRRooms'],
    audience: 'public',
    likesCount: 15400,
    likedByMe: true,
    bookmarkedByMe: true,
    sharesCount: 3200,
    comments: [],
    createdAt: '2026-11-24T18:00:00.000Z',
  },
  {
    id: 'post-design-spatial-1',
    authorId: 'creator-strata',
    authorName: 'STRATA Tech',
    authorUsername: 'stratatech',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'photo',
    mediaUrl: PLATFORM_ASSETS.designSpatialInterface.src,
    caption:
      'Spatial Viewport OS study — testing hairline orthographic grids with warm amber depth cues for calm, zero-clutter workspaces. #DesignAndArt #SpatialUI #VisualCraft',
    hashtags: ['DesignAndArt', 'SpatialUI', 'VisualCraft'],
    audience: 'public',
    worldId: 'world-design-art',
    worldName: 'Design & Art Studio',
    likesCount: 6840,
    likedByMe: false,
    bookmarkedByMe: true,
    sharesCount: 910,
    comments: [],
    createdAt: '2026-11-24T19:30:00.000Z',
  },
  {
    id: 'post-design-poster-2',
    authorId: 'creator-atomic',
    authorName: 'ATOMIC',
    authorUsername: 'amextheraven',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'photo',
    mediaUrl: PLATFORM_ASSETS.designEditorialPoster.src,
    caption:
      'Swiss modernist exhibition study: strict typographic proportions balanced with a single cinnabar geometric arc. #DesignAndArt #Typography #GraphicDesign',
    hashtags: ['DesignAndArt', 'Typography', 'GraphicDesign'],
    audience: 'public',
    worldId: 'world-design-art',
    worldName: 'Design & Art Studio',
    likesCount: 4920,
    likedByMe: false,
    bookmarkedByMe: false,
    sharesCount: 540,
    comments: [],
    createdAt: '2026-11-24T16:45:00.000Z',
  },
  {
    id: 'reel-gojo-limitless',
    authorId: 'creator-atomic',
    authorName: 'ATOMIC',
    authorUsername: 'amextheraven',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'video',
    isReel: true,
    mediaUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    caption: 'The journey never ends... Gojo is HIM. Limitless domain expansion unleashed 🔥',
    hashtags: ['BLIP', 'Anime', 'JujutsuKaisen', 'Gojo', 'ATOMIC'],
    audience: 'public',
    likesCount: 125400,
    likedByMe: true,
    bookmarkedByMe: false,
    sharesCount: 12100,
    comments: [
      {
        id: 'rc-1',
        authorName: 'Anime Universe',
        authorUsername: 'anime_universe',
        authorAvatarUrl: null,
        content: 'That purple hollow animation was insane! 💜',
        createdAt: '2026-11-25T00:00:00.000Z',
      },
      {
        id: 'rc-2',
        authorName: 'Kaito',
        authorUsername: 'kaito',
        authorAvatarUrl: null,
        content: 'Best anime edit on BLIP this week hands down.',
        createdAt: '2026-11-24T23:00:00.000Z',
      },
    ],
    createdAt: '2026-11-24T23:30:00.000Z',
  },
  {
    id: 'reel-itachi-sacrifice',
    authorId: 'creator-anime',
    authorName: 'Anime Universe',
    authorUsername: 'anime_universe',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'video',
    isReel: true,
    mediaUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    caption: 'Itachi... 💔 True sacrifice lives forever in the shadows. Which anime has the best brotherly bond?',
    hashtags: ['Naruto', 'Itachi', 'AnimeForever', 'Uchiha'],
    audience: 'public',
    likesCount: 210800,
    likedByMe: false,
    bookmarkedByMe: true,
    sharesCount: 18400,
    comments: [
      {
        id: 'rc-3',
        authorName: 'ATOMIC',
        authorUsername: 'amextheraven',
        authorAvatarUrl: null,
        content: 'One of the most iconic story arcs ever written.',
        createdAt: '2026-11-24T22:30:00.000Z',
      },
    ],
    createdAt: '2026-11-24T22:30:00.000Z',
  },
  {
    id: 'reel-football-goat',
    authorId: 'creator-jayden',
    authorName: 'Jayden Sports',
    authorUsername: 'jaydensports',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'video',
    isReel: true,
    mediaUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    caption: 'Football is more than a game. It is a lifestyle. ⚽ Champions collide on the greatest stage.',
    hashtags: ['Football', 'GOAT', 'Ronaldo', 'Messi', 'Champions'],
    audience: 'public',
    likesCount: 94200,
    likedByMe: false,
    bookmarkedByMe: false,
    sharesCount: 7600,
    comments: [],
    createdAt: '2026-11-24T20:00:00.000Z',
  },
  {
    id: 'reel-cyberpunk-tokyo',
    authorId: 'creator-strata',
    authorName: 'STRATA Tech',
    authorUsername: 'stratatech',
    authorAvatarUrl: null,
    authorVerified: true,
    mediaType: 'video',
    isReel: true,
    mediaUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    caption: 'Midnight neon speed run through Neo-Tokyo. Sound on for the synthwave atmosphere 🌌✨',
    hashtags: ['STRATATech', 'Cyberpunk', 'Tokyo', 'Synthwave', '4K'],
    audience: 'public',
    likesCount: 68100,
    likedByMe: false,
    bookmarkedByMe: false,
    sharesCount: 4300,
    comments: [],
    createdAt: '2026-11-24T17:00:00.000Z',
  },
];

const SEED_WORLDS: BlipWorld[] = [
  {
    id: 'world-anime',
    name: 'Anime Universe',
    slug: 'anime-universe',
    category: 'Culture',
    description: 'The hub for anime discussion, artwork, seasonal premieres and manga rankings.',
    coverUrl: null,
    memberCount: 1800000,
    joined: true,
    createdByMe: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'world-gaming',
    name: 'Gaming World',
    slug: 'gaming-world',
    category: 'Gaming',
    description: 'Competitive esports, speedruns, indie spotlights, and co-op hangouts.',
    coverUrl: null,
    memberCount: 2300000,
    joined: true,
    createdByMe: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'world-football',
    name: 'Football Central',
    slug: 'football-central',
    category: 'Sports',
    description: 'Global football coverage, live match threads, tactical breakdowns, and fan banter.',
    coverUrl: null,
    memberCount: 1500000,
    joined: false,
    createdByMe: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'world-tech',
    name: 'STRATA Tech & Future',
    slug: 'strata-tech',
    category: 'Technology',
    description: 'Spatial computing, Internet Reality, AI tools, and next-generation networks.',
    coverUrl: null,
    memberCount: 940000,
    joined: true,
    createdByMe: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'world-cinema',
    name: 'Cinema & Film',
    slug: 'cinema-film',
    category: 'Cinema & Film',
    description: 'Cinephile watch parties, reviews, trailers, and film festival coverage.',
    coverUrl: null,
    memberCount: 1100000,
    joined: false,
    createdByMe: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'world-design-art',
    name: 'Design & Art Studio',
    slug: 'design-art-studio',
    category: 'Design & Art',
    description:
      'Visual craft, spatial interfaces, typography, color systems, gallery critiques, and weekly creative briefs.',
    coverUrl: PLATFORM_ASSETS.designSpatialInterface.src,
    memberCount: 1420000,
    joined: true,
    createdByMe: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const SEED_IR_ROOMS: IrRoom[] = [
  {
    id: 'ir-anime-hangout',
    title: 'Anime Hangout',
    category: 'hangout',
    roomType: 'public',
    description: 'Talk • Chill • Vibe with fellow anime enthusiasts in Neo-Tokyo lounge.',
    hostName: 'ATOMIC',
    hostUsername: 'amextheraven',
    participantCount: 24,
    isLive: true,
    coverUrl: '/assets/aistudio/Midnight_Cinema__Neon_Virtual_Room_6bd5f90e.png',
    environment: 'cinema',
    capacity: 100,
    participationMode: 'camera',
    allowParticipantMic: true,
    allowStageControl: false,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'ir-midnight-cinema',
    title: 'Midnight Cinema',
    category: 'movies',
    roomType: 'public',
    description: 'Streaming anime classics and retro sci-fi trailers with synchronized audio.',
    hostName: 'Anime Universe',
    hostUsername: 'anime_universe',
    participantCount: 88,
    isLive: true,
    coverUrl: null,
    environment: 'cinema',
    capacity: 200,
    participationMode: 'avatar',
    allowParticipantMic: false,
    allowStageControl: false,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'ir-gaming-arena',
    title: 'Cyber Gaming Arena',
    category: 'gaming',
    roomType: 'public',
    description: 'Speedrun tournament showcase and tournament watch stage.',
    hostName: 'Jayden Sports',
    hostUsername: 'jaydensports',
    participantCount: 42,
    isLive: true,
    coverUrl: null,
    environment: 'gaming',
    capacity: 150,
    participationMode: 'audio',
    allowParticipantMic: true,
    allowStageControl: false,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
];

const SEED_STORIES: BlipStory[] = [
  {
    id: 'story-atomic',
    authorName: 'ATOMIC',
    authorUsername: 'amextheraven',
    authorAvatarUrl: null,
    mediaUrl: null,
    textOverlay: 'Cooking the next scene ⚡',
    accentTone: 'violet',
    createdAt: '2026-11-25T01:00:00.000Z',
    viewed: false,
  },
  {
    id: 'story-jayden',
    authorName: 'Jayden Sports',
    authorUsername: 'jaydensports',
    authorAvatarUrl: null,
    mediaUrl: null,
    textOverlay: 'Matchday ready ⚽🔥',
    accentTone: 'blue',
    createdAt: '2026-11-25T00:30:00.000Z',
    viewed: false,
  },
];

const INITIAL_STATE: BlipState = {
  profile: DEFAULT_PROFILE,
  creators: SEED_CREATORS,
  posts: SEED_POSTS,
  stories: SEED_STORIES,
  worlds: SEED_WORLDS,
  irRooms: SEED_IR_ROOMS,
  conversations: [],
  notifications: [],
  settings: DEFAULT_SETTINGS,
};

const BlipContext = createContext<BlipContextValue | null>(null);

export function BlipProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BlipState>(INITIAL_STATE);
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [storageFiles, setStorageFiles] = useState<StoredStorageFile[]>([]);
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);
  const [worldsCategoryFilter, setWorldsCategoryFilter] = useState<
    'All' | WorldCategory
  >('All');
  const [activeIrRoomId, setActiveIrRoomId] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createPresetWorldId, setCreatePresetWorldId] = useState<string | undefined>(
    undefined
  );
  const [createPresetMediaType, setCreatePresetMediaType] = useState<
    CreateModalPreset | undefined
  >(undefined);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [isLoggedOut, setIsLoggedOut] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [activeTrack, setActiveTrack] = useState<GlobalAudioTrack | null>(null);
  const [isTrackPlaying, setIsTrackPlaying] = useState(false);

  const {
    supabase,
    isConfigured: supabaseReady,
    user: supabaseUser,
  } = useSupabase();
  const supabaseUserId = supabaseUser?.id ?? null;
  const supabaseUserEmail = supabaseUser?.email ?? null;

  const activeSectionRef = useRef<NavSection>('home');
  const creatorsRef = useRef<CreatorSummary[]>([]);
  const convIdMapRef = useRef<Map<string, string>>(new Map());
  const pendingConvPromiseRef = useRef<Map<string, Promise<string | null>>>(
    new Map()
  );

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    creatorsRef.current = state.creators;
  }, [state.creators]);

  const loadSupabaseData = useCallback(async (userId: string) => {
    setIsLoadingFeed(true);
    setFeedError(null);
    try {
      const snapshot = await fetchSupabaseSnapshot(userId);
      if (snapshot) {
        setState((prev) => ({
          ...prev,
          profile: snapshot.profile ?? prev.profile,
          creators: snapshot.creators,
          posts: snapshot.posts,
          stories: snapshot.stories,
          worlds: snapshot.worlds,
          irRooms: snapshot.irRooms,
          conversations: snapshot.conversations,
          notifications: snapshot.notifications,
          settings: snapshot.settings
            ? { ...prev.settings, ...snapshot.settings }
            : prev.settings,
        }));
        setStorageFiles(snapshot.storageFiles);
        if (typeof window !== 'undefined') {
          const irParam = new URLSearchParams(window.location.search).get('ir');
          if (irParam && snapshot.irRooms.some((r) => r.id === irParam)) {
            setActiveSection('ir');
            setActiveIrRoomId(irParam);
          }
        }
      }
    } catch (err) {
      setFeedError(
        err instanceof Error ? err.message : 'Unable to sync with Supabase.'
      );
    } finally {
      setIsLoadingFeed(false);
    }
  }, []);

  // Clear all legacy localStorage entries on mount
  useEffect(() => {
    try {
      const keysToClear: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k === 'blip_platform_state_v1' || k.startsWith('blip_'))) {
          keysToClear.push(k);
        }
      }
      keysToClear.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  // Load authenticated user's Supabase data & Storage imports when session changes
  useEffect(() => {
    if (!supabaseUserId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setIsLoggedOut(false);
      loadSupabaseData(supabaseUserId);
    });
    return () => {
      active = false;
    };
  }, [supabaseUserId, loadSupabaseData]);

  // Realtime Direct Messages & Notifications subscription
  useEffect(() => {
    if (!supabase || !supabaseUserId) return;

    const channel = supabase
      .channel(`blip-user-${supabaseUserId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        (payload) => {
          const row = payload.new as {
            id?: string;
            conversation_id?: string;
            sender_id?: string;
            text?: string;
            attachment_url?: string | null;
            attachment_type?: 'image' | 'video' | null;
            created_at?: string;
          };
          if (!row?.id || !row.conversation_id) return;
          if (row.sender_id === supabaseUserId) return;

          let foundExistingConv = false;
          setState((prev) => {
            const exists = prev.conversations.some(
              (c) => c.id === row.conversation_id
            );
            if (!exists) return prev;
            foundExistingConv = true;
            return {
              ...prev,
              conversations: prev.conversations.map((conv) => {
                if (conv.id !== row.conversation_id) return conv;
                if (conv.messages.some((m) => m.id === row.id)) return conv;
                return {
                  ...conv,
                  unreadCount:
                    activeSectionRef.current === 'messages'
                      ? conv.unreadCount
                      : conv.unreadCount + 1,
                  updatedAt: row.created_at || new Date().toISOString(),
                  messages: [
                    ...conv.messages,
                    {
                      id: row.id as string,
                      senderId: row.sender_id || '',
                      text: row.text || '',
                      attachmentUrl: row.attachment_url || null,
                      attachmentType: row.attachment_type || null,
                      createdAt: row.created_at || new Date().toISOString(),
                    },
                  ],
                };
              }),
            };
          });

          if (!foundExistingConv) {
            fetchConversationsForUser(supabaseUserId)
              .then((convs) => {
                setState((prev) => ({
                  ...prev,
                  conversations: convs.map((c) => {
                    const existing = prev.conversations.find(
                      (p) => p.id === c.id
                    );
                    if (existing) {
                      return {
                        ...c,
                        unreadCount:
                          c.id === row.conversation_id &&
                          activeSectionRef.current !== 'messages'
                            ? existing.unreadCount + 1
                            : existing.unreadCount,
                      };
                    }
                    return c.id === row.conversation_id &&
                      activeSectionRef.current !== 'messages'
                      ? { ...c, unreadCount: 1 }
                      : c;
                  }),
                }));
              })
              .catch(() => {});
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${supabaseUserId}`,
        },
        (payload) => {
          const row = payload.new as {
            id?: string;
            actor_id?: string | null;
            type?: NotificationType;
            title?: string;
            body?: string;
            read?: boolean;
            target_section?: NavSection | null;
            created_at?: string;
          };
          if (!row?.id || !row.type || !row.title) return;
          const actor = creatorsRef.current.find((c) => c.id === row.actor_id);
          const nextNotif: BlipNotification = {
            id: row.id,
            type: row.type,
            title: row.title,
            body: row.body || '',
            actorName: actor?.displayName || 'BLIP',
            actorUsername: actor?.username || 'blip',
            read: Boolean(row.read),
            createdAt: row.created_at || new Date().toISOString(),
            targetSection: row.target_section || undefined,
          };
          setState((prev) => {
            if (prev.notifications.some((n) => n.id === nextNotif.id)) {
              return prev;
            }
            return {
              ...prev,
              notifications: [nextNotif, ...prev.notifications],
            };
          });
          setToastMessage(nextNotif.title);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, supabaseUserId]);

  // Supabase Realtime User Presence tracking
  useEffect(() => {
    if (!supabase || !supabaseUserId) return;

    const presenceChannel = supabase.channel('blip-global-presence', {
      config: { presence: { key: supabaseUserId } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const onlineIds = new Set<string>();
        for (const [key, metas] of Object.entries(state)) {
          onlineIds.add(key);
          for (const m of (metas as any[]) ?? []) {
            if (m?.user_id) onlineIds.add(m.user_id);
          }
        }
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) => ({
            ...c,
            isOnline: Boolean(c.participantId && onlineIds.has(c.participantId)),
          })),
        }));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: supabaseUserId,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, [supabase, supabaseUserId]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const dismissIntro = useCallback(() => setShowIntro(false), []);
  const replayIntro = useCallback(() => setShowIntro(true), []);

  const openCreateModal = useCallback(
    (presetWorldId?: string, presetMediaType?: CreateModalPreset) => {
      setCreatePresetWorldId(presetWorldId);
      setCreatePresetMediaType(presetMediaType);
      setIsCreateModalOpen(true);
    },
    []
  );

  const closeCreateModal = useCallback(() => {
    setIsCreateModalOpen(false);
    setCreatePresetWorldId(undefined);
    setCreatePresetMediaType(undefined);
  }, []);

  const refreshSection = useCallback(async () => {
    if (supabaseUserId) {
      await loadSupabaseData(supabaseUserId);
      return;
    }
    setIsLoadingFeed(true);
    setFeedError(null);
    await new Promise((resolve) => setTimeout(resolve, 420));
    setIsLoadingFeed(false);
  }, [supabaseUserId, loadSupabaseData]);

  const clearFeedError = useCallback(() => setFeedError(null), []);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const signInWithSupabase = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return {
          error:
            'Supabase keys are not loaded yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment and restart the server.',
        };
      }
      const cleanEmail = email.trim().toLowerCase();
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        const lower = error.message.toLowerCase();
        const needsConfirm = lower.includes('email not confirmed');
        return {
          error: error.message,
          needsEmailConfirmation: needsConfirm,
        };
      }
      setIsAuthModalOpen(false);
      setIsLoggedOut(false);
      showToast('Signed in with Supabase');
      return { error: null };
    },
    [supabase, showToast]
  );

  const signUpWithSupabase = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      username: string
    ) => {
      if (!supabase) {
        return {
          error:
            'Supabase keys are not loaded yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment and restart the server.',
        };
      }
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
          data: {
            display_name: displayName.trim(),
            username: username.trim().toLowerCase(),
          },
        },
      });
      if (error) return { error: error.message };

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return {
          error:
            'An account with this email already exists. Switch to Sign In or reset your password.',
        };
      }

      if (!data.session) {
        showToast('Confirmation link sent to your email');
        return { error: null, needsEmailConfirmation: true };
      }

      setIsAuthModalOpen(false);
      setIsLoggedOut(false);
      showToast('Account created and signed in');
      return { error: null, needsEmailConfirmation: false };
    },
    [supabase, showToast]
  );

  const resendConfirmationEmail = useCallback(
    async (email: string) => {
      if (!supabase) {
        return { error: 'Supabase is not configured yet.' };
      }
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) return { error: error.message };
      showToast('Confirmation email resent');
      return { error: null };
    },
    [supabase, showToast]
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      if (!supabase) {
        return { error: 'Supabase is not configured yet.' };
      }
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        }
      );
      if (error) return { error: error.message };
      showToast('Password reset email sent');
      return { error: null };
    },
    [supabase, showToast]
  );

  const logout = useCallback(() => {
    if (supabase) {
      supabase.auth.signOut().catch(() => {});
    }
    setState((prev) => ({
      ...INITIAL_STATE,
      settings: { ...DEFAULT_SETTINGS, theme: prev.settings.theme },
    }));
    setStorageFiles([]);
    setReports([]);
    setActiveTrack(null);
    setIsTrackPlaying(false);
    setSelectedWorldId(null);
    setActiveIrRoomId(null);
    setIsCreateModalOpen(false);
    setIsLoggedOut(true);
    showToast('Signed out of current session');
  }, [supabase, showToast]);

  const signBackIn = useCallback(() => {
    setIsLoggedOut(false);
    if (supabaseReady) {
      setIsAuthModalOpen(true);
      return;
    }
    setActiveSection('home');
    showToast('Welcome back to BLIP');
  }, [supabaseReady, showToast]);

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      setState((prev) => {
        const nextProfile = { ...prev.profile, ...updates };
        const nextPosts = prev.posts.map((post) =>
          post.authorId === prev.profile.id
            ? {
                ...post,
                authorName: nextProfile.displayName,
                authorUsername: nextProfile.username,
                authorAvatarUrl: nextProfile.avatarUrl,
              }
            : post
        );
        return { ...prev, profile: nextProfile, posts: nextPosts };
      });
      if (supabaseUserId) {
        syncProfileUpdate(supabaseUserId, updates).catch(() => {});
      }
      showToast('Profile updated');
    },
    [supabaseUserId, showToast]
  );

  const updateProfileLinks = useCallback(
    (links: ProfileLink[]) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, links },
      }));
      if (supabaseUserId) {
        syncProfileUpdate(supabaseUserId, { links }).catch(() => {});
      }
      showToast('Profile links saved');
    },
    [supabaseUserId, showToast]
  );

  const importStorageAssets = useCallback(async () => {
    const uid = supabaseUserId ?? state.profile.id;
    const imported = await importUserStorageFromSupabase(uid);
    setStorageFiles(imported.files);
    if (imported.avatarUrl || imported.bannerUrl) {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          avatarUrl: prev.profile.avatarUrl ?? imported.avatarUrl,
          bannerUrl: prev.profile.bannerUrl ?? imported.bannerUrl,
        },
      }));
    }
    showToast(
      imported.files.length > 0
        ? `Imported ${imported.files.length} file(s) from Supabase Storage`
        : 'No files found in Supabase Storage yet'
    );
  }, [supabaseUserId, state.profile.id, showToast]);

  const saveCroppedProfileImage = useCallback(
    async (dataUrl: string, kind: 'avatar' | 'banner') => {
      const uid = supabaseUserId ?? state.profile.id;
      try {
        const result = await uploadProfileAsset(dataUrl, kind, uid);
        setState((prev) => {
          const nextProfile = {
            ...prev.profile,
            avatarUrl: kind === 'avatar' ? result.url : prev.profile.avatarUrl,
            bannerUrl: kind === 'banner' ? result.url : prev.profile.bannerUrl,
          };
          const nextPosts =
            kind === 'avatar'
              ? prev.posts.map((post) =>
                  post.authorId === prev.profile.id
                    ? { ...post, authorAvatarUrl: result.url }
                    : post
                )
              : prev.posts;
          return { ...prev, profile: nextProfile, posts: nextPosts };
        });
        if (supabaseUserId) {
          syncProfileUpdate(
            supabaseUserId,
            kind === 'avatar'
              ? { avatarUrl: result.url }
              : { bannerUrl: result.url }
          ).catch(() => {});
          importUserStorageFromSupabase(supabaseUserId)
            .then((imp) => setStorageFiles(imp.files))
            .catch(() => {});
        }
        showToast(
          kind === 'avatar'
            ? 'Profile picture uploaded to Supabase Storage'
            : 'Profile banner uploaded to Supabase Storage'
        );
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Unable to upload to Supabase Storage.'
        );
      }
    },
    [supabaseUserId, state.profile.id, showToast]
  );

  const removeProfileImage = useCallback(
    async (kind: 'avatar' | 'banner') => {
      const existingUrl =
        kind === 'avatar' ? state.profile.avatarUrl : state.profile.bannerUrl;
      await removeProfileAsset(existingUrl);
      setState((prev) => {
        const nextProfile = {
          ...prev.profile,
          avatarUrl: kind === 'avatar' ? null : prev.profile.avatarUrl,
          bannerUrl: kind === 'banner' ? null : prev.profile.bannerUrl,
        };
        const nextPosts =
          kind === 'avatar'
            ? prev.posts.map((post) =>
                post.authorId === prev.profile.id
                  ? { ...post, authorAvatarUrl: null }
                  : post
              )
            : prev.posts;
        return { ...prev, profile: nextProfile, posts: nextPosts };
      });
      if (supabaseUserId) {
        syncProfileUpdate(
          supabaseUserId,
          kind === 'avatar' ? { avatarUrl: null } : { bannerUrl: null }
        ).catch(() => {});
      }
      showToast(
        kind === 'avatar'
          ? 'Profile picture removed'
          : 'Profile banner removed'
      );
    },
    [supabaseUserId, state.profile.avatarUrl, state.profile.bannerUrl, showToast]
  );

  const createPost = useCallback(
    (input: CreatePostInput) => {
      const tempId = `${input.isReel ? 'reel' : 'post'}-${Date.now()}`;
      const cleanPollOptions = (input.pollOptions ?? [])
        .map((opt) => opt.trim())
        .filter(Boolean);

      setState((prev) => {
        const targetWorld = input.worldId
          ? prev.worlds.find((w) => w.id === input.worldId)
          : undefined;
        const targetIrRoom = input.irRoomId
          ? prev.irRooms.find((r) => r.id === input.irRoomId)
          : undefined;
        const newPost: BlipPost = {
          id: tempId,
          authorId: prev.profile.id,
          authorName: prev.profile.displayName,
          authorUsername: prev.profile.username,
          authorAvatarUrl: prev.profile.avatarUrl,
          mediaType: input.mediaType,
          mediaUrl: input.mediaUrl,
          thumbnailUrl: input.thumbnailUrl ?? null,
          audioTrack: input.audioTrack?.trim() || undefined,
          isReel: Boolean(input.isReel),
          caption: input.caption.trim(),
          hashtags: input.hashtags,
          audience: input.audience,
          worldId: targetWorld?.id,
          worldName: targetWorld?.name,
          irRoomId: targetIrRoom?.id,
          irRoomTitle: targetIrRoom?.title,
          irRoomCategory: targetIrRoom?.category,
          likesCount: 0,
          likedByMe: false,
          bookmarkedByMe: false,
          sharesCount: 0,
          repostsCount: 0,
          repostedByMe: false,
          poll:
            cleanPollOptions.length >= 2
              ? {
                  options: cleanPollOptions.map((text, idx) => ({
                    id: `opt-${Date.now()}-${idx}`,
                    text,
                    votesCount: 0,
                  })),
                  totalVotes: 0,
                  votedOptionId: null,
                }
              : undefined,
          comments: [],
          createdAt: new Date().toISOString(),
        };
        return { ...prev, posts: [newPost, ...prev.posts] };
      });
      if (supabaseUserId) {
        syncCreatePost(supabaseUserId, input)
          .then((realId) => {
            if (realId) {
              setState((prev) => ({
                ...prev,
                posts: prev.posts.map((p) =>
                  p.id === tempId ? { ...p, id: realId } : p
                ),
              }));
            }
          })
          .catch(() => {});
      }
      if (input.isReel) {
        setActiveSection('reels');
        showToast('Reel published to Reels Feed');
      } else if (cleanPollOptions.length >= 2) {
        showToast('Poll published to Post Feed');
      } else {
        showToast('Post published');
      }
    },
    [supabaseUserId, showToast]
  );

  const deletePost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.filter((p) => p.id !== postId),
      }));
      if (supabaseUserId) {
        syncDeletePost(postId).catch(() => {});
      }
      showToast('Post deleted');
    },
    [supabaseUserId, showToast]
  );

  const toggleFollowCreator = useCallback(
    (creatorId: string) => {
      let nextFollowing = false;
      setState((prev) => {
        const target = prev.creators.find((c) => c.id === creatorId);
        if (!target) return prev;
        nextFollowing = !target.isFollowing;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            followingCount: Math.max(
              0,
              prev.profile.followingCount + (nextFollowing ? 1 : -1)
            ),
          },
          creators: prev.creators.map((c) =>
            c.id === creatorId
              ? {
                  ...c,
                  isFollowing: nextFollowing,
                  followersCount: Math.max(
                    0,
                    c.followersCount + (nextFollowing ? 1 : -1)
                  ),
                }
              : c
          ),
        };
      });

      if (supabaseUserId) {
        syncToggleFollow(
          supabaseUserId,
          creatorId,
          nextFollowing,
          state.profile.displayName,
          state.profile.username
        ).catch(() => {});
      }
      showToast(nextFollowing ? 'Following creator' : 'Unfollowed creator');
    },
    [
      supabaseUserId,
      state.profile.displayName,
      state.profile.username,
      showToast,
    ]
  );

  const toggleLikePost = useCallback(
    (postId: string) => {
      let nextLiked = false;
      let authorId: string | undefined;
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== postId) return post;
          nextLiked = !post.likedByMe;
          authorId = post.authorId;
          return {
            ...post,
            likedByMe: nextLiked,
            likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
          };
        }),
      }));
      if (supabaseUserId) {
        syncToggleLike(
          supabaseUserId,
          postId,
          nextLiked,
          authorId,
          state.profile.displayName
        ).catch(() => {});
      }
    },
    [supabaseUserId, state.profile.displayName]
  );

  const toggleBookmarkPost = useCallback(
    (postId: string) => {
      let nextBookmarked = false;
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== postId) return post;
          nextBookmarked = !post.bookmarkedByMe;
          return { ...post, bookmarkedByMe: nextBookmarked };
        }),
      }));
      if (supabaseUserId) {
        syncToggleBookmark(supabaseUserId, postId, nextBookmarked).catch(
          () => {}
        );
      }
    },
    [supabaseUserId]
  );

  const savePostToWorld = useCallback(
    (postId: string, worldId: string) => {
      const targetWorld = state.worlds.find((w) => w.id === worldId);
      if (!targetWorld) return;
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) =>
          post.id === postId
            ? {
                ...post,
                worldId: targetWorld.id,
                worldName: targetWorld.name,
              }
            : post
        ),
      }));
      if (
        supabaseUserId &&
        !postId.startsWith('post-') &&
        !worldId.startsWith('world-')
      ) {
        syncSavePostToWorld(supabaseUserId, postId, worldId).catch(() => {});
      }
      showToast(`Saved post to World "${targetWorld.name}"`);
    },
    [state.worlds, supabaseUserId, showToast]
  );

  const sharePost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) =>
          post.id === postId
            ? { ...post, sharesCount: post.sharesCount + 1 }
            : post
        ),
      }));
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      showToast('Post link copied to clipboard');
    },
    [showToast]
  );

  const toggleRepostPost = useCallback(
    (postId: string) => {
      let nextReposted = false;
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== postId) return post;
          nextReposted = !post.repostedByMe;
          return {
            ...post,
            repostedByMe: nextReposted,
            repostsCount: Math.max(
              0,
              (post.repostsCount ?? 0) + (nextReposted ? 1 : -1)
            ),
          };
        }),
      }));
      showToast(nextReposted ? 'Reposted to your feed' : 'Removed repost');
    },
    [showToast]
  );

  const votePollOption = useCallback(
    (postId: string, optionId: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== postId || !post.poll) return post;
          const previousVote = post.poll.votedOptionId ?? null;
          if (previousVote === optionId) return post;
          const nextOptions = post.poll.options.map((opt) => {
            if (opt.id === optionId) {
              return { ...opt, votesCount: opt.votesCount + 1 };
            }
            if (previousVote && opt.id === previousVote) {
              return { ...opt, votesCount: Math.max(0, opt.votesCount - 1) };
            }
            return opt;
          });
          const nextTotal = previousVote
            ? post.poll.totalVotes
            : post.poll.totalVotes + 1;
          return {
            ...post,
            poll: {
              ...post.poll,
              options: nextOptions,
              totalVotes: nextTotal,
              votedOptionId: optionId,
            },
          };
        }),
      }));
      showToast('Vote recorded');
    },
    [showToast]
  );

  const reportPost = useCallback(
    (postId: string, reason: string, details?: string) => {
      const cleanReason = reason.trim() || 'Inappropriate content';
      const entry: ContentReport = {
        id: `report-${Date.now()}`,
        postId,
        reason: cleanReason,
        details: details?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [entry, ...prev]);
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) =>
          post.id === postId ? { ...post, reportedByMe: true } : post
        ),
      }));
      showToast('Report submitted. Content hidden from your feed.');
    },
    [showToast]
  );

  const undoReportPost = useCallback(
    (postId: string) => {
      setReports((prev) => prev.filter((r) => r.postId !== postId));
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) =>
          post.id === postId ? { ...post, reportedByMe: false } : post
        ),
      }));
      showToast('Post restored to feed');
    },
    [showToast]
  );

  const addComment = useCallback(
    (postId: string, content: string, parentId?: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      let authorId: string | undefined;
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== postId) return post;
          authorId = post.authorId;
          return {
            ...post,
            comments: [
              ...post.comments,
              {
                id: `comment-${Date.now()}`,
                parentId,
                authorName: prev.profile.displayName,
                authorUsername: prev.profile.username,
                authorAvatarUrl: prev.profile.avatarUrl,
                content: trimmed,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),
      }));
      if (supabaseUserId) {
        syncAddComment(
          supabaseUserId,
          postId,
          trimmed,
          authorId,
          state.profile.displayName
        ).catch(() => {});
      }
    },
    [supabaseUserId, state.profile.displayName]
  );

  const createStory = useCallback(
    (input: CreateStoryInput) => {
      setState((prev) => ({
        ...prev,
        stories: [
          {
            id: `story-${Date.now()}`,
            authorName: prev.profile.displayName,
            authorUsername: prev.profile.username,
            authorAvatarUrl: prev.profile.avatarUrl,
            mediaUrl: input.mediaUrl,
            textOverlay: input.textOverlay.trim(),
            accentTone: input.accentTone,
            createdAt: new Date().toISOString(),
            viewed: false,
          },
          ...prev.stories,
        ],
      }));
      if (supabaseUserId) {
        syncCreateStory(supabaseUserId, input).catch(() => {});
      }
      showToast('Story added');
    },
    [supabaseUserId, showToast]
  );

  const markStoryViewed = useCallback((storyId: string) => {
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) =>
        s.id === storyId ? { ...s, viewed: true } : s
      ),
    }));
  }, []);

  const createWorld = useCallback(
    (input: CreateWorldInput): BlipWorld => {
      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const tempId = `world-${Date.now()}`;
      const world: BlipWorld = {
        id: tempId,
        name: input.name.trim(),
        slug: slug || tempId,
        category: input.category,
        description: input.description.trim(),
        coverUrl: input.coverUrl,
        memberCount: 1,
        joined: true,
        createdByMe: true,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        worlds: [world, ...prev.worlds],
        notifications: prev.settings.notifyWorlds
          ? [
              {
                id: `notif-${Date.now()}`,
                type: 'world',
                title: `World created: ${world.name}`,
                body: `Your community in ${world.category} is now live.`,
                actorName: prev.profile.displayName,
                actorUsername: prev.profile.username,
                read: false,
                createdAt: new Date().toISOString(),
                targetSection: 'worlds',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      }));
      if (supabaseUserId) {
        syncCreateWorld(supabaseUserId, world)
          .then((realId) => {
            if (realId) {
              setState((prev) => ({
                ...prev,
                worlds: prev.worlds.map((w) =>
                  w.id === tempId ? { ...w, id: realId } : w
                ),
              }));
            }
          })
          .catch(() => {});
      }
      showToast(`Created World "${world.name}"`);
      return world;
    },
    [supabaseUserId, showToast]
  );

  const toggleJoinWorld = useCallback(
    (worldId: string) => {
      const target = state.worlds.find((w) => w.id === worldId);
      if (!target) return;
      const nextJoined = !target.joined;

      setState((prev) => ({
        ...prev,
        worlds: prev.worlds.map((w) => {
          if (w.id !== worldId) return w;
          return {
            ...w,
            joined: nextJoined,
            memberCount: Math.max(0, w.memberCount + (nextJoined ? 1 : -1)),
          };
        }),
      }));

      if (supabaseUserId && !worldId.startsWith('world-')) {
        syncToggleJoinWorld(supabaseUserId, worldId, nextJoined).catch(
          () => {}
        );
      }

      showToast(
        nextJoined
          ? `Joined "${target.name}" · Added to My Worlds`
          : `Left "${target.name}" · Removed from My Worlds`
      );
    },
    [state.worlds, supabaseUserId, showToast]
  );

  const createIrRoom = useCallback(
    (input: CreateIrRoomInput): IrRoom => {
      const tempId = `ir-${Date.now()}`;
      const room: IrRoom = {
        id: tempId,
        title: input.title.trim(),
        category: input.category,
        roomType: input.roomType,
        description: input.description.trim(),
        hostName: state.profile.displayName,
        hostUsername: state.profile.username,
        participantCount: 1,
        isLive: true,
        coverUrl: input.coverUrl ?? null,
        environment: input.environment ?? 'cinema',
        capacity: input.capacity ?? 100,
        participationMode: input.participationMode ?? 'camera',
        allowParticipantMic: input.allowParticipantMic ?? true,
        allowStageControl: input.allowStageControl ?? false,
        advancedSettings: input.advancedSettings,
        stageMediaUrl: input.stageMediaUrl ?? null,
        stageMediaType: input.stageMediaType,
        stageLabel: input.stageLabel ?? null,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        irRooms: [room, ...prev.irRooms],
      }));
      if (supabaseUserId) {
        syncCreateIrRoom(supabaseUserId, input)
          .then((realId) => {
            if (realId) {
              setState((prev) => ({
                ...prev,
                irRooms: prev.irRooms.map((r) =>
                  r.id === tempId ? { ...r, id: realId } : r
                ),
              }));
            }
          })
          .catch(() => {});
      }
      showToast(`Launched IR room "${room.title}"`);
      return room;
    },
    [supabaseUserId, state.profile.displayName, state.profile.username, showToast]
  );

  const updateIrRoom = useCallback(
    (roomId: string, updates: Partial<IrRoom>) => {
      setState((prev) => ({
        ...prev,
        irRooms: prev.irRooms.map((r) =>
          r.id === roomId ? { ...r, ...updates } : r
        ),
      }));
    },
    []
  );

  const launchIrMediaRoom = useCallback(
    (input: LaunchIrMediaRoomInput): IrRoom => {
      const room = createIrRoom({
        title: input.title,
        category: input.category,
        roomType: input.roomType ?? 'public',
        description: input.description,
        stageMediaUrl: input.mediaUrl ?? null,
        stageMediaType: input.mediaType,
        stageLabel: input.stageLabel ?? input.title,
      });
      setActiveIrRoomId(room.id);
      setActiveSection('ir');
      return room;
    },
    [createIrRoom]
  );

  const playTrack = useCallback((track: GlobalAudioTrack) => {
    setActiveTrack((prev) => {
      if (prev?.id === track.id) {
        setIsTrackPlaying((playing) => !playing);
        return prev;
      }
      setIsTrackPlaying(true);
      return track;
    });
  }, []);

  const toggleTrackPlayPause = useCallback(() => {
    setIsTrackPlaying((prev) => !prev);
  }, []);

  const stopTrack = useCallback(() => {
    setIsTrackPlaying(false);
    setActiveTrack(null);
  }, []);

  const startConversation = useCallback(
    (name: string, username: string, participantId?: string): Conversation => {
      const cleanHandle = username.replace(/^@/, '').trim() || 'member';
      const existing = state.conversations.find(
        (c) =>
          (participantId && c.participantId === participantId) ||
          c.participantUsername.toLowerCase() === cleanHandle.toLowerCase()
      );
      if (existing) return existing;

      const matchedCreator = state.creators.find(
        (c) =>
          (participantId && c.id === participantId) ||
          c.username.toLowerCase() === cleanHandle.toLowerCase()
      );

      const tempId = `conv-${Date.now()}`;
      const conv: Conversation = {
        id: tempId,
        participantId: participantId || matchedCreator?.id,
        participantName:
          matchedCreator?.displayName || name.trim() || cleanHandle,
        participantUsername: matchedCreator?.username || cleanHandle,
        participantAvatarUrl: matchedCreator?.avatarUrl ?? null,
        isOnline: true,
        unreadCount: 0,
        messages: [],
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        conversations: [conv, ...prev.conversations],
      }));

      if (supabaseUserId) {
        const syncPromise = syncStartConversation(
          supabaseUserId,
          cleanHandle,
          participantId || matchedCreator?.id
        )
          .then((resolved) => {
            if (!resolved) return null;
            convIdMapRef.current.set(tempId, resolved.id);
            setState((prev) => {
              const alreadyExists = prev.conversations.some(
                (c) => c.id === resolved.id && c.id !== tempId
              );
              if (alreadyExists) {
                return {
                  ...prev,
                  conversations: prev.conversations.filter(
                    (c) => c.id !== tempId
                  ),
                };
              }
              return {
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id === tempId
                    ? {
                        ...c,
                        id: resolved.id,
                        participantId: resolved.participantId,
                        participantName: resolved.participantName,
                        participantUsername: resolved.participantUsername,
                        participantAvatarUrl: resolved.participantAvatarUrl,
                      }
                    : c
                ),
              };
            });
            return resolved.id;
          })
          .catch(() => null);

        pendingConvPromiseRef.current.set(tempId, syncPromise);
      }

      return conv;
    },
    [state.conversations, state.creators, supabaseUserId]
  );

  const sendMessage = useCallback(
    (
      conversationId: string,
      text: string,
      attachmentUrl: string | null = null,
      attachmentType: 'image' | 'video' | null = null
    ) => {
      const trimmed = text.trim();
      if (!trimmed && !attachmentUrl) return;
      const msgId = `msg-${Date.now()}`;
      const targetConv = state.conversations.find(
        (c) =>
          c.id === conversationId ||
          convIdMapRef.current.get(conversationId) === c.id
      );
      const resolvedImmediateId =
        convIdMapRef.current.get(conversationId) ?? conversationId;

      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((conv) => {
          if (
            conv.id !== conversationId &&
            conv.id !== resolvedImmediateId
          ) {
            return conv;
          }
          return {
            ...conv,
            updatedAt: new Date().toISOString(),
            messages: [
              ...conv.messages,
              {
                id: msgId,
                senderId: prev.profile.id,
                text: trimmed,
                attachmentUrl,
                attachmentType,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),
      }));

      if (supabaseUserId) {
        const persist = async () => {
          let realConvId: string | null = resolvedImmediateId;
          if (realConvId.startsWith('conv-')) {
            const pending = pendingConvPromiseRef.current.get(conversationId);
            realConvId = pending ? await pending : null;
          }
          if (!realConvId || realConvId.startsWith('conv-')) return;

          const res = await syncSendMessage(
            supabaseUserId,
            realConvId,
            trimmed,
            attachmentUrl,
            attachmentType,
            targetConv?.participantId,
            state.profile.displayName
          );
          if (res) {
            setState((prev) => ({
              ...prev,
              conversations: prev.conversations.map((conv) => {
                if (conv.id !== realConvId && conv.id !== conversationId) {
                  return conv;
                }
                return {
                  ...conv,
                  messages: conv.messages.map((m) =>
                    m.id === msgId
                      ? {
                          ...m,
                          id: res.id,
                          attachmentUrl: res.attachmentUrl ?? m.attachmentUrl,
                        }
                      : m
                  ),
                };
              }),
            }));
          }
        };
        persist().catch(() => {});
      }
    },
    [supabaseUserId, state.conversations, state.profile.displayName]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    }));
  }, []);

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
      if (supabaseUserId) {
        syncMarkNotificationRead(supabaseUserId, notificationId).catch(
          () => {}
        );
      }
    },
    [supabaseUserId]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    if (supabaseUserId) {
      syncMarkAllNotificationsRead(supabaseUserId).catch(() => {});
    }
  }, [supabaseUserId]);

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
    if (supabaseUserId) {
      syncClearNotifications(supabaseUserId).catch(() => {});
    }
    showToast('Notifications cleared');
  }, [supabaseUserId, showToast]);

  const updateSettings = useCallback(
    (updates: Partial<BlipSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
      }));
      if (supabaseUserId) {
        syncSettingsUpdate(supabaseUserId, updates).catch(() => {});
      }
    },
    [supabaseUserId]
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, theme },
      }));
      if (supabaseUserId) {
        syncSettingsUpdate(supabaseUserId, { theme }).catch(() => {});
      }
    },
    [supabaseUserId]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const unreadMessagesCount = useMemo(
    () => state.conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [state.conversations]
  );

  const value: BlipContextValue = {
    activeSection,
    setActiveSection,
    selectedWorldId,
    setSelectedWorldId,
    worldsCategoryFilter,
    setWorldsCategoryFilter,
    activeIrRoomId,
    setActiveIrRoomId,
    showIntro,
    dismissIntro,
    replayIntro,
    isCreateModalOpen,
    openCreateModal,
    closeCreateModal,
    createPresetWorldId,
    createPresetMediaType,
    isLoadingFeed,
    feedError,
    refreshSection,
    clearFeedError,
    isLoggedOut,
    logout,
    signBackIn,
    supabaseReady,
    supabaseUserId,
    supabaseUserEmail,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
    signInWithSupabase,
    signUpWithSupabase,
    resendConfirmationEmail,
    sendPasswordReset,
    profile: state.profile,
    creators: state.creators,
    posts: state.posts,
    reports,
    stories: state.stories,
    worlds: state.worlds,
    irRooms: state.irRooms,
    conversations: state.conversations,
    notifications: state.notifications,
    settings: state.settings,
    unreadNotificationsCount,
    unreadMessagesCount,
    updateProfile,
    updateProfileLinks,
    saveCroppedProfileImage,
    removeProfileImage,
    toggleFollowCreator,
    createPost,
    deletePost,
    toggleLikePost,
    toggleRepostPost,
    toggleBookmarkPost,
    savePostToWorld,
    sharePost,
    votePollOption,
    reportPost,
    undoReportPost,
    addComment,
    createStory,
    markStoryViewed,
    createWorld,
    toggleJoinWorld,
    createIrRoom,
    updateIrRoom,
    launchIrMediaRoom,
    activeTrack,
    isTrackPlaying,
    playTrack,
    toggleTrackPlayPause,
    stopTrack,
    startConversation,
    sendMessage,
    markConversationRead,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    updateSettings,
    setTheme,
    storageFiles,
    importStorageAssets,
    toastMessage,
    showToast,
  };

  return <BlipContext.Provider value={value}>{children}</BlipContext.Provider>;
}

export function useBlip() {
  const ctx = useContext(BlipContext);
  if (!ctx) {
    throw new Error('useBlip must be used within a BlipProvider');
  }
  return ctx;
}
