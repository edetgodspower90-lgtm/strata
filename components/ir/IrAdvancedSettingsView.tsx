'use client';

import React, { useState } from 'react';
import type { StaticImageData } from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Eye,
  Gift,
  Globe2,
  Hourglass,
  Image as ImageIcon,
  Lock,
  Pencil,
  Rocket,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { ResilientImage } from '@/components/ui/ResilientImage';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { IR_CAPACITY_OPTIONS } from '@/lib/ir-environments';
import type {
  IrAdvancedSettings,
  IrParticipationMode,
  IrRoomType,
} from '@/types/blip';
import { cn } from '@/lib/utils';

function NeonSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400',
        checked
          ? 'border-purple-400/70 bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-[0_0_14px_rgba(168,85,247,0.45)]'
          : 'border-purple-500/25 bg-[#1e1438]'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-5' : 'translate-x-1'
        )}
      />
    </button>
  );
}

const TIME_LIMIT_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'No Limit', value: null },
  { label: '30 Minutes', value: 30 },
  { label: '1 Hour', value: 60 },
  { label: '2 Hours', value: 120 },
  { label: '4 Hours', value: 240 },
];

export function IrAdvancedSettingsView({
  title,
  environmentLabel,
  previewCoverSrc,
  roomType,
  onChangeRoomType,
  capacity,
  onChangeCapacity,
  participationMode,
  selectedPlan,
  onUpgradePlan,
  advancedSettings,
  onChangeAdvancedSettings,
  onBack,
  onResetDefault,
}: {
  title: string;
  environmentLabel: string;
  previewCoverSrc: string | StaticImageData;
  roomType: IrRoomType;
  onChangeRoomType: (type: IrRoomType) => void;
  capacity: number;
  onChangeCapacity: (cap: number) => void;
  participationMode: IrParticipationMode;
  selectedPlan: 'none' | 'onetime' | 'monthly';
  onUpgradePlan: (plan: 'onetime' | 'monthly') => void;
  advancedSettings: IrAdvancedSettings;
  onChangeAdvancedSettings: (next: IrAdvancedSettings) => void;
  onBack: () => void;
  onResetDefault: () => void;
}) {
  const { creators, showToast } = useBlip();

  const [moderatorsModalOpen, setModeratorsModalOpen] = useState(false);
  const [customModInput, setCustomModInput] = useState('');
  const [editingWaitingMsg, setEditingWaitingMsg] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const setField = <K extends keyof IrAdvancedSettings>(
    key: K,
    value: IrAdvancedSettings[K]
  ) => {
    onChangeAdvancedSettings({
      ...advancedSettings,
      [key]: value,
    });
  };

  const handleGenerateInviteLink = () => {
    const code =
      advancedSettings.inviteLinkCode ||
      `blip-${Math.random().toString(36).slice(2, 8)}`;
    setField('inviteLinkCode', code);
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?invite=${code}`
        : `https://blip.app/ir/${code}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    showToast('Room invite link generated & copied');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const toggleModerator = (username: string) => {
    const clean = username.replace(/^@/, '').trim();
    if (!clean) return;
    const exists = advancedSettings.moderators.some(
      (m) => m.toLowerCase() === clean.toLowerCase()
    );
    const next = exists
      ? advancedSettings.moderators.filter(
          (m) => m.toLowerCase() !== clean.toLowerCase()
        )
      : [...advancedSettings.moderators, clean];
    setField('moderators', next);
  };

  const handleAddCustomModerator = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customModInput.replace(/^@/, '').trim();
    if (!clean) return;
    if (
      !advancedSettings.moderators.some(
        (m) => m.toLowerCase() === clean.toLowerCase()
      )
    ) {
      setField('moderators', [...advancedSettings.moderators, clean]);
    }
    setCustomModInput('');
  };

  const participationSummaryLabel =
    participationMode === 'camera'
      ? 'Camera / Avatar / Audio'
      : participationMode === 'avatar'
        ? '3D Avatar / Audio'
        : 'Audio Only';

  return (
    <div className="max-w-[1260px] mx-auto space-y-5 text-white">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-purple-200/80 hover:text-white transition-colors font-medium"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Create IR Room</span>
        </button>
        <ChevronRight
          className="h-4 w-4 text-purple-400/60"
          aria-hidden="true"
        />
        <span className="font-semibold text-white">Advanced Settings</span>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Outer Neon-Purple Glass Container */}
        <div className="lg:col-span-8 rounded-2xl border border-purple-500/35 bg-[#0e071e]/95 p-4 sm:p-6 space-y-5 shadow-[0_0_45px_rgba(124,58,237,0.14)]">
          {/* Header */}
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center shadow-[0_0_20px_rgba(147,51,234,0.45)] shrink-0">
              <Settings className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                Advanced Settings
              </h2>
              <p className="text-xs sm:text-sm text-purple-200/75">
                Customize your IR room experience
              </p>
            </div>
          </div>

          {/* 6 Bento Cards (2 columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card 1: Host Permissions */}
            <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/90 p-4 space-y-3.5">
              <div className="flex items-center gap-3 pb-2 border-b border-purple-500/15">
                <div className="h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Host Permissions
                  </h3>
                  <p className="text-[11px] text-purple-200/70">
                    Control what participants can do
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {(
                  [
                    {
                      key: 'allowNewMembersToJoin' as const,
                      label: 'Allow new members to join',
                    },
                    {
                      key: 'allowScreenShare' as const,
                      label: 'Allow participants to share screen',
                    },
                    {
                      key: 'allowEnvironmentChange' as const,
                      label: 'Allow participants to change environment',
                    },
                    {
                      key: 'allowReactions' as const,
                      label: 'Allow participants to use reactions',
                    },
                    {
                      key: 'allowMessages' as const,
                      label: 'Allow participants to send messages',
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-purple-100/90">{item.label}</span>
                    <NeonSwitch
                      checked={advancedSettings[item.key]}
                      onChange={(next) => setField(item.key, next)}
                      label={item.label}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Card 2: Moderation */}
            <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/90 p-4 space-y-3.5">
              <div className="flex items-center gap-3 pb-2 border-b border-purple-500/15">
                <div className="h-9 w-9 rounded-lg bg-purple-500/20 border border-purple-400/35 flex items-center justify-center text-purple-300 shrink-0">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Moderation
                  </h3>
                  <p className="text-[11px] text-purple-200/70">
                    Keep your room safe
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {(
                  [
                    {
                      key: 'enableModerationTools' as const,
                      label: 'Enable moderation tools',
                    },
                    {
                      key: 'autoMuteNewParticipants' as const,
                      label: 'Auto-mute new participants',
                    },
                    {
                      key: 'requireApprovalToJoin' as const,
                      label: 'Require approval to join',
                    },
                    {
                      key: 'blockInappropriateContentAi' as const,
                      label: 'Block inappropriate content (AI)',
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-purple-100/90">{item.label}</span>
                    <NeonSwitch
                      checked={advancedSettings[item.key]}
                      onChange={(next) => setField(item.key, next)}
                      label={item.label}
                    />
                  </div>
                ))}

                <div className="pt-1 flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">Assign moderators</span>
                  <button
                    type="button"
                    onClick={() => setModeratorsModalOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-white transition-colors"
                  >
                    <span className="font-mono-tabular">
                      {advancedSettings.moderators.length} selected
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* Card 3: Room Access */}
            <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/90 p-4 space-y-3.5">
              <div className="flex items-center gap-3 pb-2 border-b border-purple-500/15">
                <div className="h-9 w-9 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/35 flex items-center justify-center text-fuchsia-300 shrink-0">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Room Access
                  </h3>
                  <p className="text-[11px] text-purple-200/70">
                    Control who can join
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">Room Visibility</span>
                  <div className="inline-flex rounded-xl border border-purple-500/30 bg-[#1a1033] p-0.5">
                    <button
                      type="button"
                      onClick={() => onChangeRoomType('public')}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all',
                        roomType !== 'private'
                          ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow'
                          : 'text-purple-200/75 hover:text-white'
                      )}
                    >
                      <Globe2 className="h-3 w-3" aria-hidden="true" />
                      <span>Public</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeRoomType('private')}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all',
                        roomType === 'private'
                          ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow'
                          : 'text-purple-200/75 hover:text-white'
                      )}
                    >
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Private</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">Invite Link</span>
                  <button
                    type="button"
                    onClick={handleGenerateInviteLink}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:brightness-110 transition-all shadow"
                  >
                    <span>
                      {copiedLink
                        ? 'Copied Link'
                        : advancedSettings.inviteLinkCode
                          ? 'Copy Link'
                          : 'Generate Link'}
                    </span>
                    {copiedLink ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {advancedSettings.inviteLinkCode ? (
                  <p className="rounded-lg border border-purple-500/20 bg-[#1a1033] px-2.5 py-1.5 font-mono-tabular text-[11px] text-purple-200 truncate">
                    /?invite={advancedSettings.inviteLinkCode}
                  </p>
                ) : null}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">
                    Require Invite to Join
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.requireInviteToJoin}
                    onChange={(next) => setField('requireInviteToJoin', next)}
                    label="Require Invite to Join"
                  />
                </div>
              </div>
            </section>

            {/* Card 4: Waiting Room */}
            <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/90 p-4 space-y-3.5">
              <div className="flex items-center gap-3 pb-2 border-b border-purple-500/15">
                <div className="h-9 w-9 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
                  <Hourglass className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Waiting Room
                  </h3>
                  <p className="text-[11px] text-purple-200/70">
                    Manage entry requests
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">
                    Enable Waiting Room
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.enableWaitingRoom}
                    onChange={(next) => setField('enableWaitingRoom', next)}
                    label="Enable Waiting Room"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">
                    Auto-approve friends
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.autoApproveFriends}
                    onChange={(next) => setField('autoApproveFriends', next)}
                    label="Auto-approve friends"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">
                    Manually approve others
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.manuallyApproveOthers}
                    onChange={(next) =>
                      setField('manuallyApproveOthers', next)
                    }
                    label="Manually approve others"
                  />
                </div>

                <div className="pt-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-purple-100/90 shrink-0">
                      Waiting Room Message
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingWaitingMsg((v) => !v)}
                      aria-label="Edit waiting room message"
                      className="text-purple-300 hover:text-white p-1 rounded"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {editingWaitingMsg ? (
                    <input
                      type="text"
                      maxLength={120}
                      value={advancedSettings.waitingRoomMessage}
                      onChange={(e) =>
                        setField('waitingRoomMessage', e.target.value)
                      }
                      onBlur={() => setEditingWaitingMsg(false)}
                      autoFocus
                      className="w-full rounded-lg border border-purple-400 bg-[#1a1033] px-2.5 py-1.5 text-[11px] text-white focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingWaitingMsg(true)}
                      className="w-full text-left rounded-lg border border-purple-500/25 bg-[#1a1033] px-2.5 py-1.5 text-[11px] text-purple-200/85 truncate hover:border-purple-400/60 transition-colors"
                    >
                      {advancedSettings.waitingRoomMessage}
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Card 5: Room Limits */}
            <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/90 p-4 space-y-3.5">
              <div className="flex items-center gap-3 pb-2 border-b border-purple-500/15">
                <div className="h-9 w-9 rounded-lg bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300 shrink-0">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Room Limits
                  </h3>
                  <p className="text-[11px] text-purple-200/70">
                    Set limits and restrictions
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">Max Capacity</span>
                  <div className="relative">
                    <Users
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-purple-300"
                      aria-hidden="true"
                    />
                    <select
                      aria-label="Max Capacity"
                      value={capacity}
                      onChange={(e) =>
                        onChangeCapacity(Number(e.target.value))
                      }
                      className="rounded-xl border border-purple-500/30 bg-[#1a1033] pl-8 pr-6 py-1.5 text-xs font-semibold text-white focus:border-purple-400 focus:outline-none"
                    >
                      {IR_CAPACITY_OPTIONS.map((num) => (
                        <option key={num} value={num}>
                          {num.toLocaleString()} people
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-purple-100/90">Time Limit</span>
                  <div className="relative">
                    <Clock
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-purple-300"
                      aria-hidden="true"
                    />
                    <select
                      aria-label="Time Limit"
                      value={
                        advancedSettings.timeLimitMinutes === null
                          ? 'none'
                          : String(advancedSettings.timeLimitMinutes)
                      }
                      onChange={(e) =>
                        setField(
                          'timeLimitMinutes',
                          e.target.value === 'none'
                            ? null
                            : Number(e.target.value)
                        )
                      }
                      className="rounded-xl border border-purple-500/30 bg-[#1a1033] pl-8 pr-6 py-1.5 text-xs font-semibold text-white focus:border-purple-400 focus:outline-none"
                    >
                      {TIME_LIMIT_OPTIONS.map((opt) => (
                        <option
                          key={opt.label}
                          value={opt.value === null ? 'none' : String(opt.value)}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-2 text-purple-100/90">
                    <Video
                      className="h-3.5 w-3.5 text-purple-300"
                      aria-hidden="true"
                    />
                    <span>Allow Recording</span>
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.allowRecording}
                    onChange={(next) => setField('allowRecording', next)}
                    label="Allow Recording"
                  />
                </div>
              </div>
            </section>

            {/* Card 6: Extra Features */}
            <section className="rounded-xl border border-purple-500/25 bg-[#130b27]/90 p-4 space-y-3.5">
              <div className="flex items-center gap-3 pb-2 border-b border-purple-500/15">
                <div className="h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Star className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    Extra Features
                  </h3>
                  <p className="text-[11px] text-purple-200/70">
                    Enhance your room
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-purple-100/90">
                    <Gift
                      className="h-3.5 w-3.5 text-fuchsia-300"
                      aria-hidden="true"
                    />
                    <span>Enable Virtual Gifts</span>
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.enableVirtualGifts}
                    onChange={(next) => setField('enableVirtualGifts', next)}
                    label="Enable Virtual Gifts"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-purple-100/90">
                    <BarChart3
                      className="h-3.5 w-3.5 text-purple-300"
                      aria-hidden="true"
                    />
                    <span>Enable Live Polls</span>
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.enableLivePolls}
                    onChange={(next) => setField('enableLivePolls', next)}
                    label="Enable Live Polls"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-purple-100/90">
                    <Pencil
                      className="h-3.5 w-3.5 text-sky-300"
                      aria-hidden="true"
                    />
                    <span>Enable Screen Drawing</span>
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.enableScreenDrawing}
                    onChange={(next) => setField('enableScreenDrawing', next)}
                    label="Enable Screen Drawing"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-purple-100/90">
                    <Sparkles
                      className="h-3.5 w-3.5 text-fuchsia-400"
                      aria-hidden="true"
                    />
                    <span>Use AI Assistant (IR Copilot)</span>
                    <span className="rounded bg-purple-600/45 border border-purple-400/40 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-purple-100">
                      Beta
                    </span>
                  </span>
                  <NeonSwitch
                    checked={advancedSettings.useAiCopilot}
                    onChange={(next) => setField('useAiCopilot', next)}
                    label="Use AI Assistant (IR Copilot)"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Right Sticky Preview & Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl border border-purple-500/35 bg-[#0e071e]/95 p-5 space-y-5 shadow-[0_0_40px_rgba(124,58,237,0.16)]">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Eye className="h-4 w-4 text-purple-400" aria-hidden="true" />
                <h3>Room Preview</h3>
              </div>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/35 bg-[#170e2e] px-3 py-1.5 text-xs font-semibold text-purple-100 hover:border-purple-400 transition-colors"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>Edit Room</span>
              </button>
            </div>

            <div className="relative h-48 w-full rounded-xl overflow-hidden border border-purple-400/35 shadow-lg">
              <ResilientImage
                src={previewCoverSrc}
                alt={title || 'Room preview'}
                fill
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090414]/90 via-transparent to-black/35" />

              <div className="absolute bottom-2.5 left-2.5 rounded-lg border border-white/15 bg-black/65 backdrop-blur-md px-2.5 py-1 flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold text-white">
                <Users className="h-3 w-3 text-purple-300" aria-hidden="true" />
                <span>0 / {capacity.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Room Summary */}
          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-semibold text-white">
              Room Summary
            </h4>
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <Crown
                    className="h-3.5 w-3.5 text-amber-400"
                    aria-hidden="true"
                  />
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
                <dd className="font-semibold text-white">{environmentLabel}</dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-purple-200/75">
                  <Globe2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>Type</span>
                </dt>
                <dd className="font-semibold text-white capitalize">
                  {roomType}
                </dd>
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

          {/* Premium Feature Capacity Card */}
          <div className="rounded-xl border border-purple-500/35 bg-gradient-to-br from-purple-950/65 to-[#150b2b] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Crown className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Premium Feature</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] leading-relaxed text-purple-200/80">
                {capacity > 10
                  ? `This room has a capacity above 10 (${capacity.toLocaleString()} seats) and uses an extended tier.`
                  : 'Rooms up to 10 seats are ready instantly on the starter tier.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  onUpgradePlan(
                    selectedPlan === 'monthly' ? 'onetime' : 'monthly'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0 shadow"
              >
                <span>
                  {selectedPlan !== 'none' ? 'Tier Active' : 'Upgrade Now'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-purple-500/20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#120926] px-5 py-2.5 text-sm font-semibold text-purple-100 hover:bg-purple-500/15 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#120926] px-5 py-2.5 text-sm font-semibold text-purple-100 hover:bg-purple-500/15 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset to Default</span>
          </button>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-7 py-2.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(147,51,234,0.45)] hover:brightness-110 active:scale-[0.99] transition-all whitespace-nowrap"
        >
          <Rocket className="h-4 w-4" aria-hidden="true" />
          <span>Create Room</span>
        </button>
      </div>

      {/* Assign Moderators Modal */}
      {moderatorsModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setModeratorsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-purple-500/40 bg-[#120926] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                Assign Room Moderators
              </h3>
              <button
                type="button"
                onClick={() => setModeratorsModalOpen(false)}
                className="p-1.5 rounded-lg text-purple-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customModInput}
                onChange={(e) => setCustomModInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomModerator(e);
                  }
                }}
                placeholder="Add moderator @username..."
                className="flex-1 rounded-xl border border-purple-500/30 bg-[#1a1033] px-3 py-2 text-xs text-white placeholder:text-purple-300/45 focus:border-purple-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomModerator}
                className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>

            {advancedSettings.moderators.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {advancedSettings.moderators.map((handle) => (
                  <button
                    key={handle}
                    type="button"
                    onClick={() => toggleModerator(handle)}
                    className="inline-flex items-center gap-1 rounded-lg border border-purple-400/45 bg-purple-600/25 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-600/30"
                  >
                    <span>@{handle}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : null}

            {creators.length > 0 ? (
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {creators.slice(0, 8).map((c) => {
                  const selected = advancedSettings.moderators.some(
                    (m) => m.toLowerCase() === c.username.toLowerCase()
                  );
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleModerator(c.username)}
                      className={cn(
                        'w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors',
                        selected
                          ? 'border-purple-400 bg-purple-600/25'
                          : 'border-purple-500/20 bg-white/[0.03] hover:border-purple-400/45'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          src={c.avatarUrl}
                          name={c.displayName}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {c.displayName}
                          </p>
                          <p className="text-[11px] text-purple-300/70 truncate">
                            @{c.username}
                          </p>
                        </div>
                      </div>
                      {selected ? (
                        <Check className="h-4 w-4 text-purple-300 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModeratorsModalOpen(false)}
                className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
