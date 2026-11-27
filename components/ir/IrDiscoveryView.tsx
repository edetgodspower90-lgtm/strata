'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Coffee,
  Film,
  Gamepad2,
  Globe2,
  Lock,
  MessageSquare,
  Music,
  Plus,
  Radio,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { ResilientImage } from '@/components/ui/ResilientImage';
import { IrLiveStage } from './IrLiveStage';
import { CreateIrRoomView } from './CreateIrRoomView';
import { getIrEnvironment } from '@/lib/ir-environments';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import type { IrCategory, IrRoomType } from '@/types/blip';
import { cn } from '@/lib/utils';

const IR_CHANNELS: {
  id: IrCategory;
  label: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  cardGradient: string;
  iconGradient: string;
  borderAccent: string;
}[] = [
  {
    id: 'movies',
    label: 'IR Movies',
    tagline: 'Synchronized cinema watch parties & director breakdowns',
    icon: Film,
    cardGradient: 'from-purple-600/20 via-fuchsia-600/12 to-indigo-900/10',
    iconGradient: 'from-fuchsia-600 to-purple-600',
    borderAccent: 'border-fuchsia-500/30',
  },
  {
    id: 'gaming',
    label: 'IR Gaming',
    tagline: 'Co-op lobbies, spatial arenas, and live play sessions',
    icon: Gamepad2,
    cardGradient: 'from-emerald-500/20 via-cyan-600/12 to-violet-900/10',
    iconGradient: 'from-emerald-500 to-cyan-500',
    borderAccent: 'border-emerald-500/30',
  },
  {
    id: 'music',
    label: 'IR Music',
    tagline: 'Listening rooms, stems, and live spatial audio sets',
    icon: Music,
    cardGradient: 'from-rose-500/20 via-fuchsia-600/14 to-violet-900/10',
    iconGradient: 'from-rose-500 to-fuchsia-600',
    borderAccent: 'border-rose-500/30',
  },
  {
    id: 'hangout',
    label: 'IR Hangout',
    tagline: 'Ambient lounges for casual voice and presence',
    icon: Coffee,
    cardGradient: 'from-violet-600/20 via-indigo-600/12 to-sky-600/10',
    iconGradient: 'from-violet-600 to-indigo-500',
    borderAccent: 'border-violet-500/30',
  },
  {
    id: 'discuss',
    label: 'IR Discuss',
    tagline: 'Structured roundtables, salons, and live Q&A',
    icon: MessageSquare,
    cardGradient: 'from-sky-500/20 via-indigo-600/12 to-purple-900/10',
    iconGradient: 'from-sky-500 to-indigo-600',
    borderAccent: 'border-sky-500/30',
  },
  {
    id: 'learn',
    label: 'IR Learn',
    tagline: 'Workshops, study rooms, and collaborative labs',
    icon: BookOpen,
    cardGradient: 'from-amber-500/20 via-violet-600/12 to-indigo-900/10',
    iconGradient: 'from-amber-500 to-violet-600',
    borderAccent: 'border-amber-500/30',
  },
];

const ROOM_TYPES: {
  id: IrRoomType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'public', label: 'Public Rooms', icon: Globe2 },
  { id: 'private', label: 'Private Rooms', icon: Lock },
  { id: 'creator', label: 'Creator Rooms', icon: Sparkles },
  { id: 'community', label: 'Community Rooms', icon: Shield },
];

