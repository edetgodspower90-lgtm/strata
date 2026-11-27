'use client';

import React, { useState } from 'react';
import {
  AlignJustify,
  Bell,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Moon,
  Palette,
  Play,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { EditProfileModal } from '@/components/profile/EditProfileModal';
import { cn } from '@/lib/utils';

type SettingsTab =
  | 'account'
  | 'privacy'
  | 'security'
  | 'appearance'
  | 'notifications';

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div>
        <p className="text-sm font-medium text-slate-900 dark:text-white">
          {label}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
          checked ? 'bg-violet-600' : 'bg-slate-300 dark:bg-white/15'
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5',
            checked ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
          )}
        />
      </button>
    </div>
  );
}

export function SettingsView() {
  const {
    profile,
    settings,
    updateSettings,
    setTheme,
    replayIntro,
    logout,
    setActiveSection,
    showToast,
    supabaseReady,
    supabaseUserId,
    supabaseUserEmail,
    openAuthModal,
  } = useBlip();

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const navTabs: {
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'privacy', label: 'Privacy', icon: Lock },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">
      {/* Settings Sidebar */}
      <div className="md:col-span-4 space-y-2">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0d0d14] p-2 space-y-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-violet-600/12 text-violet-700 dark:bg-violet-500/15 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setEditProfileOpen(true)}
              className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]"
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Edit Profile Details</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Settings Content Panel */}
      <div className="md:col-span-8">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0d0d14] p-6">
          {activeTab === 'account' ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Account
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Manage your identity handle, profile settings, and session.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {profile.displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    @{profile.username}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditProfileOpen(true)}
                    className="rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                  >
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('profile')}
                    className="rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    View Profile
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-violet-500/25 bg-violet-500/[0.04] p-4 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {supabaseUserId
                      ? 'Supabase Account Connected'
                      : supabaseReady
                        ? 'Sign In to Sync with Supabase'
                        : 'Supabase Sync Ready for Key'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {supabaseUserId
                      ? `Signed in as ${supabaseUserEmail || profile.username}. Posts, profiles, Worlds, and media sync directly with Supabase.`
                      : supabaseReady
                        ? 'Authenticate with your Supabase account to persist data across devices.'
                        : 'Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable live database sync.'}
                  </p>
                </div>
                {!supabaseUserId ? (
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
                  >
                    Sign In / Sign Up
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={logout}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 whitespace-nowrap"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === 'privacy' ? (
            <div className="space-y-2 divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              <div className="pb-3">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Privacy
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Control who can view your profile, reach you, and see your presence.
                </p>
              </div>

              <ToggleRow
                label="Private Account"
                description="Require approval before new members can follow your updates."
                checked={settings.accountPrivate}
                onChange={(v) => {
                  updateSettings({ accountPrivate: v });
                  showToast('Privacy setting updated');
                }}
              />

              <ToggleRow
                label="Show Activity Status"
                description="Display online indicators when you are active in Messages or IR."
                checked={settings.showActivityStatus}
                onChange={(v) => updateSettings({ showActivityStatus: v })}
              />

              <div className="pt-4">
                <label
                  htmlFor="dm-policy"
                  className="block text-sm font-medium text-slate-900 dark:text-white mb-1.5"
                >
                  Direct Messages
                </label>
                <select
                  id="dm-policy"
                  value={settings.allowMessagesFrom}
                  onChange={(e) =>
                    updateSettings({
                      allowMessagesFrom: e.target.value as
                        | 'everyone'
                        | 'followers'
                        | 'nobody',
                    })
                  }
                  className="w-full sm:w-64 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#14141f] px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                >
                  <option value="everyone">Everyone on BLIP</option>
                  <option value="followers">People you follow</option>
                  <option value="nobody">No one</option>
                </select>
              </div>
            </div>
          ) : null}

          {activeTab === 'security' ? (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Security
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Protect your account with two-factor authentication and session controls.
                </p>
              </div>

              <ToggleRow
                label="Two-Factor Authentication (2FA)"
                description="Add an extra verification step when signing in on new devices."
                checked={settings.twoFactorEnabled}
                onChange={(v) => {
                  updateSettings({ twoFactorEnabled: v });
                  showToast(
                    v
                      ? 'Two-factor authentication enabled'
                      : 'Two-factor authentication disabled'
                  );
                }}
              />

              <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    Current Session
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Active web session on this browser
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : null}

          {activeTab === 'appearance' ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Appearance
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Switch between BLIP Dark and Light themes and tune motion behavior.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={cn(
                    'rounded-2xl border p-4 text-left transition-colors flex flex-col gap-2',
                    settings.theme === 'dark'
                      ? 'border-violet-500 bg-violet-600/10'
                      : 'border-slate-200 dark:border-white/10 hover:border-violet-500/40'
                  )}
                >
                  <Moon className="h-5 w-5 text-violet-400" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Midnight Dark
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Default futuristic surface
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={cn(
                    'rounded-2xl border p-4 text-left transition-colors flex flex-col gap-2',
                    settings.theme === 'light'
                      ? 'border-violet-500 bg-violet-600/10'
                      : 'border-slate-200 dark:border-white/10 hover:border-violet-500/40'
                  )}
                >
                  <Sun className="h-5 w-5 text-amber-500" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Daylight
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Crisp high-contrast light mode
                    </p>
                  </div>
                </button>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white mb-2.5">
                  Feed Style
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'pulse',
                        label: 'Pulse',
                        hint: 'Editorial spine',
                        icon: Layers,
                      },
                      {
                        id: 'mosaic',
                        label: 'Mosaic',
                        hint: '2-col bento',
                        icon: LayoutGrid,
                      },
                      {
                        id: 'thread',
                        label: 'Thread',
                        hint: 'Hairline stream',
                        icon: AlignJustify,
                      },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = (settings.feedStyle ?? 'pulse') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ feedStyle: opt.id })}
                        className={cn(
                          'rounded-xl border p-3 text-left transition-colors flex flex-col gap-1.5',
                          active
                            ? 'border-violet-500 bg-violet-600/10'
                            : 'border-slate-200 dark:border-white/10 hover:border-violet-500/40'
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-4 w-4',
                            active ? 'text-violet-500' : 'text-slate-400'
                          )}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {opt.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {opt.hint}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                <ToggleRow
                  label="Reduced Motion"
                  description="Shorten intro and page transitions."
                  checked={settings.reducedMotion}
                  onChange={(v) => updateSettings({ reducedMotion: v })}
                />

                <div className="pt-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Intro Experience
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Replay the animated BLIP introduction screen
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={replayIntro}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
                  >
                    <Play className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
                    <span>Replay Intro</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === 'notifications' ? (
            <div className="space-y-1 divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              <div className="pb-3">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Notification Preferences
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose which BLIP interactions alert your Notifications center.
                </p>
              </div>

              <ToggleRow
                label="Likes"
                description="When someone likes one of your posts."
                checked={settings.notifyLikes}
                onChange={(v) => updateSettings({ notifyLikes: v })}
              />
              <ToggleRow
                label="Comments"
                description="Replies and discussions on your posts."
                checked={settings.notifyComments}
                onChange={(v) => updateSettings({ notifyComments: v })}
              />
              <ToggleRow
                label="New Followers"
                description="When someone follows your profile."
                checked={settings.notifyFollowers}
                onChange={(v) => updateSettings({ notifyFollowers: v })}
              />
              <ToggleRow
                label="Mentions"
                description="When you are mentioned in a post or comment."
                checked={settings.notifyMentions}
                onChange={(v) => updateSettings({ notifyMentions: v })}
              />
              <ToggleRow
                label="Messages"
                description="New direct messages and attachments."
                checked={settings.notifyMessages}
                onChange={(v) => updateSettings({ notifyMessages: v })}
              />
              <ToggleRow
                label="Worlds & Community Activity"
                description="Updates from Worlds you have joined or created."
                checked={settings.notifyWorlds}
                onChange={(v) => updateSettings({ notifyWorlds: v })}
              />
            </div>
          ) : null}
        </div>
      </div>

      <EditProfileModal
        isOpen={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
      />
    </div>
  );
}
