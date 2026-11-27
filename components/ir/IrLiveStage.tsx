'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  Check,
  Copy,
  Crown,
  Disc3,
  Flame,
  Gift,
  Globe2,
  Heart,
  Laugh,
  Loader2,
  Lock,
  LogOut,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  PartyPopper,
  Pause,
  Pencil,
  Play,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Smile,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { useSupabase } from '@/hooks/use-supabase';
import { ResilientImage } from '@/components/ui/ResilientImage';
import { UserAvatar } from '@/components/ui/UserAvatar';
import {
  DEFAULT_IR_ADVANCED_SETTINGS,
  IR_ENVIRONMENTS,
  getIrEnvironment,
} from '@/lib/ir-environments';
import { extractYouTubeId } from '@/lib/cinema-trailers';
import type {
  IrEnvironmentId,
  IrReactionKind,
  IrRoom,
  IrStageState,
} from '@/types/blip';
import { cn } from '@/lib/utils';

interface FloatingReaction {
  id: string;
  kind: IrReactionKind;
  senderName: string;
  offsetX: number;
}

interface RoomPresenceMember {
  presenceKey: string;
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  micMuted: boolean;
}

interface RoomChatMessage {
  id: string;
  sender: string;
  avatarUrl?: string | null;
  text: string;
  sentAt: string;
}

interface LivePollState {
  id: string;
  question: string;
  options: { id: string; label: string; votes: number }[];
  voterVotes?: Record<string, string>;
  myVoteId: string | null;
}

const FLAGGED_CHAT_PATTERN =
  /\b(fuck|shit|bitch|asshole|cunt|nigger|faggot|kys|kill yourself)\b/i;

function applyPollVoteState(
  poll: LivePollState,
  voterKey: string,
  optionId: string,
  isLocalVoter: boolean
): LivePollState {
  const prevMap: Record<string, string> = poll.voterVotes
    ? { ...poll.voterVotes }
    : {};
  if (prevMap[voterKey] === optionId) {
    return isLocalVoter ? { ...poll, myVoteId: optionId } : poll;
  }
  const previousOptionId = prevMap[voterKey];
  prevMap[voterKey] = optionId;

  const updatedOptions = poll.options.map((opt) => {
    let votes = opt.votes;
    if (opt.id === optionId) votes += 1;
    if (previousOptionId && opt.id === previousOptionId) {
      votes = Math.max(0, votes - 1);
    }
    return { ...opt, votes };
  });

  return {
    ...poll,
    options: updatedOptions,
    voterVotes: prevMap,
    myVoteId: isLocalVoter ? optionId : poll.myVoteId,
  };
}

const QUICK_STAGE_PRESETS = [
  {
    label: 'The Odyssey — IMAX Teaser',
    mediaUrl: 'https://www.youtube.com/watch?v=Way9Dexny3w',
    mediaType: 'youtube' as const,
  },
  {
    label: 'The Wild Robot — Official Trailer',
    mediaUrl: 'https://www.youtube.com/watch?v=67vbA5ZJb3E',
    mediaType: 'youtube' as const,
  },
  {
    label: 'Cyber Ambient Synth (MP3)',
    mediaUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    mediaType: 'audio' as const,
  },
];

type StagePanelTab = 'chat' | 'people' | 'activities';

const REACTION_ITEMS: {
  kind: IrReactionKind;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  iconColor: string;
}[] = [
  {
    kind: 'fire',
    label: 'Fire',
    icon: Flame,
    colorClass: 'from-amber-500 to-rose-500 text-amber-300',
    iconColor: 'text-amber-400',
  },
  {
    kind: 'love',
    label: 'Love',
    icon: Heart,
    colorClass: 'from-rose-500 to-pink-500 text-rose-300',
    iconColor: 'text-rose-400',
  },
  {
    kind: 'hype',
    label: 'Hype',
    icon: Zap,
    colorClass: 'from-violet-500 to-indigo-500 text-violet-300',
    iconColor: 'text-violet-300',
  },
  {
    kind: 'laugh',
    label: 'Laugh',
    icon: Laugh,
    colorClass: 'from-yellow-400 to-amber-500 text-yellow-200',
    iconColor: 'text-amber-300',
  },
  {
    kind: 'party',
    label: 'Party',
    icon: PartyPopper,
    colorClass: 'from-fuchsia-500 to-purple-500 text-fuchsia-300',
    iconColor: 'text-fuchsia-300',
  },
  {
    kind: 'prism',
    label: 'Spark',
    icon: Sparkles,
    colorClass: 'from-cyan-400 to-violet-500 text-cyan-200',
    iconColor: 'text-sky-300',
  },
];

const QUICK_EMOJIS = ['🔥', '❤️', '🎬', '💜', '🙌', '✨'];

function formatNowTime(): string {
  try {
    return `Today at ${new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    })}`;
  } catch {
    return 'Just now';
  }
}

