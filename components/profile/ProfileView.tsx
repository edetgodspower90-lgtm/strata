'use client';

import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ResilientImage } from '@/components/ui/ResilientImage';
import { PostCard } from '@/components/feed/PostCard';
import { ImageCropperModal } from './ImageCropperModal';
import { EditProfileModal } from './EditProfileModal';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import { isSupabaseConfigured } from '@/lib/storage-adapter';
import { cn } from '@/lib/utils';

type ProfileTab = 'posts' | 'videos' | 'media' | 'saved' | 'network';

export function ProfileView({
  onSelectHashtag,
}: {
  onSelectHashtag: (tag: string) => void;
}) {
  const {
    profile,
    creators,
    posts,
    saveCroppedProfileImage,
    removeProfileImage,
    toggleFollowCreator,
    openCreateModal,
    setActiveSection,
    startConversation,
    showToast,
  } = useBlip();

  const followersList = useMemo(
    () => creators.filter((c) => c.followsMe),
    [creators]
  );
  const followingList = useMemo(
    () => creators.filter((c) => c.isFollowing),
    [creators]
  );

  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [cropperState, setCropperState] = useState<{
    isOpen: boolean;
    mode: 'avatar' | 'banner';
    src: string | null;
  }>({ isOpen: false, mode: 'avatar', src: null });

  const myPosts = useMemo(
    () => posts.filter((p) => p.authorId === profile.id),
    [posts, profile.id]
  );

  const visiblePosts = useMemo(() => {
    switch (activeTab) {
      case 'videos':
        return myPosts.filter((p) => p.mediaType === 'video');
      case 'media':
        return myPosts.filter(
          (p) => p.mediaType === 'photo' || p.mediaType === 'video'
        );
      case 'saved':
        return posts.filter((p) => p.bookmarkedByMe && !p.reportedByMe);
      default:
        return myPosts;
    }
  }, [activeTab, myPosts, posts]);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'avatar' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropperState({ isOpen: true, mode, src: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Header Card */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] overflow-hidden">
        {/* Large Cover Banner with Chromatic Wash */}
        <div className="relative h-44 sm:h-56 w-full bg-[#120d26] overflow-hidden">
          {profile.bannerUrl ? (
            <ResilientImage
              src={profile.bannerUrl}
              alt={`${profile.displayName} banner`}
              fill
              className="h-full w-full object-cover"
            />
          ) : (
            <ResilientImage
              src={PLATFORM_ASSETS.brandBanner}
              alt="BLIP — Beyond Social Media brand banner"
              fill
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

          {/* Banner Download / Upload / Replace / Remove Controls */}
          <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
            {!profile.bannerUrl ? (
              <a
                href="/blip-banner.jpg"
                download="blip-banner.jpg"
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/80 transition-colors"
                title="Download BLIP Banner"
              >
                <Download className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                <span>Download</span>
              </a>
            ) : null}

            <label className="inline-flex items-center gap-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/80 cursor-pointer transition-colors">
              <ImageIcon className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>{profile.bannerUrl ? 'Replace Banner' : 'Upload Banner'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImagePick(e, 'banner')}
                className="sr-only"
              />
            </label>

            {profile.bannerUrl ? (
              <button
                type="button"
                onClick={() => removeProfileImage('banner')}
                className="p-2 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 text-white hover:bg-rose-600/80 transition-colors"
                aria-label="Remove banner"
                title="Remove banner"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Avatar Overlap + Actions */}
        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="relative inline-block w-fit rounded-full p-1 bg-gradient-to-tr from-fuchsia-500 via-violet-500 to-sky-400">
              <UserAvatar
                src={profile.avatarUrl}
                name={profile.displayName}
                size="xl"
                className="ring-4 ring-white dark:ring-[#0e0e18]"
              />

              <label
                className="absolute bottom-1 right-1 h-8 w-8 rounded-full bg-gradient-to-r from-violet-600 to-sky-500 text-white border-2 border-white dark:border-[#0e0e18] flex items-center justify-center cursor-pointer hover:brightness-110 transition-all shadow-sm"
                title={
                  profile.avatarUrl
                    ? 'Replace profile picture'
                    : 'Upload profile picture'
                }
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e, 'avatar')}
                  className="sr-only"
                />
              </label>

              {profile.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => removeProfileImage('avatar')}
                  className="absolute bottom-1 left-0 h-7 w-7 rounded-full bg-slate-900/90 text-white border border-white/20 flex items-center justify-center hover:bg-rose-600 transition-colors"
                  aria-label="Remove profile picture"
                  title="Remove profile picture"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-sky-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {profile.displayName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                @{profile.username} ·{' '}
                {isSupabaseConfigured()
                  ? 'Supabase Storage connected'
                  : 'Supabase Storage awaiting key'}
              </p>
            </div>

            {profile.bio ? (
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 max-w-2xl">
                {profile.bio}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="text-xs font-medium text-violet-600 dark:text-sky-300 hover:underline"
              >
                + Add a bio to introduce yourself
              </button>
            )}

            {profile.links.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                {profile.links.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            ) : null}

            <div className="flex items-center gap-6 pt-3 text-sm">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-tabular font-semibold text-violet-600 dark:text-violet-300">
                  {myPosts.length}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Posts
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('network')}
                className="flex items-baseline gap-1.5 hover:underline"
              >
                <span className="font-mono-tabular font-semibold text-sky-600 dark:text-sky-300">
                  {profile.followersCount}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Followers
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('network')}
                className="flex items-baseline gap-1.5 hover:underline"
              >
                <span className="font-mono-tabular font-semibold text-fuchsia-600 dark:text-fuchsia-300">
                  {profile.followingCount}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Following
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200/80 dark:border-white/[0.08] px-5 sm:px-7 flex items-center gap-6 overflow-x-auto">
          {(
            [
              { id: 'posts', label: 'Posts' },
              { id: 'videos', label: 'Videos' },
              { id: 'media', label: 'Media' },
              { id: 'saved', label: 'Saved' },
              { id: 'network', label: 'Followers & Following' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0',
                activeTab === tab.id
                  ? 'border-violet-500 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'network' ? (
        <section className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Followers ({followersList.length})
            </h3>
            {followersList.length > 0 ? (
              <div className="space-y-2.5">
                {followersList.map((creator) => (
                  <div
                    key={creator.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        src={creator.avatarUrl}
                        name={creator.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {creator.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          @{creator.username}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFollowCreator(creator.id)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[11px] font-semibold shrink-0',
                        creator.isFollowing
                          ? 'border border-violet-500/35 text-violet-600 dark:text-violet-300'
                          : 'bg-violet-600 text-white'
                      )}
                    >
                      {creator.isFollowing ? 'Following' : 'Follow Back'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No followers yet. Share your profile handle @{profile.username} or publish posts in Worlds to connect with others.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Following ({followingList.length})
            </h3>
            {followingList.length > 0 ? (
              <div className="space-y-2.5">
                {followingList.map((creator) => (
                  <div
                    key={creator.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        src={creator.avatarUrl}
                        name={creator.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {creator.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          @{creator.username}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          startConversation(
                            creator.displayName,
                            creator.username,
                            creator.id
                          );
                          setActiveSection('messages');
                        }}
                        className="rounded-lg border border-sky-500/30 px-2.5 py-1 text-[11px] font-medium text-sky-600 dark:text-sky-300"
                      >
                        Message
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFollowCreator(creator.id)}
                        className="rounded-lg border border-violet-500/35 px-2.5 py-1 text-[11px] font-semibold text-violet-600 dark:text-violet-300"
                      >
                        Following
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  You are not following any accounts yet. Discover creators in Explore.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('explore')}
                  className="text-xs font-semibold text-sky-500 hover:underline"
                >
                  Browse Creators in Explore
                </button>
              </div>
            )}
          </div>
        </section>
      ) : visiblePosts.length > 0 ? (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onHashtagClick={onSelectHashtag}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-600/10 via-indigo-600/8 to-sky-500/10 px-6 py-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            No {activeTab} to show yet
          </p>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Content you publish or save will appear neatly organized here.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
          >
            Create Post
          </button>
        </div>
      )}

      <ImageCropperModal
        isOpen={cropperState.isOpen}
        imageSrc={cropperState.src}
        mode={cropperState.mode}
        onCancel={() =>
          setCropperState({ isOpen: false, mode: 'avatar', src: null })
        }
        onConfirm={async (dataUrl) => {
          await saveCroppedProfileImage(dataUrl, cropperState.mode);
          setCropperState({ isOpen: false, mode: 'avatar', src: null });
        }}
      />

      <EditProfileModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
      />
    </div>
  );
}