export function IrDiscoveryView() {
  const { irRooms, activeIrRoomId, setActiveIrRoomId } = useBlip();

  const [selectedChannel, setSelectedChannel] = useState<'all' | IrCategory>(
    'all'
  );
  const [selectedRoomType, setSelectedRoomType] = useState<'all' | IrRoomType>(
    'all'
  );
  const [launchOpen, setLaunchOpen] = useState(false);

  const activeRoom = useMemo(
    () => irRooms.find((r) => r.id === activeIrRoomId) ?? null,
    [irRooms, activeIrRoomId]
  );

  const filteredRooms = useMemo(() => {
    return irRooms.filter((r) => {
      if (selectedChannel !== 'all' && r.category !== selectedChannel) {
        return false;
      }
      if (selectedRoomType !== 'all' && r.roomType !== selectedRoomType) {
        return false;
      }
      return true;
    });
  }, [irRooms, selectedChannel, selectedRoomType]);

  if (activeRoom) {
    const channelMeta = IR_CHANNELS.find((c) => c.id === activeRoom.category);
    return (
      <IrLiveStage
        key={activeRoom.id}
        room={activeRoom}
        channelLabel={channelMeta?.label ?? 'Internet Reality'}
        onExit={() => setActiveIrRoomId(null)}
      />
    );
  }

  if (launchOpen) {
    return (
      <CreateIrRoomView
        initialCategory={
          selectedChannel === 'all' ? 'movies' : selectedChannel
        }
        initialRoomType={
          selectedRoomType === 'all' ? 'public' : selectedRoomType
        }
        onCancel={() => setLaunchOpen(false)}
        onCreated={(room) => {
          setLaunchOpen(false);
          setActiveIrRoomId(room.id);
        }}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Immersive Luminous Purple IR Hero */}
      <section className="relative rounded-2xl overflow-hidden border border-fuchsia-400/30 bg-[#140a2a] p-6 sm:p-8 text-white shadow-xl shadow-fuchsia-950/25">
        <ResilientImage
          src={PLATFORM_ASSETS.irMoviesStage}
          alt="Internet Reality Virtual Space"
          fill
          className="h-full w-full object-cover opacity-45"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(115deg, rgba(88, 28, 135, 0.85) 0%, rgba(124, 58, 237, 0.72) 52%, rgba(56, 189, 248, 0.45) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-fuchsia-200 mb-2">
              <Radio className="h-4 w-4" aria-hidden="true" />
              <span>Virtual Spatial Rooms Inside BLIP</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              IR — Internet Reality
            </h2>
            <p className="mt-2 text-sm text-white/90 leading-relaxed">
              Step into neon-purple virtual rooms for cinema watch parties, gaming arenas, music studios, hangouts, roundtables, and live learning.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLaunchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-950 px-5 py-2.5 text-sm font-semibold hover:bg-fuchsia-50 transition-colors whitespace-nowrap shrink-0 shadow-lg"
          >
            <Plus className="h-4 w-4 text-fuchsia-600" aria-hidden="true" />
            <span>Create IR Room</span>
          </button>
        </div>
      </section>

      {/* 6 Colorful IR Channel Cards */}
      <section aria-label="IR Categories">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            IR Spaces
          </h3>
          {selectedChannel !== 'all' ? (
            <button
              type="button"
              onClick={() => setSelectedChannel('all')}
              className="text-xs font-medium text-fuchsia-600 dark:text-fuchsia-400 hover:underline"
            >
              Show All Channels
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {IR_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            const active = selectedChannel === channel.id;
            const count = irRooms.filter((r) => r.category === channel.id).length;
            return (
              <button
                key={channel.id}
                type="button"
                onClick={() =>
                  setSelectedChannel(active ? 'all' : channel.id)
                }
                className={cn(
                  'rounded-2xl border bg-gradient-to-br p-4 text-left transition-all flex flex-col justify-between gap-3',
                  channel.cardGradient,
                  active
                    ? `${channel.borderAccent} ring-2 ring-fuchsia-500/45`
                    : 'border-slate-200/80 dark:border-white/[0.09] hover:border-white/25'
                )}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      'h-10 w-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-sm',
                      channel.iconGradient
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {count} {count === 1 ? 'room' : 'rooms'}
                  </span>
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {channel.label}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {channel.tagline}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Room Access Types */}
      <section className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedRoomType('all')}
          className={cn(
            'px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
            selectedRoomType === 'all'
              ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white'
              : 'bg-white dark:bg-[#0e0e18] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
          )}
        >
          All Room Types
        </button>
        {ROOM_TYPES.map((rt) => {
          const Icon = rt.icon;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setSelectedRoomType(rt.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
                selectedRoomType === rt.id
                  ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white'
                  : 'bg-white dark:bg-[#0e0e18] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-fuchsia-500/40'
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{rt.label}</span>
            </button>
          );
        })}
      </section>

      {filteredRooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map((room) => {
            const channelMeta = IR_CHANNELS.find((c) => c.id === room.category);
            const env = getIrEnvironment(room.environment, room.category);
            const roomThumb = room.coverUrl || env.image;
            return (
              <article
                key={room.id}
                className="rounded-2xl border border-purple-500/25 bg-white dark:bg-[#110822] overflow-hidden flex flex-col justify-between shadow-sm hover:border-purple-400/55 transition-colors"
              >
                <div className="relative h-36 w-full overflow-hidden">
                  <ResilientImage
                    src={roomThumb}
                    alt={room.title}
                    fill
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#110822] via-[#110822]/35 to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/55 backdrop-blur-md border border-white/15 rounded-lg px-2.5 py-1">
                    {room.roomType === 'private' ? (
                      <Lock className="h-3 w-3 text-purple-300" />
                    ) : (
                      <Globe2 className="h-3 w-3 text-sky-300" />
                    )}
                    <span className="capitalize">{room.roomType}</span>
                  </div>
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-1 font-mono-tabular text-[11px] font-semibold text-white">
                    <Users className="h-3 w-3 text-purple-300" />
                    <span>
                      {room.participantCount} /{' '}
                      {(room.capacity ?? 100).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold text-fuchsia-600 dark:text-fuchsia-300">
                      {channelMeta?.label ?? 'Internet Reality'} ·{' '}
                      {room.environment === 'custom'
                        ? 'Custom Studio'
                        : env.label}
                    </p>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1 truncate">
                      {room.title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {room.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-300 truncate">
                      @{room.hostUsername}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveIrRoomId(room.id)}
                      className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                    >
                      Enter Room
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-600/12 via-violet-600/10 to-sky-500/10 px-6 py-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-fuchsia-600 to-violet-600 text-white flex items-center justify-center mb-4">
            <Radio className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No live IR rooms in this view
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Create a Public, Private, Creator, or Community IR room with your own custom environment and participation mode.
          </p>
          <button
            type="button"
            onClick={() => setLaunchOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create First IR Room</span>
          </button>
        </div>
      )}
    </div>
  );
}
