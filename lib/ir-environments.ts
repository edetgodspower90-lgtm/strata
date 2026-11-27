import type { StaticImageData } from 'next/image';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import type {
  IrAdvancedSettings,
  IrCategory,
  IrEnvironmentId,
} from '@/types/blip';

export const IR_CAPACITY_OPTIONS = [10, 20, 50, 100, 250, 500, 1000];

export const DEFAULT_IR_ADVANCED_SETTINGS: IrAdvancedSettings = {
  allowNewMembersToJoin: true,
  allowScreenShare: true,
  allowEnvironmentChange: true,
  allowReactions: true,
  allowMessages: true,
  enableModerationTools: true,
  autoMuteNewParticipants: false,
  requireApprovalToJoin: false,
  blockInappropriateContentAi: true,
  moderators: [],
  inviteLinkCode: '',
  requireInviteToJoin: false,
  enableWaitingRoom: true,
  autoApproveFriends: true,
  manuallyApproveOthers: false,
  waitingRoomMessage: "Please wait, you'll be let in soon...",
  timeLimitMinutes: null,
  allowRecording: true,
  enableVirtualGifts: true,
  enableLivePolls: true,
  enableScreenDrawing: false,
  useAiCopilot: true,
};

export interface IrEnvironmentOption {
  id: IrEnvironmentId;
  label: string;
  subtitle: string;
  defaultCategory: IrCategory;
  image: StaticImageData;
  accentGradient: string;
}

export const IR_ENVIRONMENTS: IrEnvironmentOption[] = [
  {
    id: 'cinema',
    label: 'Cinema',
    subtitle: 'default',
    defaultCategory: 'movies',
    image: PLATFORM_ASSETS.irMoviesStage,
    accentGradient: 'from-violet-600/75 via-fuchsia-600/45 to-indigo-950/90',
  },
  {
    id: 'gaming',
    label: 'Gaming Lounge',
    subtitle: 'co-op arena',
    defaultCategory: 'gaming',
    image: PLATFORM_ASSETS.irGamingArena,
    accentGradient: 'from-emerald-500/55 via-cyan-600/45 to-slate-950/90',
  },
  {
    id: 'music',
    label: 'Music Studio',
    subtitle: 'spatial audio',
    defaultCategory: 'music',
    image: PLATFORM_ASSETS.ambientBanner,
    accentGradient: 'from-fuchsia-600/70 via-purple-700/50 to-indigo-950/90',
  },
  {
    id: 'cosmic',
    label: 'Cosmic Space',
    subtitle: 'orbital view',
    defaultCategory: 'learn',
    image: PLATFORM_ASSETS.worldsCosmosCover,
    accentGradient: 'from-indigo-600/65 via-violet-700/50 to-slate-950/90',
  },
  {
    id: 'luxury',
    label: 'Luxury Lounge',
    subtitle: 'skyline suite',
    defaultCategory: 'hangout',
    image: PLATFORM_ASSETS.brandBanner,
    accentGradient: 'from-amber-500/45 via-purple-700/55 to-slate-950/90',
  },
  {
    id: 'zen',
    label: 'Zen Garden',
    subtitle: 'calm focus',
    defaultCategory: 'discuss',
    image: PLATFORM_ASSETS.worldsCosmosCover,
    accentGradient: 'from-rose-500/45 via-violet-700/50 to-indigo-950/90',
  },
];

export function getIrEnvironment(
  id?: IrEnvironmentId | null,
  category?: IrCategory
): IrEnvironmentOption {
  if (id) {
    const exact = IR_ENVIRONMENTS.find((e) => e.id === id);
    if (exact) return exact;
  }
  if (category) {
    const byCat = IR_ENVIRONMENTS.find((e) => e.defaultCategory === category);
    if (byCat) return byCat;
  }
  return IR_ENVIRONMENTS[0];
}
