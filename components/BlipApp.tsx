'use client';

import React, { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { IntroScreen } from '@/components/brand/IntroScreen';
import { AppShell } from '@/components/shell/AppShell';
import { RightSidebar } from '@/components/shell/RightSidebar';
import { HomeFeed } from '@/components/feed/HomeFeed';
import { ReelsFeedView } from '@/components/reels/ReelsFeedView';
import { ExploreView } from '@/components/explore/ExploreView';
import { WorldsView } from '@/components/worlds/WorldsView';
import { MuseumGalleryView } from '@/components/museum/MuseumGalleryView';
import { TechnologyWorldHub } from '@/components/worlds/TechnologyWorldHub';
import { IrDiscoveryView } from '@/components/ir/IrDiscoveryView';
import { MessagesView } from '@/components/messages/MessagesView';
import { NotificationsView } from '@/components/notifications/NotificationsView';
import { ProfileView } from '@/components/profile/ProfileView';
import { SettingsView } from '@/components/settings/SettingsView';
import { CreateContentModal } from '@/components/create/CreateContentModal';
import { AuthModal } from '@/components/auth/AuthModal';

import type { GlobalExploreTab } from '@/components/shell/GlobalSearchBar';

export function BlipApp() {
  const {
    activeSection,
    setActiveSection,
    activeIrRoomId,
    settings,
    showIntro,
  } = useBlip();
  const [exploreQuery, setExploreQuery] = useState<string | null>(null);
  const [exploreTab, setExploreTab] = useState<GlobalExploreTab>('all');
  const [exploreSearchNonce, setExploreSearchNonce] = useState(0);

  const handleSelectHashtag = (tag: string) => {
    setExploreQuery(`#${tag}`);
    setExploreTab('hashtags');
    setExploreSearchNonce((n) => n + 1);
    setActiveSection('explore');
  };

  const handleGlobalSearch = (
    query: string,
    tab: GlobalExploreTab = 'all'
  ) => {
    setExploreQuery(query);
    setExploreTab(tab);
    setExploreSearchNonce((n) => n + 1);
    setActiveSection('explore');
  };

  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}>
      <IntroScreen />

      <motion.div
        initial={false}
        animate={{
          opacity: showIntro ? 0.35 : 1,
          scale: showIntro && !settings.reducedMotion ? 0.985 : 1,
        }}
        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
      >
        <AppShell
          onGlobalSearch={handleGlobalSearch}
          hideDesktopTopBar={
            activeSection === 'ir' && Boolean(activeIrRoomId)
          }
          rightSidebar={
            activeSection === 'ir' ||
            activeSection === 'museum' ||
            activeSection === 'technology' ? null : (
              <RightSidebar onSelectHashtag={handleSelectHashtag} />
            )
          }
        >
          {activeSection === 'home' ? (
            <HomeFeed onNavigateHashtag={handleSelectHashtag} />
          ) : null}
          {activeSection === 'reels' ? (
            <ReelsFeedView onNavigateHashtag={handleSelectHashtag} />
          ) : null}
          {activeSection === 'explore' ? (
            <ExploreView
              key={`${exploreQuery ?? 'explore-root'}-${exploreTab}-${exploreSearchNonce}`}
              initialQuery={exploreQuery}
              initialTab={exploreTab}
              onClearInitialHashtag={() => {
                setExploreQuery(null);
                setExploreTab('all');
              }}
            />
          ) : null}
          {activeSection === 'worlds' ? (
            <WorldsView onSelectHashtag={handleSelectHashtag} />
          ) : null}
          {activeSection === 'technology' ? <TechnologyWorldHub /> : null}
          {activeSection === 'museum' ? <MuseumGalleryView /> : null}
          {activeSection === 'ir' ? <IrDiscoveryView /> : null}
          {activeSection === 'messages' ? <MessagesView /> : null}
          {activeSection === 'notifications' ? <NotificationsView /> : null}
          {activeSection === 'profile' ? (
            <ProfileView onSelectHashtag={handleSelectHashtag} />
          ) : null}
          {activeSection === 'settings' ? <SettingsView /> : null}
        </AppShell>
      </motion.div>

      <CreateContentModal />
      <AuthModal />
    </MotionConfig>
  );
}
