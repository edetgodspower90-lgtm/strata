export type NavSection =
  | 'home'
  | 'reels'
  | 'explore'
  | 'worlds'
  | 'museum'
  | 'technology'
  | 'ir'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export type AudienceSetting = 'public' | 'followers' | 'private';

export type PostMediaType = 'text' | 'photo' | 'video';

export type CreateModalPreset = PostMediaType | 'reel' | 'poll' | 'live';

export type FeedStyle = 'pulse' | 'mosaic' | 'thread';

export interface ProfileLink {
  id: string;
  label: string;
  url: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  links: ProfileLink[];
  followersCount: number;
  followingCount: number;
  joinedAt: string;
}

export interface CreatorSummary {
  id: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string | null;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
  followsMe?: boolean;
  isVerified?: boolean;
}

export interface PostComment {
  id: string;
  parentId?: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  content: string;
  createdAt: string;
}

export interface PollOption {
  id: string;
  text: string;
  votesCount: number;
}

export interface PostPoll {
  options: PollOption[];
  totalVotes: number;
  votedOptionId?: string | null;
}

export interface ContentReport {
  id: string;
  postId: string;
  reason: string;
  details?: string;
  createdAt: string;
}

export interface BlipPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  authorVerified?: boolean;
  mediaType: PostMediaType;
  mediaUrl: string | null;
  thumbnailUrl?: string | null;
  audioTrack?: string;
  caption: string;
  hashtags: string[];
  audience: AudienceSetting;
  worldId?: string;
  worldName?: string;
  irRoomId?: string;
  irRoomTitle?: string;
  irRoomCategory?: IrCategory;
  likesCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  sharesCount: number;
  repostsCount?: number;
  repostedByMe?: boolean;
  reportedByMe?: boolean;
  poll?: PostPoll;
  isReel?: boolean;
  comments: PostComment[];
  createdAt: string;
}

export interface BlipStory {
  id: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  mediaUrl: string | null;
  textOverlay: string;
  accentTone: 'violet' | 'blue' | 'indigo';
  createdAt: string;
  viewed: boolean;
}

export type WorldCategory =
  | 'Design & Art'
  | 'Technology'
  | 'Cinema & Film'
  | 'Music & Sound'
  | 'Gaming'
  | 'Sports'
  | 'Science & Space'
  | 'Culture';

export interface BlipWorld {
  id: string;
  name: string;
  slug: string;
  category: WorldCategory;
  description: string;
  coverUrl: string | null;
  memberCount: number;
  joined: boolean;
  createdByMe: boolean;
  createdAt: string;
}

export type IrCategory =
  | 'movies'
  | 'gaming'
  | 'music'
  | 'hangout'
  | 'discuss'
  | 'learn';

export type IrRoomType = 'public' | 'private' | 'creator' | 'community';

export type IrEnvironmentId =
  | 'cinema'
  | 'gaming'
  | 'music'
  | 'cosmic'
  | 'luxury'
  | 'zen'
  | 'custom';

export type IrParticipationMode = 'camera' | 'avatar' | 'audio';

export type IrReactionKind =
  | 'hype'
  | 'fire'
  | 'love'
  | 'prism'
  | 'vibe'
  | 'laugh'
  | 'party';

export interface IrStageState {
  label: string;
  mediaUrl: string;
  mediaType?: 'video' | 'audio' | 'youtube';
  isPlaying: boolean;
}

export interface IrAdvancedSettings {
  allowNewMembersToJoin: boolean;
  allowScreenShare: boolean;
  allowEnvironmentChange: boolean;
  allowReactions: boolean;
  allowMessages: boolean;
  enableModerationTools: boolean;
  autoMuteNewParticipants: boolean;
  requireApprovalToJoin: boolean;
  blockInappropriateContentAi: boolean;
  moderators: string[];
  inviteLinkCode: string;
  requireInviteToJoin: boolean;
  enableWaitingRoom: boolean;
  autoApproveFriends: boolean;
  manuallyApproveOthers: boolean;
  waitingRoomMessage: string;
  timeLimitMinutes: number | null;
  allowRecording: boolean;
  enableVirtualGifts: boolean;
  enableLivePolls: boolean;
  enableScreenDrawing: boolean;
  useAiCopilot: boolean;
}

export interface IrRoom {
  id: string;
  title: string;
  category: IrCategory;
  roomType: IrRoomType;
  description: string;
  hostName: string;
  hostUsername: string;
  participantCount: number;
  isLive: boolean;
  coverUrl: string | null;
  environment?: IrEnvironmentId;
  capacity?: number;
  participationMode?: IrParticipationMode;
  allowParticipantMic?: boolean;
  allowStageControl?: boolean;
  advancedSettings?: IrAdvancedSettings;
  stageMediaUrl?: string | null;
  stageMediaType?: 'video' | 'audio' | 'youtube';
  stageLabel?: string | null;
  createdAt: string;
}

export interface GlobalAudioTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  genreName: string;
  coverUrl: string | null;
  previewUrl: string;
  externalUrl: string;
  durationSeconds?: number;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  text: string;
  attachmentUrl: string | null;
  attachmentType: 'image' | 'video' | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  participantId?: string;
  participantName: string;
  participantUsername: string;
  participantAvatarUrl: string | null;
  isOnline: boolean;
  unreadCount: number;
  messages: DirectMessage[];
  updatedAt: string;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'follow'
  | 'mention'
  | 'message'
  | 'world';

export interface BlipNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  actorName: string;
  actorUsername: string;
  read: boolean;
  createdAt: string;
  targetSection?: NavSection;
}

export interface BlipSettings {
  theme: ThemeMode;
  feedStyle: FeedStyle;
  reducedMotion: boolean;
  compactFeed: boolean;
  accountPrivate: boolean;
  allowMessagesFrom: 'everyone' | 'followers' | 'nobody';
  showActivityStatus: boolean;
  twoFactorEnabled: boolean;
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyFollowers: boolean;
  notifyMentions: boolean;
  notifyMessages: boolean;
  notifyWorlds: boolean;
}
