'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Clapperboard,
  Compass,
  Crown,
  Frame,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  MoreHorizontal,
  Plus,
  PlusCircle,
  Radio,
  RefreshCw,
  Settings,
  Sun,
  Terminal,
  User,
  Users,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { BlipLogo } from '@/components/brand/BlipLogo';
import { UserAvatar } from '@/components/ui/UserAvatar';
import {
  GlobalSearchBar,
  type GlobalExploreTab,
} from '@/components/shell/GlobalSearchBar';
import { GlobalAudioPlayerBar } from '@/components/shell/GlobalAudioPlayerBar';
import type { NavSection } from '@/types/blip';
import { cn } from '@/lib/utils';

interface SidebarNavItem {
  id: NavSection | 'create_action' | 'post_feed_action';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  tag?: string;
}

const SECTION_TITLES: Record<NavSection, string> = {
  home: 'Home',
  reels: 'Reels Feed',
  explore: 'Explore',
  worlds: 'Communities',
  technology: 'Technology Hub',
  museum: 'Museum Gallery',
  ir: 'IR Rooms',
  messages: 'Messages',
  notifications: 'Notifications',
  profile: 'Profile',
  settings: 'Settings',
};

export function AppShell({
  children,
  rightSidebar,
  hideDesktopTopBar = false,
  onGlobalSearch,
}: {
  children: React.ReactNode;
  rightSidebar?: React.ReactNode;
  hideDesktopTopBar?: boolean;
  onGlobalSearch?: (query: string, tab?: GlobalExploreTab) => void;
}) {
  const {
    activeSection,
    setActiveSection,
    setSelectedWorldId,
    setActiveIrRoomId,
    openCreateModal,
    profile,
    unreadNotificationsCount,
    unreadMessagesCount,
    refreshSection,
    isLoadingFeed,
    isLoggedOut,
    logout,
    signBackIn,
    supabaseUserId,
    openAuthModal,
    toastMessage,
    settings,
    setTheme,
  } = useBlip();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [accountMenuOpen]);

  const navItems: SidebarNavItem[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'post_feed_action', label: 'Post Feed', icon: LayoutGrid },
    { id: 'reels', label: 'Reels', icon: Clapperboard },
    { id: 'explore', label: 'Explore', icon: Compass },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      badge: unreadMessagesCount,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotificationsCount,
    },
    { id: 'create_action', label: 'Create', icon: PlusCircle },
    { id: 'ir', label: 'IR Rooms', icon: Radio, tag: 'NEW' },
    { id: 'worlds', label: 'Communities', icon: Users },
    { id: 'technology', label: 'Technology', icon: Terminal, tag: 'HOT' },
    { id: 'museum', label: 'Museum Gallery', icon: Frame },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'More', icon: MoreHorizontal },
  ];

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'worlds') setSelectedWorldId(null);
    if (section !== 'ir') setActiveIrRoomId(null);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  };

  const handleSidebarItemClick = (id: NavSection | 'create_action' | 'post_feed_action') => {
    if (id === 'create_action') {
      setMobileMenuOpen(false);
      openCreateModal();
      return;
    }
    if (id === 'post_feed_action') {
      handleNavigate('home');
      return;
    }
    handleNavigate(id);
  };

  const handleGlobalSearchNavigate = (
    searchQuery: string,
    tab?: GlobalExploreTab
  ) => {
    if (onGlobalSearch) {
      onGlobalSearch(searchQuery, tab);
    } else {
      handleNavigate('explore');
    }
  };

  if (isLoggedOut) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f5f6fc] dark:bg-[#06050d] px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-violet-500/30 bg-white dark:bg-[#0d0b1a] p-8 text-center shadow-2xl shadow-violet-950/30">
          <div className="flex justify-center mb-6">
            <BlipLogo variant="full" size="lg" showTagline />
          </div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            You have signed out
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your session has been locked safely. Sign back in whenever you are ready to continue on BLIP.
          </p>
          <button
            type="button"
            onClick={signBackIn}
            className="mt-6 w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.45)] hover:brightness-110 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            Continue to BLIP
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#f5f6fc] text-[#0b0d14] dark:bg-[#06050d] dark:text-[#f8fafc] transition-colors duration-200 overflow-x-clip">
      {/* Multi-hue cosmic neon ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45 dark:opacity-100"
        style={{
          background:
            'radial-gradient(48% 40% at 14% 8%, rgba(139, 92, 246, 0.22) 0%, transparent 72%), radial-gradient(44% 38% at 88% 14%, rgba(168, 85, 247, 0.16) 0%, transparent 72%), radial-gradient(42% 38% at 55% 88%, rgba(79, 70, 229, 0.14) 0%, transparent 72%)',
        }}
      />

      {/* Mobile Compact Top Navigation */}
      <header className="lg:hidden sticky top-0 z-30 h-[56px] px-4 flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-violet-500/20 bg-white/90 dark:bg-[#090714]/90 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => handleNavigate('home')}
          className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-lg"
          aria-label="Go to BLIP Home"
        >
          <BlipLogo variant="full" size="sm" />
        </button>

        <span className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
          {SECTION_TITLES[activeSection]}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <GlobalSearchBar
            variant="mobile"
            onNavigateSearch={handleGlobalSearchNavigate}
          />
          <button
            type="button"
            onClick={() =>
              setTheme(settings.theme === 'dark' ? 'light' : 'dark')
            }
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
            aria-label="Toggle color theme"
          >
            {settings.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-violet-600" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('notifications')}
            className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadNotificationsCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Desktop Unified Top Header Bar (matching reference design) */}
      {!hideDesktopTopBar ? (
        <header className="hidden lg:block sticky top-0 z-30 border-b border-slate-200/80 dark:border-violet-500/20 bg-white/80 dark:bg-[#080614]/85 backdrop-blur-xl">
          <div className="mx-auto max-w-[1440px] px-6 h-[68px] flex items-center justify-between gap-6">
            {/* Brand Left */}
            <div className="w-[228px] shrink-0 flex items-center">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-xl"
              >
                <BlipLogo variant="full" size="md" showTagline />
              </button>
            </div>

            {/* Center Search Pill */}
            <div className="flex-1 flex justify-center min-w-0">
              <GlobalSearchBar
                variant="desktop"
                onNavigateSearch={handleGlobalSearchNavigate}
              />
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigate('settings')}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-amber-500/10 dark:bg-[#1a1326] px-4 py-2 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:border-amber-400 hover:bg-amber-500/20 transition-all whitespace-nowrap shadow-[0_0_16px_rgba(245,158,11,0.12)]"
              >
                <Crown className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Go Premium</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setTheme(settings.theme === 'dark' ? 'light' : 'dark')
                }
                className="p-2.5 rounded-full border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#110e22] text-slate-600 dark:text-slate-300 hover:border-violet-400 transition-colors"
                aria-label="Switch color theme"
                title={
                  settings.theme === 'dark'
                    ? 'Switch to light theme'
                    : 'Switch to dark theme'
                }
              >
                {settings.theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-violet-600" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={refreshSection}
                disabled={isLoadingFeed}
                className="p-2.5 rounded-full border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#110e22] text-slate-600 dark:text-slate-300 hover:border-violet-400 transition-colors disabled:opacity-60"
                aria-label="Refresh feed"
                title="Refresh"
              >
                <RefreshCw
                  className={cn(
                    'h-4 w-4 text-sky-400',
                    isLoadingFeed && 'animate-spin'
                  )}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('notifications')}
                className="relative p-2.5 rounded-full border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#110e22] text-slate-700 dark:text-slate-200 hover:border-violet-400 transition-colors"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotificationsCount > 0 ? (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center shadow-md shadow-rose-600/40">
                    {unreadNotificationsCount > 99
                      ? '99+'
                      : unreadNotificationsCount}
                  </span>
                ) : null}
              </button>

              {!supabaseUserId ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_18px_rgba(124,58,237,0.4)] hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
              ) : null}

              {/* Profile Avatar Dropdown */}
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded-full p-0.5 pr-2 border border-slate-200 dark:border-violet-500/30 bg-white dark:bg-[#110e22] hover:border-violet-400 transition-colors"
                  aria-label="Account menu"
                >
                  <div className="relative">
                    <UserAvatar
                      src={profile.avatarUrl}
                      name={profile.displayName}
                      size="sm"
                      className="ring-2 ring-violet-500/50"
                    />
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#110e22]" />
                  </div>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                </button>

                {accountMenuOpen ? (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-200 dark:border-violet-500/30 bg-white dark:bg-[#0e0b1d] p-2 shadow-2xl shadow-violet-950/60 z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-slate-200/70 dark:border-white/[0.08]">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {profile.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        @{profile.username}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('profile')}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-violet-500/12 transition-colors"
                    >
                      <User className="h-3.5 w-3.5 text-violet-400" />
                      <span>Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('settings')}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-violet-500/12 transition-colors"
                    >
                      <Settings className="h-3.5 w-3.5 text-sky-400" />
                      <span>Settings &amp; Account</span>
                    </button>
                    {supabaseUserId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>
      ) : null}

      {/* Main 3-Zone Desktop Layout */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] px-0 lg:px-6 gap-6">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex lg:w-[228px] lg:shrink-0 lg:flex-col lg:sticky lg:top-[84px] lg:self-start lg:max-h-[calc(100vh-100px)] py-5">
          <nav
            className="flex-1 space-y-1 overflow-y-auto pr-1"
            aria-label="Primary Navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.id !== 'create_action' && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSidebarItemClick(item.id)}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
                    isActive
                      ? 'bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] text-white shadow-[0_0_22px_rgba(124,58,237,0.45)]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-violet-500/12 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-colors',
                        isActive
                          ? 'text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {item.badge && item.badge > 0 ? (
                    <span
                      className={cn(
                        'font-mono-tabular text-[11px] font-semibold px-2 py-0.5 rounded-full',
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-violet-500/20 text-violet-700 dark:text-violet-300'
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : item.tag ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white tracking-wide shadow-sm">
                      {item.tag}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* BLIP Premium Promo Card */}
          <div className="mt-4 relative overflow-hidden rounded-2xl border border-violet-500/35 bg-gradient-to-br from-[#1f133b] via-[#120e28] to-[#0a0816] p-4 text-white shadow-xl shadow-violet-950/35 space-y-2.5 shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-amber-400/15 blur-2xl"
            />
            <div className="relative z-10 flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md shadow-amber-500/25">
                <Crown className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="font-display text-xs font-bold text-amber-300">
                BLIP Premium
              </span>
            </div>
            <p className="relative z-10 text-[11px] text-slate-300 leading-relaxed">
              Unlock exclusive features, customize your profile and get more out of BLIP!
            </p>
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="relative z-10 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] text-xs font-semibold text-white hover:brightness-110 transition-all shadow-[0_0_18px_rgba(124,58,237,0.4)]"
            >
              <span>Upgrade Now</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </aside>

        {/* Center Main Content Viewport */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-0 py-5 pb-28">
          {children}
        </main>

        {/* Desktop Right Contextual Sidebar */}
        {rightSidebar ? (
          <aside className="hidden xl:block xl:w-[320px] xl:shrink-0 py-5">
            <div className="sticky top-[84px] space-y-4">{rightSidebar}</div>
          </aside>
        ) : null}
      </div>

      {/* Centered Floating Bottom Navigation Dock (matching reference UI) */}
      {!(activeSection === 'ir' && hideDesktopTopBar) ? (
        <div className="pointer-events-none fixed bottom-4 inset-x-0 z-30 flex justify-center px-4">
          <nav
            aria-label="Quick Floating Navigation"
            className="pointer-events-auto flex items-center gap-1 sm:gap-2 rounded-full border border-slate-200/80 dark:border-violet-500/35 bg-white/95 dark:bg-[#0d0b1a]/92 backdrop-blur-xl px-3 sm:px-5 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.55),0_0_24px_rgba(124,58,237,0.28)]"
          >
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className={cn(
                'flex flex-col items-center justify-center min-w-[54px] py-1 px-2 rounded-2xl gap-0.5 text-[10px] font-medium transition-colors',
                activeSection === 'home'
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Home className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('explore')}
              className={cn(
                'flex flex-col items-center justify-center min-w-[54px] py-1 px-2 rounded-2xl gap-0.5 text-[10px] font-medium transition-colors',
                activeSection === 'explore'
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Compass className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Explore</span>
            </button>

            <div className="flex flex-col items-center justify-center px-2">
              <button
                type="button"
                onClick={() => openCreateModal()}
                aria-label="Create content"
                className="-mt-6 h-12 w-12 rounded-full bg-gradient-to-tr from-fuchsia-600 via-violet-600 to-indigo-500 text-white flex items-center justify-center shadow-[0_0_24px_rgba(139,92,246,0.75)] ring-4 ring-white dark:ring-[#090714] hover:brightness-110 active:scale-95 transition-all"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="mt-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                Create
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('reels')}
              className={cn(
                'flex flex-col items-center justify-center min-w-[54px] py-1 px-2 rounded-2xl gap-0.5 text-[10px] font-medium transition-colors',
                activeSection === 'reels'
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Clapperboard className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Reels</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className={cn(
                'flex flex-col items-center justify-center min-w-[54px] py-1 px-2 rounded-2xl gap-0.5 text-[10px] font-medium transition-colors',
                activeSection === 'profile'
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <User className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Profile</span>
            </button>
          </nav>
        </div>
      ) : null}

      {/* Mobile Full Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="lg:hidden fixed inset-0 z-40 bg-black/65 backdrop-blur-sm flex justify-end"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-[290px] h-full bg-white dark:bg-[#0d0b1a] border-l border-slate-200 dark:border-violet-500/25 p-5 flex flex-col"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.08]">
                <BlipLogo variant="full" size="sm" showTagline />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="py-4 space-y-1 flex-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.id !== 'create_action' && activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSidebarItemClick(item.id)}
                      className={cn(
                        'w-full min-h-[44px] flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && item.badge > 0 ? (
                        <span className="font-mono-tabular text-xs">
                          {item.badge}
                        </span>
                      ) : item.tag ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500 text-white">
                          {item.tag}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
                {!supabaseUserId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal();
                    }}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-200 text-sm font-semibold hover:bg-violet-500/15 transition-colors"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In / Sign Up</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCreateModal();
                  }}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold hover:brightness-110 transition-all"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create Post</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <GlobalAudioPlayerBar />

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toastMessage ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 lg:bottom-20 right-4 sm:right-6 z-50 rounded-xl border border-violet-500/35 bg-white dark:bg-[#141129] px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white shadow-xl shadow-violet-950/40"
            role="status"
            aria-live="polite"
          >
            {toastMessage}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
