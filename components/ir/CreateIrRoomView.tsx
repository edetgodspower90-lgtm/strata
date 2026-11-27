'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  Film,
  Gamepad2,
  Gem,
  Globe2,
  Image as ImageIcon,
  Lock,
  Music,
  Plus,
  Rocket,
  Settings,
  Sparkles,
  Trees,
  User,
  Users,
  Video,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { ResilientImage } from '@/components/ui/ResilientImage';
import {
  DEFAULT_IR_ADVANCED_SETTINGS,
  IR_CAPACITY_OPTIONS,
  IR_ENVIRONMENTS,
  getIrEnvironment,
} from '@/lib/ir-environments';
import { IrAdvancedSettingsView } from './IrAdvancedSettingsView';
import type {
  IrAdvancedSettings,
  IrCategory,
  IrEnvironmentId,
  IrParticipationMode,
  IrRoom,
  IrRoomType,
} from '@/types/blip';
import { cn } from '@/lib/utils';

const ENV_ICONS: Record<
  Exclude<IrEnvironmentId, 'custom'>,
  React.ComponentType<{ className?: string }>
> = {
  cinema: Film,
  gaming: Gamepad2,
  music: Music,
  cosmic: Sparkles,
  luxury: Crown,
  zen: Trees,
};

export function CreateIrRoomView({
  initialCategory = 'movies',
  initialRoomType = 'public',
  onCancel,
  onCreated,
}: {
  initialCategory?: IrCategory;
  initialRoomType?: IrRoomType;
  onCancel: () => void;
  onCreated: (room: IrRoom) => void;
}) {
  const { profile, createIrRoom, showToast } = useBlip();

  const initialEnv = useMemo(
    () => getIrEnvironment(undefined, initialCategory).id,
    [initialCategory]
  );

  const [title, setTitle] = useState(`${profile.displayName}'s Lounge`);
  const [description, setDescription] = useState('');
  const [environment, setEnvironment] = useState<IrEnvironmentId>(initialEnv);
  const [category, setCategory] = useState<IrCategory>(initialCategory);
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);
  const [roomType, setRoomType] = useState<IrRoomType>(initialRoomType);
  const [capacity, setCapacity] = useState<number>(100);
  const [selectedPlan, setSelectedPlan] = useState<'none' | 'onetime' | 'monthly'>(
    'none'
  );
  const [participationMode, setParticipationMode] =
    useState<IrParticipationMode>('camera');
  const [viewMode, setViewMode] = useState<'builder' | 'advanced'>('builder');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advancedSettings, setAdvancedSettings] = useState<IrAdvancedSettings>(
    () => ({ ...DEFAULT_IR_ADVANCED_SETTINGS })
  );
  const [allowParticipantMic, setAllowParticipantMic] = useState(true);
  const [allowStageControl, setAllowStageControl] = useState(false);
  const [stageMediaUrl, setStageMediaUrl] = useState('');
  const [stageMediaType, setStageMediaType] = useState<
    'video' | 'audio' | 'youtube'
  >('video');
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeEnvMeta = useMemo(
    () =>
      environment === 'custom'
        ? getIrEnvironment('cinema', category)
        : getIrEnvironment(environment, category),
    [environment, category]
  );

  const isPrivateKind = roomType === 'private';

  const handleSelectEnvironment = (envId: IrEnvironmentId) => {
    const found = IR_ENVIRONMENTS.find((item) => item.id === envId);
    setEnvironment(envId);
    if (found) {
      setCategory(found.defaultCategory);
    }
  };

  const handleCustomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Select an image file for your custom environment.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomCoverUrl(reader.result);
        setEnvironment('custom');
        showToast('Custom environment backdrop applied');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSelectPlan = (plan: 'onetime' | 'monthly') => {
    setSelectedPlan((prev) => {
      const next = prev === plan ? 'none' : plan;
      if (next === 'onetime') {
        setCapacity((cap) => (cap < 500 ? 500 : cap));
        showToast('One-time capacity tier (up to 500) previewed');
      } else if (next === 'monthly') {
        setCapacity((cap) => (cap < 1000 ? 1000 : cap));
        showToast('Monthly Creator capacity tier (up to 1,000) previewed');
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setFormError('Enter a room name before creating your space.');
      return;
    }
    setFormError(null);
    const created = createIrRoom({
      title: cleanedTitle,
      category,
      roomType,
      description:
        description.trim() ||
        `Watch · Chill · Vibe together in ${cleanedTitle}`,
      environment,
      capacity,
      participationMode,
      coverUrl: environment === 'custom' ? customCoverUrl : null,
      allowParticipantMic:
        allowParticipantMic && !advancedSettings.autoMuteNewParticipants,
      allowStageControl:
        allowStageControl || advancedSettings.allowScreenShare,
      advancedSettings,
      stageMediaUrl: stageMediaUrl.trim() || null,
      stageMediaType: stageMediaUrl.trim() ? stageMediaType : undefined,
      stageLabel: stageMediaUrl.trim() ? cleanedTitle : null,
    });
    onCreated(created);
  };

  const previewCoverSrc =
    environment === 'custom' && customCoverUrl
      ? customCoverUrl
      : activeEnvMeta.image;

  const participationSummaryLabel =
    participationMode === 'camera'
      ? 'Camera / Avatar / Audio'
      : participationMode === 'avatar'
        ? '3D Avatar / Audio'
        : 'Audio Only';

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[1260px] mx-auto space-y-5 text-white"
    >
      {viewMode === 'advanced' ? (
        <IrAdvancedSettingsView
          title={title}
          environmentLabel={
            environment === 'custom' ? 'Custom' : activeEnvMeta.label
          }
          previewCoverSrc={previewCoverSrc}
          roomType={roomType}
          onChangeRoomType={setRoomType}
          capacity={capacity}
          onChangeCapacity={setCapacity}
          participationMode={participationMode}
          selectedPlan={selectedPlan}
          onUpgradePlan={handleSelectPlan}
          advancedSettings={advancedSettings}
          onChangeAdvancedSettings={setAdvancedSettings}
          onBack={() => setViewMode('builder')}
          onResetDefault={() => {
            setAdvancedSettings({ ...DEFAULT_IR_ADVANCED_SETTINGS });
            showToast('Advanced settings reset to defaults');
          }}
        />
      ) : (
        <>
      {/* Studio Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back to IR Spaces"
            className="h-10 w-10 rounded-full border border-purple-500/35 bg-[#120926] flex items-center justify-center text-purple-200 hover:bg-purple-600/25 hover:border-purple-400 transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white">
              Create IR Room
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/75">
              Bring people together in an immersive space
            </p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Neon-Purple Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Builder Steps (1 - 6) */}
        <div className="lg:col-span-8 rounded-2xl border border-purple-500/30 bg-[#0d071c]/95 p-4 sm:p-6 space-y-6 shadow-[0_0_40px_rgba(124,58,237,0.12)]">
          {/* Step 1: Room Details */}
          <section className="rounded-xl border border-purple-500/20 bg-[#130b27]/85 p-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                1
              </span>
              <h3 className="font-display text-sm font-semibold text-white">
                Room Details
              </h3>
            </div>

            <div>
              <label
                htmlFor="create-ir-name"
                className="block text-xs font-medium text-purple-200/85 mb-1.5"
              >
                Room Name <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Crown
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-400"
                  aria-hidden="true"
                />
                <input
                  id="create-ir-name"
                  type="text"
                  maxLength={50}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a name for your virtual room..."
                  className="w-full rounded-xl border border-purple-500/35 bg-[#1b1136] pl-10 pr-14 py-2.5 text-sm text-white placeholder:text-purple-300/45 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono-tabular text-[11px] text-purple-300/65">
                  {title.length}/50
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="create-ir-desc"
                className="block text-xs font-medium text-purple-200/85 mb-1.5"
              >
                Description (Optional)
              </label>
              <div className="relative">
                <input
                  id="create-ir-desc"
                  type="text"
                  maxLength={200}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell people what this room is about..."
                  className="w-full rounded-xl border border-purple-500/25 bg-[#180f30] pl-3.5 pr-16 py-2.5 text-sm text-white placeholder:text-purple-300/45 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono-tabular text-[11px] text-purple-300/65">
                  {description.length}/200
                </span>
              </div>
            </div>
          </section>

          {/* Step 2: Choose Environment */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                2
              </span>
              <h3 className="font-display text-sm font-semibold text-white">
                Choose Environment
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5">
              {IR_ENVIRONMENTS.map((env) => {
                if (env.id === 'custom') return null;
                const Icon = ENV_ICONS[env.id];
                const isSelected = environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => handleSelectEnvironment(env.id)}
                    className={cn(
                      'group relative h-[112px] rounded-xl overflow-hidden border text-left transition-all',
                      isSelected
                        ? 'border-purple-400 ring-2 ring-purple-500/55 shadow-[0_0_24px_rgba(168,85,247,0.4)]'
                        : 'border-purple-500/20 hover:border-purple-400/60'
                    )}
                  >
                    <ResilientImage
                      src={env.image}
                      alt={env.label}
                      fill
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-[#090414]/30 to-transparent" />

                    {isSelected ? (
                      <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-purple-500 text-white flex items-center justify-center shadow">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    ) : null}

                    <span className="absolute bottom-9 left-2 h-5 w-5 rounded-md bg-black/55 border border-white/15 flex items-center justify-center text-purple-200">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                    </span>

                    <div className="absolute inset-x-0 bottom-0 p-2 text-center">
                      <p className="text-[11px] font-semibold text-white leading-tight truncate">
                        {env.label}
                      </p>
                      <p className="text-[10px] text-purple-200/75 leading-tight truncate">
                        ({env.subtitle})
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* + Create Your Own */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'relative h-[112px] rounded-xl overflow-hidden border border-dashed flex flex-col items-center justify-center p-2 text-center transition-all',
                  environment === 'custom'
                    ? 'border-purple-400 bg-purple-600/20 ring-2 ring-purple-500/50'
                    : 'border-purple-400/40 bg-[#150c2b] hover:bg-purple-600/15 hover:border-purple-400'
                )}
              >
                {environment === 'custom' && customCoverUrl ? (
                  <>
                    <ResilientImage
                      src={customCoverUrl}
                      alt="Custom environment"
                      fill
                      className="h-full w-full object-cover opacity-55"
                    />
                    <span className="relative z-10 h-5 w-5 rounded-full bg-purple-500 text-white flex items-center justify-center mb-1">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </>
                ) : (
                  <Plus
                    className="h-6 w-6 text-purple-300 mb-1.5"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 text-[11px] font-semibold text-purple-100 leading-tight">
                  {environment === 'custom' ? 'Custom Ready' : 'Create Your Own'}
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCustomUpload}
                className="hidden"
                aria-label="Upload custom environment image"
              />
            </div>
          </section>

          {/* Step 3: Room Type */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                3
              </span>
              <h3 className="font-display text-sm font-semibold text-white">
                Room Type
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRoomType('public')}
                className={cn(
                  'relative rounded-xl border p-3.5 flex items-center justify-between gap-3 text-left transition-all',
                  !isPrivateKind
                    ? 'border-purple-400 bg-gradient-to-r from-purple-700/35 to-fuchsia-700/20 shadow-[0_0_24px_rgba(147,51,234,0.28)]'
                    : 'border-purple-500/25 bg-[#140b29] hover:border-purple-400/50'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-full border border-purple-400/40 bg-purple-600/25 flex items-center justify-center text-purple-200 shrink-0">
                    <Globe2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      Public Room
                    </p>
                    <p className="text-xs text-purple-200/75 truncate">
                      Anyone can join
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Users className="h-4 w-4 text-purple-200/80" aria-hidden="true" />
                  {!isPrivateKind ? (
                    <span className="h-5 w-5 rounded-full bg-purple-500 text-white flex items-center justify-center">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRoomType('private')}
                className={cn(
                  'relative rounded-xl border p-3.5 flex items-center justify-between gap-3 text-left transition-all',
                  isPrivateKind
                    ? 'border-purple-400 bg-gradient-to-r from-purple-700/35 to-fuchsia-700/20 shadow-[0_0_24px_rgba(147,51,234,0.28)]'
                    : 'border-purple-500/25 bg-[#140b29] hover:border-purple-400/50'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-full border border-purple-400/30 bg-purple-950/70 flex items-center justify-center text-purple-200 shrink-0">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      Private Room
                    </p>
                    <p className="text-xs text-purple-200/75 truncate">
                      Only invited people can join
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Lock className="h-4 w-4 text-purple-300/70" aria-hidden="true" />
                  {isPrivateKind ? (
                    <span className="h-5 w-5 rounded-full bg-purple-500 text-white flex items-center justify-center">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
              </button>
            </div>
          </section>

          {/* Steps 4 & 5: Capacity & Participation Mode */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Step 4: Set Capacity */}
            <section className="md:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                    4
                  </span>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Set Capacity
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fuchsia-300">
                  <Gem className="h-3 w-3" aria-hidden="true" />
                  <span>Tier Ready</span>
                </span>
              </div>

              <div className="relative">
                <Users
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-300"
                  aria-hidden="true"
                />
                <select
                  aria-label="Room capacity"
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="w-full appearance-none rounded-xl border border-purple-500/35 bg-[#180f30] pl-10 pr-9 py-2.5 text-sm font-semibold text-white focus:border-purple-400 focus:outline-none"
                >
                  {IR_CAPACITY_OPTIONS.map((num) => (
                    <option key={num} value={num}>
                      {num.toLocaleString()} People
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-300"
                  aria-hidden="true"
                />
              </div>

              <div className="rounded-xl border border-purple-500/25 bg-[#160d2d] p-3 space-y-2.5">
                <p className="flex items-start gap-2 text-[11px] leading-relaxed text-purple-200/80">
                  <Gem
                    className="h-3.5 w-3.5 text-fuchsia-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Upgrade to host larger rooms (20, 50, 100, 250, 500, 1,000+).
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectPlan('onetime')}
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap',
                      selectedPlan === 'onetime'
                        ? 'border-purple-400 bg-purple-600 text-white'
                        : 'border-purple-500/35 bg-purple-950/50 text-purple-200 hover:border-purple-400'
                    )}
                  >
                    One-time Tier
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPlan('monthly')}
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap',
                      selectedPlan === 'monthly'
                        ? 'border-purple-400 bg-purple-600 text-white'
                        : 'border-purple-500/35 bg-purple-950/50 text-purple-200 hover:border-purple-400'
                    )}
                  >
                    Monthly Plan
                  </button>
                </div>
              </div>
            </section>

            {/* Step 5: Participation Mode */}
            <section className="md:col-span-7 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                  5
                </span>
                <h3 className="font-display text-sm font-semibold text-white">
                  Participation Mode
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'camera' as const,
                      label: 'Camera',
                      sub: 'Show your face',
                      icon: Video,
                    },
                    {
                      id: 'avatar' as const,
                      label: 'Avatar',
                      sub: 'Use a 3D avatar',
                      icon: User,
                    },
                    {
                      id: 'audio' as const,
                      label: 'Audio Only',
                      sub: 'Just join with audio',
                      icon: AudioLines,
                    },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = participationMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setParticipationMode(mode.id)}
                      className={cn(
                        'relative rounded-xl border p-3.5 flex flex-col items-center justify-center text-center min-h-[126px] transition-all',
                        active
                          ? 'border-purple-400 bg-gradient-to-b from-purple-700/35 to-[#180d33] ring-2 ring-purple-500/40 shadow-[0_0_25px_rgba(147,51,234,0.3)]'
                          : 'border-purple-500/20 bg-[#140b29] hover:border-purple-400/50'
                      )}
                    >
                      {active ? (
                        <span className="absolute top-2 right-2 h-4 w-4 rounded-full bg-purple-500 text-white flex items-center justify-center">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                      ) : null}

                      <div
                        className={cn(
                          'h-11 w-11 rounded-xl flex items-center justify-center mb-2.5',
                          active
                            ? 'bg-purple-500/30 text-white'
                            : 'bg-purple-500/15 text-purple-300'
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-semibold text-white">
                        {mode.label}
                      </span>
                      <span className="mt-1 text-[10px] leading-tight text-purple-200/70">
                        {mode.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Step 6: Advanced Settings Launcher + Quick Controls */}
          <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/85 overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setViewMode('advanced')}
                className="flex items-center gap-2.5 text-left group"
              >
                <span className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                  6
                </span>
                <Settings
                  className="h-4 w-4 text-purple-300 group-hover:text-white transition-colors"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-white group-hover:text-purple-200 transition-colors">
                    Advanced Settings
                  </p>
                  <p className="text-[11px] text-purple-200/70">
                    Permissions, moderation, waiting room, limits &amp; IR Copilot
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('advanced')}
                  className="rounded-lg border border-purple-400/45 bg-purple-600/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-600/40 transition-colors whitespace-nowrap"
                >
                  Open Studio Settings
                </button>
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  aria-label="Toggle quick stage media options"
                  className="p-1.5 rounded-lg border border-purple-500/25 text-purple-300 hover:bg-purple-500/15"
                >
                  {advancedOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {advancedOpen ? (
              <div className="px-4 pb-4 pt-2 border-t border-purple-500/15 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/20 bg-[#180f31] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs font-medium text-purple-100">
                      Allow participant mics on entry
                    </span>
                    <input
                      type="checkbox"
                      checked={allowParticipantMic}
                      onChange={(e) => setAllowParticipantMic(e.target.checked)}
                      className="h-4 w-4 accent-purple-500"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/20 bg-[#180f31] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs font-medium text-purple-100">
                      Allow guests to control stage playback
                    </span>
                    <input
                      type="checkbox"
                      checked={allowStageControl}
                      onChange={(e) => setAllowStageControl(e.target.checked)}
                      className="h-4 w-4 accent-purple-500"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="adv-room-kind"
                      className="block text-[11px] font-medium text-purple-200/80 mb-1"
                    >
                      Room Access Classification
                    </label>
                    <select
                      id="adv-room-kind"
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value as IrRoomType)}
                      className="w-full rounded-xl border border-purple-500/25 bg-[#180f31] px-3 py-2 text-xs text-white focus:border-purple-400 focus:outline-none"
                    >
                      <option value="public">Public Room</option>
                      <option value="private">Private Room</option>
                      <option value="creator">Creator Room</option>
                      <option value="community">Community Room</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="adv-stage-type"
                      className="block text-[11px] font-medium text-purple-200/80 mb-1"
                    >
                      Stage Media Format
                    </label>
                    <select
                      id="adv-stage-type"
                      value={stageMediaType}
                      onChange={(e) =>
                        setStageMediaType(
                          e.target.value as 'video' | 'audio' | 'youtube'
                        )
                      }
                      className="w-full rounded-xl border border-purple-500/25 bg-[#180f31] px-3 py-2 text-xs text-white focus:border-purple-400 focus:outline-none"
                    >
                      <option value="video">Video / Stream</option>
                      <option value="audio">Audio / Track</option>
                      <option value="youtube">YouTube Link</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="adv-stage-url"
                      className="block text-[11px] font-medium text-purple-200/80 mb-1"
                    >
                      Initial Stage URL (Optional)
                    </label>
                    <input
                      id="adv-stage-url"
                      type="url"
                      value={stageMediaUrl}
                      onChange={(e) => setStageMediaUrl(e.target.value)}
                      placeholder="https://... MP4, MP3, YouTube"
                      className="w-full rounded-xl border border-purple-500/25 bg-[#180f31] px-3 py-2 text-xs text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {formError ? (
            <p className="text-xs font-medium text-rose-400">{formError}</p>
          ) : null}
        </div>

        {/* Right Sticky Live Room Preview & Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl border border-purple-500/30 bg-[#0d071c]/95 p-5 space-y-5 shadow-[0_0_40px_rgba(124,58,237,0.14)]">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
              <Eye className="h-4 w-4 text-purple-400" aria-hidden="true" />
              <h3>Room Preview</h3>
            </div>

            <div className="relative h-48 w-full rounded-xl overflow-hidden border border-purple-400/35 shadow-lg">
              <ResilientImage
                src={previewCoverSrc}
                alt={title || 'Room preview'}
                fill
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090414]/90 via-transparent to-black/35" />

              {/* Access badge */}
              <div className="absolute top-2.5 right-2.5 rounded-lg border border-white/15 bg-black/60 backdrop-blur-md px-2.5 py-1 flex items-center gap-1.5 text-[11px] font-semibold text-white">
                {isPrivateKind ? (
                  <Lock className="h-3 w-3 text-purple-300" aria-hidden="true" />
                ) : (
                  <Globe2 className="h-3 w-3 text-sky-300" aria-hidden="true" />
                )}
                <span className="capitalize">{roomType}</span>
              </div>

              {/* Capacity badge */}
              <div className="absolute bottom-2.5 left-2.5 rounded-lg border border-white/15 bg-black/65 backdrop-blur-md px-2.5 py-1 flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold text-white">
                <Users className="h-3 w-3 text-purple-300" aria-hidden="true" />
                <span>0 / {capacity.toLocaleString()}</span>
              </div>

              <div className="absolute bottom-2.5 right-2.5 max-w-[55%] text-right">
                <p className="text-xs font-semibold text-white truncate drop-shadow">
                  {title.trim() || 'Untitled Room'}
                </p>
              </div>
            </div>
          </div>

          {/* Room Summary */}
          <div className="space-y-2.5 pt-1">
            <h4 className="font-display text-sm font-semibold text-white">
              Room Summary
            </h4>
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <Crown className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Name</span>
                </dt>
                <dd className="font-semibold text-white truncate max-w-[175px]">
                  {title.trim() || 'Untitled Room'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <ImageIcon
                    className="h-3.5 w-3.5 text-purple-400"
                    aria-hidden="true"
                  />
                  <span>Environment</span>
                </dt>
                <dd className="font-semibold text-white">
                  {environment === 'custom' ? 'Custom' : activeEnvMeta.label}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <Globe2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>Type</span>
                </dt>
                <dd className="font-semibold text-white capitalize">{roomType}</dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <Users
                    className="h-3.5 w-3.5 text-purple-300"
                    aria-hidden="true"
                  />
                  <span>Capacity</span>
                </dt>
                <dd className="font-mono-tabular font-semibold text-white">
                  {capacity.toLocaleString()} People
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <Video
                    className="h-3.5 w-3.5 text-fuchsia-400"
                    aria-hidden="true"
                  />
                  <span>Participation</span>
                </dt>
                <dd className="font-semibold text-white text-right">
                  {participationSummaryLabel}
                </dd>
              </div>
            </dl>
          </div>

          {/* Upgrade Options */}
          <div className="rounded-xl border border-purple-500/35 bg-gradient-to-br from-purple-950/60 to-[#140b2a] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Gem className="h-3.5 w-3.5 text-fuchsia-400" aria-hidden="true" />
              <span>Upgrade Options</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">
                  One-time Upgrade
                </p>
                <p className="text-[11px] text-purple-200/70">
                  Unlock up to 500 people
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectPlan('onetime')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0',
                  selectedPlan === 'onetime'
                    ? 'bg-emerald-500 shadow-lg shadow-emerald-600/30'
                    : 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:brightness-110'
                )}
              >
                {selectedPlan === 'onetime' ? 'Selected' : '$4.99'}
              </button>
            </div>

            <div className="pt-2 border-t border-purple-500/20 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">
                  Monthly Subscription
                </p>
                <p className="text-[11px] text-purple-200/70">
                  Get more capacity monthly
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectPlan('monthly')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0',
                  selectedPlan === 'monthly'
                    ? 'bg-emerald-500 shadow-lg shadow-emerald-600/30'
                    : 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:brightness-110'
                )}
              >
                {selectedPlan === 'monthly' ? 'Selected' : '$9.99/mo'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex items-center justify-between gap-4 pt-2 border-t border-purple-500/20">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-purple-500/35 bg-[#120926] px-6 py-2.5 text-sm font-semibold text-purple-100 hover:bg-purple-500/15 transition-colors whitespace-nowrap"
        >
          Cancel
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-7 py-2.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(147,51,234,0.45)] hover:brightness-110 active:scale-[0.99] transition-all whitespace-nowrap"
        >
          <Rocket className="h-4 w-4" aria-hidden="true" />
          <span>Create Room</span>
        </button>
      </div>
        </>
      )}
    </form>
  );
}