export function IrLiveStage({
  room,
  channelLabel,
  onExit,
}: {
  room: IrRoom;
  channelLabel: string;
  onExit: () => void;
}) {
  const { profile, createPost, setActiveSection, updateIrRoom, showToast } =
    useBlip();
  const { supabase } = useSupabase();
  const prefersReducedMotion = useReducedMotion();

  const adv = room.advancedSettings ?? DEFAULT_IR_ADVANCED_SETTINGS;
  const isHostUser =
    profile.username.toLowerCase() === room.hostUsername.toLowerCase();
  const isModerator = adv.moderators.some(
    (m) => m.toLowerCase() === profile.username.toLowerCase()
  );
  const canControlStage =
    isHostUser ||
    isModerator ||
    Boolean(room.allowStageControl) ||
    adv.allowScreenShare;
  const canChangeEnvironment =
    isHostUser || isModerator || adv.allowEnvironmentChange;

  const [micMuted, setMicMuted] = useState(
    adv.autoMuteNewParticipants || !(room.allowParticipantMic ?? true)
  );
  const [camOff, setCamOff] = useState(true);
  const [stageMuted, setStageMuted] = useState(false);
  const [panelTab, setPanelTab] = useState<StagePanelTab>('chat');
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [activePoll, setActivePoll] = useState<LivePollState | null>(null);
  const [sketchActive, setSketchActive] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [emojiTrayOpen, setEmojiTrayOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [failedStageMediaUrl, setFailedStageMediaUrl] = useState<string | null>(
    null
  );

  const [roomChat, setRoomChat] = useState<RoomChatMessage[]>(() => [
    {
      id: `welcome-${room.id}`,
      sender: room.hostName,
      avatarUrl:
        room.hostUsername === profile.username ? profile.avatarUrl : null,
      text: `Welcome to ${room.title}!`,
      sentAt: 'Live stage open',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [floatingReactions, setFloatingReactions] = useState<
    FloatingReaction[]
  >([]);
  const [presenceMembers, setPresenceMembers] = useState<RoomPresenceMember[]>(
    []
  );
  const [stageLabelInput, setStageLabelInput] = useState(
    room.stageLabel || room.title
  );
  const [stageUrlInput, setStageUrlInput] = useState(room.stageMediaUrl || '');
  const [stageMediaTypeInput, setStageMediaTypeInput] = useState<
    'video' | 'audio' | 'youtube'
  >(room.stageMediaType || 'video');
  const [stageState, setStageState] = useState<IrStageState>(() => ({
    label: room.stageLabel || room.title,
    mediaUrl: room.stageMediaUrl || '',
    mediaType: room.stageMediaType,
    isPlaying: Boolean(room.stageMediaUrl),
  }));

  const [guestPresenceId] = useState(
    () => `guest-${Math.random().toString(36).slice(2, 9)}`
  );
  const myPresenceKey =
    profile.id === 'local-member'
      ? `${profile.id}-${guestPresenceId}`
      : profile.id;

  const channelRef = useRef<ReturnType<
    NonNullable<typeof supabase>['channel']
  > | null>(null);
  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSketchPointRef = useRef<{ x: number; y: number } | null>(null);
  const localCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const localCamStreamRef = useRef<MediaStream | null>(null);
  const updateIrRoomRef = useRef(updateIrRoom);

  useEffect(() => {
    updateIrRoomRef.current = updateIrRoom;
  }, [updateIrRoom]);

  const drawNormalizedSegment = (
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ) => {
    const canvas = sketchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.moveTo(x0 * canvas.width, y0 * canvas.height);
    ctx.lineTo(x1 * canvas.width, y1 * canvas.height);
    ctx.stroke();
  };

  const attachLocalCamRef = (el: HTMLVideoElement | null) => {
    localCamVideoRef.current = el;
    if (el && localCamStreamRef.current && el.srcObject !== localCamStreamRef.current) {
      el.srcObject = localCamStreamRef.current;
    }
  };

  const envMeta = useMemo(
    () => getIrEnvironment(room.environment, room.category),
    [room.environment, room.category]
  );
  const backdropImage = room.coverUrl || envMeta.image;

  const spawnFloatingReaction = (kind: IrReactionKind, senderName: string) => {
    const id = `rx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const offsetX = 12 + Math.floor(Math.random() * 76);
    setFloatingReactions((prev) => [
      ...prev.slice(-18),
      { id, kind, senderName, offsetX },
    ]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== id));
    }, 2200);
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (localCamStreamRef.current) {
        localCamStreamRef.current.getTracks().forEach((t) => t.stop());
        localCamStreamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;

    const channel = supabase.channel(`ir-room:${room.id}`, {
      config: { presence: { key: myPresenceKey } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<RoomPresenceMember>();
        const deduped = new Map<string, RoomPresenceMember>();
        for (const [key, metas] of Object.entries(state)) {
          const latest = metas[metas.length - 1];
          if (!latest) continue;
          const uniqueKey = latest.presenceKey || key || latest.id;
          if (!deduped.has(uniqueKey)) {
            deduped.set(uniqueKey, {
              presenceKey: uniqueKey,
              id: latest.id,
              name: latest.name,
              username: latest.username,
              avatarUrl: latest.avatarUrl,
              micMuted: latest.micMuted,
            });
          }
        }
        setPresenceMembers(Array.from(deduped.values()));
      })
      .on('broadcast', { event: 'reaction' }, ({ payload }) => {
        if (payload?.kind) {
          spawnFloatingReaction(
            payload.kind as IrReactionKind,
            (payload.senderName as string) || 'Guest'
          );
        }
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (payload?.id && payload?.text) {
          setRoomChat((prev) =>
            prev.some((m) => m.id === payload.id)
              ? prev
              : [
                  ...prev,
                  {
                    id: payload.id as string,
                    sender: (payload.sender as string) || 'Member',
                    avatarUrl: (payload.avatarUrl as string | null) ?? null,
                    text: payload.text as string,
                    sentAt: (payload.sentAt as string) || formatNowTime(),
                  },
                ]
          );
        }
      })
      .on('broadcast', { event: 'stage' }, ({ payload }) => {
        if (payload) {
          setStageState({
            label: (payload.label as string) || room.title,
            mediaUrl: (payload.mediaUrl as string) || '',
            mediaType: payload.mediaType as
              | 'video'
              | 'audio'
              | 'youtube'
              | undefined,
            isPlaying: Boolean(payload.isPlaying),
          });
        }
      })
      .on('broadcast', { event: 'poll' }, ({ payload }) => {
        if (payload?.id && Array.isArray(payload.options)) {
          setActivePoll({
            id: payload.id as string,
            question: (payload.question as string) || 'Room Vibe Check',
            options: payload.options as {
              id: string;
              label: string;
              votes: number;
            }[],
            voterVotes:
              (payload.voterVotes as Record<string, string> | undefined) ?? {},
            myVoteId: null,
          });
        }
      })
      .on('broadcast', { event: 'poll_vote' }, ({ payload }) => {
        if (payload?.pollId && payload?.voterKey && payload?.optionId) {
          setActivePoll((prev) => {
            if (!prev || prev.id !== payload.pollId) return prev;
            return applyPollVoteState(
              prev,
              payload.voterKey as string,
              payload.optionId as string,
              payload.voterKey === myPresenceKey
            );
          });
        }
      })
      .on('broadcast', { event: 'poll_close' }, ({ payload }) => {
        setActivePoll((prev) => {
          if (!prev) return null;
          if (payload?.pollId && prev.id !== payload.pollId) return prev;
          return null;
        });
      })
      .on('broadcast', { event: 'sketch_stroke' }, ({ payload }) => {
        if (
          typeof payload?.x0 === 'number' &&
          typeof payload?.y0 === 'number' &&
          typeof payload?.x1 === 'number' &&
          typeof payload?.y1 === 'number'
        ) {
          drawNormalizedSegment(payload.x0, payload.y0, payload.x1, payload.y1);
        }
      })
      .on('broadcast', { event: 'sketch_clear' }, () => {
        const canvas = sketchCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      })
      .on('broadcast', { event: 'environment' }, ({ payload }) => {
        if (payload?.environment) {
          updateIrRoomRef.current(room.id, {
            environment: payload.environment as IrEnvironmentId,
            coverUrl: null,
          });
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            presenceKey: myPresenceKey,
            id: profile.id,
            name: profile.displayName,
            username: profile.username,
            avatarUrl: profile.avatarUrl,
            micMuted: true,
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [
    supabase,
    room.id,
    room.title,
    myPresenceKey,
    profile.id,
    profile.displayName,
    profile.username,
    profile.avatarUrl,
  ]);

  // Keep synced video & audio elements aligned with stageState.isPlaying and stageMuted
  useEffect(() => {
    const vEl = videoRef.current;
    if (vEl && stageState.mediaUrl) {
      vEl.muted = stageMuted;
      if (stageState.isPlaying) {
        vEl.play().catch(() => {});
      } else {
        vEl.pause();
      }
    }
    const aEl = audioRef.current;
    if (aEl && stageState.mediaUrl) {
      aEl.muted = stageMuted;
      if (stageState.isPlaying) {
        aEl.play().catch(() => {});
      } else {
        aEl.pause();
      }
    }
  }, [
    stageState.isPlaying,
    stageState.mediaUrl,
    stageState.mediaType,
    stageMuted,
  ]);

  const activeParticipants: RoomPresenceMember[] =
    presenceMembers.length > 0
      ? presenceMembers
      : [
          {
            presenceKey: myPresenceKey,
            id: profile.id,
            name: profile.displayName,
            username: profile.username,
            avatarUrl: profile.avatarUrl,
            micMuted,
          },
        ];

  const handleToggleMic = () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);
    channelRef.current?.track({
      presenceKey: myPresenceKey,
      id: profile.id,
      name: profile.displayName,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
      micMuted: nextMuted,
    });
    showToast(nextMuted ? 'Microphone muted' : 'Microphone live in room');
  };

  const handleToggleCam = async () => {
    if (!camOff) {
      if (localCamStreamRef.current) {
        localCamStreamRef.current.getTracks().forEach((t) => t.stop());
        localCamStreamRef.current = null;
      }
      if (localCamVideoRef.current) {
        localCamVideoRef.current.srcObject = null;
      }
      setCamOff(true);
      return;
    }

    setCamOff(false);
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        localCamStreamRef.current = stream;
        if (localCamVideoRef.current) {
          localCamVideoRef.current.srcObject = stream;
        }
        showToast('Camera preview active');
      } catch {
        showToast('Camera visual tile enabled (browser camera unavailable)');
      }
    }
  };

  const handleToggleFullscreen = async () => {
    const el = stageRootRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen view is restricted in this frame');
    }
  };

  const handleTriggerReaction = (kind: IrReactionKind) => {
    spawnFloatingReaction(kind, profile.displayName);
    channelRef.current?.send({
      type: 'broadcast',
      event: 'reaction',
      payload: { kind, senderName: profile.displayName },
    });
  };

  const sendRoomText = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const msg: RoomChatMessage = {
      id: `rc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: profile.displayName,
      avatarUrl: profile.avatarUrl,
      text,
      sentAt: formatNowTime(),
    };
    setRoomChat((prev) => [...prev, msg]);
    channelRef.current?.send({
      type: 'broadcast',
      event: 'chat',
      payload: msg,
    });
  };

  const handleSendRoomChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adv.allowMessages && !isHostUser && !isModerator) {
      showToast('Room messaging is restricted by the host');
      return;
    }
    const cleaned = chatInput.trim();
    if (!cleaned) return;
    if (adv.blockInappropriateContentAi && FLAGGED_CHAT_PATTERN.test(cleaned)) {
      showToast('Message held by AI content safety filter');
      return;
    }
    sendRoomText(cleaned);
    setChatInput('');
    setEmojiTrayOpen(false);
  };

  const handleLaunchPoll = () => {
    const nextPoll: LivePollState = {
      id: `poll-${Date.now()}`,
      question: `What should we queue next in ${room.title}?`,
      options: [
        { id: 'opt-1', label: '🔥 Keep Current Vibe', votes: 1 },
        { id: 'opt-2', label: '🎬 Sci-Fi Cinema Feature', votes: 0 },
        { id: 'opt-3', label: '🎧 Chill Synth Listening Set', votes: 0 },
      ],
      voterVotes: { [`seed-${room.id}`]: 'opt-1' },
      myVoteId: null,
    };
    setActivePoll(nextPoll);
    channelRef.current?.send({
      type: 'broadcast',
      event: 'poll',
      payload: nextPoll,
    });
    setPanelTab('chat');
    showToast('Live poll launched in room chat');
  };

  const handleVotePoll = (optionId: string) => {
    if (!activePoll) return;
    const pollId = activePoll.id;
    setActivePoll((prev) =>
      prev ? applyPollVoteState(prev, myPresenceKey, optionId, true) : prev
    );
    channelRef.current?.send({
      type: 'broadcast',
      event: 'poll_vote',
      payload: {
        pollId,
        voterKey: myPresenceKey,
        optionId,
      },
    });
  };

  const handleClosePoll = () => {
    const pollId = activePoll?.id;
    setActivePoll(null);
    if (pollId) {
      channelRef.current?.send({
        type: 'broadcast',
        event: 'poll_close',
        payload: { pollId },
      });
    }
  };

  const clearSketchCanvas = () => {
    const canvas = sketchCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    channelRef.current?.send({
      type: 'broadcast',
      event: 'sketch_clear',
      payload: {},
    });
  };

  const handleSelectEnvironment = (nextEnv: IrEnvironmentId) => {
    if (!canChangeEnvironment) {
      showToast('Environment changes are locked by the host');
      return;
    }
    updateIrRoom(room.id, { environment: nextEnv, coverUrl: null });
    channelRef.current?.send({
      type: 'broadcast',
      event: 'environment',
      payload: { environment: nextEnv },
    });
    showToast(`Room environment switched to ${getIrEnvironment(nextEnv).label}`);
  };

  const broadcastStage = (next: IrStageState) => {
    setStageState(next);
    channelRef.current?.send({
      type: 'broadcast',
      event: 'stage',
      payload: next,
    });
  };

  const handleUpdateStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canControlStage) {
      showToast('Stage media controls are restricted to host and moderators');
      return;
    }
    const cleanedUrl = stageUrlInput.trim();
    const ytMatch = cleanedUrl ? extractYouTubeId(cleanedUrl) : null;
    const detectedType: 'video' | 'audio' | 'youtube' = ytMatch
      ? 'youtube'
      : stageMediaTypeInput;
    const next: IrStageState = {
      label: stageLabelInput.trim() || room.title,
      mediaUrl: cleanedUrl,
      mediaType: detectedType,
      isPlaying: Boolean(cleanedUrl),
    };
    broadcastStage(next);
    setSettingsModalOpen(false);
    showToast('Stage media synced for everyone in the room');
  };

  const handleCopyInviteLink = () => {
    const inviteUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?ir=${room.id}`
        : `https://blip.app/ir/${room.id}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl).catch(() => {});
    }
    setCopiedInvite(true);
    showToast('Room invite link copied');
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleShareRoomToFeed = () => {
    createPost({
      mediaType: 'text',
      mediaUrl: null,
      caption: `Come hang out live in "${room.title}" (${channelLabel}) — ${room.description}`,
      hashtags: ['ir', room.category, 'live'],
      audience: room.roomType === 'private' ? 'followers' : 'public',
      irRoomId: room.id,
    });
    setActiveSection('home');
    showToast('Shared live IR invite to Home Feed');
  };

  const youtubeStageId = stageState.mediaUrl
    ? extractYouTubeId(stageState.mediaUrl)
    : null;
  const resolvedMediaType: 'video' | 'audio' | 'youtube' = youtubeStageId
    ? 'youtube'
    : stageState.mediaType ||
      (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(stageState.mediaUrl) ||
      stageState.mediaUrl.includes('cdnt-preview.dzcdn.net')
        ? 'audio'
        : 'video');

  const liveParticipantCount = Math.max(
    room.participantCount,
    activeParticipants.length
  );

  return (
    <div
      ref={stageRootRef}
      className={cn(
        'max-w-[1320px] mx-auto space-y-3.5 text-white',
        isFullscreen && 'bg-[#070311] p-4 sm:p-6 min-h-screen'
      )}
    >
      {/* Top Room Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-purple-500/25">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to IR spaces"
            className="h-9 w-9 rounded-xl border border-purple-500/35 bg-[#120926] flex items-center justify-center text-purple-200 hover:bg-purple-600/25 hover:border-purple-400 transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative h-11 w-16 rounded-lg overflow-hidden border border-purple-400/45 shrink-0 hidden sm:block">
            <ResilientImage
              src={backdropImage}
              alt={room.title}
              fill
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                {room.title}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-md border border-purple-400/35 bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase text-purple-200 whitespace-nowrap">
                {room.roomType === 'private' ? (
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                ) : (
                  <Globe2 className="h-2.5 w-2.5" aria-hidden="true" />
                )}
                <span>{room.roomType} room</span>
              </span>
            </div>
            <p className="text-xs text-purple-200/75 truncate max-w-md">
              {room.description || `${channelLabel} · Live Spatial Stage`}
            </p>
          </div>
        </div>

        {/* Host Lockup & Header Controls */}
        <div className="flex items-center gap-3 ml-auto">
          <div className="hidden md:flex items-center gap-2.5 pr-3 border-r border-purple-500/25">
            <div className="relative">
              <UserAvatar
                src={
                  room.hostUsername === profile.username
                    ? profile.avatarUrl
                    : null
                }
                name={room.hostName}
                size="sm"
                className="ring-2 ring-purple-500/50"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#070311]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {room.hostName}
              </p>
              <p className="text-[11px] text-purple-300/75">Host</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInviteModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(147,51,234,0.4)] hover:brightness-110 transition-all whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Invite</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStageLabelInput(stageState.label);
              setStageUrlInput(stageState.mediaUrl);
              setStageMediaTypeInput(stageState.mediaType || 'video');
              setSettingsModalOpen(true);
            }}
            aria-label="Room settings & stage media"
            className="h-9 w-9 rounded-xl border border-purple-500/35 bg-[#120926] flex items-center justify-center text-purple-200 hover:bg-purple-500/20 hover:border-purple-400 transition-colors"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="h-9 w-9 rounded-xl border border-purple-500/35 bg-[#120926] flex items-center justify-center text-purple-200 hover:bg-purple-500/20 hover:border-purple-400 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Theater Stage + Interactive 3-Tab Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Theater Canvas */}
        <div className="xl:col-span-8 relative min-h-[500px] sm:min-h-[560px] rounded-2xl border border-purple-500/45 bg-[#090414] overflow-hidden flex flex-col justify-between shadow-[0_0_50px_rgba(139,92,246,0.22)]">
          {/* Room Environment Backdrop */}
          <ResilientImage
            src={backdropImage}
            alt={room.title}
            fill
            className="h-full w-full object-cover opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(60% 55% at 50% 42%, rgba(124, 58, 237, 0.14) 0%, rgba(9, 4, 20, 0.72) 100%)',
            }}
          />

          {/* Top Floating HUD */}
          <div className="relative z-20 p-4 flex items-start justify-between gap-3">
            {/* Floating Now Playing Bar */}
            <div className="rounded-xl border border-purple-400/35 bg-[#120826]/85 backdrop-blur-md px-3.5 py-2.5 flex items-center gap-3 shadow-lg max-w-[85%]">
              <button
                type="button"
                onClick={() => {
                  if (!canControlStage) {
                    showToast('Stage controls are locked by the host');
                    return;
                  }
                  if (stageState.mediaUrl) {
                    broadcastStage({
                      ...stageState,
                      isPlaying: !stageState.isPlaying,
                    });
                  } else {
                    setPanelTab('activities');
                    showToast('Load a stream, video, or track in Activities');
                  }
                }}
                aria-label={
                  stageState.isPlaying ? 'Pause stage playback' : 'Play stage'
                }
                className="h-8 w-8 rounded-full bg-white text-[#120826] flex items-center justify-center hover:scale-105 transition-transform shrink-0"
              >
                {stageState.isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Play
                    className="h-3.5 w-3.5 fill-current ml-0.5"
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => setPanelTab('activities')}
                className="min-w-0 text-left"
              >
                <p className="text-[10px] font-medium text-purple-200/80 leading-tight">
                  Now Playing:
                </p>
                <p className="text-xs font-bold text-white truncate max-w-[230px] sm:max-w-xs">
                  {stageState.label}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                  <AudioLines className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {stageState.mediaUrl
                      ? 'Synced for everyone'
                      : 'Ambient theater ready'}
                  </span>
                </p>
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label="Toggle stage fullscreen"
              className="h-9 w-9 rounded-xl border border-purple-400/35 bg-[#120826]/80 backdrop-blur-md flex items-center justify-center text-white hover:bg-purple-600/40 transition-colors shrink-0"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Center Theater Screen */}
          <div className="relative z-10 px-4 sm:px-10 my-auto flex items-center justify-center">
            {stageState.mediaUrl ? (
              <div className="w-full max-w-[680px] aspect-video rounded-xl overflow-hidden border border-purple-400/50 bg-black shadow-[0_0_45px_rgba(147,51,234,0.45)] relative">
                {resolvedMediaType === 'youtube' && youtubeStageId ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${youtubeStageId}?autoplay=${
                      stageState.isPlaying ? 1 : 0
                    }&mute=${stageMuted ? 1 : 0}&rel=0&modestbranding=1`}
                    title={stageState.label}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : resolvedMediaType === 'audio' ? (
                  <div className="h-full w-full bg-gradient-to-br from-[#1f0d3e] via-[#120828] to-[#081326] flex flex-col items-center justify-center p-6 text-center">
                    <div
                      className={cn(
                        'h-20 w-20 rounded-2xl bg-gradient-to-br from-fuchsia-600 via-purple-600 to-cyan-500 flex items-center justify-center shadow-xl shadow-purple-900/60 mb-3',
                        stageState.isPlaying &&
                          !prefersReducedMotion &&
                          'animate-pulse'
                      )}
                    >
                      <Disc3
                        className={cn(
                          'h-10 w-10 text-white',
                          stageState.isPlaying &&
                            !prefersReducedMotion &&
                            'animate-spin'
                        )}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-display text-sm sm:text-base font-bold text-white max-w-md truncate mb-3">
                      {stageState.label}
                    </p>
                    {failedStageMediaUrl === stageState.mediaUrl ? (
                      <p className="text-xs text-rose-300">
                        Audio stream could not be loaded. Try updating the stage URL.
                      </p>
                    ) : (
                      <audio
                        key={stageState.mediaUrl}
                        ref={audioRef}
                        src={stageState.mediaUrl}
                        controls
                        muted={stageMuted}
                        autoPlay={stageState.isPlaying}
                        onError={() =>
                          setFailedStageMediaUrl(stageState.mediaUrl)
                        }
                        className="w-full max-w-md h-9"
                      />
                    )}
                  </div>
                ) : failedStageMediaUrl === stageState.mediaUrl ? (
                  <div className="h-full w-full bg-black/90 flex flex-col items-center justify-center p-6 text-center space-y-1.5">
                    <VideoOff className="h-7 w-7 text-purple-400" aria-hidden="true" />
                    <p className="font-display text-sm font-semibold text-white">
                      Stage video unavailable
                    </p>
                    <p className="text-xs text-purple-200/75 max-w-sm">
                      Check the stream URL or switch to another preset in Activities.
                    </p>
                  </div>
                ) : (
                  <video
                    key={stageState.mediaUrl}
                    ref={videoRef}
                    src={stageState.mediaUrl}
                    controls
                    muted={stageMuted}
                    autoPlay={stageState.isPlaying}
                    playsInline
                    onError={() => setFailedStageMediaUrl(stageState.mediaUrl)}
                    className="h-full w-full object-cover bg-black"
                  />
                )}
              </div>
            ) : (
              <div className="text-center py-6 pointer-events-none select-none">
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-purple-200/75 drop-shadow">
                  BLIP IR · {envMeta.label}
                </p>
                <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-white/95 drop-shadow-lg">
                  {room.title}
                </p>
              </div>
            )}
          </div>

          {/* Optional Stage Screen Drawing Overlay */}
          {adv.enableScreenDrawing && sketchActive ? (
            <canvas
              ref={sketchCanvasRef}
              width={900}
              height={520}
              onPointerDown={(e) => {
                const canvas = sketchCanvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                lastSketchPointRef.current = { x: nx, y: ny };
                setIsDrawing(true);
              }}
              onPointerMove={(e) => {
                if (!isDrawing) return;
                const canvas = sketchCanvasRef.current;
                const prev = lastSketchPointRef.current;
                if (!canvas || !prev) return;
                const rect = canvas.getBoundingClientRect();
                const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                drawNormalizedSegment(prev.x, prev.y, nx, ny);
                channelRef.current?.send({
                  type: 'broadcast',
                  event: 'sketch_stroke',
                  payload: { x0: prev.x, y0: prev.y, x1: nx, y1: ny },
                });
                lastSketchPointRef.current = { x: nx, y: ny };
              }}
              onPointerUp={() => {
                setIsDrawing(false);
                lastSketchPointRef.current = null;
              }}
              onPointerCancel={() => {
                setIsDrawing(false);
                lastSketchPointRef.current = null;
              }}
              onPointerLeave={() => {
                setIsDrawing(false);
                lastSketchPointRef.current = null;
              }}
              className="absolute inset-0 z-30 h-full w-full cursor-crosshair touch-none"
            />
          ) : null}

          {/* Floating Live Reactions Layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden z-20"
          >
            <AnimatePresence>
              {floatingReactions.map((rx) => {
                const meta =
                  REACTION_ITEMS.find((r) => r.kind === rx.kind) ??
                  REACTION_ITEMS[0];
                const Icon = meta.icon;
                return (
                  <motion.div
                    key={rx.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0.9, y: -20 }
                        : { opacity: 0, y: 0, scale: 0.65 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 0, y: -40 }
                        : { opacity: [0, 1, 1, 0], y: -240, scale: [0.7, 1.15, 1] }
                    }
                    exit={{ opacity: 0 }}
                    transition={{ duration: 2.0, ease: [0.16, 1, 0.3, 1] }}
                    style={{ left: `${rx.offsetX}%`, bottom: '24%' }}
                    className="absolute flex flex-col items-center gap-1"
                  >
                    <div
                      className={cn(
                        'h-10 w-10 rounded-full bg-gradient-to-br p-[1.5px] shadow-lg shadow-purple-950/60',
                        meta.colorClass
                      )}
                    >
                      <div className="h-full w-full rounded-full bg-[#130c29]/90 flex items-center justify-center">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-white/90 drop-shadow">
                      {rx.senderName}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Bottom Participant Tiles Strip */}
          <div className="relative z-20 p-3.5 pt-8 bg-gradient-to-t from-[#080312] via-[#080312]/70 to-transparent">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {activeParticipants.slice(0, 5).map((member) => {
                const isMe = member.presenceKey === myPresenceKey;
                const isHost =
                  member.username.toLowerCase() ===
                  room.hostUsername.toLowerCase();
                const isSpeaking = !member.micMuted;
                const showLiveCam = isMe && !camOff;

                return (
                  <div
                    key={member.presenceKey}
                    className={cn(
                      'relative aspect-[4/4.2] rounded-xl overflow-hidden border bg-[#120926] transition-all',
                      isHost || isSpeaking
                        ? 'border-purple-400 shadow-[0_0_22px_rgba(168,85,247,0.45)]'
                        : 'border-white/15'
                    )}
                  >
                    {showLiveCam ? (
                      <video
                        ref={attachLocalCamRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-cover scale-x-[-1]"
                      />
                    ) : member.avatarUrl ? (
                      <ResilientImage
                        src={member.avatarUrl}
                        alt={member.name}
                        fill
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-purple-900/65 via-[#180c34] to-[#0b0618] flex items-center justify-center">
                        <UserAvatar
                          src={null}
                          name={member.name}
                          size="lg"
                          className="ring-2 ring-purple-400/40"
                        />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/35" />

                    {/* Top-left Crown / Mic */}
                    <div className="absolute top-2 left-2">
                      {isHost ? (
                        <span className="h-6 w-6 rounded-md bg-purple-600 text-white flex items-center justify-center shadow">
                          <Crown className="h-3 w-3" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="h-6 w-6 rounded-md bg-black/55 border border-white/10 text-purple-200 flex items-center justify-center">
                          {member.micMuted ? (
                            <MicOff className="h-3 w-3 text-slate-300" />
                          ) : (
                            <Mic className="h-3 w-3 text-emerald-400" />
                          )}
                        </span>
                      )}
                    </div>

                    {/* Top-right Audio Activity / Mute */}
                    <div className="absolute top-2 right-2">
                      {isSpeaking ? (
                        <span className="h-6 w-6 rounded-md bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white flex items-center justify-center shadow">
                          <AudioLines className="h-3 w-3" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="h-6 w-6 rounded-md bg-black/55 border border-white/10 text-slate-300 flex items-center justify-center">
                          <MicOff className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>

                    {/* Bottom Name + Online Dot */}
                    <div className="absolute inset-x-0 bottom-0 px-2.5 py-2 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                      <span className="text-[11px] font-semibold text-white truncate">
                        {member.name}
                        {isMe ? ' (You)' : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 3-Tab Room Panel */}
        <aside className="xl:col-span-4 rounded-2xl border border-purple-500/35 bg-[#110822]/95 flex flex-col h-[500px] sm:h-[560px] overflow-hidden shadow-[0_0_35px_rgba(124,58,237,0.14)]">
          {/* Chat / People / Activities Tabs */}
          <div className="grid grid-cols-3 border-b border-purple-500/20 bg-[#150b2b]">
            {(
              [
                { id: 'chat', label: 'Chat', icon: MessageSquare },
                { id: 'people', label: 'People', icon: Users },
                { id: 'activities', label: 'Activities', icon: Zap },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = panelTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPanelTab(tab.id)}
                  className={cn(
                    'py-3 px-2 flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap',
                    active
                      ? 'border-purple-400 text-white bg-purple-600/15'
                      : 'border-transparent text-purple-200/70 hover:text-white'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {panelTab === 'chat' ? (
            <>
              {/* X in room + avatar strip */}
              <div className="px-4 py-3 border-b border-purple-500/15 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-purple-100">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <Users className="h-3.5 w-3.5 text-purple-300" />
                    {liveParticipantCount} in room
                  </span>
                  <span className="text-[11px] font-medium text-purple-300/75">
                    {supabase ? 'Realtime synced' : 'Live stage'}
                  </span>
                </div>

                <div className="flex items-center">
                  <div className="flex -space-x-2">
                    {activeParticipants.slice(0, 7).map((member) => (
                      <UserAvatar
                        key={member.presenceKey}
                        src={member.avatarUrl}
                        name={member.name}
                        size="xs"
                        className="ring-2 ring-[#110822]"
                      />
                    ))}
                  </div>
                  {liveParticipantCount > 7 ? (
                    <span className="ml-1.5 rounded-full bg-purple-600/40 border border-purple-400/40 px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-white">
                      +{liveParticipantCount - 7}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Interactive Live Poll Card (when active) */}
              {activePoll ? (
                <div className="mx-3.5 mt-3 rounded-xl border border-purple-400/40 bg-gradient-to-br from-purple-950/75 to-[#160b2e] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">
                      {activePoll.question}
                    </p>
                    <button
                      type="button"
                      onClick={handleClosePoll}
                      aria-label="Close poll"
                      className="text-purple-300 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activePoll.options.map((opt) => {
                      const totalVotes = Math.max(
                        1,
                        activePoll.options.reduce((s, o) => s + o.votes, 0)
                      );
                      const pct = Math.round((opt.votes / totalVotes) * 100);
                      const chosen = activePoll.myVoteId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVotePoll(opt.id)}
                          className={cn(
                            'relative w-full rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium overflow-hidden transition-colors',
                            chosen
                              ? 'border-purple-400 text-white'
                              : 'border-purple-500/25 text-purple-100 hover:border-purple-400/60'
                          )}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-purple-600/35 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span>{opt.label}</span>
                            <span className="font-mono-tabular font-semibold">
                              {pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Message Stream */}
              <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5">
                {roomChat.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 flex items-start gap-2.5"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        src={m.avatarUrl ?? null}
                        name={m.sender}
                        size="xs"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-1 ring-[#110822]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-white">
                          {m.sender}
                        </span>
                        <span className="text-[10px] text-purple-300/60">
                          {m.sentAt}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-purple-100/90 leading-relaxed break-words">
                        {m.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Emoji Bar + Message Input */}
              <div className="p-3 border-t border-purple-500/20 space-y-2 bg-[#140a28]">
                {emojiTrayOpen ? (
                  <div className="flex items-center gap-1.5 pb-1">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setChatInput((prev) => `${prev}${emoji}`)}
                        className="h-8 w-8 rounded-lg bg-white/[0.06] hover:bg-purple-500/25 text-sm flex items-center justify-center transition-colors"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                ) : null}

                <form
                  onSubmit={handleSendRoomChat}
                  className="flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#1b1035] px-2.5 py-1.5 focus-within:border-purple-400"
                >
                  <button
                    type="button"
                    onClick={() => setEmojiTrayOpen((v) => !v)}
                    aria-label="Toggle quick emojis"
                    disabled={!adv.allowMessages && !isHostUser}
                    className="p-1.5 rounded-lg text-purple-300 hover:bg-purple-500/20 transition-colors disabled:opacity-40"
                  >
                    <Smile className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <input
                    type="text"
                    value={chatInput}
                    disabled={!adv.allowMessages && !isHostUser}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      adv.allowMessages || isHostUser
                        ? 'Type a message...'
                        : 'Messaging restricted by host'
                    }
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-purple-300/50 focus:outline-none disabled:opacity-50"
                  />

                  <button
                    type="submit"
                    disabled={
                      !chatInput.trim() || (!adv.allowMessages && !isHostUser)
                    }
                    aria-label="Send message"
                    className="h-8 w-8 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white flex items-center justify-center hover:brightness-110 disabled:opacity-40 transition-all shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </>
          ) : null}

          {panelTab === 'people' ? (
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              <div className="flex items-center justify-between text-xs text-purple-200/80">
                <span className="font-mono-tabular font-semibold">
                  {liveParticipantCount} / {(room.capacity ?? 100).toLocaleString()} seats
                </span>
                <span className="capitalize">
                  Mode: {room.participationMode ?? 'camera'}
                </span>
              </div>

              <div className="space-y-2">
                {activeParticipants.map((member) => {
                  const isHost =
                    member.username.toLowerCase() ===
                    room.hostUsername.toLowerCase();
                  return (
                    <div
                      key={member.presenceKey}
                      className="rounded-xl border border-purple-500/20 bg-white/[0.03] px-3 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          src={member.avatarUrl}
                          name={member.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                            <span>{member.name}</span>
                            {isHost ? (
                              <Crown
                                className="h-3 w-3 text-amber-400 shrink-0"
                                aria-hidden="true"
                              />
                            ) : null}
                          </p>
                          <p className="text-[11px] text-purple-300/70 truncate">
                            @{member.username}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'text-[11px] font-medium px-2 py-1 rounded-lg',
                          member.micMuted
                            ? 'bg-white/[0.06] text-purple-200/70'
                            : 'bg-emerald-500/20 text-emerald-300'
                        )}
                      >
                        {member.micMuted ? 'Muted' : 'Mic Live'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-purple-400/40 bg-purple-600/20 py-2.5 text-xs font-semibold text-white hover:bg-purple-600/35 transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Invite Friends to Room</span>
              </button>
            </div>
          ) : null}

          {panelTab === 'activities' ? (
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              <form
                onSubmit={handleUpdateStage}
                className="rounded-xl border border-purple-500/25 bg-white/[0.03] p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-xs font-semibold text-white">
                    Synced Theater Screen
                  </h4>
                  {!canControlStage ? (
                    <span className="text-[10px] font-medium text-amber-300">
                      Host / mod only
                    </span>
                  ) : null}
                </div>
                <select
                  value={stageMediaTypeInput}
                  disabled={!canControlStage}
                  onChange={(e) =>
                    setStageMediaTypeInput(
                      e.target.value as 'video' | 'audio' | 'youtube'
                    )
                  }
                  aria-label="Stage media type"
                  className="w-full rounded-xl border border-purple-500/30 bg-[#191033] px-3 py-2 text-xs text-white focus:border-purple-400 focus:outline-none disabled:opacity-50"
                >
                  <option value="video">Video / Stream URL</option>
                  <option value="audio">Audio / Track URL</option>
                  <option value="youtube">YouTube Watch Link</option>
                </select>
                <input
                  type="text"
                  value={stageLabelInput}
                  disabled={!canControlStage}
                  onChange={(e) => setStageLabelInput(e.target.value)}
                  placeholder="Now playing title..."
                  className="w-full rounded-xl border border-purple-500/30 bg-[#191033] px-3 py-2 text-xs text-white placeholder:text-purple-300/45 focus:border-purple-400 focus:outline-none disabled:opacity-50"
                />
                <input
                  type="url"
                  value={stageUrlInput}
                  disabled={!canControlStage}
                  onChange={(e) => setStageUrlInput(e.target.value)}
                  placeholder="https://... MP4, MP3, or YouTube"
                  className="w-full rounded-xl border border-purple-500/30 bg-[#191033] px-3 py-2 text-xs text-white placeholder:text-purple-300/45 focus:border-purple-400 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!canControlStage}
                  className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all disabled:opacity-45"
                >
                  Sync to Theater Screen
                </button>
              </form>

              {/* Quick One-Click Cinema / Audio Presets */}
              <div className="rounded-xl border border-purple-500/25 bg-white/[0.03] p-3.5 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-300/80">
                  Quick Theater Presets
                </p>
                {QUICK_STAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={!canControlStage}
                    onClick={() => {
                      if (!canControlStage) return;
                      setStageLabelInput(preset.label);
                      setStageUrlInput(preset.mediaUrl);
                      setStageMediaTypeInput(preset.mediaType);
                      broadcastStage({
                        label: preset.label,
                        mediaUrl: preset.mediaUrl,
                        mediaType: preset.mediaType,
                        isPlaying: true,
                      });
                      showToast(`Now playing: ${preset.label}`);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-lg border border-purple-500/25 bg-[#191033] px-3 py-2 text-left text-xs font-medium text-purple-100 hover:border-purple-400 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span className="truncate">{preset.label}</span>
                    <Play className="h-3 w-3 text-purple-300 shrink-0" />
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {adv.enableLivePolls ? (
                  <button
                    type="button"
                    onClick={handleLaunchPoll}
                    className="w-full rounded-xl border border-purple-500/30 bg-purple-600/15 px-3.5 py-2.5 text-left text-xs font-semibold text-purple-100 hover:bg-purple-600/25 transition-colors"
                  >
                    Launch Interactive Live Poll
                  </button>
                ) : null}

                {adv.enableScreenDrawing ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSketchActive((v) => !v)}
                      className={cn(
                        'flex-1 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors',
                        sketchActive
                          ? 'border-fuchsia-400 bg-fuchsia-600/30 text-white'
                          : 'border-purple-500/30 bg-white/[0.04] text-purple-100 hover:bg-white/[0.08]'
                      )}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {sketchActive ? 'Stop Drawing' : 'Draw on Stage'}
                      </span>
                    </button>
                    {sketchActive ? (
                      <button
                        type="button"
                        onClick={clearSketchCanvas}
                        aria-label="Clear stage drawing"
                        className="rounded-xl border border-purple-500/30 bg-white/[0.04] px-3 py-2 text-xs text-purple-200 hover:bg-rose-600/25"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {adv.enableVirtualGifts ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleTriggerReaction('party');
                      sendRoomText(
                        `🎁 Sent a Virtual Spotlight Gift to @${room.hostUsername}!`
                      );
                      setPanelTab('chat');
                    }}
                    className="w-full flex items-center gap-2 rounded-xl border border-fuchsia-500/35 bg-fuchsia-600/15 px-3.5 py-2.5 text-left text-xs font-semibold text-fuchsia-100 hover:bg-fuchsia-600/25 transition-colors"
                  >
                    <Gift className="h-3.5 w-3.5 text-fuchsia-300" />
                    <span>Send Virtual Stage Gift</span>
                  </button>
                ) : null}

                {adv.useAiCopilot ? (
                  <button
                    type="button"
                    disabled={copilotLoading}
                    onClick={async () => {
                      setCopilotLoading(true);
                      try {
                        const res = await fetch('/api/gemini/assist', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'ir_copilot',
                            text: `${room.title} — ${room.description || channelLabel}`,
                            worldName: room.title,
                          }),
                        });
                        const data = (await res.json()) as {
                          polishedText?: string;
                          error?: string;
                        };
                        if (!res.ok || !data.polishedText) {
                          throw new Error(
                            data.error || 'IR Copilot is unavailable right now.'
                          );
                        }
                        sendRoomText(`✨ IR Copilot: ${data.polishedText}`);
                        setPanelTab('chat');
                      } catch (err) {
                        showToast(
                          err instanceof Error
                            ? err.message
                            : 'Unable to run IR Copilot.'
                        );
                      } finally {
                        setCopilotLoading(false);
                      }
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-purple-400/40 bg-gradient-to-r from-violet-600/25 to-fuchsia-600/25 px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:brightness-110 transition-all disabled:opacity-60"
                  >
                    <span className="inline-flex items-center gap-2">
                      {copilotLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-300" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" />
                      )}
                      <span>
                        {copilotLoading
                          ? 'IR Copilot thinking...'
                          : 'Ask IR Copilot for Topic Spark'}
                      </span>
                    </span>
                    <span className="text-[9px] uppercase tracking-wider font-bold text-purple-200">
                      Beta
                    </span>
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={!canControlStage}
                  onClick={() => {
                    if (!canControlStage) {
                      showToast('Stage resync is restricted by the host');
                      return;
                    }
                    broadcastStage({ ...stageState });
                    showToast('Stage playback state resynced for everyone');
                  }}
                  className="w-full rounded-xl border border-purple-500/30 bg-white/[0.04] px-3.5 py-2.5 text-left text-xs font-semibold text-purple-100 hover:bg-white/[0.08] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Force Resync Stage Playback
                </button>
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      {/* Bottom Control Dock */}
      <footer className="rounded-2xl border border-purple-500/25 bg-[#0e071e]/95 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left Media Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleCam}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap',
              camOff
                ? 'border-purple-500/30 bg-[#170e2e] text-purple-100 hover:border-purple-400/60'
                : 'border-cyan-400/60 bg-cyan-600/30 text-white shadow-[0_0_18px_rgba(6,182,212,0.3)]'
            )}
          >
            {camOff ? (
              <VideoOff className="h-4 w-4 text-purple-300" aria-hidden="true" />
            ) : (
              <Video className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            )}
            <span>Camera</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMic}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap',
              micMuted
                ? 'border-purple-500/30 bg-[#170e2e] text-purple-100 hover:border-purple-400/60'
                : 'border-purple-400 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-[0_0_20px_rgba(147,51,234,0.4)]'
            )}
          >
            {micMuted ? (
              <MicOff className="h-4 w-4 text-purple-300" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4 text-white" aria-hidden="true" />
            )}
            <span>Mic</span>
          </button>

          <button
            type="button"
            onClick={() => setStageMuted((m) => !m)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap',
              stageMuted
                ? 'border-rose-500/40 bg-rose-950/35 text-rose-200'
                : 'border-purple-500/30 bg-[#170e2e] text-purple-100 hover:border-purple-400/60'
            )}
          >
            {stageMuted ? (
              <VolumeX className="h-4 w-4 text-rose-300" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-purple-300" aria-hidden="true" />
            )}
            <span>{stageMuted ? 'Muted' : 'Audio'}</span>
          </button>
        </div>

        {/* Center Floating Reaction Burst Bar */}
        <div
          className="flex items-center gap-2 flex-wrap"
          role="group"
          aria-label="Send live reaction"
        >
          {REACTION_ITEMS.map((item) => {
            const Icon = item.icon;
            const reactionsAllowed = adv.allowReactions || isHostUser;
            return (
              <motion.button
                key={item.kind}
                type="button"
                whileTap={reactionsAllowed ? { scale: 0.86 } : undefined}
                onClick={() => {
                  if (!reactionsAllowed) {
                    showToast('Reactions are disabled by the room host');
                    return;
                  }
                  handleTriggerReaction(item.kind);
                }}
                title={
                  reactionsAllowed
                    ? `Send ${item.label} burst`
                    : 'Reactions disabled by host'
                }
                aria-label={`Send ${item.label} reaction`}
                className={cn(
                  'h-10 w-10 rounded-full border border-purple-500/35 bg-[#170e2e] flex items-center justify-center transition-colors shadow-sm',
                  reactionsAllowed
                    ? 'hover:border-purple-400 hover:bg-purple-600/25'
                    : 'opacity-45 cursor-not-allowed'
                )}
              >
                <Icon
                  className={cn('h-4 w-4', item.iconColor)}
                  aria-hidden="true"
                />
              </motion.button>
            );
          })}
        </div>

        {/* Right Share & Leave Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleShareRoomToFeed}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#170e2e] px-4 py-2 text-xs font-semibold text-purple-100 hover:bg-purple-500/20 hover:border-purple-400 transition-colors whitespace-nowrap"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/50 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-600 hover:text-white transition-colors whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Leave Room</span>
          </button>
        </div>
      </footer>

      {/* Invite Modal */}
      {inviteModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setInviteModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-purple-500/40 bg-[#120926] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                Invite Friends to {room.title}
              </h3>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="p-1.5 rounded-lg text-purple-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-purple-200/80">
              Share this room invite link or publish a live invitation straight to your BLIP Home Feed.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/?ir=${room.id}`
                    : `https://blip.app/ir/${room.id}`
                }
                className="flex-1 rounded-xl border border-purple-500/30 bg-[#1a1033] px-3 py-2 text-xs text-purple-100"
              />
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap"
              >
                {copiedInvite ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedInvite ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setInviteModalOpen(false);
                  handleShareRoomToFeed();
                }}
                className="rounded-xl border border-purple-400/40 bg-purple-600/25 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-600/40"
              >
                Post Live Invite to Feed
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Room Settings & Stage Media Modal */}
      {settingsModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setSettingsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-purple-500/40 bg-[#120926] overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-purple-500/20 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                Room &amp; Stage Settings
              </h3>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="p-1.5 rounded-lg text-purple-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleUpdateStage}
              className="p-5 space-y-4 max-h-[82vh] overflow-y-auto"
            >
              {/* Live Environment Switcher */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-purple-200">
                    Stage Environment Backdrop
                  </label>
                  {!canChangeEnvironment ? (
                    <span className="text-[10px] font-medium text-amber-300">
                      Locked by host
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {IR_ENVIRONMENTS.map((env) => {
                    const selected = envMeta.id === env.id;
                    return (
                      <button
                        key={env.id}
                        type="button"
                        disabled={!canChangeEnvironment}
                        onClick={() => handleSelectEnvironment(env.id)}
                        className={cn(
                          'relative h-16 rounded-xl overflow-hidden border text-left transition-all disabled:opacity-50',
                          selected
                            ? 'border-purple-400 ring-2 ring-purple-500/50'
                            : 'border-purple-500/25 hover:border-purple-400/60'
                        )}
                      >
                        <ResilientImage
                          src={env.image}
                          alt={env.label}
                          fill
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                        <span className="relative z-10 flex h-full items-end p-2 text-[11px] font-semibold text-white truncate">
                          {env.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-medium text-purple-200">
                    Media Format
                  </label>
                  {!canControlStage ? (
                    <span className="text-[10px] font-medium text-amber-300">
                      Host / mod only
                    </span>
                  ) : null}
                </div>
                <select
                  value={stageMediaTypeInput}
                  disabled={!canControlStage}
                  onChange={(e) =>
                    setStageMediaTypeInput(
                      e.target.value as 'video' | 'audio' | 'youtube'
                    )
                  }
                  className="w-full rounded-xl border border-purple-500/30 bg-[#1a1033] px-3 py-2.5 text-xs text-white focus:border-purple-400 focus:outline-none disabled:opacity-50"
                >
                  <option value="video">Video / MP4 Stream</option>
                  <option value="audio">Audio / Listening Track</option>
                  <option value="youtube">YouTube Watch Link</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1.5">
                  Now Playing Title
                </label>
                <input
                  type="text"
                  value={stageLabelInput}
                  disabled={!canControlStage}
                  onChange={(e) => setStageLabelInput(e.target.value)}
                  placeholder="Now playing / Topic title..."
                  className="w-full rounded-xl border border-purple-500/30 bg-[#1a1033] px-3.5 py-2.5 text-xs text-white focus:border-purple-400 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1.5">
                  Media URL
                </label>
                <input
                  type="url"
                  value={stageUrlInput}
                  disabled={!canControlStage}
                  onChange={(e) => setStageUrlInput(e.target.value)}
                  placeholder="https://... MP4, MP3, or YouTube URL"
                  className="w-full rounded-xl border border-purple-500/30 bg-[#1a1033] px-3.5 py-2.5 text-xs text-white focus:border-purple-400 focus:outline-none disabled:opacity-50"
                />
              </div>

              {/* Configured Advanced Rules Summary */}
              <div className="rounded-xl border border-purple-500/25 bg-[#191033]/80 p-3.5 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-purple-200">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>Active Room Governance</span>
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-purple-200/80">
                  <span>
                    Moderation: {adv.enableModerationTools ? 'Enabled' : 'Off'}
                  </span>
                  <span>
                    AI Filter:{' '}
                    {adv.blockInappropriateContentAi ? 'Active' : 'Off'}
                  </span>
                  <span>
                    Waiting Room: {adv.enableWaitingRoom ? 'Enabled' : 'Off'}
                  </span>
                  <span>
                    Time Limit:{' '}
                    {adv.timeLimitMinutes
                      ? `${adv.timeLimitMinutes} min`
                      : 'Unlimited'}
                  </span>
                  <span>
                    Recording: {adv.allowRecording ? 'Allowed' : 'Disabled'}
                  </span>
                  <span>
                    Moderators: {adv.moderators.length} assigned
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsModalOpen(false)}
                  className="rounded-xl border border-purple-500/30 px-4 py-2 text-xs font-semibold text-purple-200 hover:bg-white/5"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={!canControlStage}
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-45"
                >
                  Update &amp; Sync Stage
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
